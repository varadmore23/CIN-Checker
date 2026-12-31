import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { DatabaseSync } from 'node:sqlite';
import { createSchema, openRegister, Register, writer, distance, norm } from '../lib/register.js';
import { importCsv, isoDate } from '../scripts/import-register.js';
import { lookup } from '../lib/service.js';
import { decode } from '../public/js/cin.js';

let app, base;
const held = openRegister({ samplePath: 'data/sample.json' });                    // opened once: it takes a second
before(async () => { app = createApp({ register: held, rate: { burst: 1e6, perSecond: 1e6 } }); await new Promise(r => app.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${app.address().port}`; });
after(() => { app.closeAllConnections(); app.close(); });
const look = async q => (await fetch(`${base}/api/lookup?q=${encodeURIComponent(q)}`)).json();
const raw = text => new Promise((ok, no) => { const s = net.connect(app.address().port, '127.0.0.1', () => s.write(text)); let d = ''; s.on('data', x => d += x); s.on('end', () => ok(d)); s.on('error', no); setTimeout(() => { s.end(); }, 300); });

test('CIN gives its own record', async () => { const r = await look('l85110 ka1981plc013115'); assert.equal(r.type, 'record'); assert.equal(r.record.name, 'INFOSYS LIMITED'); assert.equal(r.q, 'l85110 ka1981plc013115'); });
test('CIN not in the data gives no record, only a named pointer', async () => {
  const r = await look('U85110KA1981PLC013115');
  assert.equal(r.type, 'none'); assert.equal(r.record, undefined); assert.equal(r.similar.id, 'L85110KA1981PLC013115');
});
test('made-up CIN', async () => { const r = await look('U99999KA2024PTC999999'); assert.equal(r.type, 'none'); assert.equal(r.similar, null); });
test('future year is noted', async () => assert.match((await look('U72200KA2087PTC123456')).notes.join(), /future/));
test('old name leads to the current company and says so', async () => { const r = await look('Zomato Limited'); assert.equal(r.type, 'record'); assert.equal(r.record.name, 'ETERNAL LIMITED'); assert.equal(r.was, 'ZOMATO LIMITED'); });
test('partial old name lists choices', async () => { const r = await look('zomato'); assert.equal(r.type, 'list'); assert.equal(r.items.length, 3); assert.equal(r.items[0].name, 'ETERNAL LIMITED'); });
test('typo offers the right spelling', async () => { assert.equal((await look('Infosis')).didYouMean, 'INFOSYS'); assert.equal((await look('Relience Industries')).didYouMean, 'RELIANCE INDUSTRIES'); });
test('one company with exactly that name opens, and the others are mentioned', async () => { const r = await look('infosys'); assert.equal(r.record.name, 'INFOSYS LIMITED'); assert.ok(r.others.some(o => o.name === 'HCL INFOSYSTEMS LIMITED')); assert.deepEqual((await look('Infosys Limited')).others, []); });
test('a different legal form is not treated as the same company', async () => assert.equal((await look('Infosys Pvt Ltd')).type, 'list'));
test('ampersand and LLP', async () => { assert.equal((await look('Deloitte Haskins & Sells LLP')).record.id, 'AAB-8737'); assert.equal((await look('aab8737')).record.id, 'AAB-8737'); });
test('generic words', async () => { for (const q of ['Private Limited', 'India', 'the company']) assert.equal((await look(q)).kind, 'generic', q); });
test('search syntax is only text', async () => { for (const q of ['NEAR(a b)', '"infosys" OR "tata"', 'inf* NOT x', "' OR 1=1 --", 'norm:infosys', '^infosys', 'a AND', '{}']) { const r = await look(q); assert.ok(['none', 'list', 'record', 'invalid'].includes(r.type), q); } });
test('private numbers get no search', async () => { for (const q of ['ABCDE1234F', '1234 5678 9012', '29AABCI1234F1Z5']) assert.equal((await look(q)).type, 'invalid'); });
test('missing, repeated and huge q', async () => {
  assert.equal((await (await fetch(base + '/api/lookup')).json()).kind, 'empty');
  assert.equal((await (await fetch(base + '/api/lookup?q=infosys&q=tata')).json()).record.name, 'INFOSYS LIMITED');
  assert.equal((await fetch(base + '/api/lookup?q=' + 'a'.repeat(5000))).status, 414);
});
test('suggest', async () => { const r = await (await fetch(base + '/api/suggest?q=tata')).json(); assert.equal(r.items.length, 7); assert.ok(r.items.every(x => /TATA/.test(x.name))); assert.deepEqual((await (await fetch(base + '/api/suggest?q=')).json()).items, []); });
test('only listed files are served', async () => {
  for (const p of ['/../server.js', '/..%2fserver.js', '/%2e%2e/package.json', '/data/sample.json', '/lib/register.js', '/js/', '/.env', '/index.html%00.js', '//etc/passwd', '/check/']) {
    const r = await raw(`GET ${p} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`); assert.match(r, /^HTTP\/1\.1 (404|400)/, p); assert.doesNotMatch(r, /openRegister/, p);
  }
});
test('every reply has the security headers, even to broken requests', async () => {
  const c = 'Connection: close\r\n', h = `Host: x\r\n${c}`;
  for (const [code, t] of [[400, 'nonsense\r\n\r\n'], [400, `GET / HTTP/1.1\r\n${c}\r\n`], [431, `GET / HTTP/1.1\r\n${h}X: ${'a'.repeat(20000)}\r\n\r\n`], [417, `GET / HTTP/1.1\r\n${h}Expect: foo\r\n\r\n`], [404, `GET /% HTTP/1.1\r\n${h}\r\n`], [302, `GET /company?q=100% HTTP/1.1\r\n${h}\r\n`], [200, `GET /check?q=100% HTTP/1.1\r\n${h}\r\n`], [405, `POST / HTTP/1.1\r\n${h}\r\n`]]) {
    const r = await raw(t); assert.match(r, new RegExp(`^HTTP/1\\.1 ${code}`), t.slice(0, 40)); assert.match(r, /default-src 'none'/, String(code)); assert.match(r, /nosniff/); assert.match(r, /no-referrer/); assert.doesNotMatch(r, /server\.js|v22/);
  }
});
test('clients that stop reading are dropped', async () => {
  const a = createApp({ idle: 300 }); await new Promise(r => a.listen(0, '127.0.0.1', r));
  const s = net.connect(a.address().port, '127.0.0.1'); s.on('error', () => {}); s.pause(); s.write('GET /fonts/red-hat-text-latin-wght-normal.woff2 HTTP/1.1\r\nHost: x\r\n\r\n'.repeat(400));
  await new Promise(r => setTimeout(r, 1500)); assert.equal(await new Promise(r => a.getConnections((_, n) => r(n))), 0); s.destroy(); a.close();
});
test('text from the database is not treated as markup in pages', async () => {
  const reg = openRegister({ samplePath: 'data/sample.json' }); reg.meta.mode = 'full'; reg.meta.source = '"><img src=x><b id=injected>';
  const a = createApp({ register: reg }); await new Promise(r => a.listen(0, '127.0.0.1', r)); const t = await (await fetch(`http://127.0.0.1:${a.address().port}/data`)).text();
  assert.doesNotMatch(t, /<b id=injected>/); assert.match(t, /&#60;b id=injected/); a.closeAllConnections(); a.close();
});
test('a long misspelled search on a big register stays quick', () => {
  const db = new DatabaseSync(':memory:'); createSchema(db); const w = writer(db); db.exec('BEGIN'); const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', word = n => 'S' + [...Array(6)].map(() => L[(n = (n * 1103515245 + 12345) >>> 0) % 26]).join('');
  for (let i = 0; i < 60000; i++) w.add({ id: `U72200KA2020PTC${String(i).padStart(6, '0')}`, kind: 'Company', name: `${word(i)} ${word(i + 1e6)} PRIVATE LIMITED` }); w.finish({ mode: 'full', asOf: '2026-01-01', source: 'x' }); db.exec('COMMIT');
  const reg = new Register(db), t = performance.now(); for (let i = 0; i < 10; i++) reg.suggestSpelling('SAMAKANAQ SAMAKANAW SAMAKANAE SAMAKANAR SAMAKANAT SAMAKANAY SAMAKANAU SAMAKANAI'); const ms = (performance.now() - t) / 10; assert.ok(ms < 80, `${ms} ms each`);
});
test('bad requests do not crash it', async () => {
  assert.match(await raw('GET /api/lookup?q=%E0%A4%A HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), /^HTTP\/1\.1 400/);
  assert.match(await raw('nonsense\r\n\r\n'), /400/);
  assert.equal((await fetch(base + '/api/lookup?q=x', { method: 'POST', body: 'x' })).status, 405);
  assert.equal((await fetch(base + '/api/meta')).status, 200);
});
test('security headers on every kind of reply', async () => {
  for (const p of ['/api/meta', '/nope', '/js/cin.js']) { const r = await fetch(base + p); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/); assert.doesNotMatch(r.headers.get('content-security-policy'), /unsafe/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.equal(r.headers.get('x-powered-by'), null); }
});
test('rate limit', async () => {
  const a = createApp({ rate: { burst: 5, perSecond: 0.001 } }); await new Promise(r => a.listen(0, '127.0.0.1', r));
  const u = `http://127.0.0.1:${a.address().port}/api/meta`; const codes = []; for (let i = 0; i < 8; i++) codes.push((await fetch(u, { headers: { 'x-forwarded-for': `1.1.1.${i}` } })).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429, 429, 429]); a.closeAllConnections(); a.close();
});
test('distance and norm', () => { assert.equal(distance('INFOSIS', 'INFOSYS', 1), 1); assert.equal(distance('AB', 'ABCDE', 1), 2); assert.equal(distance('RECIEVE', 'RECEIVE', 1), 1); assert.equal(norm("Dr. Reddy's Lab. Pvt.Ltd."), 'DR REDDYS LAB PVTLTD'.replace('PVTLTD', 'PRIVATE LIMITED')); });
test('import builds a working register from either heading style', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cin-'));
  try {
    const db = path.join(dir, 'r.db'), csv = path.join(dir, 'a.csv');
    writeFileSync(csv, '\uFEFFCIN,CompanyName,CompanyStatus,CompanyClass,CompanyRegistrationdate_date,Listingstatus,CompanyStateCode\r\nU72200KA2020PTC123456,"ACME, ""WIDGETS"" PRIVATE LIMITED",Active,Private,2020-02-29,Unlisted,karnataka\r\nbad,ROW,Active,,,,\r\nU72200KA2020PTC123456,DUPLICATE,Active,,,,\r\nAAA0001,TEST LLP,Strike Off,,31/12/2009,,MH');
    assert.deepEqual(await importCsv(csv, db, '2026-08-05'), { total: 2, skipped: 2 });
    const r = openRegister({ dbPath: db });
    assert.equal(r.meta.mode, 'full'); const a = r.search('acme widgets').rows[0];
    assert.equal(a.name, 'ACME, "WIDGETS" PRIVATE LIMITED'); assert.equal(a.incorporated, '2020-02-29'); assert.equal(a.listed, false);
    assert.equal(r.byId('AAA-0001').incorporated, '2009-12-31'); assert.equal(r.byId('AAA-0001').state, 'Maharashtra'); r.db.close();
    const row = i => `U72200KA2020PTC${String(i).padStart(6, '0')},NAME ${i} LIMITED,Active,,,,\n`, head = 'CIN,CompanyName,CompanyStatus,CompanyClass,CompanyRegistrationdate_date,Listingstatus,CompanyStateCode\n', rows = Array.from({ length: 200 }, (_, i) => row(i + 1));
    writeFileSync(csv, head + rows.join('')); await importCsv(csv, db, '2026-08-05');
    writeFileSync(csv, head + rows.map((x, i) => (i === 10 ? x.replace('NAME', '"NAME') : x)).join('')); await assert.rejects(importCsv(csv, db, '2026-08-05'), /never closed/);
    writeFileSync(csv, head + rows.map((x, i) => (i === 10 ? x.replace('NAME', '"NAME') : i === 14 ? x.replace(/NAME (\d+) LIMITED/, '"NAME $1 LIMITED"') : x)).join('')); await assert.rejects(importCsv(csv, db, '2026-08-05'), /wrong place/);
    writeFileSync(csv, (head + rows.join('')).slice(0, 5000)); await assert.rejects(importCsv(csv, db, '2026-08-05'), /cut short|current data has 200/);
    writeFileSync(csv, head + rows.slice(0, 50).join('')); await assert.rejects(importCsv(csv, db, '2026-08-05'), /current data has 200/); assert.equal((await importCsv(csv, db, '2026-08-05', { allowFewer: true })).total, 50);
    writeFileSync(csv, 'a,b\n1,2'); await assert.rejects(importCsv(csv, db, '2026-08-05'), /Could not find/);
    assert.ok(existsSync(db)); assert.ok(!existsSync(db + '.tmp'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('the old search address leads to the main page and keeps the search', async () => {
  const r = await fetch(base + '/company?q=Tata%20Steel', { redirect: 'manual' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/check?q=Tata%20Steel'); assert.equal((await fetch(base + '/company')).url, base + '/check');
  assert.match(await raw('GET /company?q=a%0d%0aSet-Cookie:x HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), /Location: \/check\?q=a%0d%0aSet-Cookie:x\r\n/); assert.equal((await fetch(base + '/company//evil.example', { redirect: 'manual' })).status, 404);
});
test('names file: the same for everyone, small enough to send, and left out when there are too many', async () => {
  const r = await fetch(base + '/names.json'), names = await r.json(); assert.equal(names.L85110KA1981PLC013115, 'INFOSYS LIMITED'); assert.ok(Object.keys(names).length > 24000); assert.equal(names['AAT-0367'], 'KPMG ASSURANCE AND CONSULTING SERVICES LLP');
  const db = new DatabaseSync(':memory:'); createSchema(db); const w = writer(db); for (let i = 0; i < 30001; i++) w.add({ id: `U72200KA2020PTC${String(i).padStart(6, '0')}`, kind: 'Company', name: `N ${i}` }); w.finish({ mode: 'full', asOf: '2026-01-01', source: 'x' }); assert.equal(new Register(db).names(), null);
});
test('pages are compressed only for browsers that ask', async () => {
  const get = e => raw(`GET /names.json HTTP/1.1\r\nHost: x\r\n${e}Connection: close\r\n\r\n`);
  assert.match(await get('Accept-Encoding: gzip, br\r\n'), /Content-Encoding: gzip/); assert.doesNotMatch(await get(''), /Content-Encoding/); assert.doesNotMatch(await get('Accept-Encoding: gzip;q=0\r\n'), /Content-Encoding/);
  const r = await fetch(base + '/check'); assert.match(await r.text(), /Check a company, CIN or LLPIN/); assert.match(r.headers.get('vary'), /Accept-Encoding/);
});
test('company details: capital, office and similar companies, and no GST numbers', async () => {
  const { record: r, near } = await look('L85110KA1981PLC013115'); assert.equal(r.paidUp, 20287894150); assert.match(r.office, /560100/); assert.equal('gst' in r, false); assert.equal('gst' in (await look('Infosys')).record, false); assert.match((await look('L17110MH1973PLC019786')).record.office, /^3RD FLOOR, MAKER CHAMBERS IV/);
  assert.equal(near.length, 6); assert.ok(near.every(n => n.id !== r.id && n.id[0] === 'L' && n.id.slice(6, 8) === 'KA')); assert.deepEqual((await look('AAB-8737')).near, []);
});
test('every record in the preview set is sound', () => {
  const { records } = JSON.parse(readFileSync('data/sample.json', 'utf8')), AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', date = d => d == null || (isoDate(d) === d && d <= '2027-01-01' && d >= '1850');
  const digit = g => { let t = 0; for (let i = 0; i < 14; i++) { const p = AB.indexOf(g[i]) * (i % 2 ? 2 : 1); t += Math.floor(p / 36) + p % 36; } return AB[(36 - t % 36) % 36]; };
  assert.ok(records.length > 24000); assert.equal(new Set(records.map(r => r.id)).size, records.length); let gst = 0;
  for (const r of records) {
    assert.ok(decode(r.id) ? decode(r.id).wrong.length === 0 : /^[A-Z]{3}-\d{4}$/.test(r.id), r.id); assert.ok(r.name && r.source && r.seen, r.id); assert.ok(date(r.incorporated) && date(r.statusAsOf), r.id); if (r.status) assert.ok(r.statusAsOf || r.seen, r.id);
    for (const g of r.gst ?? []) { gst++; assert.match(g.id, /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/, r.id); assert.equal(digit(g.id), g.id[14], g.id); assert.ok(g.state && date(g.since), g.id); }
  }
  assert.ok(gst > 500);
});
test('sample testimonials are labelled as samples', async () => {
  const { sample, items } = JSON.parse(readFileSync('data/reviews.json', 'utf8')), t = await (await fetch(base + '/')).text();
  if (sample && items.length) { assert.match(t, /Sample quotes, not real customers/); assert.ok(items.every(i => !i.name), 'a sample quote must not carry a person\'s name'); }
});
test('gzip and ETag follow the HTTP rules, odd forms included', async () => {
  const get = h => raw(`GET /names.json HTTP/1.1\r\nHost: x\r\n${h}Connection: close\r\n\r\n`), tag = r => /ETag: (\S+)/.exec(r)[1];
  for (const e of ['gzip;Q=0', 'br, gzip;q=0;x=1', 'not-gzip', '*;q=0', 'gzip;q=0, *']) assert.doesNotMatch(await get(`Accept-Encoding: ${e}\r\n`), /Content-Encoding/, e);
  for (const e of ['gzip', 'GZIP;q=0.5', 'br, gzip', '*']) assert.match(await get(`Accept-Encoding: ${e}\r\n`), /Content-Encoding: gzip/, e);
  const plain = tag(await get('')), zip = tag(await get('Accept-Encoding: gzip\r\n')); assert.notEqual(plain, zip);
  for (const t of [plain, `W/${plain}`, `"a", ${plain}`, '*']) assert.match(await get(`If-None-Match: ${t}\r\n`), /^HTTP\/1.1 304/, t);
  assert.match(await get(`If-None-Match: ${zip}\r\nAccept-Encoding: gzip\r\n`), /^HTTP\/1.1 304/); assert.match(await get(`If-None-Match: ${zip}\r\n`), /^HTTP\/1.1 200/);
});
test('a testimonial is only text, and a sample never shows a name', async () => {
  const open = async reviews => { const a = createApp({ reviews, register: held }); await new Promise(r => a.listen(0, '127.0.0.1', r)); const t = await (await fetch(`http://127.0.0.1:${a.address().port}/`)).text(); a.close(); return t; };
  const items = [{ quote: '{{nav}} {{constructor}} $& <b>x</b>', name: 'Asha Example', role: 'Analyst', company: 'Firm' }];
  const s = await open({ sample: true, items }); assert.equal(s.match(/<nav/g).length, 1); assert.ok(s.includes('{{nav}} {{constructor}} $&#38; &#60;b&#62;x')); assert.ok(!s.includes('Asha Example'));
  assert.match(await open({ sample: false, items }), /Asha Example/); assert.doesNotMatch(await open({ sample: true, items: [] }), /id="reviews"|\{\{/);
});
test('names with dots, and names as invoices write them', async () => {
  for (const [q, name] of [["Dr. Reddy's Laboratories", /^DR\.REDDY'S/], ['Dr Reddys Laboratories Ltd', /^DR\.REDDY'S/], ['Mrs. Bectors Food Specialities Limited', /^MRS\.BECTORS/], ['J.G. Chemicals', /^J\.G\.CHEM/], ['K.S. Oils Limited', /^K\.S\.OILS/], ['M/s Infosys Limited', /^INFOSYS LIMITED$/], ['M/s. Tata Steel Ltd', /^TATA STEEL LIMITED$/]]) { const r = await look(q); assert.equal(r.type, 'record', q); assert.match(r.record.name, name); }
});
test('every company we hold opens by its exact name', async () => {
  const { records } = JSON.parse(readFileSync('data/sample.json', 'utf8')), reg = held, lost = [];
  for (const [i, r] of records.entries()) { if (i % 500 === 0) await new Promise(setImmediate); const d = lookup(reg, r.name); if (!(d.type === 'record' ? d.record.name === r.name : d.items?.some(i => i.id === r.id))) lost.push(r.name); } assert.deepEqual(lost, []);
});
test('private companies, LLPs and listed companies are all there, and hold nothing they should not', () => {
  const { records } = JSON.parse(readFileSync('data/sample.json', 'utf8')), n = f => records.filter(f).length;
  assert.ok(n(r => r.kind === 'LLP') > 9000); assert.ok(n(r => r.id.slice(12, 15) === 'PTC') > 7000); assert.ok(n(r => r.listed) > 2300); assert.ok(n(r => /^One person/.test(r.type)) > 600);
  for (const r of records) {
    const all = [r.name, r.office].join(' '); assert.ok(!/@|(?<!\d)[6-9]\d{9}(?!\d)/.test(r.office ?? ''), r.id); assert.doesNotMatch(all, /PrivateATE|<|undefined|Not Available/, r.id); assert.equal(r.name, r.name.trim(), r.id);
    if (/^One person/.test(r.type)) assert.equal(r.office, undefined, r.id);
    if (r.kind === 'LLP') assert.ok(r.listed === undefined && r.paidUp === undefined && r.authorised === undefined, r.id); else assert.equal(r.contribution, undefined, r.id);
    if (/^MCA/.test(r.source)) { assert.equal(r.status, undefined, r.id); assert.ok(!(r.paidUp > r.authorised), r.id); }
    if (r.source === 'MCA registrations') { const m = r.incorporated.slice(0, 7); assert.ok(r.kind === 'LLP' ? !['2016-03', '2016-04'].includes(m) : m !== '2018-02', r.id); if (['2016-06', '2016-07', '2017-11'].includes(m) && r.kind !== 'LLP') assert.equal(r.office, undefined, r.id); }
  }
});
test('large listed companies come before small ones with the same first word', async () => {
  for (const [q, name] of [['Reliance', 'RELIANCE INDUSTRIES LIMITED'], ['Adani', /^ADANI (POWER|PORTS|ENTERPRISES|ENERGY|GREEN)/], ['Titan', 'TITAN COMPANY LIMITED'], ['Bajaj', /^BAJAJ .* LIMITED$/], ['Tata', /^TATA .* LIMITED$/]]) { const first = (await look(q)).items[0].name; assert.ok(name.test ? name.test(first) : name === first, `${q}: ${first}`); }
});
test('a name that is really there is not called a spelling mistake', async () => { for (const q of ['Micron', 'CRED', 'Tata', 'Dreamplug']) assert.equal((await look(q)).didYouMean ?? null, null, q); });
test('an LLP and a private company open with what we hold, and a shared name is a choice', async () => {
  const l = (await look('AAT-0367')).record; assert.equal(l.kind, 'LLP'); assert.ok(l.contribution > 0 && l.state === 'Maharashtra' && !('gst' in l));
  const p = (await look('Zerodha Asset Management')).record; assert.equal(p.listed, false); assert.equal(p.source, 'MCA registrations');
  const t = await look('Tata Motors Limited'); assert.equal(t.type, 'list'); assert.deepEqual(t.items.map(i => i.id).sort(), ['L28920MH1945PLC004520', 'L29102MH2024PLC427506']);
});
test('an LLPIN that could be a date says so', async () => { assert.match((await look('Mar-2021')).notes[0], /could also be a date/); assert.deepEqual((await look('AAB-4821')).notes, []); });
test('dates', () => { assert.equal(isoDate('31-12-2009'), '2009-12-31'); assert.equal(isoDate('2021-02-30'), null); assert.equal(isoDate('NA'), null); });
