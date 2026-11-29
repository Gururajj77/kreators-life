import { describe, expect, it } from 'vitest';
import { accountStage, birthDateProblem, CLOSED_KEEP_DAYS, deviceDayOr, INACTIVE_CLOSE_DAYS, INACTIVE_WARN_DAYS, MIN_AGE, SESSION_IDLE_DAYS, sessionIdleEnded, signedOutReasonOf } from './index';

const plus = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

describe('sessions end after 90 days unused, only with an email (2026-11-29)', () => {
  it('holds the founder numbers', () => {
    expect(SESSION_IDLE_DAYS).toBe(90);
    expect(INACTIVE_WARN_DAYS).toBe(335);
    expect(INACTIVE_CLOSE_DAYS).toBe(365);
    expect(CLOSED_KEEP_DAYS).toBe(30);
    expect(INACTIVE_CLOSE_DAYS - INACTIVE_WARN_DAYS).toBe(CLOSED_KEEP_DAYS);
  });
  it('ends an email account past 90 days, never a device-only one', () => {
    const seen = '2026-01-01';
    expect(sessionIdleEnded(true, seen, '2025-01-01T00:00:00Z', plus(seen, 90))).toBe(false);
    expect(sessionIdleEnded(true, seen, '2025-01-01T00:00:00Z', plus(seen, 91))).toBe(true);
    expect(sessionIdleEnded(false, seen, '2025-01-01T00:00:00Z', plus(seen, 5000))).toBe(false);
  });
  it('counts a session never seen from the day it was made', () => {
    expect(sessionIdleEnded(true, null, '2026-01-01T09:00:00.000Z', '2026-03-01')).toBe(false);
    expect(sessionIdleEnded(true, null, '2026-01-01T09:00:00.000Z', '2026-04-02')).toBe(true);
  });
  it('reads only the reasons it knows, by own key', () => {
    expect(signedOutReasonOf('devices')).toBe('devices');
    expect(signedOutReasonOf('expired')).toBe('expired');
    expect(signedOutReasonOf('closed')).toBe('closed');
    expect(signedOutReasonOf('everywhere')).toBe('everywhere');
    expect(signedOutReasonOf('constructor')).toBeNull();
    expect(signedOutReasonOf(['devices'])).toBeNull();
    expect(signedOutReasonOf(null)).toBeNull();
  });
});

describe('an account nobody uses for a year (2026-11-29)', () => {
  const last = '2026-01-01';
  const base = { lastActiveOn: last, warnedAt: null, closedAt: null, exempt: false };
  it('warns at eleven months, once', () => {
    expect(accountStage(base, plus(last, INACTIVE_WARN_DAYS - 1))).toBe('open');
    expect(accountStage(base, plus(last, INACTIVE_WARN_DAYS))).toBe('warn');
    expect(accountStage({ ...base, warnedAt: `${plus(last, INACTIVE_WARN_DAYS)}T10:00:00Z` }, plus(last, INACTIVE_WARN_DAYS + 3))).toBe('open');
  });
  it('closes at a year only once the warning is a month old', () => {
    const warnedLate = `${plus(last, INACTIVE_CLOSE_DAYS - 5)}T10:00:00Z`;
    expect(accountStage({ ...base, warnedAt: warnedLate }, plus(last, INACTIVE_CLOSE_DAYS))).toBe('open');
    expect(accountStage({ ...base, warnedAt: warnedLate }, plus(last, INACTIVE_CLOSE_DAYS + 25))).toBe('close');
    expect(accountStage({ ...base, warnedAt: `${plus(last, INACTIVE_WARN_DAYS)}T10:00:00Z` }, plus(last, INACTIVE_CLOSE_DAYS))).toBe('close');
  });
  it('keeps a closed account a month, then deletes it', () => {
    const closedAt = '2027-01-01T00:00:00.000Z';
    expect(accountStage({ ...base, closedAt }, '2027-01-30')).toBe('closed');
    expect(accountStage({ ...base, closedAt }, '2027-01-31')).toBe('delete');
  });
  it('never touches staff or a running paid plan, nor an account with no day of use', () => {
    expect(accountStage({ ...base, exempt: true }, plus(last, 2000))).toBe('open');
    expect(accountStage({ ...base, lastActiveOn: null }, plus(last, 2000))).toBe('open');
  });
});

describe('age is counted on the person own day (2026-11-29)', () => {
  it('takes the device day only within one day of the server', () => {
    expect(deviceDayOr('2026-11-30', '2026-11-29')).toBe('2026-11-30');
    expect(deviceDayOr('2026-11-28', '2026-11-29')).toBe('2026-11-28');
    expect(deviceDayOr('2026-12-01', '2026-11-29')).toBe('2026-11-29');
    expect(deviceDayOr('2026-02-30', '2026-03-01')).toBe('2026-03-01');
    expect(deviceDayOr(['2026-11-30'], '2026-11-29')).toBe('2026-11-29');
    expect(deviceDayOr(undefined, '2026-11-29')).toBe('2026-11-29');
  });
  it('lets someone whose birthday is today on their own clock in', () => {
    // 00:30 in India on their eighteenth birthday is still yesterday in UTC.
    const birth = `${2026 - MIN_AGE}-11-30`;
    expect(birthDateProblem(birth, '2026-11-29')).not.toBeNull();
    expect(birthDateProblem(birth, deviceDayOr('2026-11-30', '2026-11-29'))).toBeNull();
  });
});
