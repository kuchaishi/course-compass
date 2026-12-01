import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  assertLogicalAdmissionStats,
  assertOfficialPostgradUrl,
  assertPostgradShape,
  assertZeroPii,
} from './_postgrad-contract.mjs';

const defaultFile = fileURLToPath(new URL('./_research/postgrad.db', import.meta.url));
const ddl = readFileSync(new URL('./_postgrad-schema.sql', import.meta.url), 'utf8');
const columnsOf = (db, table) => db.prepare('PRAGMA table_info(' + table + ')').all().map(row => row.name);
const jsonColumn = column => column.endsWith('_json');
const fieldOf = column => column.toLowerCase().replace(/_json$/, '').replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

const BOOLEAN_COLUMNS = new Set([
  'has_tuimian_qual',
  'has_guoyou_plan',
  'has_eng_special_plan',
  'is_national_unified_pro',
  'subject_changed_recent',
  'accepts_transfer_usual',
]);

function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function decode(row) {
  if (!row) return null;
  const entries = [];
  for (const [column, value] of Object.entries(row)) {
    const key = fieldOf(column);
    if (jsonColumn(column)) {
      entries.push([key, value ? JSON.parse(value) : []]);
    } else if (BOOLEAN_COLUMNS.has(column)) {
      entries.push([key, value === 1]);
    } else {
      entries.push([key, value]);
    }
  }
  return Object.fromEntries(entries);
}

