<script lang="ts">
  import RefreshButton from '$lib/RefreshButton.svelte';
  import { enhance } from '$app/forms';
  import { tick, onDestroy } from 'svelte';
  import { Trash2, Loader2, Search, X } from 'lucide-svelte';
  import type { PageData } from './$types';

  export let data: PageData;
  $: tracked = new Set(data.shows.map(show => show.tmdb_id));
  let untracking: number | null = null;

  interface SearchResult {
    tmdb_id: number;
    name: string;
    image: string | null;
    network: string | null;
    status: string | null;
    summary: string | null;
    premiered: string | null;
  }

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
  <title>Tracked Shows · Tracker</title>
</svelte:head>

<svelte:window on:keydown={onKeydown} />

<div class="page-head">
  <h2>Shows <small>{data.shows.length}</small></h2>
  <button class="btn ghost" on:click={openSearch} aria-label="Add show" title="Add show">
    <Search size={16} /><span>Add show</span>
  </button>
</div>

<!-- Search modal -->
<dialog aria-label="Add show" bind:this={dialog} on:close={closeSearch} class="search-dialog">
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
          {#if tracked.has(r.tmdb_id)}
            <span class="tag">Tracked</span>
          {:else}
            <form method="POST" action="?/track" use:enhance={() => {
              tracking = r.tmdb_id;
              searchError = null;
              return async ({ result, update }) => {
                tracking = null;
                if (result.type === 'failure') {
                  searchError = String(result.data?.error ?? 'Could not track show.');
                  return;
                }
                await update();
              };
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

{#if data.shows.length > 0}
  <section class="tracked-section">
    <div class="show-grid">
      {#each data.shows as s (s.id)}
        <div class="listing" class:pending={untracking === s.id}>
          <a class="show-link" href="/show/{s.id}">
            {#if s.image}<img src={s.image} alt="" class="poster" loading="lazy" />
            {:else}<span class="poster" aria-hidden="true">{s.name[0]}</span>{/if}
            <div>
              <div class="listing-title">{s.name}</div>
              <div class="listing-meta">{[s.watching_on || s.network, s.status].filter(Boolean).join(' · ')}</div>
            </div>
          </a>
          <div class="show-card-actions">
            <RefreshButton label="Refresh {s.name}" target={{ show: s.id }} />
            <form method="POST" action="?/untrack" use:enhance={() => {
              untracking = s.id;
              return async ({ update }) => { await update(); untracking = null; };
            }}>
              <input type="hidden" name="show_id" value={s.id} />
              <button class="btn icon danger" aria-label="Untrack {s.name}" disabled={untracking === s.id}>
                {#if untracking === s.id}
                  <span class="spin"><Loader2 size={15} /></span>
                {:else}
                  <Trash2 size={15} />
                {/if}
              </button>
            </form>
          </div>
        </div>
      {/each}
    </div>
  </section>
{:else}
  <div class="empty">No tracked shows.</div>
{/if}

<style>
  .show-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); column-gap: 28px; }
  .listing { grid-template-columns: 1fr auto; align-items: center; gap: 6px; border-top: 1px solid var(--border); }
  .show-link { display: flex; align-items: center; gap: 12px; }
  .poster { flex-shrink: 0; }
  .show-link:hover .listing-title { color: var(--accent); }
  .pending, .listing:has(:global([aria-busy="true"])) { opacity: .5; }
  .show-card-actions { display: flex; }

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
</style>
