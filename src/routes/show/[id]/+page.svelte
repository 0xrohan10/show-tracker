<script lang="ts">
  import { ArrowLeft } from 'lucide-svelte';
  import type { PageData } from './$types';
  import { isDateKey } from '$lib/calendar';

  export let data: PageData;

  $: ({ show, seasons, latest, next } = data);
  $: currentSeason = latest?.season ?? next?.season ?? seasons[0]?.num;

  const dates = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  function seasonRange(season: PageData['seasons'][number]): string {
    const days = season.episodes.map(ep => ep.airdate).filter(isDateKey).sort();
    if (!days.length) return '';
    return dates.formatRange(new Date(days[0]), new Date(days[days.length - 1]));
  }

  function relativeDay(date: string, today: string): string {
    return relative.format((Date.parse(date) - Date.parse(today)) / 86_400_000, 'day');
  }
</script>

<svelte:head>
  <title>{show.name} · Tracker</title>
</svelte:head>

<a href="/shows" class="back-link"><ArrowLeft size={14} /> Shows</a>

<div class="show-header">
  {#if show.image}<img src={show.image} alt="" class="show-poster" />{/if}
  <div class="show-info">
    <h2>{show.name}</h2>
    <div class="show-meta">
      {#if show.watching_on_logo}
        <img src={show.watching_on_logo} alt={show.watching_on || ''} class="service-logo" title={show.watching_on || ''} />
      {:else if show.watching_on || show.network}
        <span class="tag">{show.watching_on || show.network}</span>
      {/if}
      {#if show.status}<span class="status-tag">{show.status}</span>{/if}
    </div>
    {#if show.summary}
      <p class="show-summary">{show.summary}</p>
    {/if}
  </div>
</div>

{#if latest || next}
  <div class="highlights">
    {#each [latest, next] as ep, i}
      {#if ep}
        <div>
          <h3 class="section-header">{i === 0 ? 'Latest episode' : 'Next episode'}</h3>
          <div class="highlight-title">
            <span class="mono">S{ep.season ?? 0} E{ep.number ?? '–'}</span> {ep.name || 'TBA'}
          </div>
          <div class="ep-date">{dates.format(new Date(ep.airdate))} · {relativeDay(ep.airdate, data.today)}</div>
        </div>
      {/if}
    {/each}
  </div>
{/if}

{#each seasons as season (show.id + ':' + season.num)}
  <details class="season" open={season.num === currentSeason}>
    <summary>
      <strong>Season {season.num}</strong>
      <span>{seasonRange(season)}</span>
    </summary>
    <div class="ep-grid">
      {#each season.episodes as ep, i}
        <div class="ep-card">
          {#if ep.image}
            <img src={ep.image} alt="" class="ep-img" loading="lazy" />
          {:else}
            <div class="ep-img-placeholder"></div>
          {/if}
          <div class="ep-body">
            <div class="ep-num mono">E{ep.number == null ? '–' : String(ep.number).padStart(2, '0')}</div>
            <div class="ep-name">
              {ep.name || 'TBA'}
              {#if i === season.episodes.length - 1}
                {#if season === seasons[0] && /ended/i.test(show.status || '')}
                  <span class="episode-note">series finale</span>
                {:else if season !== seasons[0]}
                  <span class="episode-note">season finale</span>
                {/if}
              {/if}
            </div>
            <div class="ep-date">
              {isDateKey(ep.airdate) ? dates.format(new Date(ep.airdate)) : 'Date TBA'}
              {#if ep.runtime} · {ep.runtime} min{/if}
            </div>
            {#if ep.summary}<div class="ep-summary">{ep.summary.length > 120 ? ep.summary.slice(0, 120) + '…' : ep.summary}</div>{/if}
          </div>
        </div>
      {/each}
    </div>
  </details>
{:else}
  <p class="muted">No episodes announced.</p>
{/each}

<style>
  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--muted);
    font-size: 13px;
    margin-bottom: 20px;
    transition: color 150ms var(--ease);
  }
  .back-link:hover { color: var(--text); }

  .show-header {
    display: flex;
    gap: 20px;
    margin-bottom: 32px;
  }
  .show-poster {
    width: clamp(84px, 22vw, 120px);
    align-self: flex-start;
    height: auto;
    border-radius: var(--radius-lg);
    flex-shrink: 0;
    object-fit: cover;
  }
  .show-info { flex: 1; min-width: 0; }
  .show-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }
  .service-logo { width: 20px; height: 20px; border-radius: 4px; }
  .status-tag { color: var(--muted); font-size: 12px; }
  .show-summary {
    color: var(--secondary);
    font-size: 13px;
    line-height: 1.6;
    margin: 12px 0 0;
  }

  .highlights {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 16px;
    border-top: 1px solid var(--border);
    padding-top: 16px;
    margin-bottom: 24px;
    overflow-wrap: anywhere;
  }
  .highlight-title { margin-top: 4px; font-weight: 600; }
  .highlight-title .mono { color: var(--secondary); font-size: 12px; margin-right: 6px; }
  .season { border-top: 1px solid var(--border); }
  summary { padding: 14px 0; cursor: pointer; }
  summary strong { margin-right: 8px; }
  summary span { color: var(--secondary); font-size: 12px; display: inline-block; }
  summary::marker { color: var(--muted); }

  .ep-grid {
    margin-bottom: 24px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 10px;
  }
  .ep-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .ep-img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    display: block;
    background: var(--faint);
  }
  .ep-img-placeholder {
    width: 100%;
    aspect-ratio: 16 / 9;
    background: var(--faint);
  }
  .ep-body { padding: 10px 12px 12px; }
  .ep-num {
    font-size: 11px;
    color: var(--muted);
    margin-bottom: 2px;
  }
  .ep-name {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.3;
  }
  .ep-date {
    font-size: 12px;
    color: var(--muted);
    margin-top: 4px;
  }
  .ep-summary {
    font-size: 12px;
    color: var(--secondary);
    line-height: 1.5;
    margin-top: 6px;
  }
</style>
