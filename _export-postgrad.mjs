import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { updateEmploymentData } from './_employment-data.mjs';
import { openPostgradDb } from './_postgrad-db.mjs';
import { buildPostgradSnapshot } from './_postgrad-snapshot.mjs';

const file = fileURLToPath(new URL('./_research/postgrad.db', import.meta.url));
if (!existsSync(file)) throw new Error('Missing _research/postgrad.db');
const db = openPostgradDb(file);
try {
  const snapshot = buildPostgradSnapshot(db);
  if (!snapshot.programs.length) throw new Error('No postgrad programs to publish');
  updateEmploymentData(data => {
    if (JSON.stringify(data.postgrad) === JSON.stringify(snapshot)) return null;
    data.postgrad = snapshot;
    return snapshot.programs.length;
  }, undefined, data => JSON.stringify(data, null, 2) + '\n');
  console.log(
    'Postgrad snapshot ready:',
    snapshot.universities.length, 'universities,',
    snapshot.programs.length, 'programs,',
    snapshot.baoyanBatches.length, 'baoyan batches,',
    snapshot.kaoyanAdmissions.length, 'kaoyan admissions,',
    snapshot.cases.length, 'cases'
  );
} finally {
  db.close();
}
