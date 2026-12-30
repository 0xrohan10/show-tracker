<script lang="ts">
  import GameBroadcast from './GameBroadcast.svelte';
  import TeamLogo from './TeamLogo.svelte';
  import RefreshNotice from '$lib/RefreshNotice.svelte';
  import RefreshButton from '$lib/RefreshButton.svelte';
  import { enhance } from '$app/forms';
  import { monday, formatDate, shift } from '$lib/calendar';
  import { ChevronLeft, ChevronRight } from 'lucide-svelte';
  import type { ActionData, PageData } from './$types';

  export let data: PageData;
  export let form: ActionData;

  type Game = PageData['gameGroups'][number]['games'][number];

  const range = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  $: thisWeek = monday(data.today);
  let showScores = false;

  function locationLabel(game: Game): string {
    return game.is_home ? 'home' : 'away';
  }

  function matchupLabel(game: Game): string {
    return game.is_home ? `vs ${game.away_team}` : `@ ${game.home_team}`;
  }

  function jaysStarter(game: Game): string | null {
    if (game.team_slug !== 'blue-jays') return null;
    return game.is_home ? game.home_starting_pitcher : game.away_starting_pitcher;
  }

  function attendanceKey(game: Game): string {
    return `${game.team_id}:${game.external_id}`;
  }

  function attendanceLabel(game: Game): string | null {
    if (game.attending === 1) return 'attending';
    return null;
  }

  let settingAttendance: string | null = null;
</script>

<svelte:head>
  <title>Sports · Tracker</title>
</svelte:head>

<div class="page-head">
  <h2>Sports</h2>
  <RefreshButton label="Refresh sports" disabled={data.teams.length === 0} />
</div>

