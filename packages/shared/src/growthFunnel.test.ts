import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { growthFunnel } from '../../../apps/api/src/growthFunnel';
import { makeD1 } from '../../../scripts/smoke/d1-shim.mjs';
import { FUNNEL_SCAN_MAX } from './changeLog';

// Dev Tools' growth funnel (2026-11-29), run on node:sqlite through the smoke suite's D1 shim: which week an account falls in on India's
// clock, what each step counts, the cap, and (round 3's review) that both reads go through idx_users_created (migration 0191) for the eight
// weeks only, never the whole users table and never the newest 5,000 accounts whatever their age.

const SCHEMA = `
  CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, display_name TEXT NOT NULL, handle TEXT, onboarded_at TEXT, attendee_event TEXT, created_at TEXT NOT NULL);
  CREATE TABLE invite_codes (id TEXT PRIMARY KEY, used_by TEXT);
  CREATE INDEX idx_invite_codes_used_by ON invite_codes (used_by) WHERE used_by IS NOT NULL;
  CREATE TABLE nodes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, completed_at TEXT);
  CREATE INDEX idx_nodes_user_kind ON nodes (user_id, kind);
  CREATE TABLE xp_events (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE INDEX idx_xp_user_source ON xp_events (user_id, source);
  CREATE TABLE contracts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
  CREATE INDEX contracts_user ON contracts (user_id);
  ${readFileSync(new URL('../../../apps/api/migrations/0191_users_created_index.sql', import.meta.url), 'utf8')}
  CREATE TABLE web_vitals (id INTEGER PRIMARY KEY AUTOINCREMENT, route TEXT NOT NULL, device TEXT NOT NULL, conn TEXT NOT NULL DEFAULT '', lcp_ms INTEGER, inp_ms INTEGER, cls_milli INTEGER, ttfb_ms INTEGER, created_at TEXT NOT NULL);
  CREATE INDEX idx_web_vitals_created ON web_vitals (created_at);
  ${readFileSync(new URL('../../../apps/api/migrations/0232_vitals_visits.sql', import.meta.url), 'utf8')}
`;

// Sunday 29 November 2026, 11:30 in India: this week is Monday 23 November to today, and the first of the eight weeks starts on Monday
// 5 October, at 18:30 UTC on the 4th.
const NOW = new Date('2026-11-29T06:00:00.000Z');

