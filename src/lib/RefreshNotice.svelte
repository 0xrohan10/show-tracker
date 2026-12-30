<script lang="ts">
  export let results: { ok: boolean }[];
  export let item: 'show' | 'team';
  let className = '';
  export { className as class };
</script>

<p class="muted {className}">
  refreshed {results.length} {item}{results.length === 1 ? '' : 's'}
  {#if results.some(r => !r.ok)}<span> · some failed</span>{/if}
</p>

<style>
  span { color: var(--accent); }
</style>
