import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { ask, collect } from '../scripts/fetch-official.js';
import { replace, toRecord } from '../scripts/use-official.js';

/** A stand-in for data.gov.in that hands out at most `cap` rows at a time. */
const site = (n, cap, twist = () => null) => { let calls = 0; const seen = []; return { seen, get: async url => { const q = new URL(url).searchParams, at = +q.get('offset'); seen.push(q); const t = twist(++calls, at); if (t) return t; return Response.json({ total: n, updated_date: '2026-12-31T00:00:00Z', records: Array.from({ length: Math.max(0, Math.min(cap, +q.get('limit'), n - at)) }, (_, i) => ({ CIN: ` l${at + i} ` })) }); } }; };
const run = (s, more) => collect({ key: 'k'.repeat(40), get: s.get, pause: 1, ...more });

test('reads every page, however many rows it is given', async () => { for (const cap of [1000, 500, 137]) { const s = site(2345, cap), r = await run(s); assert.equal(r.rows.length, 2345); assert.equal(r.updated, '2026-12-31T00:00:00Z'); assert.equal(s.seen.length, Math.ceil(2345 / cap)); assert.ok(s.seen.every(q => q.get('filters[Listingstatus]') === 'Listed')); } });
test('one state, and none', async () => { const s = site(24, 10); assert.equal((await run(s, { state: 'goa' })).rows.length, 24); assert.equal(s.seen[0].get('filters[CompanyStateCode]'), 'goa'); assert.equal((await run(site(0, 10))).rows.length, 0); });
test('the sample key is not used to collect everything', async () => { const s = site(9343, 10); await assert.rejects(run(s), /sample key/); assert.equal(s.seen.length, 1); });
test('a refused key, a file that changes and a short answer all stop it, and no message shows the key', async () => {
  for (const [s, re] of [[site(50, 25, () => new Response('', { status: 403 })), /did not accept/], [site(2000, 1000, n => (n === 2 ? Response.json({ total: 2001, records: [{ CIN: 'x' }] }) : null)), /changed while/], [site(2000, 1000, n => (n === 2 ? Response.json({ total: 2000, records: [] }) : null)), /Only 1,000 of 2,000/], [{ get: async u => { throw new Error(u); } }, /not answering/], [site(5, 5, () => new Response('<html>', { status: 200 })), /not answering/]])
    await assert.rejects(run(s), e => re.test(e.message) && !e.message.includes('kkkk'));
});
test('a passing fault is tried again', async () => { assert.equal((await run(site(1500, 1000, n => (n === 2 ? new Response('', { status: 502 }) : null)))).rows.length, 1500); });
test('the key is read but never shown', async () => {
  const input = Object.assign(new PassThrough(), { isTTY: true, setRawMode() {} }), output = new PassThrough(); let shown = ''; output.on('data', d => { shown += d; });
  const got = ask('Key: ', input, output); for (const ch of '579b464db66e') input.write(ch); input.write('\r'); assert.equal(await got, '579b464db66e'); assert.match(shown, /Key: /); assert.doesNotMatch(shown, /579|b464|66e/);
});
const row = more => ({ CIN: 'L65921GA1967PLC000157', CompanyName: 'Zuari  Industries Limited', CompanyROCcode: 'ROC Goa', CompanyCategory: 'Company limited by shares', CompanySubCategory: 'Non-government company', CompanyClass: 'Public', AuthorizedCapital: '3657500000.00', PaidupCapital: '347811840.00', CompanyRegistrationdate_date: '1967-05-12', Registered_Office_Address: 'JAI KISAAN CLUB,,  MORMUGAO,Goa,403726-India', Listingstatus: 'Listed', CompanyStatus: 'Active', CompanyStateCode: 'goa', CompanyIndustrialClassification: 'Finance', ...more });
test('an official row becomes a record, and what is not given stays out', () => {
  const r = toRecord(row(), '2027-01-01'); assert.deepEqual([r.name, r.status, r.type, r.registrar, r.state, r.office, r.paidUp, r.listed, r.incorporated], ['ZUARI INDUSTRIES LIMITED', 'Active', 'Public company limited by shares', 'Registrar of Companies, Goa', 'Goa', 'JAI KISAAN CLUB, MORMUGAO, Goa, 403726', 347811840, true, '1967-05-12']); assert.ok(!('statusAsOf' in r));
  const s = toRecord(row({ CompanyStatus: 'NA', PaidupCapital: '0.00', CompanyRegistrationdate_date: '2087-01-01', Registered_Office_Address: 'CALL 9876543210, GOA', CompanyIndustrialClassification: null }), '2027-01-01'); for (const k of ['status', 'paidUp', 'incorporated', 'office', 'activity']) assert.ok(!(k in s), k);
  for (const [code, id, state] of [['orissa', 'L65921OR1967PLC000157', 'Odisha'], ['pondicherry', 'L65921PY1967PLC000157', 'Puducherry'], ['chattisgarh', 'L65921CT1967PLC000157', 'Chhattisgarh'], ['jammu & kashmir', 'L65921JK1967PLC000157', 'Jammu and Kashmir'], ['', 'L65921TZ1967PLC000157', 'Tamil Nadu']]) assert.equal(toRecord(row({ CIN: id, CompanyStateCode: code }), '2027-01-01').state, state);
  assert.equal(toRecord(row({ CIN: 'L65921' }), '2027-01-01'), null); assert.equal(toRecord(row({ CompanyName: ' ' }), '2027-01-01'), null);
});
test('only IncorpX records are replaced: by the same number, by its new number, or not at all', () => {
  const held = [{ id: 'L65921GA1967PLC000157', name: 'OLD', source: 'IncorpX' }, { id: 'L11111GA1999PLC000002', name: 'MOVED', source: 'IncorpX' }, { id: 'L11111GA1999PLC000003', name: 'GONE', source: 'IncorpX' }, { id: 'AAA-0001', name: 'KEEP', source: 'MCA registrations' }];
  const { records, report } = replace(held, [row(), row({ CIN: 'L22222GA1999PLC000002', CompanyName: 'MOVED LIMITED' })], '2027-01-01');
  assert.deepEqual(records.map(r => r.name), ['ZUARI INDUSTRIES LIMITED', 'MOVED LIMITED', 'KEEP']); assert.equal(records[2], held[3]); assert.equal(report.replaced, 2); assert.deepEqual(report.missing, [['L11111GA1999PLC000003', 'GONE']]); assert.equal(report.newNumber[0][1], 'L22222GA1999PLC000002'); assert.ok(records.every(r => r.source !== 'IncorpX' && !r.gst));
});
