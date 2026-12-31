// Collects the listed companies from the official MCA company master data on data.gov.in.
//   npm run official
// It asks for your own free API key (data.gov.in, My Account). The key is used for this run only: it is not saved or shown.
// It writes data/official-listed.json and changes nothing else.
import { renameSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const API = 'https://api.data.gov.in/resource/4dbe5667-7b6b-41d7-82af-211562424d9a';
const wait = ms => new Promise(r => setTimeout(r, ms));
export const num = n => Number(n).toLocaleString('en-IN');

/** One page of rows. Errors never repeat the address, because the key is in it. */
async function page({ key, get, filters, limit, offset, pause }) {
  const q = new URLSearchParams({ 'api-key': key, format: 'json', limit, offset, ...Object.fromEntries(Object.entries(filters).map(([k, v]) => [`filters[${k}]`, v])) });
  for (let n = 1; ; n++) {
    let r = null;
    try { r = await get(`${API}?${q}`, { signal: AbortSignal.timeout(40000) }); } catch { /* tried again below */ }
    if (r?.status === 401 || r?.status === 403) throw new Error('data.gov.in did not accept this key. Copy it again from My Account.');
    if (r?.ok) { const d = await r.json().catch(() => null); if (Array.isArray(d?.records) && Number.isFinite(Number(d.total))) return { rows: d.records, total: Number(d.total), updated: d.updated_date ?? null }; }
    if (n === 4) throw new Error(`data.gov.in is not answering${r ? ` (${r.status})` : ''}. Try again later.`);
    await wait(pause * 4 * n);
  }
}

/** Every listed company, or those of one state. Asks for 1,000 at a time and takes what it is given. */
export async function collect({ key, state, get = fetch, pause = 600, log = () => {} }) {
  const filters = { Listingstatus: 'Listed', ...(state && { CompanyStateCode: state }) }, byId = new Map();
  let offset = 0, total = Infinity, updated = null;
  while (offset < total) {
    const p = await page({ key, get, filters, limit: 1000, offset, pause });
    if (total !== Infinity && p.total !== total) throw new Error('The official file changed while it was being read. Run this again.');
    ({ total, updated } = p);
    if (!p.rows.length) break;
    if (p.rows.length <= 10 && total > 200) throw new Error('This key gives only 10 records at a time, so it is a sample key. Use your own key from My Account.');
    for (const r of p.rows) if (r.CIN) byId.set(String(r.CIN).trim().toUpperCase(), r);
    offset += p.rows.length; log(`${num(offset)} of ${num(total)} read`);
    if (offset < total) await wait(pause);
  }
  if (offset < total) throw new Error(`Only ${num(offset)} of ${num(total)} records arrived. Run this again.`);
  return { updated, total, rows: [...byId.values()] };
}

/** Asks without showing what is typed. */
export function ask(text, input = process.stdin, output = process.stdout) {
  return new Promise(done => {
    const rl = createInterface({ input, output, terminal: input.isTTY });
    rl.question(text, a => { rl.close(); output.write('\n'); done(a.trim()); });
    if (input.isTTY) rl._writeToOutput = () => {};
    rl.on('SIGINT', () => { output.write('\n'); process.exit(1); });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf('--state'), state = k > 0 ? process.argv[k + 1] : undefined;
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data', state ? `official-listed-${state.replace(/[^a-z]+/gi, '-')}.json` : 'official-listed.json');
  try {
    const key = await ask('Paste your data.gov.in API key, then press Enter (it stays hidden): ');
    if (!/^[0-9a-z]{20,100}$/i.test(key)) throw new Error('That does not look like an API key. It is one long string of letters and numbers.');
    const got = await collect({ key, state, log: t => console.log(t) });
    writeFileSync(out + '.tmp', JSON.stringify({ readOn: new Date().toLocaleDateString('en-CA'), ...got })); renameSync(out + '.tmp', out);
    console.log(`Done. ${num(got.rows.length)} listed companies saved. The site has not changed yet.`);
  } catch (e) { console.error(`Stopped: ${e.message}`); process.exitCode = 1; }
}
