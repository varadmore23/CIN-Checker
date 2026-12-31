import http from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { openRegister } from './lib/register.js';
import { lookup, suggest } from './lib/service.js';
import { classify } from './public/js/cin.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const MAX_URL = 4096;

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const PAGES = { '/': '/index.html', '/check': '/check.html', '/data': '/data.html' };

/** Does this Accept-Encoding header allow gzip? A named entry wins over *. */
function takesGzip(header) {
  const said = new Map(String(header ?? '').toLowerCase().split(',').map(p => { const [name, ...rest] = p.split(';').map(x => x.trim()); return [name, Number(rest.find(x => x.startsWith('q='))?.slice(2) ?? 1)]; }));
  return (said.get('gzip') ?? said.get('*') ?? 0) > 0;
}

/** Every servable file is read once at start. A URL can only pick from this list, so it can never reach the disk. */
function loadFiles({ meta, names, said }) {
  const dir = path.join(ROOT, 'public');
  const files = new Map();
  const add = (url, body, type) => files.set(url, { body, type, zip: type === MIME['.woff2'] ? null : gzipSync(body, { level: 9 }), etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"` });
  const safe = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const part = name => readFileSync(path.join(ROOT, 'views', name + '.html'), 'utf8').trim();
  const long = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const count = meta.count.toLocaleString('en-IN');
  const reviews = !said.items?.length ? '' : `<section class="reviews" id="reviews">
  <div class="wrap">
    <div class="rev-top"><h2>What people use it for</h2>${said.sample ? '<p class="is-sample">Sample quotes, not real customers</p>' : ''}</div>
    <ul class="quotes" id="quotes">${said.items.slice(0, 5).map(r => said.sample ? { ...r, name: '' } : r).map((r, i) => `
      <li class="quote${i ? '' : ' open'}"><button type="button" aria-expanded="${!i}" aria-controls="q${i}"><strong>${safe(r.name || r.role)}</strong><span>${safe([r.name && r.role, r.company].filter(Boolean).join(', '))}</span></button><blockquote id="q${i}"><div><p>${safe(r.quote)}</p></div></blockquote></li>`).join('')}
    </ul>
  </div>
</section>

`;
  const some = n => Number(n ?? 0).toLocaleString('en-IN'), other = some(meta.count - (meta.listed ?? 0) - (meta.llps ?? 0));
  const values = {
    readfrom: meta.mode === 'preview' ? `For this preview, companies and LLPs registered since 2016 come from <a href="https://ckan.indiadataportal.com/dataset/company-registrations" rel="noopener noreferrer">India Data Portal</a>, which publishes the Ministry’s registration data under the <a href="https://opendatacommons.org/licenses/by/1-0/" rel="noopener noreferrer">Open Data Commons Attribution License</a>. So do some older listed companies. Most listed companies come from IncorpX, which republishes the master data. The details of ${meta.filings ?? 'a few'} large companies come from their own stock exchange filings and annual reports.` : '',
    coverage: meta.mode === 'preview' ? `This preview holds ${count} records: ${some(meta.listed)} listed companies, ${other} private and other unlisted companies, and ${some(meta.llps)} LLPs. That is a small part of the register. Private companies and LLPs registered before 2016 are mostly missing.` : `Our records are dated ${long(meta.asOf)}, so a newer company may be missing.`,
    head: part('head'), nav: part('nav'), foot: part('foot'), count, date: long(meta.asOf), mode: safe(meta.mode),
    records: meta.mode === 'preview'
      ? `Company details are a preview. We hold ${count} real records: ${some(meta.listed)} listed companies, ${other} private and other unlisted companies, and ${some(meta.llps)} LLPs. That is a small part of the register. Private companies and LLPs registered before 2016 are mostly missing.`
      : `Records come from the ${safe(meta.source)}, dated ${long(meta.asOf)}. Companies registered or changed after that date may be missing or out of date.`,
    dataline: meta.mode === 'preview' ? `Company details are a preview: ${count} real records from published copies of the public register, last read on ${long(meta.asOf)}.` : `Company records: ${safe(meta.source)}, ${count} as on ${long(meta.asOf)}.`,
  };
  const fill = (html, url) => {
    for (let i = 0; i < 2; i++) html = html.replace(/\{\{(\w+)\}\}/g, (all, k) => Object.hasOwn(values, k) ? values[k] : all);
    if (url) html = html.replaceAll(`href="${url}"`, `href="${url}" aria-current="page"`);
    return html.replace('{{reviews}}', () => reviews);                       // last, so that nothing inside a quote is filled in
  };
  for (const rel of readdirSync(dir, { recursive: true })) {
    const type = MIME[path.extname(rel)];
    if (!type) continue;
    let body = readFileSync(path.join(dir, rel));
    if (type === MIME['.html']) body = Buffer.from(fill(body.toString('utf8'), Object.keys(PAGES).find(k => PAGES[k] === '/' + rel) ?? ''));
    add('/' + rel.split(path.sep).join('/'), body, type);
  }
  // The whole public list of names, so a page can put names beside a pasted list without sending the list anywhere.
  add('/names.json', Buffer.from(JSON.stringify(names)), 'application/json; charset=utf-8');
  return files;
}

/** Token bucket per client. Bounded, so a flood of addresses cannot grow it without limit. */
function limiter({ burst, perSecond, max = 10000 }) {
  const seen = new Map();
  return key => {
    const now = Date.now();
    const b = seen.get(key) ?? { left: burst, at: now };
    b.left = Math.min(burst, b.left + (now - b.at) / 1000 * perSecond); b.at = now;
    seen.delete(key); seen.set(key, b);
    if (seen.size > max) seen.delete(seen.keys().next().value);
    if (b.left < 1) return false;
    b.left--; return true;
  };
}

export function createApp({
  register = openRegister({ dbPath: path.join(ROOT, 'data/register.db'), samplePath: path.join(ROOT, 'data/sample.json') }),
  rate = { burst: 40, perSecond: 4 }, idle = 20000, trustProxy = process.env.TRUST_PROXY === '1',
  reviews = JSON.parse(readFileSync(path.join(ROOT, 'data/reviews.json'), 'utf8')),
} = {}) {
  const files = loadFiles({ meta: register.meta, names: register.names(), said: reviews });
  const allow = limiter(rate);

  const send = (req, res, code, body, headers = {}) => {
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
    res.writeHead(code, { ...HEADERS, 'Content-Length': buf.length, ...headers });
    res.end(req.method === 'HEAD' ? undefined : buf);
  };
  const json = (req, res, code, data, headers) => send(req, res, code, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });

  const missing = (req, res) => { const page = files.get('/404.html'); send(req, res, 404, page.body, { 'Content-Type': page.type, 'Cache-Control': 'no-store' }); };

  function handle(req, res) {
    if (!req.headers.host && req.httpVersion === '1.1') return json(req, res, 400, { error: 'bad-request' }, { Connection: 'close' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(req, res, 405, { error: 'method' }, { Allow: 'GET, HEAD', Connection: 'close' });
    let url;
    try { url = new URL(req.url, 'http://localhost'); decodeURIComponent(url.pathname); } catch { return missing(req, res); }

    if (url.pathname.startsWith('/api/')) {
      if (req.url.length > MAX_URL) return json(req, res, 414, { error: 'too-long' });
      try { decodeURIComponent(url.search); } catch { return json(req, res, 400, { error: 'bad-request' }); }
      const ip = (trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').pop().trim()) || req.socket.remoteAddress;
      if (!allow(ip)) return json(req, res, 429, { error: 'busy' }, { 'Retry-After': '5' });
      const q = url.searchParams.get('q') ?? '';
      const echo = classify(q).searchable ? { q } : {};   // never repeat something that may be private
      if (url.pathname === '/api/meta') return json(req, res, 200, register.meta);
      if (url.pathname === '/api/suggest') return json(req, res, 200, { ...echo, ...suggest(register, q) });
      if (url.pathname === '/api/lookup') return json(req, res, 200, { ...echo, ...lookup(register, q) });
      return json(req, res, 404, { error: 'not-found' });
    }

    if (url.pathname === '/company') return send(req, res, 302, '', { Location: '/check' + url.search, 'Cache-Control': 'no-store' });   // the search page used to be separate
    const file = files.get(PAGES[url.pathname] ?? url.pathname);
    if (!file || Object.values(PAGES).includes(url.pathname) || url.pathname === '/404.html') return missing(req, res);
    const zip = file.zip && takesGzip(req.headers['accept-encoding']), etag = zip ? file.etag.replace(/"$/, '-gz"') : file.etag;
    const cache = { ETag: etag, Vary: 'Accept-Encoding', 'Cache-Control': file.type === MIME['.woff2'] ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (String(req.headers['if-none-match'] ?? '').split(',').some(t => ['*', etag].includes(t.trim().replace(/^W\//, '')))) { res.writeHead(304, { ...HEADERS, ...cache }); return res.end(); }
    send(req, res, 200, zip ? file.zip : file.body, { 'Content-Type': file.type, ...(zip && { 'Content-Encoding': 'gzip' }), ...cache });
  }

  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 16384, requireHostHeader: false }, (req, res) => {
    try { handle(req, res); } catch (err) {
      console.error('request failed:', err.message);   // never the query
      if (!res.headersSent) json(req, res, 500, { error: 'server' }); else res.destroy();
    }
  });
  server.setTimeout(idle, socket => socket.destroy());                      // drop clients that stop reading or go quiet
  server.on('checkExpectation', (req, res) => json(req, res, 417, { error: 'bad-request' }, { Connection: 'close' }));
  server.on('clientError', (err, socket) => {                               // requests too broken for the handler above
    if (!socket.writable || socket.destroyed) return socket.destroy();
    const code = err.code === 'HPE_HEADER_OVERFLOW' ? 431 : err.code === 'ERR_HTTP_REQUEST_TIMEOUT' ? 408 : 400;
    const head = Object.entries({ ...HEADERS, 'Content-Length': 0, Connection: 'close' }).map(([k, v]) => `${k}: ${v}`).join('\r\n');
    socket.end(`HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r\n${head}\r\n\r\n`);
  });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4173;
  const app = createApp();
  app.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Set PORT to another number.` : e.message); process.exit(1); });
  app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`CIN Check is running at http://localhost:${port}`));
}
