const timeZone = 'America/Toronto';
const day = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });

export function dateKey(now: Date): string {
  return day.format(now);
}

export function isDateKey(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

// Date keys are calendar days. UTC arithmetic avoids shifts at DST boundaries.
export function shift(date: string, days: number): string {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function monday(date: string): string {
  return shift(date, -((new Date(date).getUTCDay() + 6) % 7));
}

export function released(episode: { airdate: string | null; airtime: string | null }, now: Date): boolean {
  if (!episode.airdate) return false;
  const today = dateKey(now);
  if (episode.airdate !== today) return episode.airdate < today;
  return !episode.airtime || episode.airtime <= clock.format(now);
}

export function formatDate(iso: string, today: string): string {
  if (iso === shift(today, -1)) return 'Yesterday';
  if (iso === today) return 'Today';
  if (iso === shift(today, 1)) return 'Tomorrow';
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });
}
