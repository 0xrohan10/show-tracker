import { afterEach, expect, mock, spyOn, test } from 'bun:test';

mock.module('$env/dynamic/private', () => ({ env: { DB_PATH: ':memory:', TMDB_API_KEY: 'test' } }));
const { db, stmt } = await import('./db');
const { trackFromTmdb, refreshShow } = await import('./refresh');

if (db.filename !== ':memory:') throw new Error('Refresh tests require an in-memory database');

afterEach(() => {
  mock.restore();
  db.exec('DROP TRIGGER IF EXISTS reject_episode; DELETE FROM shows');
});

test('tracking and refreshing replace the schedule atomically', async () => {
  let numbers = [1, 2];
  async function provider(url: RequestInfo | URL) {
    const path = new URL(String(url)).pathname;
    if (path.endsWith('/external_ids') || path.endsWith('/watch/providers')) return Response.json({});
    if (path.endsWith('/tv/42')) return Response.json({ id: 42, name: 'Example', number_of_seasons: 1 });
    if (path.endsWith('/season/1')) {
      return Response.json({ episodes: numbers.map(episode_number => ({ season_number: 1, episode_number })) });
    }
    throw new Error(`Unexpected request: ${path}`);
  }
  const response = Object.assign(provider, { preconnect: fetch.preconnect });
  spyOn(globalThis, 'fetch').mockImplementation(response);

  const show = await trackFromTmdb(42);
  const saved = () => stmt.episodesByShow.all(show.id).map(ep => ep.number);
  expect(saved()).toEqual([1, 2]);
  numbers = [2, 3];
  await refreshShow(show.id);
  expect(saved()).toEqual([2, 3]);

  db.exec(`CREATE TEMP TRIGGER reject_episode BEFORE INSERT ON episodes
    WHEN NEW.number = 5 BEGIN SELECT RAISE(ABORT, 'write failed'); END`);
  numbers = [4, 5];
  await expect(refreshShow(show.id)).rejects.toThrow('write failed');
  expect(saved()).toEqual([2, 3]);
});
