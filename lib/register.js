// The company index. One code path for both the preview set and the full register.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync } from 'node:fs';

const COLS = ['id', 'kind', 'name', 'status', 'statusAsOf', 'seen', 'source', 'type', 'category', 'incorporated', 'listed', 'registrar', 'state', 'office', 'activity', 'authorised', 'paidUp', 'contribution', 'formerNames', 'gst'];
const LISTS = new Set(['formerNames', 'gst']);                                  // kept as JSON text
export const NAME_LIMIT = 30000;                                                 // up to this many companies, the page may hold every name itself
const FILLER = new Set(['PRIVATE', 'LIMITED', 'LLP', 'AND', 'THE', 'OF', 'COMPANY', 'INDIA']);
const LEGAL = new Set(['PRIVATE', 'LIMITED', 'LLP']);
const MAX_WORDS = 12;

/** Names as people type them and names as the register writes them, in one form. */
export function norm(name) {
  return String(name).normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/^\s*(?:M\s*\/\s*S\b\.?|MESSRS\b\.?)\s*/, '')
    .replace(/&/g, ' AND ').replace(/['’]/g, '').replace(/\.(?=[A-Z0-9]{2})/g, ' ').replace(/\./g, '').replace(/[^A-Z0-9]+/g, ' ').trim()
    .replace(/\bPVT\b/g, 'PRIVATE').replace(/\bLTD\b/g, 'LIMITED').replace(/\bPVTLTD\b/g, 'PRIVATE LIMITED');
}
const core = n => n.split(' ').filter(w => !LEGAL.has(w)).join(' ');
const bare = c => c.split(' ').filter(w => !FILLER.has(w)).join(' ');
const tail = id => (id.length === 21 ? id.slice(6) : null);

export function createSchema(db) {
  db.exec(`
    CREATE TABLE entity(${COLS.map(c => c === 'id' ? 'id TEXT PRIMARY KEY' : c).join(', ')}, tail TEXT) WITHOUT ROWID;
    CREATE TABLE alias(n INTEGER PRIMARY KEY, id TEXT NOT NULL, norm TEXT NOT NULL, core TEXT NOT NULL, former TEXT, listed INTEGER NOT NULL, size REAL NOT NULL);
    CREATE VIRTUAL TABLE words USING fts5(norm, content='', tokenize='unicode61', prefix='2 3');
    CREATE TABLE token(t TEXT PRIMARY KEY, first TEXT, len INTEGER, uses INTEGER) WITHOUT ROWID;
    CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;`);
}

/** Returns add(record). Call finish(meta) once at the end. */
export function writer(db) {
  const ent = db.prepare(`INSERT OR IGNORE INTO entity(${COLS.join(',')}, tail) VALUES(${COLS.map(() => '?').join(',')}, ?)`);
  const ali = db.prepare('INSERT INTO alias(id, norm, core, former, listed, size) VALUES(?,?,?,?,?,?)');
  const fts = db.prepare('INSERT INTO words(rowid, norm) VALUES(?,?)');
  const counts = new Map();
  let total = 0;
  const name = (r, text, former) => {
    const n = norm(text); if (!n) return;
    const { lastInsertRowid } = ali.run(r.id, n, core(n), former ? text : null, r.listed ? 1 : 0, r.listed && r.paidUp || 0);
    fts.run(lastInsertRowid, n);
    for (const w of n.split(' ')) if (w.length > 3) counts.set(w, (counts.get(w) ?? 0) + 1);
  };
  return {
    add(r) {
      const row = COLS.map(c => LISTS.has(c) ? JSON.stringify(r[c] ?? []) : c === 'listed' ? (r.listed == null ? null : +r.listed) : r[c] ?? null);
      if (!ent.run(...row, tail(r.id)).changes) return false;
      name(r, r.name, false);
      for (const f of r.formerNames ?? []) name(r, f.name, true);
      total++; return true;
    },
    finish(meta) {
      const tok = db.prepare('INSERT INTO token VALUES(?,?,?,?)');
      for (const [w, n] of counts) tok.run(w, w[0], w.length, n);
      db.exec('CREATE INDEX a_norm ON alias(norm); CREATE INDEX a_core ON alias(core); CREATE INDEX a_listed ON alias(norm) WHERE listed = 1; CREATE INDEX e_tail ON entity(tail); CREATE INDEX t_near ON token(first, len, uses); CREATE INDEX e_size ON entity(state, listed, paidUp);');
      const m = db.prepare('INSERT INTO meta VALUES(?,?)');
      for (const [k, v] of Object.entries({ ...meta, count: total })) m.run(k, String(v));
      return total;
    },
  };
}

export function openRegister({ dbPath, samplePath }) {
  let db;
  if (dbPath && existsSync(dbPath)) db = new DatabaseSync(dbPath, { readOnly: true });
  else {
    const sample = JSON.parse(readFileSync(samplePath, 'utf8'));
    db = new DatabaseSync(':memory:');
    createSchema(db);
    const w = writer(db), n = test => sample.records.filter(test).length;
    sample.records.forEach(w.add);
    w.finish({ mode: sample.mode, asOf: sample.asOf, source: sample.source, filings: n(r => r.source === 'Company filings'), listed: n(r => r.listed), llps: n(r => r.kind === 'LLP') });
  }
  return new Register(db);
}

export class Register {
  constructor(db) {
    this.db = db;
    this.meta = Object.fromEntries(db.prepare('SELECT k, v FROM meta').all().map(r => [r.k, r.v]));
    this.meta.count = Number(this.meta.count);
    const q = s => db.prepare(s);
    this.q = {
      id: q('SELECT * FROM entity WHERE id = ?'),
      tail: q('SELECT id, name FROM entity WHERE tail = ? AND id <> ? LIMIT 1'),
      exact: q('SELECT id, norm, core, former, listed, size FROM alias WHERE norm = ? OR core = ? LIMIT 60'),
      top: q('SELECT id, norm, core, former, listed, size FROM alias WHERE listed = 1 AND norm >= ? AND norm < ? ORDER BY norm LIMIT 60'),
      start: q('SELECT id, norm, core, former, listed, size FROM alias WHERE norm >= ? AND norm < ? ORDER BY norm LIMIT 60'),
      words: q('SELECT id, norm, core, former, listed, size FROM alias WHERE n IN (SELECT rowid FROM words WHERE words MATCH ? LIMIT 300)'),
      near: q('SELECT t, uses FROM token WHERE first = ? AND len = ? ORDER BY uses DESC LIMIT 1500'),
      uses: q('SELECT uses FROM token WHERE t = ?'),
      whole: q('SELECT 1 FROM alias WHERE core = ? LIMIT 1'),
      bigger: q('SELECT id, name, incorporated, paidUp FROM entity WHERE state = ? AND listed = 1 AND paidUp >= ? AND id <> ? ORDER BY paidUp LIMIT 6'),
      smaller: q('SELECT id, name, incorporated, paidUp FROM entity WHERE state = ? AND listed = 1 AND paidUp < ? AND id <> ? ORDER BY paidUp DESC LIMIT 6'),
    };
  }

  byId(id) { return shape(this.q.id.get(id)); }

  /** A company whose CIN differs only in the listing letter or industry code: the usual sign of an old CIN. */
  sameNumber(cin) { const r = this.q.tail.get(tail(cin), cin); return r ? { id: r.id, name: r.name } : null; }

  /** Up to six listed companies in the same state whose paid-up capital is closest. */
  near(r) {
    if (!r?.listed || !r.paidUp || !r.state) return [];
    const gap = x => Math.abs(Math.log(x.paidUp / r.paidUp));
    return [...this.q.bigger.all(r.state, r.paidUp, r.id), ...this.q.smaller.all(r.state, r.paidUp, r.id)].filter(x => x.paidUp > 0).sort((a, b) => gap(a) - gap(b)).slice(0, 6).map(x => ({ ...x }));
  }

  /** Every CIN and LLPIN with its name, or null when there are too many to hand out. */
  names() {
    if (this.meta.count > NAME_LIMIT) return null;
    return Object.fromEntries(this.db.prepare('SELECT id, name FROM entity').all().map(r => [r.id, r.name]));
  }

  search(text, limit = 20) {
    const n = norm(text);
    const all = n.split(' ').filter(Boolean).slice(0, MAX_WORDS);
    const words = all.filter(w => !LEGAL.has(w));
    if (!words.length || words.every(w => FILLER.has(w))) return { rows: [], generic: true, more: false };
    const c = words.join(' ');
    const seen = new Map();
    const take = rows => { for (const r of rows) { const s = score(r, n, c, all); const old = seen.get(r.id); if (!old || s < old.s) seen.set(r.id, { ...r, s }); } };
    take(this.q.exact.all(n, c));
    take(this.q.top.all(c, c + '\uFFFF'));                            // listed companies are never crowded out by small ones
    take(this.q.start.all(c, c + '\uFFFF'));
    if (seen.size < 60) take(this.q.words.all(words.map(w => (w.length > 1 ? `"${w}"*` : `"${w}"`)).join(' AND ')));   // words are [A-Z0-9]+ only; one letter as a prefix would match half the register
    // Someone who types "Private Limited" or "LLP" means it.
    const kinds = all.filter(w => w === 'PRIVATE' || w === 'LLP');
    let hits = [...seen.values()];
    if (kinds.length) { const strict = hits.filter(h => kinds.every(k => ` ${h.norm} `.includes(` ${k} `))); if (strict.length) hits = strict; }
    hits.sort((a, b) => a.s - b.s || b.listed - a.listed || b.size - a.size || a.norm.length - b.norm.length || (a.norm < b.norm ? -1 : 1));
    const rows = hits.slice(0, limit).map(h => ({ ...shape(this.q.id.get(h.id)), matchedFormer: h.former ?? null, fullName: h.norm === n, exact: h.norm === n || (h.core === c && all.length === words.length) }));
    return { rows, generic: false, more: hits.length > limit };
  }

  /** "Did you mean": swap each word for a near one that is used more often. */
  suggestSpelling(text) {
    const words = norm(text).split(' ').filter(Boolean).slice(0, MAX_WORDS);
    let changed = false, tried = 0;                                  // spelling is the costliest thing we do, so it has a ceiling
    const out = words.map(w => {
      if (w.length < 4 || w.length > 30 || FILLER.has(w) || ++tried > 4) return w;
      const max = w.length > 7 ? 2 : 1;
      const own = this.q.uses.get(w)?.uses ?? 0;
      // "Infosis" is a word on the register, but only "Infosys" is a whole company name.
      const alone = words.length === 1 && own > 0 && !this.q.whole.get(w);
      let best = null;
      const similar = []; for (let n = w.length - max; n <= w.length + max; n++) similar.push(...this.q.near.all(w[0], n));
      for (const { t, uses } of similar) {
        if (t === w || (own && uses < own * 5 && !alone)) continue;
        const d = distance(w, t, max);
        if (d <= max && alone && uses < own * 5 && !this.q.whole.get(t)) continue;
        if (d <= max && (!best || d < best.d || (d === best.d && uses > best.uses))) best = { t, d, uses };
      }
      if (!best) return w;
      changed = true; return best.t;
    });
    if (!changed) return null;
    const fixed = core(out.join(' '));
    return this.search(fixed, 1).rows.length ? fixed : null;
  }
}

function score(r, n, c, all) {
  let s = r.norm === n ? 0 : r.core === c ? 1 : r.norm.startsWith(c + ' ') ? 2 : r.norm.startsWith(c) ? 3 : 4;
  if (s > 1 && r.listed && bare(r.core) === bare(c)) s = 1.2;                     // "Titan" is Titan Company Limited
  if (r.former) s += 0.5;
  return s;
}

function shape(r) {
  if (!r) return null;
  const o = Object.fromEntries(COLS.map(c => [c, r[c]]));
  o.listed = r.listed == null ? null : !!r.listed;
  for (const c of LISTS) try { o[c] = JSON.parse(r[c] ?? '[]'); } catch { o[c] = []; }
  return o;
}

/** Damerau-Levenshtein, giving up once it passes max. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, row[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      row.push(v); if (v < low) low = v;
    }
    if (low > max) return max + 1;
    p2 = p; p = row;
  }
  return p[b.length];
}
