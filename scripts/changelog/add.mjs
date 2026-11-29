// Adds entries to the change log Dev Tools shows (apps/api/src/changeLog/entries.json), after checking each one's shape with
// changeEntryProblem (packages/shared/src/changeLog.ts) and that no id is used twice. Nothing is written when any entry is refused.
//
//   node --experimental-strip-types --no-warnings scripts/changelog/add.mjs <file.json> [more.json ...]
//       Each file is a JSON array of entries (or one entry). An entry with no id gets one from its own date, the file's name without
//       "-log.json" and its place in the file ("2026-11-29-changelog-3" for the third), so running the same file again finds the same
//       entries: such an entry must carry its date, and a log already added is only ever added to at its end. An entry with an id and no
//       date takes today's, in India's time (DEFAULT_ZONE). An entry already in the log exactly as given is left alone, so the same files
//       run twice change nothing, and a file named twice is read once.
//   ... add.mjs --update <file.json>
//       Entries whose id is already in the log are merged into it (only the fields given change, then the whole entry is checked again);
//       new ids are added. Use it to flip a status, for example needs-approval to done with its validation and outcome. A status that
//       changes takes today's date unless the entry gives one, so the log files it under the day it was built.
//   ... add.mjs --ran "<what ran>" <file.json>
//       For entries marked done whose outcome is still "not run": the checks they waited for have now run and passed. Sets the outcome to
//       passed and adds the words to the validation. A done entry whose outcome is "not run" is refused without it (done counts as
//       Completed, "Built and checked"), so run the checks first.
//   ... add.mjs --dry-run <file.json>
//       Checks and says what would change, writes nothing.
// A new entry that is done, or one turned done or given new files, must list only files that exist (a file the change removed is named
// in its words). check.mjs does not ask this of the whole log, since a later change may rightly rename or remove a file an old entry lists.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { changeEntryProblem, changeLogProblems } from '../../packages/shared/src/changeLog.ts';
import { DEFAULT_ZONE } from '../../packages/shared/src/core.ts';

// CHANGELOG_FILE points it at another log (the shared test runs it on a copy in a temporary folder); unset, it is the Worker's own.
const LOG = process.env.CHANGELOG_FILE ? resolve(process.env.CHANGELOG_FILE) : fileURLToPath(new URL('../../apps/api/src/changeLog/entries.json', import.meta.url));
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
const update = args.includes('--update');
const dry = args.includes('--dry-run');
let ran = '';
const named = [];
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--ran') ran = (args[(i += 1)] ?? '').trim();
  else if (a.startsWith('--ran=')) ran = a.slice('--ran='.length).trim();
  else if (!a.startsWith('--')) named.push(a);
}
// The same file named twice (R3/*-log.json and R3/fix-*-log.json overlap) is read once.
const files = [...new Map(named.map((f) => [resolve(f), f])).values()];
if (!files.length || (args.some((a) => a === '--ran' || a.startsWith('--ran=')) && ran.length < 2)) {
  console.error('usage: add.mjs [--update] [--dry-run] [--ran "<what ran>"] <file.json> [more.json ...]');
  process.exit(2);
}

const log = JSON.parse(readFileSync(LOG, 'utf8'));
const before = changeLogProblems(log);
if (before.length) {
  console.error(`The log itself has problems; fix them first:\n${before.join('\n')}`);
  process.exit(1);
}
const byId = new Map(log.map((e, i) => [e.id, i]));
// India first: the day it is in DEFAULT_ZONE (en-CA writes YYYY-MM-DD), never the UTC day, which is yesterday until 05:30 IST.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const problems = [];
let added = 0;
let merged = 0;
let unchanged = 0;