function setUp() {
  const d1 = makeD1(':memory:');
  d1.raw.exec(SCHEMA);
  const seen: { sql: string; args: unknown[] }[] = [];
  const db = {
    ...d1,
    prepare(sql: string) {
      const st = d1.prepare(sql);
      return {
        bind: (...args: unknown[]) => {
          seen.push({ sql, args });
          return st.bind(...args);
        },
      };
    },
  };
  const user = d1.raw.prepare('INSERT INTO users (id, email, display_name, onboarded_at, attendee_event, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  return { d1, db: db as unknown as D1Database, seen, user };
}

describe('the growth funnel in Dev Tools', () => {
  it('counts the eight weeks on India’s clock, each step once, and leaves out the deleted and the older', async () => {
    const { d1, db, user } = setUp();
    user.run('before', 'a@x.test', 'Before', null, null, '2026-10-04T18:29:59.999Z');
    user.run('first', null, 'First', null, null, '2026-10-04T18:30:00.000Z');
    user.run('sunday', 'b@x.test', 'Sunday', '2026-11-22T18:10:00.000Z', null, '2026-11-22T18:00:00.000Z');
    user.run('monday', 'c@x.test', 'Monday', '2026-11-22T19:10:00.000Z', 'ev-1', '2026-11-22T19:00:00.000Z');
    user.run('gone', null, 'Deleted member', null, null, '2026-11-24T10:00:00.000Z');
    d1.raw.exec(`INSERT INTO invite_codes VALUES ('i1', 'monday');
      INSERT INTO nodes VALUES ('n1', 'monday', 'task', 'done', '2026-11-23T04:00:00.000Z'), ('n2', 'monday', 'task', 'done', '2026-11-24T04:00:00.000Z');
      INSERT INTO xp_events VALUES ('x1', 'monday', 'checkin', '2026-11-23T03:00:00.000Z'), ('x2', 'monday', 'checkin', '2026-11-25T20:00:00.000Z');
      INSERT INTO contracts VALUES ('k1', 'monday');`);
    const f = await growthFunnel(db, NOW);
    expect(f.weeks).toHaveLength(8);
    expect(f.weeks[0]).toMatchObject({ start: '2026-10-05', end: '2026-10-11' });
    expect(f.weeks[7]).toMatchObject({ start: '2026-11-23', end: '2026-11-29' });
    expect(f.weeks.map((w) => w.counts.made)).toEqual([1, 0, 0, 0, 0, 0, 1, 1]);
    // Monday 00:30 in India is this week, though it is still Sunday in UTC; and 01:30 on the 26th in India is a third day of its own.
    expect(f.weeks[7]!.counts).toEqual({ made: 1, email: 1, setup: 1, event: 1, invite: 1, task: 1, threeDays: 1, session: 1 });
    expect(f.totals).toMatchObject({ made: 3, email: 2, setup: 2, threeDays: 1 });
    expect(f.capped).toBe(false);
  });

  it('reads the users only through idx_users_created, from the first week’s Monday on', async () => {
    const { d1, db, seen, user } = setUp();
    user.run('one', null, 'One', null, null, '2026-11-24T10:00:00.000Z');
    await growthFunnel(db, NOW);
    const plans = seen.map(({ sql, args }) => {
      const named = Object.fromEntries(args.map((v, i) => [`p${i + 1}`, v as string]));
      const used = sql.replace(/\?(\d+)/g, '@p$1');
      const keep = Object.fromEntries(Object.entries(named).filter(([k]) => used.includes(`@${k}`)));
      return (d1.raw.prepare(`EXPLAIN QUERY PLAN ${used}`).all(keep) as { detail: string }[]).map((r) => r.detail).join(' | ');
    });
    // Two reads of the accounts, and (round 12, to-do r3-21) three of the page speed notes for the visits, each through its own index.
    const users = plans.filter((p) => /\busers\b/.test(p));
    const notes = plans.filter((p) => /\bweb_vitals\b/.test(p));
    expect(users).toHaveLength(2);
    expect(notes).toHaveLength(3);
    for (const p of users) {
      expect(p).toMatch(/SEARCH users USING (COVERING )?INDEX idx_users_created \(created_at>\?\)/);
      expect(p).not.toMatch(/SCAN users\b/);
    }
    for (const p of notes) {
      expect(p).toMatch(/SEARCH web_vitals USING (COVERING )?INDEX idx_web_vitals_created \(created_at>\?\)/);
      expect(p).not.toMatch(/SCAN web_vitals\b/);
    }
    // Every read starts from the first week's Monday, 18:30 UTC the day before in India.
    expect(seen.every(({ args }) => args.includes('2026-10-04T18:30:00.000Z'))).toBe(true);
  });

  // Visits (2026-12-01, round 12, to-do r3-21; migration 0232): the first views a week from the page speed note, and the other sites they came from.
  it('counts the first views a week and the five sites that sent the most, never a note that is no first view', async () => {
    const { d1, db } = setUp();
    const note = d1.raw.prepare("INSERT INTO web_vitals (route, device, lcp_ms, first, ref_host, created_at) VALUES ('/', 'phone', 900, ?, ?, ?)");
    note.run(1, null, '2026-10-04T18:29:59.999Z');
    note.run(1, 'a.example', '2026-10-04T18:30:00.000Z');
    note.run(0, 'b.example', '2026-11-23T10:00:00.000Z');
    for (const [i, host] of ['c.example', 'c.example', 'd.example', 'e.example', 'f.example', 'g.example', null].entries()) note.run(1, host, `2026-11-2${4 + (i % 3)}T10:00:00.000Z`);
    const f = await growthFunnel(db, NOW);
    expect(f.weeks.map((w) => w.visits)).toEqual([1, 0, 0, 0, 0, 0, 0, 7]);
    expect(f.visits.total).toBe(8);
    expect(f.visits.capped).toBe(false);
    expect(f.visits.referrers).toEqual([
      { host: 'c.example', n: 2 },
      { host: 'a.example', n: 1 },
      { host: 'd.example', n: 1 },
      { host: 'e.example', n: 1 },
      { host: 'f.example', n: 1 },
    ]);
  });

  it('counts at most its allowance, newest first, and says so when the window holds more', async () => {
    const { d1, db, user } = setUp();
    user.run('first', null, 'First', null, null, '2026-10-05T10:00:00.000Z');
    d1.raw.exec('BEGIN');
    for (let i = 0; i < FUNNEL_SCAN_MAX; i += 1) user.run(`u${i}`, null, `U${i}`, null, null, `2026-11-24T10:${String(Math.floor(i / 100) % 60).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}.000Z`);
    d1.raw.exec('COMMIT');
    const f = await growthFunnel(db, NOW);
    expect(f.totals.made).toBe(FUNNEL_SCAN_MAX);
    expect(f.weeks[0]!.counts.made).toBe(0);
    expect(f.capped).toBe(true);
  });
});
