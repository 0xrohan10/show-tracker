<script context="module" lang="ts">
  const CHANNEL_LOGOS: Record<string, string> = {
    sportsnet: 'https://www.sportsnet.ca/_next/static/media/sn_logo_512x512_bg_white.84fb1e2a.svg',
    sn1: 'https://www.sportsnet.ca/_next/static/media/sn_logo_512x512_bg_white.84fb1e2a.svg',
    tsn: 'https://www.argonauts.ca/wp-content/themes/cfl.ca/images/logo-tsn.svg',
    rds: 'https://www.argonauts.ca/wp-content/themes/cfl.ca/images/logo-rds.svg',
    'cfl+': 'https://www.argonauts.ca/wp-content/themes/cfl.ca/images/logo-cflplus.svg'
  };

  function formatGameTime(iso: string): string {
    return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' });
  }

  function channelLogo(channel: string | null): string | null {
    if (!channel) return null;
    const normalized = channel.toLowerCase().replace(/\s+/g, '');
    if (normalized.includes('sportsnet')) return CHANNEL_LOGOS.sportsnet;
    return CHANNEL_LOGOS[normalized] || null;
  }
</script>

<script lang="ts">
  export let startsAt: string | null;
  export let channel: string | null;
  let className = '';
  export { className as class };

  $: logo = channelLogo(channel);
</script>

<span class={className}>
  {#if startsAt}<span class="sep">·</span> {formatGameTime(startsAt)}{/if}
  {#if channel}
    <span class="sep">·</span>
    <span class="tv-channel" title={`TV: ${channel}`}>
      {#if logo}<img src={logo} alt={channel} />{:else}<span>{channel}</span>{/if}
    </span>
  {/if}
</span>

<style>
  .tv-channel {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 20px;
    max-width: 86px;
    vertical-align: -5px;
  }
  .tv-channel img {
    display: block;
    width: auto;
    max-width: 86px;
    height: 20px;
    border-radius: 5px;
  }
  .tv-channel span { color: var(--secondary); font-size: 12px; }
</style>
