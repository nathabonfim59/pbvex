export function bytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${i === 0 || n >= 100 ? Math.round(n) : n.toFixed(1).replace(/\.0$/, '')} ${units[i]}`;
}
export const count = (n: number) => n.toLocaleString('en');
export const many = (n: number, one: string, more = `${one}s`) => `${count(n)} ${n === 1 ? one : more}`;

type Time = number | string | null | undefined;
/** `null`, an empty text and year 1 all mean that it hasn't happened. */
export const happened = (t: Time): t is number | string => t !== null && t !== undefined && t !== '' && !(typeof t === 'string' && t.startsWith('0001'));
// Accounts have times such as `2026-12-27 10:00:00.000Z`.
const date = (t: number | string) => new Date(typeof t === 'string' ? t.replace(' ', 'T') : t);
export const when = (t: Time) => (happened(t) ? date(t).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const exact = (t: Time) => (happened(t) ? date(t).toISOString() : '');
export function clock(t: Time): string {
  if (!happened(t)) return '';
  const d = date(t);
  const two = (n: number, w = 2) => String(n).padStart(w, '0');
  // As wide as the time of today.
  if (d.toDateString() !== new Date().toDateString()) return `${d.toLocaleString('en', { month: 'short' })} ${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${two(d.getMilliseconds(), 3)}`;
}

export function duration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1).replace(/\.0$/, '')} s`;
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
  return `${Math.floor(minutes / 1440)} days`;
}
