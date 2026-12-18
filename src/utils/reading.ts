/**
 * Estimate reading time from a Markdown body.
 * Chinese characters are counted at ~300/min, Latin words at ~200/min.
 */
export function readingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const cjk = (body.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const words = (body.match(/[A-Za-z0-9]+/g) ?? []).length;
  const minutes = cjk / 300 + words / 200;
  return Math.max(1, Math.round(minutes));
}
