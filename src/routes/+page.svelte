<script lang="ts">
  import RefreshNotice from '$lib/RefreshNotice.svelte';
  import RefreshButton from '$lib/RefreshButton.svelte';
  import { formatDate, shift } from '$lib/calendar';
  import { formatAirtime } from '$lib/format';
  import { ChevronLeft, ChevronRight } from 'lucide-svelte';
  import type { PageData, ActionData } from './$types';

  export let data: PageData;
  export let form: ActionData;

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const shortDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  $: selectedDate = new Date(data.day);
  $: label = fullDate.format(selectedDate);
</script>

<svelte:head>
  <title>{data.upcoming ? 'Upcoming' : label} · Tracker</title>
</svelte:head>

<!-- Top bar -->
<div class="page-head">
  <nav class="day-nav" aria-label="Browse weeks" data-sveltekit-noscroll>
    <a class="btn icon" href="?day={shift(data.day, -7)}" aria-label="Previous week"><ChevronLeft size={18} /></a>
    <h2 aria-live="polite">
      <span class="full-date">{label}</span>
      <span class="short-date">{shortDate.format(selectedDate)}</span>
    </h2>
    <a class="btn icon" href="?day={shift(data.day, 7)}" aria-label="Next week"><ChevronRight size={18} /></a>
  </nav>
  <RefreshButton label="Refresh shows" />
</div>

{#if form?.refreshed}
  <RefreshNotice class="refresh-notice" results={form.refreshed} item="show" />
{/if}

<nav class="timeline" aria-label="Week" data-sveltekit-noscroll>
  <div class="days">
    {#each data.days as { date, count }, i}
      <a href="?day={date}" class:today={date === data.today} aria-current={!data.upcoming && date === data.day ? 'date' : undefined}
        aria-label="{weekdays[i]} {date}, {count} episode{count === 1 ? '' : 's'}">
        <span>{weekdays[i]}</span>
        <strong>{Number(date.slice(-2))}</strong>
        <span class="mono" class:available={count > 0}>{count || '–'}</span>
      </a>
    {/each}
  </div>
</nav>

{#each data.groups as { date, episodes }}
  <section class:date-group={data.upcoming}>
    {#if data.upcoming}<h3 class="date-label">{formatDate(date, data.today)}</h3>{/if}
    <div class="card ep-card">
      {#each episodes as ep}
        <div class="ep-row">
          {#if ep.image || ep.show_image}
            <img src={ep.image || ep.show_image} alt="" class="ep-thumb" loading="lazy" />
          {:else}
            <span class="ep-thumb" aria-hidden="true"></span>
          {/if}
          <div class="ep-info">
            <div class="ep-header">
              <a href="/show/{ep.show_id}" class="ep-title">{ep.show_name}</a>
              {#if ep.watching_on_logo}
                <img src={ep.watching_on_logo} alt={ep.watching_on || ''} class="svc-logo" title={ep.watching_on || ''} />
              {:else if ep.watching_on || ep.network}
                <span class="tag">{ep.watching_on || ep.network}</span>
              {/if}
            </div>
            <div class="ep-meta">
              <span class="mono">S{String(ep.season).padStart(2,'0')}E{String(ep.number).padStart(2,'0')}</span>
              {#if ep.name}<span class="sep">·</span> {ep.name}{/if}
              {#if ep.airtime}<span class="sep">·</span> {formatAirtime(ep.airtime, ep.airdate)}{/if}
              {#if ep.finale === 'series'}<span class="episode-note">series finale</span>
              {:else if ep.finale === 'season'}<span class="episode-note">season finale</span>
              {/if}
            </div>
            {#if ep.summary}
              <div class="ep-summary">{ep.summary.length > 200 ? ep.summary.slice(0, 200) + '…' : ep.summary}</div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </section>
{:else}
  <div class="empty">
    {#if !data.hasShows}No tracked shows. <a href="/shows">Go to Shows</a>
    {:else if data.upcoming}No upcoming episodes.
    {:else}No episodes on this day.{/if}
  </div>
{/each}

<style>
  /* Notices */
  .page-head ~ :global(.refresh-notice) { margin: 0 0 12px; }

  /* Shared */
  .days a { display: flex; align-items: center; justify-content: center; border-radius: var(--radius); }
  .days a:hover { background: var(--panel); color: var(--text); }
  .today strong { color: var(--accent); }
  .day-nav { display: flex; align-items: center; margin-right: auto; }
  .day-nav h2 { font-size: 18px; text-align: center; letter-spacing: -.02em; }
  .timeline { margin-bottom: 16px; }
  .short-date { display: none; }
  @media (max-width: 520px) {
    .page-head { gap: 2px; flex-wrap: nowrap; }
    .day-nav h2 { font-size: 16px; }
    .day-nav a { flex-shrink: 0; }
    .full-date { display: none; }
    .short-date { display: inline; }
  }
  .days { display: grid; grid-template-columns: repeat(7, 1fr); padding: 4px 0; border-block: 1px solid var(--border); }
  .days a { flex-direction: column; gap: 2px; color: var(--secondary); font-size: 11px; padding: 6px 0; }
  .days a[aria-current] { background: var(--panel); color: var(--text); }
  .days strong { font-size: 16px; font-variant-numeric: tabular-nums; }
  .days .available { color: var(--text); font-weight: 600; }
  @media (min-width: 700px) {
    .days a { flex-direction: row; gap: 7px; }
    .days .mono { min-width: 17px; text-align: center; }
  }
  .svc-logo { width: 18px; height: 18px; border-radius: 4px; flex-shrink: 0; }
  .date-label { border-bottom: none; }
  .ep-card { padding: 0 12px; }
  .ep-row {
    display: grid; grid-template-columns: 48px 1fr; gap: 12px;
    align-items: start; padding: 10px 0;
    border-bottom: 1px solid var(--border);
  }
  .ep-row:last-child { border-bottom: none; }
  .ep-thumb {
    width: 48px; height: 48px; object-fit: cover;
    border-radius: var(--radius-sm); background: var(--faint);
  }
  .ep-info { min-width: 0; }
  .ep-header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .ep-title { font-size: 14px; font-weight: 500; color: var(--text); }
  .ep-title:hover { color: var(--accent); }
  .ep-meta { color: var(--muted); font-size: 12px; margin-top: 1px; font-variant-numeric: tabular-nums; }
  .ep-summary { max-width: 85ch; color: var(--secondary); font-size: 13px; line-height: 1.5; margin-top: 4px; }
</style>
