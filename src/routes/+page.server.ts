import { stmt } from '$lib/server/db';
import { refreshAllShows, trackFromTmdb } from '$lib/server/refresh';
import { dateKey, isDateKey, monday, shift } from '$lib/calendar';
import { error, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = ({ url }) => {
  const today = dateKey(new Date());
  const day = url.searchParams.get('day') ?? today;
  if (!isDateKey(day) || day < '0001-01-01' || day > '9998-12-31') {
    error(400, 'Invalid schedule date');
  }

  const start = monday(day);
  const week = stmt.episodesBetween.all(start, shift(start, 6));
  const counts = new Map<string, number>();
  for (const { airdate } of week) {
    if (airdate) counts.set(airdate, (counts.get(airdate) ?? 0) + 1);
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shift(start, i);
    return { date, count: counts.get(date) ?? 0 };
  });

  const episodes = week.filter(ep => ep.airdate === day);
  const shows = stmt.listShows.all();

  const seasonMax = stmt.seasonMaxEpisodes.all();
  const finaleMap = new Map<string, typeof seasonMax[number]>();
  for (const row of seasonMax) {
    finaleMap.set(`${row.show_id}-${row.season}`, row);
  }
  const showStatus = new Map(shows.map((s) => [s.id, s.status]));

  for (const ep of episodes) {
    const key = `${ep.show_id}-${ep.season}`;
    const info = finaleMap.get(key);
    if (info && ep.number === info.max_number) {
      const isLastSeason = ep.season === info.max_season;
      const ended = /ended/i.test(showStatus.get(ep.show_id) || '');
      if (!isLastSeason) ep.finale = 'season';
      else if (ended) ep.finale = 'series';
    }
  }

  const tracked = new Set(shows.filter((s) => s.tmdb_id).map((s) => s.tmdb_id!));

  return { episodes, hasShows: shows.length > 0, tracked, days, today, day };
};

export const actions: Actions = {
  refresh: async () => {
    const results = await refreshAllShows();
    return { refreshed: results };
  },
  track: async ({ request }) => {
    const data = await request.formData();
    const tmdbId = Number(data.get('tmdb_id'));
    if (!tmdbId) return fail(400, { error: 'missing id' });
    try {
      await trackFromTmdb(tmdbId);
    } catch (err) {
      return fail(500, { error: String(err) });
    }
    return { tracked: tmdbId };
  }
};
