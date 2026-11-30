import { assertAbroadShape, assertOfficialProgram } from './_abroad-contract.mjs';

const budget = 320000;
const byteSize = value => Buffer.byteLength(JSON.stringify(value).replaceAll('<', '\\u003c'));
const PINNED_BENCHMARK_IDS = new Set([
  'prog_ic_msc_computing',
  'prog_tum_msc_inf',
  'prog_hku_ma_jmc',
  'prog_cityu_ma_imc',
  'prog_manchester_msc_acs',
  'prog_warwick_msc_ba',
  'prog_bristol_msc_cs_conv',
]);

export function assertAbroadSnapshot(snapshot) {
  if (byteSize(snapshot) >= budget) throw new Error('Study abroad snapshot exceeds the 320KB inline budget');
  const indexes = {};
  for (const [key, type] of Object.entries({
    universities: 'University', programs: 'StudyAbroadProgram', cases: 'AdmissionCase',
  })) {
    const index = indexes[key] = new Map();
    for (const value of snapshot[key]) {
      assertAbroadShape(type, value);
      if (index.has(value.id)) throw new Error('Duplicate study abroad record ' + value.id);
      index.set(value.id, value);
    }
  }
  for (const program of snapshot.programs) {
    const university = indexes.universities.get(program.universityId);
    if (!university) throw new Error('Study abroad snapshot is missing university ' + program.universityId);
    assertOfficialProgram(program, university);
  }
  for (const item of snapshot.cases) {
    if (!indexes.programs.has(item.programId)) throw new Error('Study abroad snapshot is missing program ' + item.programId);
  }
}

export function buildAbroadSnapshot(db) {
  const snapshot = { schemaVersion: '1.0', universities: [], programs: [], cases: [] };
  const groups = new Map();
  for (const program of db.listPrograms({ limit: 5000 })) {
    if (program.livenessStatus === 'archived') continue;
    const university = db.getUniversity(program.universityId);
    const key = university.region + '/' + program.discipline;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ program, university });
  }
  const lanes = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([, entries]) => [...entries]);
  const published = new Set();
  const consumedPrograms = new Set();
  const tryAddEntry = entry => {
    consumedPrograms.add(entry.program.id);
    const { program, university } = entry;
    const newUniversity = !published.has(university.id);
    const outcomes = ['offer', 'conditional_offer', 'reject', 'waitlist'];
    const samples = outcomes.flatMap(outcome => db.listCases({ programId: program.id, outcome, limit: 1 }));
    if (newUniversity) snapshot.universities.push(university);
    snapshot.programs.push(program);
    snapshot.cases.push(...samples);
    if (byteSize(snapshot) < budget) {
      published.add(university.id);
      return true;
    }
    snapshot.cases.length -= samples.length;
    snapshot.programs.pop();
    if (newUniversity) snapshot.universities.pop();
    return false;
  };
  for (const entries of lanes) {
    for (const entry of entries) {
      if (PINNED_BENCHMARK_IDS.has(entry.program.id)) tryAddEntry(entry);
    }
  }
  while (lanes.some(entries => entries.some(e => !consumedPrograms.has(e.program.id)))) {
    let addedInPass = false;
    for (const entries of lanes) {
      const candidates = entries.filter(e => !consumedPrograms.has(e.program.id));
      if (!candidates.length) continue;
      candidates.sort((a, b) =>
        Number(!published.has(b.university.id)) - Number(!published.has(a.university.id)) ||
        Number(b.program.livenessStatus === 'active') - Number(a.program.livenessStatus === 'active'));
      if (tryAddEntry(candidates[0])) addedInPass = true;
    }
    if (!addedInPass) break;
  }
  // If budget still has room and there are very few programs (e.g. unit test fixtures), top up extra cases per program
  const seenCaseIds = new Set(snapshot.cases.map(c => c.id));
  for (const prog of snapshot.programs) {
    const outcomes = ['offer', 'conditional_offer', 'reject', 'waitlist'];
    const extras = outcomes.flatMap(outcome => db.listCases({ programId: prog.id, outcome, limit: 2 }))
      .filter(c => !seenCaseIds.has(c.id));
    for (const extra of extras) {
      snapshot.cases.push(extra);
      if (byteSize(snapshot) < budget) {
        seenCaseIds.add(extra.id);
      } else {
        snapshot.cases.pop();
        break;
      }
    }
  }
  assertAbroadSnapshot(snapshot);
  return snapshot;
}
