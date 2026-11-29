// Checks the change log Dev Tools shows (apps/api/src/changeLog/entries.json): every entry has the founder's fields in the shape
// changeEntryProblem in packages/shared/src/changeLog.ts says, and no id is used twice. Prints one line per problem and nothing when
// it is clean, as scan.sh expects. Run: node --experimental-strip-types --no-warnings scripts/changelog/check.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { changeLogProblems } from '../../packages/shared/src/changeLog.ts';

const file = fileURLToPath(new URL('../../apps/api/src/changeLog/entries.json', import.meta.url));
let list;
try {
  list = JSON.parse(readFileSync(file, 'utf8'));
} catch (e) {
  console.log(`apps/api/src/changeLog/entries.json does not parse: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
const problems = changeLogProblems(list);
for (const p of problems) console.log(`change log: ${p}`);
process.exit(problems.length ? 1 : 0);
