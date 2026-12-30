import { afterEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test';

mock.module('$env/dynamic/private', () => ({ env: { DB_PATH: ':memory:' } }));
const { db, stmt } = await import('../../lib/server/db');
const { refreshTeam } = await import('../../lib/server/sports');

if (db.filename !== ':memory:') throw new Error('Sports tests require an in-memory database');

afterEach(() => {
  mock.restore();
  setSystemTime();
  db.exec('DELETE FROM teams');
});

function addJays() {
  return stmt.insertTeam.get('blue-jays', 'baseball', 'MLB', '141', 'Toronto Blue Jays', 'Jays', null, null)!.id;
}

test('refresh retains previous seasons, starters and attendance across a Monday–Sunday week', async () => {
  setSystemTime(new Date('2026-01-10T17:00:00Z'));
  const team = addJays();
  for (const date of ['2025-12-28', '2025-12-29', '2026-01-04', '2026-01-05']) {
    stmt.upsertGame.run(team, date.replaceAll('-', ''), date, null, 'Final', 'Toronto Blue Jays', 'Boston', 1, 0, 'Starter', null, null, null);
  }
  stmt.setGameAttendance.run(team, '20251229', 1);
  spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ dates: [{ date: '2026-01-04', games: [{
    gamePk: 20260104, status: { detailedState: 'Final' }, teams: {
      home: { team: { name: 'Toronto Blue Jays' }, score: 3 }, away: { team: { name: 'Boston' }, score: 0 }
    }
  }] }] }));
  await refreshTeam(team);
  const games = stmt.gamesBetween.all('2025-12-29', '2026-01-04');
  expect(games.map(game => game.game_date)).toEqual(['2025-12-29', '2026-01-04']);
  expect(games[0].attending).toBe(1);
  expect(games[1]).toMatchObject({ home_score: 3, away_score: 0, home_starting_pitcher: 'Starter' });
});

test('empty schedule does not clear future games or mark the refresh successful', async () => {
  setSystemTime(new Date('2026-04-10T17:00:00Z'));
  const team = addJays();
  stmt.upsertGame.run(team, '42', '2026-04-11', null, null, 'Toronto Blue Jays', 'Boston', null, null, null, null, null, null);
  spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ dates: [] }));
  await expect(refreshTeam(team)).rejects.toThrow('empty schedule');
  expect(stmt.gamesBetween.all('2026-04-11', '2026-04-11')).toHaveLength(1);
  expect(stmt.getTeamById.get(team)?.last_refreshed_at).toBeNull();
});
