<script lang="ts">
  import '../app.css';
  import { page } from '$app/stores';
</script>

<div class="container">
  <header class="nav">
    <h1><a href="/">Tracker</a></h1>
    <nav>
      <a href="/" class:active={$page.url.pathname === '/' && !$page.url.searchParams.has('day')}>Upcoming</a>
      <a href="/shows" class:active={$page.url.pathname.startsWith('/show')}>Shows</a>
      <a href="/sports" class:active={$page.url.pathname.startsWith('/sports')}>Sports</a>
    </nav>
  </header>
  <slot />
</div>
