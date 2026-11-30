import { createReadStream, createWriteStream, existsSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';

const ROOT = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_RESEARCH_DIR = join(ROOT, '_research');

export async function ensureGunzippedDb(dbPath, gzPath = `${dbPath}.gz`) {
  if (existsSync(dbPath)) {
    const sz = statSync(dbPath).size;
    if (sz > 4096) return { ready: true, status: 'already_present', dbPath, bytes: sz };
  }
  if (!existsSync(gzPath)) {
    return { ready: false, status: 'missing_archive', dbPath, gzPath };
  }
  const tmpPath = `${dbPath}.decompressing.tmp`;
  try {
    await pipeline(
      createReadStream(gzPath),
      createGunzip(),
      createWriteStream(tmpPath),
    );
    renameSync(tmpPath, dbPath);
    const sz = statSync(dbPath).size;
    return { ready: true, status: 'decompressed', dbPath, bytes: sz };
  } catch (err) {
    try { if (existsSync(tmpPath)) unlinkSync(tmpPath); } catch {}
    throw err;
  }
}

export async function prepareAllWarehouseDbs(researchDir = DEFAULT_RESEARCH_DIR) {
  const results = {};
  for (const name of ['jobs.db', 'calendar.db', 'jd_text.db']) {
    const target = join(researchDir, name);
    results[name] = await ensureGunzippedDb(target, `${target}.gz`);
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const t0 = Date.now();
  const res = await prepareAllWarehouseDbs();
  console.log(JSON.stringify({ ok: true, elapsedMs: Date.now() - t0, databases: res }, null, 2));
}
