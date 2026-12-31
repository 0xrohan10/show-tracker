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

test('Raptors refresh spans New Year, keeps attendance and uses Toronto tipoff dates', async () => {
  setSystemTime(new Date('2026-12-30T17:00:00Z'));
  const team = stmt.insertTeam.get('raptors', 'basketball', 'NBA', '28', 'Toronto Raptors', 'Raptors', null, null)!.id;
  stmt.upsertGame.run(team, 'removed', '2027-01-01', null, null, 'Toronto Raptors', 'Boston', null, null, null, null, null, null);
  stmt.setGameAttendance.run(team, '42', 1);
  const game = {
    id: '42', date: '2027-01-03T00:30Z', competitions: [{
      timeValid: true, status: { type: { description: 'Scheduled' } },
      competitors: [
        { homeAway: 'away', team: { id: '28', displayName: 'Toronto Raptors' } },
        { homeAway: 'home', team: { id: '2', displayName: 'Boston Celtics' } }
      ],
      broadcasts: [{ region: 'us', media: { shortName: 'ESPN' } }]
    }]
  };
  spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ events: [game] }))
    .mockResolvedValueOnce(Response.json({ events: [game, { ...game, id: '43', competitions: [] }] }));
  await refreshTeam(team);
  const saved = () => stmt.gamesBetween.all('2026-12-30', '2027-01-03');
  expect(saved()).toMatchObject([{
    game_date: '2027-01-02', starts_at: '2027-01-03T00:30:00.000Z', attending: 1,
    home_team: 'Boston Celtics', is_home: 0, home_score: null, tv_channel: null
  }]);
  const before = saved();
  await expect(refreshTeam(team)).rejects.toThrow('Invalid Raptors game');
  expect(saved()).toEqual(before);
});
