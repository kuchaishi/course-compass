import {
  assertLogicalAdmissionStats,
  assertOfficialPostgradUrl,
  assertPostgradShape,
  assertZeroPii,
} from './_postgrad-contract.mjs';

const INLINE_BUDGET_BYTES = 360_000;
const byteSize = value => Buffer.byteLength(JSON.stringify(value).replaceAll('<', '\\u003c'), 'utf8');

export function assertPostgradSnapshot(snapshot) {
  assertPostgradShape('PostgradSnapshot', snapshot);
  const bytes = byteSize(snapshot);
  if (bytes >= INLINE_BUDGET_BYTES) {
    throw new Error(`Postgrad snapshot (${bytes} bytes) exceeds the 360KB inline budget`);
  }
  assertZeroPii(snapshot, 'PostgradSnapshot');

  const uniById = new Map();
  for (const u of snapshot.universities) {
    if (uniById.has(u.id)) throw new Error('Duplicate postgrad university ' + u.id);
    uniById.set(u.id, u);
  }

  const progById = new Map();
  for (const p of snapshot.programs) {
    if (progById.has(p.id)) throw new Error('Duplicate postgrad program ' + p.id);
    const uni = uniById.get(p.universityId);
    if (!uni) throw new Error('Postgrad snapshot is missing university ' + p.universityId);
    assertOfficialPostgradUrl(p.officialCollegeUrl, 'PgProgram/officialCollegeUrl', uni);
    progById.set(p.id, p);
  }

  const seenIds = new Set();
  const checkId = (prefix, id) => {
    const key = prefix + ':' + id;
    if (seenIds.has(key)) throw new Error('Duplicate postgrad record ' + key);
    seenIds.add(key);
  };

  for (const b of snapshot.baoyanBatches) {
    checkId('batch', b.id);
    const prog = progById.get(b.programId);
    if (!prog) throw new Error('Postgrad snapshot is missing program ' + b.programId);
    assertOfficialPostgradUrl(b.officialNoticeUrl, 'PgBaoyanBatch/officialNoticeUrl', uniById.get(prog.universityId));
  }

  for (const k of snapshot.kaoyanAdmissions) {
    checkId('kaoyan', k.id);
    assertLogicalAdmissionStats(k);
    const prog = progById.get(k.programId);
    if (!prog) throw new Error('Postgrad snapshot is missing program ' + k.programId);
    assertOfficialPostgradUrl(k.officialSourceUrl, 'PgKaoyanAdmission/officialSourceUrl', uniById.get(prog.universityId));
  }

  for (const c of snapshot.cases) {
    checkId('case', c.id);
    if (!progById.has(c.programId)) throw new Error('Postgrad snapshot case references missing program ' + c.programId);
  }

  for (const l of snapshot.labSignals) {
    checkId('lab', l.id);
    const prog = progById.get(l.programId);
    if (!prog) throw new Error('Postgrad snapshot labSignal references missing program ' + l.programId);
    assertOfficialPostgradUrl(l.officialFacultyUrl, 'PgLabSignal/officialFacultyUrl', uniById.get(prog.universityId));
  }

  for (const s of snapshot.specialTracks) {
    checkId('special', s.id);
    assertOfficialPostgradUrl(s.officialPolicyUrl, 'PgSpecialTrack/officialPolicyUrl');
  }
}

