import { fileURLToPath, pathToFileURL } from 'node:url';
import { openPostgradDb } from './_postgrad-db.mjs';
import { buildBaselinePostgradCatalog } from './_postgrad-seed-baseline.mjs';
import { assertPostgradSnapshot, buildPostgradSnapshot } from './_postgrad-snapshot.mjs';
import { watchCollegeFeeds } from './_postgrad-college-watcher.mjs';
import { syncVerifiedOpenRepos } from './_postgrad-open-repos.mjs';

const defaultDbPath = fileURLToPath(new URL('./_research/postgrad.db', import.meta.url));

export async function runPostgradCrawl({
  dbPath = defaultDbPath,
  seedOnly = true,
  dryRun = false,
  liveFetch = false,
  verifiedDate = '2026-11-30',
} = {}) {
  const startedAt = new Date().toISOString();
  const runId = 'pg_run_' + Date.now().toString(36);
  const db = openPostgradDb(dbPath);
  try {
    const baseline = buildBaselinePostgradCatalog(verifiedDate);
    if (!dryRun) {
      db.upsert(baseline);
    }

    let noticesScanned = 0;
    let liveRepoCount = 0;
    if (liveFetch && !seedOnly) {
      const watchOut = await watchCollegeFeeds({ limit: 8, dryRun });
      noticesScanned = watchOut.totalNotices;
      const repoOut = await syncVerifiedOpenRepos({ dryRun });
      liveRepoCount = repoOut.reduce((s, r) => s + (r.ddlCount || 0), 0);
    }

    const catalog = dryRun ? baseline : db.readCatalog();
    const snapshot = dryRun ? null : buildPostgradSnapshot(db);
    if (snapshot) assertPostgradSnapshot(snapshot);

    const snapshotBytes = snapshot
      ? Buffer.byteLength(JSON.stringify(snapshot).replaceAll('<', '\\u003c'), 'utf8')
      : 0;

    if (!dryRun) {
      db.recordCrawlRun({
        runId,
        startedAt,
        finishedAt: new Date().toISOString(),
        status: 'completed',
        noticesScanned,
        publicityDistilled: catalog.kaoyanAdmissions.length,
        casesUpserted: catalog.cases.length,
        piiOrScamsBlocked: 0,
        summary: {
          universities: catalog.universities.length,
          programs: catalog.programs.length,
          baoyanBatches: catalog.baoyanBatches.length,
          kaoyanAdmissions: catalog.kaoyanAdmissions.length,
          cases: catalog.cases.length,
          labSignals: catalog.labSignals.length,
          liveRepoCount,
          snapshotBytes,
        },
      });
    }

    return {
      ok: true,
      runId,
      dryRun,
      universities: catalog.universities.length,
      programs: catalog.programs.length,
      baoyanBatches: catalog.baoyanBatches.length,
      kaoyanAdmissions: catalog.kaoyanAdmissions.length,
      cases: catalog.cases.length,
      labSignals: catalog.labSignals.length,
      specialTracks: catalog.specialTracks.length,
      snapshotPrograms: snapshot?.programs?.length || 0,
      snapshotCases: snapshot?.cases?.length || 0,
      snapshotBytes,
    };
  } finally {
    db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = new Set(process.argv.slice(2));
  const res = await runPostgradCrawl({
    seedOnly: !args.has('--live'),
    liveFetch: args.has('--live'),
    dryRun: args.has('--dry-run'),
  });
  console.log(JSON.stringify(res, null, 2));
}
