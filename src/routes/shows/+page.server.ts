import { stmt } from '$lib/server/db';
import { refreshShow, trackFromTmdb } from '$lib/server/refresh';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = () => ({ shows: stmt.listShows.all() });

export const actions: Actions = {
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
  },
  untrack: async ({ request }) => {
    const data = await request.formData();
    const showId = Number(data.get('show_id'));
    if (!showId) return fail(400, { error: 'missing id' });
    stmt.deleteShow.run(showId);
    return { untracked: showId };
  },
  refreshOne: async ({ request }) => {
    const data = await request.formData();
    const showId = Number(data.get('show_id'));
    if (!showId) return fail(400, { error: 'missing id' });
    await refreshShow(showId);
    return { refreshedOne: showId };
  }
};
