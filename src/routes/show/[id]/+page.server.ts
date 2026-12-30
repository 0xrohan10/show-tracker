import { dateKey, isDateKey, released } from '$lib/calendar';
import { stmt, type EpisodeRow } from '$lib/server/db';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
  const show = stmt.getShowById.get(Number(params.id));
  if (!show) throw error(404, 'show not found');

  const episodes = stmt.episodesByShow.all(show.id);

  const seasons = new Map<number, EpisodeRow[]>();
  for (const ep of episodes) {
    const s = ep.season ?? 0;
    if (!seasons.has(s)) seasons.set(s, []);
    seasons.get(s)!.push(ep);
  }

  const now = new Date();
  const dated = episodes
    .filter((ep): ep is EpisodeRow & { airdate: string } => isDateKey(ep.airdate))
    .sort((a, b) => a.airdate.localeCompare(b.airdate) || (a.airtime ?? '').localeCompare(b.airtime ?? ''));
  const latest = dated.findLast(ep => released(ep, now));
  const next = dated.find(ep => !released(ep, now));

  return {
    show,
    today: dateKey(now),
    latest,
    next,
    seasons: Array.from(seasons.entries())
      .sort(([a], [b]) => b - a)
      .map(([num, episodes]) => ({ num, episodes }))
  };
};
