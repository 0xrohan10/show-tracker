import { stmt } from '$lib/server/db';
import { refreshAllShows } from '$lib/server/refresh';
import { dateKey, isDateKey, monday, shift } from '$lib/calendar';
import { error } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = ({ url }) => {
  const today = dateKey(new Date());
  const selected = url.searchParams.get('day');
  const day = selected ?? today;
  if (!isDateKey(day) || day < '0001-01-01' || day > '9998-12-31') {
    error(400, 'Invalid schedule date');
  }

  const start = monday(day);
  const schedule = stmt.episodesBetween.all(start, selected ? shift(start, 6) : '9999-12-31');
  const byDate = new Map<string, typeof schedule>();
  for (const episode of schedule) {
    if (!episode.airdate) continue;
    const group = byDate.get(episode.airdate) ?? [];
    group.push(episode);
    byDate.set(episode.airdate, group);
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shift(start, i);
    return { date, count: byDate.get(date)?.length ?? 0 };
  });
  const groups = Array.from(byDate, ([date, episodes]) => ({ date, episodes }))
    .filter(({ date }) => selected ? date === selected : date >= today);
  const shows = stmt.listShows.all();

  const seasonMax = stmt.seasonMaxEpisodes.all();
  const finaleMap = new Map<string, typeof seasonMax[number]>();
  for (const row of seasonMax) {
    finaleMap.set(`${row.show_id}-${row.season}`, row);
  }
  const showStatus = new Map(shows.map((s) => [s.id, s.status]));

  for (const ep of schedule) {
    const key = `${ep.show_id}-${ep.season}`;
    const info = finaleMap.get(key);
    if (info && ep.number === info.max_number) {
      const isLastSeason = ep.season === info.max_season;
      const ended = /ended/i.test(showStatus.get(ep.show_id) || '');
      if (!isLastSeason) ep.finale = 'season';
      else if (ended) ep.finale = 'series';
    }
  }

  return { groups, hasShows: shows.length > 0, days, today, day, upcoming: !selected };
};

export const actions: Actions = {
  refresh: async () => {
    const results = await refreshAllShows();
    return { refreshed: results };
  }
};
