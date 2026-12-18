// Cloudflare Worker entry.
// - /api/hot?source=x|youtube|spotify  -> server-side fetch + normalize + edge cache
// - everything else                    -> served from the static Astro build (env.ASSETS)

const CACHE_TTL = 600; // seconds

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extra,
    },
  });
}

async function fetchText(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        'accept-language': 'en-US,en;q=0.9',
        accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        ...headers,
      },
      signal: controller.signal,
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(text) {
  return String(text)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function cleanTitle(text) {
  return decodeEntities(String(text).replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/* ------------------------------ X (Twitter) trends ------------------------------ */

function parseTrends24(html) {
  const items = [];
  const seen = new Set();
  const re =
    /<a[^>]+href="https?:\/\/(?:twitter|x)\.com\/search\?q=([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,300})/gi;
  let m;
  while ((m = re.exec(html)) && items.length < 20) {
    const title = cleanTitle(m[2]);
    if (!title || seen.has(title)) continue;
    seen.add(title);
    const tail = m[3] || '';
    const count = tail.match(/data-count="([^"]+)"/) || tail.match(/tweet-count[^>]*>([^<]+)</);
    items.push({
      title,
      link: 'https://x.com/search?q=' + m[1].replace(/&amp;/g, '&'),
      hot: count ? cleanTitle(count[1]) : '',
    });
  }
  return items;
}

function parseGetDayTrends(html) {
  const items = [];
  const seen = new Set();
  const re = /<a[^>]+href="\/united-states\/trend\/[^"]+"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) && items.length < 20) {
    const title = cleanTitle(m[1]);
    if (!title || seen.has(title)) continue;
    seen.add(title);
    // The tweet count sits near the link in the same row. Strip tags from a
    // window after the anchor so nested markup can't break the number match.
    const tail = cleanTitle(html.slice(m.index, m.index + 1200));
    const count = tail.match(/([\d.,]+\s*[KMB]?)\s*tweets?/i);
    items.push({
      title,
      link: 'https://x.com/search?q=' + encodeURIComponent(title),
      hot: count ? count[1].replace(/\s+/g, '') : '',
    });
  }
  return items;
}

async function fetchXTrends() {
  const candidates = [
    { url: 'https://getdaytrends.com/united-states/', parse: parseGetDayTrends },
    { url: 'https://trends24.in/united-states/', parse: parseTrends24 },
  ];
  for (const src of candidates) {
    try {
      const html = await fetchText(src.url);
      const items = src.parse(html).slice(0, 10);
      if (items.length >= 3) return items;
    } catch {
      /* try the next source */
    }
  }
  throw new Error('x trends unavailable');
}

/* --------------------------------- YouTube trending --------------------------------- */

function formatViews(n) {
  if (typeof n !== 'number' || n <= 0) return '';
  if (n >= 1e8) return (n / 1e8).toFixed(1) + '亿次播放';
  if (n >= 1e4) return Math.round(n / 1e4) + '万次播放';
  return n + ' 次播放';
}

async function fetchYouTube() {
  const instances = [
    'https://yt.chocolatemoo53.com',
    'https://inv.nadeko.net',
    'https://invidious.nerdvpn.de',
  ];
  for (const base of instances) {
    try {
      const text = await fetchText(base + '/api/v1/trending?region=US', {
        accept: 'application/json',
      });
      const list = JSON.parse(text);
      if (!Array.isArray(list) || list.length === 0) continue;
      const items = list
        .filter((v) => v && v.videoId && v.title)
        .slice(0, 10)
        .map((v) => ({
          title: cleanTitle(v.title),
          link: 'https://www.youtube.com/watch?v=' + v.videoId,
          hot: formatViews(v.viewCount) || cleanTitle(v.author || ''),
        }));
      if (items.length >= 3) return items;
    } catch {
      /* try the next instance */
    }
  }
  throw new Error('youtube unavailable');
}

/* ---------------------------------- Spotify Top 50 ---------------------------------- */

const SPOTIFY_TOP50_GLOBAL = '37i9dQZEVXbMDoHDwVN2tF';

function findTrackList(node, depth = 0) {
  if (!node || depth > 8) return null;
  if (Array.isArray(node)) {
    if (
      node.length > 3 &&
      node[0] &&
      typeof node[0] === 'object' &&
      typeof node[0].title === 'string' &&
      (typeof node[0].subtitle === 'string' || typeof node[0].uri === 'string')
    ) {
      return node;
    }
    for (const child of node) {
      const found = findTrackList(child, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof node === 'object') {
    if (Array.isArray(node.trackList)) return node.trackList;
    for (const key of Object.keys(node)) {
      const found = findTrackList(node[key], depth + 1);
      if (found) return found;
    }
  }
  return null;
}

async function fetchSpotify() {
  const html = await fetchText(
    'https://open.spotify.com/embed/playlist/' + SPOTIFY_TOP50_GLOBAL,
  );
  const match = html.match(
    /<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!match) throw new Error('spotify embed payload missing');
  const data = JSON.parse(match[1]);
  const trackList = findTrackList(data);
  if (!trackList || trackList.length === 0) throw new Error('spotify track list missing');
  return trackList
    .filter((t) => t && t.title)
    .slice(0, 10)
    .map((t) => {
      const id = typeof t.uri === 'string' ? t.uri.split(':').pop() : '';
      return {
        title: cleanTitle(t.title),
        link: id
          ? 'https://open.spotify.com/track/' + id
          : 'https://open.spotify.com/playlist/' + SPOTIFY_TOP50_GLOBAL,
        hot: cleanTitle(t.subtitle || ''),
      };
    });
}

/* ------------------------------------- router ------------------------------------- */

const HANDLERS = {
  x: fetchXTrends,
  youtube: fetchYouTube,
  spotify: fetchSpotify,
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname !== '/api/hot') {
      return env.ASSETS.fetch(request);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const source = (url.searchParams.get('source') || '').toLowerCase();
    const handler = HANDLERS[source];
    if (!handler) {
      return json({ error: 'unknown source' }, 400);
    }

    const cache = typeof caches !== 'undefined' ? caches.default : undefined;
    const cacheKey = new Request(url.origin + '/api/hot?source=' + source, {
      method: 'GET',
    });
    const bypassCache = url.searchParams.get('refresh') === '1';

    if (cache && !bypassCache) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    try {
      const items = await handler();
      const res = json(
        { source, items, updatedAt: Date.now() },
        200,
        { 'cache-control': 'public, max-age=300, s-maxage=' + CACHE_TTL },
      );
      if (cache) ctx.waitUntil(cache.put(cacheKey, res.clone()));
      return res;
    } catch (err) {
      return json(
        { error: 'upstream unavailable', source },
        502,
        { 'cache-control': 'no-store' },
      );
    }
  },
};
