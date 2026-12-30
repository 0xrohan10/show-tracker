import { expect, test } from 'bun:test';
import { dateKey, isDateKey, monday, released, shift } from './calendar';

test('Friday evening in Toronto remains Friday after UTC midnight', () => {
  const now = new Date('2026-07-11T00:05:00Z');
  expect(dateKey(now)).toBe('2026-07-10');
  expect(released({ airdate: '2026-07-10', airtime: '20:05' }, now)).toBe(true);
  expect(released({ airdate: '2026-07-10', airtime: '20:06' }, now)).toBe(false);
  expect(released({ airdate: '2026-07-10', airtime: null }, now)).toBe(true);
});

test('adjacent days and the Monday strip stay aligned across leap day, DST and New Year', () => {
  for (let i = 0; i < 370; i++) {
    const date = new Date(Date.UTC(2023, 11, 31 + i));
    const day = date.toISOString().slice(0, 10);
    const start = monday(day);
    expect(new Date(start).getUTCDay()).toBe(1);
    expect(Date.parse(day) - Date.parse(start)).toBeWithin(0, 7 * 86400000);
    expect(Date.parse(shift(day, 1))).toBe(date.getTime() + 86400000);
    expect(Date.parse(shift(day, -1))).toBe(date.getTime() - 86400000);
  }
});

test('rejects invalid schedule dates instead of rolling them into March', () => {
  expect(isDateKey('2026-02-29')).toBe(false);
  expect(isDateKey('2024-02-29')).toBe(true);
});
