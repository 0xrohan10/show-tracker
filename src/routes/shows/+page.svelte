<script lang="ts">
  import RefreshButton from '$lib/RefreshButton.svelte';
  import { enhance } from '$app/forms';
  import { Trash2, Loader2 } from 'lucide-svelte';
  import type { PageData } from './$types';

  export let data: PageData;
  let untracking: number | null = null;
</script>

<svelte:head>
  <title>Tracked Shows · Tracker</title>
</svelte:head>

<div class="page-head"><h2>Shows <small>{data.shows.length}</small></h2></div>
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
  <div class="empty">No tracked shows. <a href="/">Add a show</a></div>
{/if}

<style>
  .show-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); column-gap: 28px; }
  .listing { grid-template-columns: 1fr auto; align-items: center; gap: 6px; border-top: 1px solid var(--border); }
  .show-link { display: flex; align-items: center; gap: 12px; }
  .poster { flex-shrink: 0; }
  .show-link:hover .listing-title { color: var(--accent); }
  .pending, .listing:has(:global([aria-busy="true"])) { opacity: .5; }
  .show-card-actions { display: flex; }

</style>