export function buildPostgradSnapshot(db) {
  const catalog = db.readCatalog();
  const snapshot = {
    schemaVersion: '1.0',
    universities: [],
    programs: [],
    baoyanBatches: [],
    kaoyanAdmissions: [],
    cases: [],
    labSignals: [],
    specialTracks: catalog.specialTracks,
  };

  const uniMap = new Map(catalog.universities.map(u => [u.id, u]));
  const batchesByProg = new Map();
  for (const b of catalog.baoyanBatches) {
    if (!batchesByProg.has(b.programId)) batchesByProg.set(b.programId, []);
    batchesByProg.get(b.programId).push(b);
  }
  const kaoyanByProg = new Map();
  for (const k of catalog.kaoyanAdmissions) {
    if (!kaoyanByProg.has(k.programId)) kaoyanByProg.set(k.programId, []);
    kaoyanByProg.get(k.programId).push(k);
  }
  const casesByProg = new Map();
  for (const c of catalog.cases) {
    if (!casesByProg.has(c.programId)) casesByProg.set(c.programId, []);
    casesByProg.get(c.programId).push(c);
  }
  const labsByProg = new Map();
  for (const l of catalog.labSignals) {
    if (!labsByProg.has(l.programId)) labsByProg.set(l.programId, []);
    labsByProg.get(l.programId).push(l);
  }

  // Group programs by majorFamily to guarantee balanced 16-family coverage
  const byFamily = new Map();
  for (const p of catalog.programs) {
    if (!byFamily.has(p.majorFamily)) byFamily.set(p.majorFamily, []);
    byFamily.get(p.majorFamily).push(p);
  }
  const lanes = [...byFamily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, list]) => list);

  const includedUniIds = new Set();
  const includedProgIds = new Set();

  // Always include non-tuimian benchmark universities & newly added 2025 tuimian benchmark universities first
  for (const u of catalog.universities) {
    if (!u.hasTuimianQual || u.tier === 'provincial_key' || u.tier === 'regular_undergrad') {
      snapshot.universities.push(u);
      includedUniIds.add(u.id);
    }
  }

  const tryAddProgram = prog => {
    if (includedProgIds.has(prog.id)) return false;
    const uni = uniMap.get(prog.universityId);
    if (!uni) return false;
    const needUni = !includedUniIds.has(uni.id);
    const pBatches = (batchesByProg.get(prog.id) || []).slice(0, 2);
    const pKaoyan = (kaoyanByProg.get(prog.id) || []).slice(0, 2);
    const rawCases = casesByProg.get(prog.id) || [];
    // Balanced positive & negative/caution dual samples
    const posCases = rawCases.filter(c => ['baoyan_iron_offer', 'baoyan_waitlist_admitted', 'kaoyan_first_admitted', 'kaoyan_transfer_admitted'].includes(c.outcome)).slice(0, 2);
    const negCases = rawCases.filter(c => ['baoyan_bar_rejected', 'baoyan_camp_rejected_at_retest', 'baoyan_youying_pigeoned', 'kaoyan_retest_eliminated'].includes(c.outcome)).slice(0, 2);
    const pCases = [...posCases, ...negCases];
    const pLabs = (labsByProg.get(prog.id) || []).slice(0, 2);

    if (needUni) snapshot.universities.push(uni);
    snapshot.programs.push(prog);
    snapshot.baoyanBatches.push(...pBatches);
    snapshot.kaoyanAdmissions.push(...pKaoyan);
    snapshot.cases.push(...pCases);
    snapshot.labSignals.push(...pLabs);

    if (byteSize(snapshot) < INLINE_BUDGET_BYTES - 8_000) {
      includedUniIds.add(uni.id);
      includedProgIds.add(prog.id);
      return true;
    }

    snapshot.labSignals.length -= pLabs.length;
    snapshot.cases.length -= pCases.length;
    snapshot.kaoyanAdmissions.length -= pKaoyan.length;
    snapshot.baoyanBatches.length -= pBatches.length;
    snapshot.programs.pop();
    if (needUni) snapshot.universities.pop();
    return false;
  };

  while (lanes.some(list => list.some(p => !includedProgIds.has(p.id)))) {
    let progressed = false;
    for (const list of lanes) {
      const next = list.find(p => !includedProgIds.has(p.id));
      if (next && tryAddProgram(next)) progressed = true;
    }
    if (!progressed) break;
  }

  // Include remaining tuimian universities if budget allows (lightweight directory rows for school lookup!)
  for (const u of catalog.universities) {
    if (includedUniIds.has(u.id)) continue;
    snapshot.universities.push(u);
    if (byteSize(snapshot) < INLINE_BUDGET_BYTES - 2_000) {
      includedUniIds.add(u.id);
    } else {
      snapshot.universities.pop();
      break;
    }
  }

  // Prune escapePodProgramIds that aren't in the sampled snapshot so inline links never dangle
  for (const k of snapshot.kaoyanAdmissions) {
    k.escapePodProgramIds = (k.escapePodProgramIds || []).filter(id => includedProgIds.has(id));
  }

  assertPostgradSnapshot(snapshot);
  return snapshot;
}
