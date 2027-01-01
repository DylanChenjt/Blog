import fs from 'node:fs';
import path from 'node:path';

/** Read the current build id written by Blog Studio after every change. */
export function getBuildId(): string {
  try {
    const file = path.join(process.cwd(), 'public', '__build-id.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return String(data.id || '0');
  } catch {
    return '0';
  }
}

/** Append a cache-busting version so replaced images never serve stale bytes. */
export function asset(url: string | undefined | null): string {
  if (!url) return '';
  const u = String(url);
  if (!u.startsWith('/')) return u;
  const sep = u.includes('?') ? '&' : '?';
  return `${u}${sep}v=${encodeURIComponent(getBuildId())}`;
}
