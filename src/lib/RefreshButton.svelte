<script lang="ts">
  import { enhance } from '$app/forms';
  import { RefreshCw } from 'lucide-svelte';

  export let label: string;
  export let disabled = false;
  export let target: { show: number } | { team: number } | undefined = undefined;
  let className = '';
  export { className as class };

  let pending = false;
  $: action = !target ? '?/refresh' : 'show' in target ? '?/refreshOne' : '?/refreshTeam';
</script>

<form class={className} method="POST" {action} use:enhance={() => {
  pending = true;
  return async ({ update }) => {
    try { await update(); } finally { pending = false; }
  };
}}>
  {#if target && 'show' in target}
    <input type="hidden" name="show_id" value={target.show} />
  {:else if target}
    <input type="hidden" name="team_id" value={target.team} />
  {/if}
  <button class="btn icon" aria-label={label} title={target ? undefined : label}
    aria-busy={pending} disabled={disabled || pending}>
    <span class:spin={pending}><RefreshCw size={target && 'show' in target ? 15 : 14} /></span>
  </button>
</form>
