<script lang="ts">
  import RefreshNotice from '$lib/RefreshNotice.svelte';
  import RefreshButton from '$lib/RefreshButton.svelte';
  import { enhance } from '$app/forms';
  import { tick, onDestroy } from 'svelte';
  import { shift } from '$lib/calendar';
  import { formatAirtime } from '$lib/format';
  import { Search, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-svelte';
  import type { PageData, ActionData } from './$types';

  export let data: PageData;
  export let form: ActionData;

  interface SearchResult {
    tmdb_id: number;
    name: string;
    image: string | null;
    network: string | null;
    status: string | null;
    summary: string | null;
    premiered: string | null;
  }

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const shortDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  $: selectedDate = new Date(data.day);
  $: label = fullDate.format(selectedDate);

  let tracking: number | null = null;

  let dialog: HTMLDialogElement | undefined;
  let searchInput: HTMLInputElement | undefined;
  let query = '';
  let country = 'US,CA';
  let results: SearchResult[] = [];
  let searchError: string | null = null;
  let searchLoading = false;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let searchReqId = 0;

  const countries = [
    { value: 'US,CA', label: 'US & Canada' },
    { value: 'US', label: 'US' },
    { value: 'CA', label: 'Canada' },
    { value: 'GB', label: 'UK' },
    { value: 'AU', label: 'Australia' },
    { value: 'all', label: 'All countries' },
  ];

  async function doSearch() {
    const q = query.trim();
    if (!q) { results = []; searchError = null; searchLoading = false; return; }
    const reqId = ++searchReqId;
    searchLoading = true;
    try {
      const params = new URLSearchParams({ q, country });
      const res = await fetch(`/api/search?${params}`);
      const j = await res.json() as { results?: SearchResult[]; error?: string };
      if (reqId !== searchReqId) return; // stale
      results = j.results || [];
      searchError = j.error || null;
    } catch (e) {
      if (reqId !== searchReqId) return;
      searchError = String(e);
    } finally {
      if (reqId === searchReqId) searchLoading = false;
    }
  }

  function onInput(e: Event) {
    query = (e.target as HTMLInputElement).value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(doSearch, 350);
  }

  function onCountryChange() {
    if (query.trim()) doSearch();
  }

  async function openSearch() {
    dialog?.showModal();
    await tick();
    searchInput?.focus();
  }

  function onKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      if (dialog?.open) closeSearch();
      else openSearch();
    }
  }

  function closeSearch() {
    clearTimeout(searchTimer);
    ++searchReqId;
    query = '';
    results = [];
    searchError = null;
    searchLoading = false;
    dialog?.close();
  }

  onDestroy(() => clearTimeout(searchTimer));
</script>

<svelte:head>
  <title>{label} · Tracker</title>
</svelte:head>

<svelte:window on:keydown={onKeydown} />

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
  <button class="btn ghost add-show" on:click={openSearch} aria-label="Add show" title="Add show">
    <Search size={16} /><span>Add show</span>
  </button>
  <RefreshButton label="Refresh shows" />
</div>

