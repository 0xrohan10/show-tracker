<script lang="ts">
  export let slug: string;
  export let name: string;
  export let logo: string | null;
  export let color: string | null;
  export let compact = false;
  let className = '';
  export { className as class };
</script>

<div class="logo {className}" class:compact style:background-color={color || undefined}>
  {#if logo && slug !== 'argos'}
    <img src={logo} alt="" on:error={(event) => event.currentTarget.setAttribute('hidden', '')} />
  {:else}
    {name.trim().slice(0, 1).toUpperCase()}
  {/if}
</div>

<style>
  .logo {
    width: 44px;
    height: 44px;
    border-radius: var(--radius-sm);
    background: var(--faint);
    display: grid;
    place-items: center;
    overflow: hidden;
    color: white;
    font-weight: 600;
  }
  .compact { width: 40px; height: 40px; background: var(--surface); }
  img { width: 100%; height: 100%; object-fit: contain; padding: 5px; }
  .compact img { padding: 6px; }
</style>
