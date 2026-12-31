// Builds data/register.db from the MCA company master data CSV.
//   npm run import -- path/to/file.csv --as-of 2026-08-05
import { copyFileSync, createReadStream, existsSync, renameSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createSchema, writer } from '../lib/register.js';
import { isCin, STATES } from '../public/js/cin.js';

// Column headings differ between editions of the file, so match on letters only.
const FIELDS = {
  id: ['cin', 'corporateidentificationnumber', 'llpin', 'cinllpin'],
  name: ['companyname', 'llpname', 'nameofcompany', 'companyllpname'],
  status: ['companystatus', 'llpstatus', 'status'],
  cls: ['companyclass', 'class'],
  category: ['companycategory', 'category'],
  incorporated: ['companyregistrationdatedate', 'companyregistrationdate', 'dateofregistration', 'dateofincorporation'],
  listed: ['listingstatus', 'listed'],
  registrar: ['companyroccode', 'registrarofcompanies', 'roccode', 'roc'],
  state: ['companystatecode', 'registeredstate', 'state'],
  sub: ['companysubcategory', 'subcategory'],
  office: ['registeredofficeaddress', 'address'],
  authorised: ['authorizedcapital', 'authorizedcap', 'authorisedcapital'],
  paidUp: ['paidupcapital'],
  activity: ['companyindustrialclassification', 'principalbusinessactivityaspercin', 'principalbusinessactivity'],
};

export async function* parseCsv(chunks) {
  let row = [], cell = '', quoted = false, wasQuote = false, first = true, n = 1;
  for await (let chunk of chunks) {
    if (first) { chunk = chunk.replace(/^\uFEFF/, ''); first = false; }
    for (const ch of chunk) {
      if (quoted) {
        if (wasQuote) { wasQuote = false; if (ch === '"') { cell += '"'; continue; } quoted = false; if (!',\r\n '.includes(ch)) throw new Error(`Row ${n} has a quote in the wrong place, so rows after it could be lost. Nothing was changed.`); }
        else if (ch === '"') { wasQuote = true; continue; } else { cell += ch; if (cell.length > 5000) throw new Error(`Row ${n} has a quote that is never closed. Nothing was changed.`); continue; }
      }
      if (ch === '"' && cell === '') quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); cell = ''; if (row.length > 1 || row[0] !== '') yield row; row = []; n++; }
      else if (ch !== '\r') cell += ch;
    }
  }
  if (quoted && !wasQuote) throw new Error(`Row ${n} has a quote that is never closed. The file may be cut short. Nothing was changed.`);
  if (cell !== '' || row.length) { row.push(cell); yield row; }
}

export function isoDate(s) {
  s = String(s ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return valid(m[1], m[2], m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); if (m) return valid(m[3], m[2].padStart(2, '0'), m[1].padStart(2, '0'));
  return null;
}
const valid = (y, m, d) => { const t = new Date(`${y}-${m}-${d}T00:00:00Z`); return !isNaN(t) && t.toISOString().startsWith(`${y}-${m}-${d}`) ? `${y}-${m}-${d}` : null; };
const rupees = s => { const n = Number(String(s ?? '').replace(/[,\s]/g, '')); return s && Number.isFinite(n) && n >= 0 && n < 1e15 ? Math.round(n) : null; };
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());

/** The count in the database being replaced, or 0. */
function countIn(dbPath) {
  if (!existsSync(dbPath)) return 0;
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try { return Number(db.prepare("SELECT v FROM meta WHERE k = 'count'").get()?.v ?? 0); } catch { return 0; } finally { db.close(); }
}

