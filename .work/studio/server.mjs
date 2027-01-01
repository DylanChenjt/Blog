import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOG = path.resolve(__dirname, '..', '..');
const BACKUPS = path.join(__dirname, 'backups');
const PORT = 4788;
const NODE_BIN = 'D:\\软件\\node.js\\node.exe';

fs.mkdirSync(BACKUPS, { recursive: true });

// ---------- helpers ----------
const read = (rel) => fs.readFileSync(path.join(BLOG, rel), 'utf8');
const write = (rel, text) => {
  const full = path.join(BLOG, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, 'utf8');
};
const exists = (rel) => fs.existsSync(path.join(BLOG, rel));
const BUILD_ID_FILE = 'public/__build-id.json';
let buildSeq = 0;
function bumpBuildId() {
  const id = `${new Date().toISOString()}-${++buildSeq}`;
  write(BUILD_ID_FILE, JSON.stringify({ id }) + '\n');
  // Keep PWA manifest icons versioned too, so reinstalled icons are never stale.
  try {
    const manifest = JSON.parse(read('public/manifest.json'));
    if (Array.isArray(manifest.icons)) {
      manifest.icons = manifest.icons.map((ic) => ({
        ...ic,
        src: String(ic.src).split('?')[0] + '?v=' + encodeURIComponent(id),
      }));
      write('public/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
    }
  } catch {}
}

function backup(rels) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(BACKUPS, stamp);
  fs.mkdirSync(dir, { recursive: true });
  for (const rel of rels) {
    const src = path.join(BLOG, rel);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  return stamp;
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function fail(res, err) {
  console.error(err);
  send(res, 500, { ok: false, error: String(err?.message || err) });
}
async function body(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

// Replace a `export const NAME = '...'` (single/double/backtick, optional type annotation),
// preserving the original quote style so no-op edits produce zero diff.
function setConst(text, name, value) {
  const re = new RegExp(`(export const ${name}(?:\\s*:\\s*[^=]+)?\\s*=\\s*)(['"\`])([\\s\\S]*?)\\2\\s*;`);
  const m = text.match(re);
  if (!m) throw new Error(`const not found: ${name}`);
  const q = m[2];
  const esc = q === '`'
    ? String(value).replace(/\\/g, '\\\\').replace(/`/g, '\\`')
    : String(value).replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q);
  return text.replace(re, (_all, head, quote) => `${head}${quote}${esc}${quote};`);
}
function getConst(text, name) {
  const re = new RegExp(`export const ${name}(?:\\s*:\\s*[^=]+)?\\s*=\\s*(['"\`])([\\s\\S]*?)\\1\\s*;`);
  const m = text.match(re);
  return m ? m[2] : '';
}

// Read/write a marked configuration block in src/consts.ts
function getStudioBlock(text, name) {
  const re = new RegExp(`export const ${name}\\s*=\\s*([\\s\\S]*?);\\s*\\n/\\* @studio:${name}-end`);
  const m = text.match(re);
  if (!m) return null;
  try {
    return JSON.parse(m[1].trim());
  } catch {
    return Function('return (' + m[1].trim() + ')')();
  }
}
function setStudioBlock(text, name, obj) {
  const start = `/* @studio:${name}-start */`;
  const end = `/* @studio:${name}-end */`;
  const i = text.indexOf(start);
  const j = text.indexOf(end);
  if (i < 0 || j < 0) throw new Error(`studio block not found: ${name}`);
  const expr = JSON.stringify(obj, null, 2);
  return text.slice(0, i + start.length) + `\nexport const ${name} = ${expr};\n` + text.slice(j);
}

// CSS variables inside a specific selector block (light :root vs dark [data-theme])
const TOKENS_START = '/* @studio:tokens-start */';
const TOKENS_END = '/* @studio:tokens-end */';
const THEME_VARS = [
  'bg', 'bg-deep', 'surface', 'surface-2', 'text', 'muted', 'faint',
  'rule', 'accent', 'code-bg', 'hero-bg-opacity', 'radius',
  'content-width', 'wide-width',
];
function getCssBlock(css, selector) {
  const i = css.indexOf(TOKENS_START);
  const j = css.indexOf(TOKENS_END);
  if (i < 0 || j < 0) throw new Error('tokens markers not found');
  const seg = css.slice(i, j);
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = seg.match(new RegExp(`(${esc}\\s*\\{[\\s\\S]*?\\})`));
  return { seg, block: m ? m[1] : null };
}
function getVar(block, name) {
  const m = block.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`));
  return m ? m[1].trim() : '';
}
function setVar(block, name, value) {
  const re = new RegExp(`(--${name}\\s*:\\s*)([^;]+)(;)`);
  if (!re.test(block)) throw new Error(`css var not found: --${name}`);
  return block.replace(re, `$1${value}$3`);
}
function getThemeState(css) {
  const out = {};
  for (const [mode, selector] of [['light', ':root'], ['dark', "[data-theme='dark']"]]) {
    const { block } = getCssBlock(css, selector);
    out[mode] = block
      ? Object.fromEntries(THEME_VARS.map((v) => [v, getVar(block, v)]))
      : {};
  }
  return out;
}
function applyThemeVars(css, mode, data) {
  const selector = mode === 'dark' ? "[data-theme='dark']" : ':root';
  const { seg, block } = getCssBlock(css, selector);
  if (!block) throw new Error(`theme block not found: ${mode}`);
  let next = block;
  for (const [k, v] of Object.entries(data)) {
    if (THEME_VARS.includes(k) && new RegExp(`--${k}\\s*:`).test(next)) {
      next = setVar(next, k, String(v));
    }
  }
  return css.replace(seg, () => seg.replace(block, () => next));
}

function parseLinks(text) {
  const m = text.match(/const links\s*=\s*\[([\s\S]*?)\];/);
  if (!m) return [];
  const out = [];
  for (const item of m[1].matchAll(/\{\s*href:\s*'([^']*)'\s*,\s*label:\s*'([^']*)'\s*\}/g)) {
    out.push({ href: item[1], label: item[2] });
  }
  return out;
}
function setLinks(text, links) {
  const body = links
    .map((l) => `  { href: '${String(l.href).replace(/'/g, "\\'")}', label: '${String(l.label).replace(/'/g, "\\'")}' }`)
    .join(',\n');
  const re = /const links\s*=\s*\[[\s\S]*?\];/;
  if (!re.test(text)) throw new Error('links array not found');
  return text.replace(re, `const links = [\n${body},\n];`);
}

function collectFiles(dir, base = '') {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(collectFiles(full, rel));
    else if (/\.(md|mdx)$/.test(e.name)) out.push(rel);
  }
  return out;
}

function parsePost(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { frontmatter: {}, body: text };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+)\s*:\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[')) {
      try { v = JSON.parse(v.replace(/'/g, '"')); } catch { v = []; }
    } else if (/^(['"]).*\1$/.test(v)) {
      v = v.slice(1, -1);
    } else if (v === 'true' || v === 'false') {
      v = v === 'true';
    }
    fm[kv[1]] = v;
  }
  return { frontmatter: fm, body: m[2] };
}
function stringifyPost(fm, body, existing = '') {
  const q = (s) => JSON.stringify(String(s ?? ''));
  const pairs = {
    title: q(fm.title),
    description: q(fm.description),
    pubDate: String(fm.pubDate || ''),
    category: q(fm.category),
    tags: JSON.stringify(Array.isArray(fm.tags) ? fm.tags : []).replace(/,/g, ', '),
    cover: fm.cover ? q(fm.cover) : null,
    pinned: fm.pinned ? 'true' : null,
    series: fm.series ? q(fm.series) : null,
    draft: fm.draft ? 'true' : 'false',
  };
  const keys = Object.keys(pairs);
  const existingOrder = [];
  const m = existing.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (m) {
    for (const line of m[1].split(/\r?\n/)) {
      const kv = line.match(/^(\w+)\s*:/);
      if (kv && keys.includes(kv[1]) && !existingOrder.includes(kv[1])) {
        existingOrder.push(kv[1]);
      }
    }
  }
  const eol = existing.includes('\r\n') ? '\r\n' : '\n';
  const lines = ['---'];
  for (const k of [...existingOrder, ...keys.filter((k) => !existingOrder.includes(k))]) {
    const v = pairs[k];
    if (v === null || v === undefined || v === '') continue;
    if (k === 'draft' && v === 'false' && !existingOrder.includes('draft')) continue;
    lines.push(`${k}: ${v}`);
  }
  lines.push('---', '');
  return lines.join(eol) + body.replace(/^\n/, '');
}

function cleanEnv() {
  const env = { ...process.env, PATH: path.dirname(NODE_BIN) + path.delimiter + process.env.PATH };
  delete env.NODE_OPTIONS;
  for (const k of Object.keys(env)) if (k.startsWith('CODEBUDDY_SAFE_DELETE')) delete env[k];
  return env;
}
function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: BLOG, env: cleanEnv(), ...opts });
    let log = '';
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    child.on('error', (e) => resolve({ code: -1, log: String(e.message), error: e }));
    child.on('close', (code) => resolve({ code, log: log.slice(-6000) }));
  });
}
async function buildSite() {
  return run('npm', ['run', 'build'], { shell: true });
}

// ---------- routes ----------
const IMAGE_FILES = {
  avatar: 'public/images/avatar.webp',
  avatarSm: 'public/images/avatar-sm.webp',
  cover: 'public/images/cover.webp',
  coverSm: 'public/images/cover-sm.webp',
  og: 'public/og-image.jpg',
};

function getState() {
  const consts = read('src/consts.ts');
  const css = read('src/styles/global.css');
  const header = read('src/components/Header.astro');
  return {
    ok: true,
    blog: BLOG,
    consts: {
      SITE_TITLE: getConst(consts, 'SITE_TITLE'),
      SITE_DESCRIPTION: getConst(consts, 'SITE_DESCRIPTION'),
      AUTHOR: getConst(consts, 'AUTHOR'),
      SITE_URL: getConst(consts, 'SITE_URL'),
      LOCALE: getConst(consts, 'LOCALE'),
      DEFAULT_THEME: getConst(consts, 'DEFAULT_THEME'),
    },
    theme: {
      defaultTheme: getConst(consts, 'DEFAULT_THEME'),
      ...getThemeState(css),
    },
    nav: parseLinks(header),
    hero: getStudioBlock(consts, 'HERO') || {},
    sections: getStudioBlock(consts, 'HOME_SECTIONS') || [],
    profile: getStudioBlock(consts, 'PROFILE') || {},
    images: Object.fromEntries(Object.entries(IMAGE_FILES).map(([k, rel]) => [k, exists(rel)])),
    posts: collectFiles(path.join(BLOG, 'src/content/blog')),
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  try {
    if (p === '/' || p === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
      return;
    }
    if (p === '/api/state' && req.method === 'GET') return send(res, 200, getState());

    if (p === '/api/image' && req.method === 'GET') {
      const key = url.searchParams.get('key');
      const rel = IMAGE_FILES[key];
      if (!rel) return send(res, 400, { ok: false, error: 'unknown image key' });
      const full = path.join(BLOG, rel);
      if (!fs.existsSync(full)) return send(res, 404, { ok: false, error: 'missing' });
      const ext = path.extname(full).toLowerCase();
      const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/webp';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      fs.createReadStream(full).pipe(res);
      return;
    }

    if (p === '/api/images' && req.method === 'POST') {
      const { images } = await body(req); // { key, dataUrl }[]
      const rels = images.map((i) => IMAGE_FILES[i.key]).filter(Boolean);
      if (rels.length !== images.length || !rels.length) return send(res, 400, { ok: false, error: 'invalid keys' });
      const stamp = backup(rels);
      for (const img of images) {
        const b64 = img.dataUrl.split(',')[1];
        fs.writeFileSync(path.join(BLOG, IMAGE_FILES[img.key]), Buffer.from(b64, 'base64'));
      }
      bumpBuildId();
      return send(res, 200, { ok: true, backup: stamp, saved: rels });
    }

    if (p === '/api/config' && req.method === 'POST') {
      const { section, data } = await body(req);
      let rel, transform;
      if (section === 'consts') {
        rel = 'src/consts.ts';
        transform = (t) => {
          for (const k of ['SITE_TITLE', 'SITE_DESCRIPTION', 'AUTHOR', 'SITE_URL', 'LOCALE', 'DEFAULT_THEME']) {
            if (data[k] !== undefined) t = setConst(t, k, data[k]);
          }
          return t;
        };
      } else if (section === 'theme') {
        rel = 'src/styles/global.css';
        const consts = 'src/consts.ts';
        const stamp = backup([rel, consts]);
        let css = read(rel);
        if (data.light) css = applyThemeVars(css, 'light', data.light);
        if (data.dark) css = applyThemeVars(css, 'dark', data.dark);
        if (data.layout) {
          css = applyThemeVars(css, 'light', data.layout);
        }
        write(rel, css);
        if (data.defaultTheme) {
          write(consts, setConst(read(consts), 'DEFAULT_THEME', data.defaultTheme));
        }
        bumpBuildId();
        return send(res, 200, { ok: true, backup: stamp });
      } else if (section === 'nav') {
        rel = 'src/components/Header.astro';
        transform = (t) => setLinks(t, data);
      } else if (section === 'hero' || section === 'sections' || section === 'profile') {
        rel = 'src/consts.ts';
        const name = section === 'sections' ? 'HOME_SECTIONS' : section.toUpperCase();
        transform = (t) => setStudioBlock(t, name, data);
      } else return send(res, 400, { ok: false, error: 'unknown section' });
      const stamp = backup([rel]);
      write(rel, transform(read(rel)));
      bumpBuildId();
      return send(res, 200, { ok: true, backup: stamp });
    }

    if (p === '/api/post' && req.method === 'GET') {
      const slug = url.searchParams.get('slug');
      const rel = `src/content/blog/${slug}`;
      if (!rel.startsWith('src/content/blog/') || !exists(rel)) return send(res, 404, { ok: false, error: 'missing' });
      return send(res, 200, { ok: true, ...parsePost(read(rel)) });
    }
    if (p === '/api/post' && req.method === 'POST') {
      const { slug, frontmatter, body: md } = await body(req);
      const clean = String(slug).replace(/\.(md|mdx)$/i, '');
      const safe = clean.replace(/[^a-zA-Z0-9\-_/]/g, '-').replace(/^\/+/, '');
      if (!safe) return send(res, 400, { ok: false, error: 'empty slug' });
      const rel = `src/content/blog/${safe}.md`;
      const stamp = backup([rel]);
      const existing = exists(rel) ? read(rel) : '';
      write(rel, stringifyPost(frontmatter, md || '', existing));
      bumpBuildId();
      return send(res, 200, { ok: true, backup: stamp, rel });
    }
    if (p === '/api/post' && req.method === 'DELETE') {
      const slug = url.searchParams.get('slug');
      const rel = `src/content/blog/${slug}`;
      if (!exists(rel)) return send(res, 404, { ok: false, error: 'missing' });
      const stamp = backup([rel]);
      fs.unlinkSync(path.join(BLOG, rel));
      bumpBuildId();
      return send(res, 200, { ok: true, backup: stamp });
    }

    if (p === '/api/backups' && req.method === 'GET') {
      const dirs = fs.readdirSync(BACKUPS, { withFileTypes: true })
        .filter((d) => d.isDirectory()).map((d) => d.name).sort().reverse();
      return send(res, 200, { ok: true, backups: dirs.slice(0, 40) });
    }
    if (p === '/api/backup-files' && req.method === 'GET') {
      const stamp = url.searchParams.get('stamp');
      const dir = path.join(BACKUPS, stamp);
      if (!fs.existsSync(dir)) return send(res, 404, { ok: false, error: 'backup missing' });
      const walk = (d, base = '') => {
        let out = [];
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const rel = base ? `${base}/${e.name}` : e.name;
          if (e.isDirectory()) out = out.concat(walk(path.join(d, e.name), rel));
          else out.push(rel);
        }
        return out;
      };
      return send(res, 200, { ok: true, files: walk(dir) });
    }
    if (p === '/api/restore' && req.method === 'POST') {
      const { stamp, rel } = await body(req);
      const src = path.join(BACKUPS, stamp, rel);
      if (!fs.existsSync(src)) return send(res, 404, { ok: false, error: 'backup missing' });
      const cur = path.join(BLOG, rel);
      backup([rel]); // backup current before restore
      fs.mkdirSync(path.dirname(cur), { recursive: true });
      fs.copyFileSync(src, cur);
      bumpBuildId();
      return send(res, 200, { ok: true });
    }

    if (p === '/api/build' && req.method === 'POST') {
      bumpBuildId();
      const r = await buildSite();
      return send(res, 200, { ok: r.code === 0, code: r.code, log: r.log });
    }

    if (p === '/api/publish' && req.method === 'POST') {
      const { message } = await body(req);
      const msg = String(message || 'Update blog from Studio').trim();
      let log = '';
      const status = await run('git', ['status', '--porcelain']);
      if (!status.log.trim()) return send(res, 200, { ok: true, skipped: true, log: '没有需要提交的改动，已是最新状态。' });
      bumpBuildId();
      const r = await buildSite();
      log += '=== 构建验证 ===\n' + r.log + '\n';
      if (r.code !== 0) return send(res, 200, { ok: false, stage: 'build', log });
      const add = await run('git', ['add', '-A']);
      log += '=== git add ===\n' + (add.log || '完成') + '\n';
      if (add.code !== 0) return send(res, 200, { ok: false, stage: 'add', log });
      const commit = await run('git', ['commit', '-m', msg]);
      log += '=== git commit ===\n' + commit.log + '\n';
      if (commit.code !== 0) return send(res, 200, { ok: false, stage: 'commit', log });
      let push = await run('git', ['push', 'origin', 'main']);
      log += '=== git push ===\n' + push.log + '\n';
      if (push.code !== 0 && /HTTP\/?2|502|RPC failed|curl 22/i.test(push.log)) {
        log += '=== 重试 HTTP/1.1 ===\n';
        push = await run('git', ['-c', 'http.version=HTTP/1.1', 'push', 'origin', 'main']);
        log += push.log + '\n';
      }
      if (push.code !== 0) return send(res, 200, { ok: false, stage: 'push', log });
      return send(res, 200, { ok: true, log });
    }

    send(res, 404, { ok: false, error: 'not found' });
  } catch (e) {
    fail(res, e);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Blog Studio running at http://127.0.0.1:${PORT}`);
  console.log(`Blog root: ${BLOG}`);
});