{#if form?.error}
  <p class="error-msg">{form.error}</p>
{/if}

{#if form?.refreshed}
  <RefreshNotice class="refresh-notice" results={form.refreshed} item="team" />
{/if}

{#if data.bootstrapResults.some(r => !r.ok)}
  <p class="error-msg">Some schedules could not be updated.</p>
{/if}

<section class="team-grid">
  {#each data.teamCards as team (team.slug)}
    <div class="team-card">
      <div class="team-card-top">
        <TeamLogo slug={team.slug} name={team.short_name} logo={team.logo} color={team.primary_color} />
        <div class="team-card-info">
          <div class="listing-title">{team.name}</div>
          <div class="team-meta">{team.league}</div>
        </div>
        <div class="team-actions">
          {#if team.id}
            <RefreshButton label="Refresh {team.name}" target={{ team: team.id }} />
          {/if}
        </div>
      </div>

      {#if team.next_game}
        <div class="next-game">
          <div class="muted">Next game · {locationLabel(team.next_game)}</div>
          <div class="game-line">{matchupLabel(team.next_game)}</div>
          <div class="team-meta">
            {formatDate(team.next_game.game_date, data.today)}
            <GameBroadcast startsAt={team.next_game.starts_at} channel={team.next_game.tv_channel} />
          </div>
          {#if jaysStarter(team.next_game)}
            <div class="starter-line">Jays starter: {jaysStarter(team.next_game)}</div>
          {/if}
          {#if attendanceLabel(team.next_game)}
            <div class="attendance-note">
              {attendanceLabel(team.next_game)}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {/each}
</section>

<section class="games-section">
  <div class="toolbar">
    <nav class="choices" aria-label="Game schedule" data-sveltekit-noscroll>
      <a href="/sports" aria-current={!data.week ? 'page' : undefined}>Upcoming</a>
      <a href="?week={thisWeek}" aria-current={data.week === thisWeek ? 'page' : undefined}>This week</a>
      <a href="?week={shift(thisWeek, -7)}" aria-current={data.week === shift(thisWeek, -7) ? 'page' : undefined}>Last week</a>
    </nav>
    <label><input type="checkbox" bind:checked={showScores} /> Show scores</label>
  </div>
  {#if data.week}
    <nav class="toolbar choices" aria-label="Browse weeks" data-sveltekit-noscroll>
      <a href="?week={shift(data.week, -7)}" aria-label="Previous week"><ChevronLeft size={16} /></a>
      <strong>{range.formatRange(new Date(data.week), new Date(shift(data.week, 6)))}</strong>
      <a href="?week={shift(data.week, 7)}" aria-label="Next week"><ChevronRight size={16} /></a>
    </nav>
  {/if}
  {#if data.gameGroups.length > 0}
    {#each data.gameGroups as group}
      <section class="date-group">
        <h3 class="date-label">{formatDate(group.date, data.today)}</h3>
        <div class="game-card">
          {#each group.games as game}
            <div class="listing">
              <TeamLogo compact slug={game.team_slug} name={game.team_name} logo={game.team_logo} color={game.team_primary_color} />
              <div class="game-info">
                <div class="game-header">
                  <span class="listing-title">{game.team_name}</span>
                  <span class="muted">{game.league} · {locationLabel(game)}</span>
                </div>
                <div class="listing-meta">
                  {matchupLabel(game)}
                  <GameBroadcast startsAt={game.starts_at} channel={game.tv_channel} />
                  {#if game.status && game.status !== 'Scheduled' && (showScores || /postponed|cancelled|delayed/i.test(game.status))}<span class="episode-note">{game.status}</span>{/if}
                </div>
                {#if showScores && game.away_score !== null && game.home_score !== null}
                  <div class="game-detail">{game.away_team} {game.away_score} · {game.home_team} {game.home_score}</div>
                {:else if game.venue}
                  <div class="game-detail">{game.venue}</div>
                {/if}
                {#if jaysStarter(game)}
                  <div class="starter-line">Jays starter: {jaysStarter(game)}</div>
                {/if}
                <div class="attendance-actions">
                  <form method="POST" action="?/setAttendance" use:enhance={() => {
                    settingAttendance = attendanceKey(game);
                    return async ({ update }) => { await update(); settingAttendance = null; };
                  }}>
                    <input type="hidden" name="team_id" value={game.team_id} />
                    <input type="hidden" name="external_id" value={game.external_id} />
                    <input type="hidden" name="attending" value={game.attending === 1 ? '0' : '1'} />
                    <button class="attendance-btn attend" aria-pressed={game.attending === 1} class:active={game.attending === 1} disabled={settingAttendance === attendanceKey(game)}>
                      {#if game.attending === 1}<span aria-hidden="true">✓ </span>{/if}{game.game_date < data.today ? 'attended' : 'attending'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/each}
  {:else}
    <div class="empty compact"><p>{data.week ? 'No games for this week.' : 'No upcoming games.'}</p></div>
  {/if}
</section>

<style>
  .error-msg { color: var(--accent); font-size: 13px; margin: -8px 0 16px; }
  .page-head ~ :global(.refresh-notice) { margin: -8px 0 16px; }

  .team-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .team-card { padding: 10px 0; border-block: 1px solid var(--border); }
  .team-card:has(:global([aria-busy="true"])) {
    opacity: 0.4;
  }
  .team-card-top {
    display: grid;
    grid-template-columns: 44px 1fr auto;
    gap: 10px;
    align-items: center;
  }
  .team-card-info { min-width: 0; }
  .team-meta { color: var(--muted); font-size: 12px; margin-top: 2px; }
  .next-game {
    min-height: 48px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    font-size: 13px;
  }
  .game-line { margin-top: 3px; color: var(--text); font-weight: 500; }
  .starter-line {
    color: var(--text);
    font-size: 12px;
    line-height: 1.5;
    margin-top: 4px;
  }
  .attendance-note { margin-top: 6px; font-weight: 600; }
  .games-section { margin-top: 12px; }
  .toolbar { margin-bottom: 8px; }
  @media (min-width: 640px) {
    .game-info { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; }
    .game-info > div { grid-column: 1; }
    .game-info .attendance-actions { grid-column: 2; grid-row: 1 / span 2; align-self: center; margin: 0; }
  }
  label { cursor: pointer; color: var(--secondary); font-size: 13px; }
  input { accent-color: var(--accent); }
  .game-info { min-width: 0; }
  .game-header { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  .game-detail { color: var(--muted); font-size: 12px; line-height: 1.5; margin-top: 4px; }

  .attendance-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 9px;
  }
  .attendance-btn {
    appearance: none;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    padding: 5px 8px;
    transition: border-color 140ms var(--ease), background 140ms var(--ease), color 140ms var(--ease), opacity 140ms var(--ease);
  }
  .attendance-btn:hover:not(:disabled) {
    border-color: var(--border-active);
    color: var(--text);
  }
  .attendance-btn:disabled {
    cursor: default;
    opacity: 0.55;
  }
  .attendance-btn.attend.active {
    background: var(--panel);
    border-color: var(--border-active);
    color: var(--text);
  }
  @media (max-width: 640px) {
    .team-grid { grid-template-columns: 1fr; gap: 0; }
    .team-card + .team-card { border-top: none; }
  }
</style>