function writer(db, table) {
  const columns = columnsOf(db, table);
  const values = columns.map(() => '?');
  const updates = columns.slice(1).map(column => column + '=excluded.' + column);
  const statement = db.prepare(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${values.join(',')})
    ON CONFLICT(id) DO UPDATE SET ${updates.join(',')}`);
  return record => statement.run(...columns.map(column => {
    const raw = record[fieldOf(column)];
    if (jsonColumn(column)) {
      const fallback = column === 'tier_rank_bar_json' ? { blockedTiers: [] } : [];
      return JSON.stringify(raw ?? fallback);
    }
    if (BOOLEAN_COLUMNS.has(column) || typeof raw === 'boolean') return raw ? 1 : 0;
    return raw === undefined ? null : raw;
  }));
}

export function openPostgradDb(file = defaultFile) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA foreign_keys=OFF; PRAGMA busy_timeout=5000');
    transaction(db, () => {
      const version = db.prepare('PRAGMA user_version').get().user_version;
      if (version > 1) throw new Error('Unsupported postgrad database version ' + version);
      if (version === 0) {
        db.exec(ddl + '\nPRAGMA user_version=1;');
      }
    });
    db.exec('PRAGMA foreign_keys=ON');

    const saveUniversity = writer(db, 'pg_universities');
    const saveProgram = writer(db, 'pg_programs');
    const saveBaoyanBatch = writer(db, 'pg_baoyan_batches');
    const saveKaoyanAdmission = writer(db, 'pg_kaoyan_admissions');
    const saveCase = writer(db, 'pg_cases');
    const saveLabSignal = writer(db, 'pg_lab_signals');
    const saveSpecialTrack = writer(db, 'pg_special_tracks');

    const getUniStmt = db.prepare('SELECT * FROM pg_universities WHERE id=?');
    const getProgStmt = db.prepare('SELECT * FROM pg_programs WHERE id=?');
    const caseDupStmt = db.prepare('SELECT * FROM pg_cases WHERE program_id=? AND track=? AND outcome=? AND cycle_year=?');

    return {
      upsert({
        universities = [],
        programs = [],
        baoyanBatches = [],
        kaoyanAdmissions = [],
        cases = [],
        labSignals = [],
        specialTracks = [],
      }) {
        return transaction(db, () => {
          for (const rec of universities) {
            assertPostgradShape('PgUniversity', rec);
            saveUniversity(rec);
          }
          for (const rec of programs) {
            assertPostgradShape('PgProgram', rec);
            const uni = decode(getUniStmt.get(rec.universityId));
            if (!uni) throw new Error('Unknown university ' + rec.universityId);
            assertOfficialPostgradUrl(rec.officialCollegeUrl, 'PgProgram/officialCollegeUrl', uni);
            saveProgram(rec);
          }
          for (const rec of baoyanBatches) {
            assertPostgradShape('PgBaoyanBatch', rec);
            const prog = decode(getProgStmt.get(rec.programId));
            if (!prog) throw new Error('Unknown program ' + rec.programId);
            const uni = decode(getUniStmt.get(prog.universityId));
            assertOfficialPostgradUrl(rec.officialNoticeUrl, 'PgBaoyanBatch/officialNoticeUrl', uni);
            saveBaoyanBatch(rec);
          }
          for (const rec of kaoyanAdmissions) {
            assertPostgradShape('PgKaoyanAdmission', rec);
            assertLogicalAdmissionStats(rec);
            const prog = decode(getProgStmt.get(rec.programId));
            if (!prog) throw new Error('Unknown program ' + rec.programId);
            const uni = decode(getUniStmt.get(prog.universityId));
            assertOfficialPostgradUrl(rec.officialSourceUrl, 'PgKaoyanAdmission/officialSourceUrl', uni);
            saveKaoyanAdmission(rec);
          }
          for (const rec of cases) {
            assertPostgradShape('PgCase', rec);
            if (!getProgStmt.get(rec.programId)) throw new Error('Unknown program ' + rec.programId);
            const duplicate = caseDupStmt.all(rec.programId, rec.track, rec.outcome, rec.cycleYear)
              .find(row => row.id !== rec.id && row.simhash64 === rec.simhash64);
            if (!duplicate) saveCase(rec);
          }
          for (const rec of labSignals) {
            assertPostgradShape('PgLabSignal', rec);
            const prog = decode(getProgStmt.get(rec.programId));
            if (!prog) throw new Error('Unknown program ' + rec.programId);
            const uni = decode(getUniStmt.get(prog.universityId));
            assertOfficialPostgradUrl(rec.officialFacultyUrl, 'PgLabSignal/officialFacultyUrl', uni);
            saveLabSignal(rec);
          }
          for (const rec of specialTracks) {
            assertPostgradShape('PgSpecialTrack', rec);
            assertOfficialPostgradUrl(rec.officialPolicyUrl, 'PgSpecialTrack/officialPolicyUrl');
            saveSpecialTrack(rec);
          }
        });
      },

      getUniversity(id) { return decode(getUniStmt.get(id)); },
      getProgram(id) { return decode(getProgStmt.get(id)); },

      readCatalog() {
        db.exec('BEGIN');
        try {
          const out = {
            universities: db.prepare('SELECT * FROM pg_universities ORDER BY id').all().map(decode),
            programs: db.prepare('SELECT * FROM pg_programs ORDER BY id').all().map(decode),
            baoyanBatches: db.prepare('SELECT * FROM pg_baoyan_batches ORDER BY id').all().map(decode),
            kaoyanAdmissions: db.prepare('SELECT * FROM pg_kaoyan_admissions ORDER BY exam_year DESC, id').all().map(decode),
            cases: db.prepare('SELECT * FROM pg_cases ORDER BY cycle_year DESC, id').all().map(decode),
            labSignals: db.prepare('SELECT * FROM pg_lab_signals ORDER BY id').all().map(decode),
            specialTracks: db.prepare('SELECT * FROM pg_special_tracks ORDER BY id').all().map(decode),
          };
          db.exec('COMMIT');
          return out;
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      },

      listUniversities({ hasTuimianQual = null, tier = null, limit = 1000 } = {}) {
        const flag = hasTuimianQual === null ? null : (hasTuimianQual ? 1 : 0);
        return db.prepare(`SELECT * FROM pg_universities
          WHERE (? IS NULL OR has_tuimian_qual=?) AND (? IS NULL OR tier=?)
          ORDER BY id LIMIT ?`).all(flag, flag, tier, tier, limit).map(decode);
      },

      listPrograms({ majorFamily = null, degreeType = null, universityId = null, dormPolicy = null, limit = 2000 } = {}) {
        if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new RangeError('Invalid result limit');
        return db.prepare(`SELECT * FROM pg_programs
          WHERE (? IS NULL OR major_family=?)
            AND (? IS NULL OR degree_type=?)
            AND (? IS NULL OR university_id=?)
            AND (? IS NULL OR dorm_policy=?)
          ORDER BY id LIMIT ?`).all(
          majorFamily, majorFamily,
          degreeType, degreeType,
          universityId, universityId,
          dormPolicy, dormPolicy,
          limit
        ).map(decode);
      },

      listBaoyanBatches({ programId = null, stage = null, seasonMode = null, limit = 2000 } = {}) {
        return db.prepare(`SELECT * FROM pg_baoyan_batches
          WHERE (? IS NULL OR program_id=?)
            AND (? IS NULL OR stage=?)
            AND (? IS NULL OR season_mode=?)
          ORDER BY COALESCE(deadline_date, '9999-12-31'), id LIMIT ?`).all(
          programId, programId, stage, stage, seasonMode, seasonMode, limit
        ).map(decode);
      },

      listKaoyanAdmissions({ programId = null, examYear = null, minNetQuota = null, limit = 2000 } = {}) {
        return db.prepare(`SELECT * FROM pg_kaoyan_admissions
          WHERE (? IS NULL OR program_id=?)
            AND (? IS NULL OR exam_year=?)
            AND (? IS NULL OR net_unified_quota >= ?)
          ORDER BY exam_year DESC, id LIMIT ?`).all(
          programId, programId, examYear, examYear, minNetQuota, minNetQuota, limit
        ).map(decode);
      },

      listCases({ programId = null, track = null, outcome = null, applicantGroupId = null, limit = 500 } = {}) {
        return db.prepare(`SELECT * FROM pg_cases
          WHERE (? IS NULL OR program_id=?)
            AND (? IS NULL OR track=?)
            AND (? IS NULL OR outcome=?)
            AND (? IS NULL OR applicant_group_id=?)
          ORDER BY cycle_year DESC, id LIMIT ?`).all(
          programId, programId, track, track, outcome, outcome, applicantGroupId, applicantGroupId, limit
        ).map(decode);
      },

      listLabSignals({ programId = null, limit = 500 } = {}) {
        return db.prepare(`SELECT * FROM pg_lab_signals
          WHERE (? IS NULL OR program_id=?)
          ORDER BY recent_3y_works_cnt DESC, id LIMIT ?`).all(programId, programId, limit).map(decode);
      },

      listSpecialTracks() {
        return db.prepare('SELECT * FROM pg_special_tracks ORDER BY id').all().map(decode);
      },

      recordCrawlRun({
        runId,
        startedAt,
        finishedAt = null,
        status,
        noticesScanned = 0,
        publicityDistilled = 0,
        casesUpserted = 0,
        piiOrScamsBlocked = 0,
        summary = null,
      }) {
        if (summary) assertZeroPii(summary, 'pg_crawl_runs/summary');
        db.prepare(`INSERT INTO pg_crawl_runs (
            run_id, started_at, finished_at, status, notices_scanned,
            publicity_distilled, cases_upserted, pii_or_scams_blocked, summary_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(run_id) DO UPDATE SET
            finished_at=excluded.finished_at,
            status=excluded.status,
            notices_scanned=excluded.notices_scanned,
            publicity_distilled=excluded.publicity_distilled,
            cases_upserted=excluded.cases_upserted,
            pii_or_scams_blocked=excluded.pii_or_scams_blocked,
            summary_json=excluded.summary_json`)
          .run(
            runId, startedAt, finishedAt, status, noticesScanned,
            publicityDistilled, casesUpserted, piiOrScamsBlocked,
            summary ? JSON.stringify(summary) : null
          );
      },

      listCrawlRuns(limit = 10) {
        return db.prepare('SELECT * FROM pg_crawl_runs ORDER BY started_at DESC LIMIT ?').all(limit).map(decode);
      },

      close() { db.close(); },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