export async function importCsv(csvPath, dbPath, asOf, { allowFewer = false } = {}) {
  const tmp = dbPath + '.tmp';
  rmSync(tmp, { force: true });
  const db = new DatabaseSync(tmp);
  db.exec('PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;');
  createSchema(db);
  const w = writer(db);
  let col = null, skipped = 0, n = 0, width = 0, short = false;
  db.exec('BEGIN');
  try {
    for await (const row of parseCsv(createReadStream(csvPath, { encoding: 'utf8' }))) {
      if (!col) {
        width = row.length;
        const head = row.map(h => h.toLowerCase().replace(/[^a-z]/g, ''));
        col = Object.fromEntries(Object.entries(FIELDS).map(([k, names]) => [k, head.findIndex(h => names.includes(h))]));
        if (col.id < 0 || col.name < 0) throw new Error(`Could not find the CIN and company name columns. Headings read: ${row.slice(0, 20).join(', ')}`);
        continue;
      }
      short = row.length < width;
      const get = k => (col[k] < 0 ? '' : (row[col[k]] ?? '').trim());
      let id = get('id').toUpperCase().replace(/\s/g, '');
      if (/^[A-Z]{3}\d{4}$/.test(id)) id = id.slice(0, 3) + '-' + id.slice(3);
      const llp = /^[A-Z]{3}-\d{4}$/.test(id), name = get('name');
      if ((!isCin(id) && !llp) || !name) { skipped++; continue; }
      const st = get('state'), listed = get('listed').toLowerCase();
      const added = w.add({
        id, kind: llp ? 'LLP' : 'Company', name, status: get('status') || null, statusAsOf: asOf,
        type: [get('cls') && title(get('cls')) + ' company', get('category').toLowerCase()].filter(Boolean).join(', ') || null,
        incorporated: isoDate(get('incorporated')), listed: /^(listed|yes|y)$/.test(listed) ? true : /^(unlisted|no|n)$/.test(listed) ? false : null,
        registrar: get('registrar') || null, state: STATES[st.toUpperCase()] ?? (st ? title(st) : null), activity: get('activity') || null, formerNames: [],
        category: get('sub') || null, office: get('office') || null, authorised: rupees(get('authorised')), paidUp: rupees(get('paidUp')), source: 'MCA Company Master Data, data.gov.in',
      });
      if (!added) skipped++;
      if (++n % 250000 === 0) console.log(`${n.toLocaleString('en-IN')} rows read`);
    }
    if (!col) throw new Error('The file is empty.');
    const total = w.finish({ mode: 'full', asOf, source: 'MCA Company Master Data, data.gov.in' });
    if (!total) throw new Error('No usable rows were found.');
    if (short) throw new Error('The last row is incomplete, so the file may be cut short. Nothing was changed.');
    const before = countIn(dbPath);
    if (!allowFewer && total < before * 0.95) throw new Error(`This file has ${total.toLocaleString('en-IN')} companies but the current data has ${before.toLocaleString('en-IN')}. Nothing was changed. If that is right, run it again with --allow-fewer.`);
    db.exec('COMMIT'); db.close();
    try { renameSync(tmp, dbPath); } catch (e) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      copyFileSync(tmp, dbPath + '.new'); rmSync(tmp, { force: true });
      throw new Error(`The site is using the old data. Stop it, then rename ${path.basename(dbPath)}.new to ${path.basename(dbPath)}.`);
    }
    return { total, skipped };
  } catch (e) { try { db.close(); } catch {} rmSync(tmp, { force: true }); throw e; }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), k = args.indexOf('--as-of');
  const asOf = k >= 0 ? isoDate(args.splice(k, 2)[1]) : null;
  const f = args.indexOf('--allow-fewer'), allowFewer = f >= 0 && !!args.splice(f, 1);
  const file = args[0];
  if (!file || !asOf || !existsSync(file)) {
    console.error('Usage: npm run import -- file.csv --as-of YYYY-MM-DD\nUse the date the data was published for, so the site can show how old it is.');
    process.exit(1);
  }
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/register.db');
  importCsv(file, out, asOf, { allowFewer }).then(r => console.log(`Done. ${r.total.toLocaleString('en-IN')} companies indexed, ${r.skipped.toLocaleString('en-IN')} rows skipped. Compare that with the number of rows in the file you downloaded, then restart the server.`),
    e => { console.error('Import failed:', e.message); process.exit(1); });
}