{#if form?.error}
  <p class="error-msg">{form.error}</p>
{/if}

{#if form?.refreshed}
  <RefreshNotice class="refresh-notice" results={form.refreshed} item="show" />
{/if}

<!-- Search modal -->
<dialog bind:this={dialog} on:close={closeSearch} class="search-dialog">
  <div class="modal-header">
    <div class="search-field">
      <input
        bind:this={searchInput}
        type="search"
        aria-label="Search shows"
        placeholder="Search shows…"
        value={query}
        on:input={onInput}
      />
      {#if searchLoading}
        <div class="search-spinner spin"><Loader2 size={16} /></div>
      {/if}
    </div>
    <select aria-label="Country" class="country-select" bind:value={country} on:change={onCountryChange}>
      {#each countries as c}
        <option value={c.value}>{c.label}</option>
      {/each}
    </select>
    <button type="button" class="btn ghost icon-btn" on:click={closeSearch} aria-label="Close">
      <X size={16} />
    </button>
  </div>

  <div class="modal-body">
    {#if searchError}
      <p class="error-msg">{searchError}</p>
    {/if}

    {#if query.trim() && results.length === 0 && !searchError && !searchLoading}
      <p class="muted no-results">no results{country !== 'all' ? ' in ' + countries.find(c => c.value === country)?.label : ''}</p>
    {/if}

    <div class="search-results" class:loading={searchLoading}>
      {#each results as r}
        <div class="search-result">
          <img src={r.image || ''} alt="" />
          <div class="result-info">
            <div class="result-name">{r.name}</div>
            <div class="result-meta">
              {[r.network, r.status, r.premiered?.slice(0, 4)].filter(Boolean).join(' · ')}
            </div>
            {#if r.summary}
              <div class="result-summary">
                {r.summary.length > 160 ? r.summary.slice(0, 160) + '…' : r.summary}
              </div>
            {/if}
          </div>
          {#if data.tracked.has(r.tmdb_id)}
            <span class="tag">Tracked</span>
          {:else}
            <form method="POST" action="?/track" use:enhance={() => {
              tracking = r.tmdb_id;
              return async ({ update }) => { await update(); tracking = null; };
            }}>
              <input type="hidden" name="tmdb_id" value={r.tmdb_id} />
              <button class="btn" disabled={tracking === r.tmdb_id}>
                {#if tracking === r.tmdb_id}
                  <span class="spin"><Loader2 size={14} /></span>
                {:else}
                  Track
                {/if}
              </button>
            </form>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</dialog>

<nav class="timeline" aria-label="Week" data-sveltekit-noscroll>
  <div class="days">
    {#each data.days as { date, count }, i}
      <a href="?day={date}" class:today={date === data.today} aria-current={date === data.day ? 'date' : undefined}
        aria-label="{weekdays[i]} {date}, {count} episode{count === 1 ? '' : 's'}">
        <span>{weekdays[i]}</span>
        <strong>{Number(date.slice(-2))}</strong>
        <span class="mono" class:available={count > 0}>{count || '–'}</span>
      </a>
    {/each}
  </div>
</nav>

{#if data.episodes.length === 0}
  <div class="empty">{data.hasShows ? 'No episodes on this day.' : 'No tracked shows.'}</div>
{:else}
  <div class="card ep-card">
    {#each data.episodes as ep}
      <div class="ep-row">
        {#if ep.image || ep.show_image}
          <img src={ep.image || ep.show_image} alt="" class="ep-thumb" />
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
{/if}

<style>
  .search-field {
    flex: 1;
    min-width: 0;
    position: relative;
  }
  .search-spinner {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    display: flex;
  }

  .country-select {
    appearance: none;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--secondary);
    padding: 8px 32px 8px 12px;
    border-radius: var(--radius);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: border-color 150ms var(--ease);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%237a829a' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
  }
  .country-select:hover { border-color: var(--border-active); }
  .country-select:focus { outline: none; border-color: var(--accent); }

  .error-msg { color: var(--accent); font-size: 13px; margin: 0 0 12px; }
  .no-results { margin: 16px 0 0; }

  /* Dialog */
  .search-dialog {
    width: min(640px, 92vw);
    max-height: 80vh;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg);
    color: var(--text);
    overflow: hidden;
  }
  .search-dialog::backdrop {
    background: rgba(0, 0, 0, 0.5);
  }
  .modal-header {
    display: flex;
    gap: 8px;
    padding: 12px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }
  .modal-body:not(:has(.search-result, p)) { display: none; }
  .modal-body {
    padding: 12px;
    overflow-y: auto;
    max-height: calc(80vh - 64px);
  }
  .icon-btn { padding: 8px; display: inline-flex; align-items: center; justify-content: center; }

  .search-results {
    transition: opacity 200ms var(--ease);
  }
  .search-results.loading {
    opacity: 0.4;
  }

  .result-info { min-width: 0; }
  .result-name { font-size: 14px; font-weight: 500; }
  .result-meta { color: var(--muted); font-size: 12px; margin-top: 2px; }
  .result-summary { color: var(--muted); font-size: 12px; margin-top: 6px; line-height: 1.5; }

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
    .day-nav a, .add-show { flex-shrink: 0; }
    .add-show { padding: 0; width: 36px; border: none; }
    .add-show span, .full-date { display: none; }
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