/** The same entry whatever the order of its keys. */
const same = (a, b) => JSON.stringify(Object.entries(a).sort(([x], [y]) => (x < y ? -1 : 1))) === JSON.stringify(Object.entries(b).sort(([x], [y]) => (x < y ? -1 : 1)));
/** --ran: a done entry whose checks waited has them now. */
const withRan = (e) => {
  if (!ran || e.status !== 'done' || e.outcome !== 'not run') return e;
  const v = typeof e.validation === 'string' ? e.validation.trim() : '';
  return { ...e, outcome: 'passed', validation: v ? `${/[.!?]$/.test(v) ? v : `${v}.`} ${ran}` : ran };
};
/** The files a done entry lists that are not in the tree. Read only after changeEntryProblem passed, so a path printed holds no email or key. */
const missingFiles = (e) => (e.status === 'done' && Array.isArray(e.files) ? e.files.filter((f) => typeof f === 'string' && !existsSync(resolve(ROOT, f))) : []);
const missingLine = (e, gone) => `${e.id}: a done entry lists only files that exist, and ${gone.join(', ')} ${gone.length === 1 ? 'is' : 'are'} not there (name a removed file in the change instead)`;

for (const file of files) {
  let incoming;
  try {
    incoming = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${file}: does not parse (${e instanceof Error ? e.message : e})`);
    continue;
  }
  if (!Array.isArray(incoming)) incoming = [incoming];
  // "changelog-log.json" makes ids like 2026-11-29-changelog-1.
  const stem = basename(file).replace(/\.json$/i, '').replace(/-log$/i, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'entry';
  incoming.forEach((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      problems.push(`${file} #${i + 1}: an entry must be an object`);
      return;
    }
    const given = { ...raw };
    if (given.id === undefined) {
      // The id comes from the entry's own date and its place in the file, never from what the log holds now, so a second run of the same
      // file meets the same ids (2026-11-29, the round 3 review: the next free number added every entry again).
      if (typeof given.date !== 'string') {
        problems.push(`${file} #${i + 1}: an entry with no id needs its date, so a second run finds the same entry`);
        return;
      }
      given.id = `${given.date}-${stem}-${i + 1}`;
    }
    if (typeof given.id === 'string' && byId.has(given.id)) {
      const at = byId.get(given.id);
      const old = log[at];
      const next = { ...old, ...given };
      const turned = given.status !== undefined && given.status !== old.status;
      // A flipped status is a new day's work: filed under today unless the entry says when.
      if (turned && raw.date === undefined) next.date = today;
      const after = withRan(next);
      if (same(after, old)) {
        unchanged += 1;
        return;
      }
      if (!update) {
        problems.push(`${file} #${i + 1}: the id "${given.id}" is already in the log with other words (use --update to change it)`);
        return;
      }
      const p = changeEntryProblem(after);
      if (p) {
        problems.push(`${file} #${i + 1}: ${p}`);
        return;
      }
      const gone = turned || raw.files !== undefined ? missingFiles(after) : [];
      if (gone.length) {
        problems.push(`${file} #${i + 1}: ${missingLine(after, gone)}`);
        return;
      }
      log[at] = after;
      merged += 1;
      return;
    }
    if (given.date === undefined) given.date = today;
    const e = withRan(given);
    const p = changeEntryProblem(e);
    if (p) {
      problems.push(`${file} #${i + 1}: ${p}`);
      return;
    }
    const gone = missingFiles(e);
    if (gone.length) {
      problems.push(`${file} #${i + 1}: ${missingLine(e, gone)}`);
      return;
    }
    byId.set(e.id, log.length);
    log.push(e);
    added += 1;
  });
}

if (problems.length) {
  const waiting = problems.some((p) => p.includes('a done entry needs a check that ran'));
  console.error(`Nothing was written. Fix these first:\n${problems.join('\n')}${waiting ? '\nFor a done entry whose checks have not run: run them, then add its file again with --ran "<what ran>".' : ''}`);
  process.exit(1);
}
const whole = changeLogProblems(log);
if (whole.length) {
  console.error(`Nothing was written:\n${whole.join('\n')}`);
  process.exit(1);
}
const kept = unchanged ? `, and ${unchanged} already in the log as given` : '';
if (dry) {
  console.log(`Would add ${added} and change ${merged}${kept}; the log would hold ${log.length} entries.`);
  process.exit(0);
}
if (added || merged) {
  // One entry a line, so a change reads as a line in a diff.
  writeFileSync(LOG, `[\n${log.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
}
console.log(`Added ${added} and changed ${merged}${kept}. The log holds ${log.length} entries.`);
