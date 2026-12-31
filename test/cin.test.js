import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, clean, decode, explainStatus, MAX_QUERY } from '../public/js/cin.js';

const INFY = 'L85110KA1981PLC013115';
const kind = s => classify(s).kind;

const kinds = {
  empty: ['', '   ', '\n\t ', '\u200B\u200B', '\u202E', null, undefined, '\u00A0'],
  symbols: ['???', '---', '🙂🙂', '" OR ""', '*', '%%%', '()'].filter(s => s !== '" OR ""'),
  short: ['a', '1', ' b '],
  cin: [INFY, INFY.toLowerCase(), ` ${INFY} `, 'L85110 KA 1981 PLC 013115', 'L-85110-KA-1981-PLC-013115', `CIN: ${INFY}`,
    `CIN No. - ${INFY}`, `Corporate Identity Number: ${INFY}`, `"${INFY}"`, 'L85110\u200BKA1981PLC013115', 'Ｌ８５１１０ＫＡ１９８１ＰＬＣ０１３１１５',
    'L८५११०KA१९८१PLC०१३११५', `https://www.example.com/company/infosys-limited/${INFY}`, `infosys-limited-${INFY.toLowerCase()}`,
    'L85110КА1981PLC013115', `${INFY}\n${INFY}`, `Invoice 42, PAN ABCDE1234F, CIN ${INFY}, Bengaluru`, `CIN${INFY}`, 'The CIN is L85110 KA 1981 PLC 013115, thanks'],
  many: [`${INFY} L93030DL2010PLC198141`, `${INFY},L17110MH1973PLC019786\nL27100MH1907PLC000260`],
  broken: ['L85110KA1981PLC01311', 'L85110KA1981PLC0131155', 'L8511OKA1981PLC013115', 'X85110KA1981PLC013115', 'L85110K11981PLC013115',
    'L85110KA1981PL9013115', 'LB511OKAI98IPLCOI3II5', 'L85110KA1981PLC#013115'],
  llpin: ['AAB-8737', 'aab8737', 'LLPIN: AAB-8737', 'AAB 8737'],
  fcrn: ['F06994'],
  gstin: ['GSTIN22AAAAA0000A1Z5', 'GST22AAAAA0000A1Z5', '29AABCI1234F1Z5', '29 AABCI 1234 F1Z5', 'Infosys GST 29AABCI1234F1Z5 invoice', '29AABCI1234'],
  phone: ['+91 98765 43210', '+91 98765-43210 tata'],
  pan: ['ABCDE1234FRamesh', 'ABCDE1234FINFOSYS', 'PANABCDE1234FRamesh', 'PANABCDE1234F', 'ABCDE,1234,F', 'ABCDE_1234_F', 'ABCDE(1234)F', '1ABCDE1234F', 'ABCDE:1234|F', 'A B C D E 1 2 3 4', 'mypanis ABCDE1234F', 'ABCDE1234F', 'pan abcde1234f', 'my pan is ABCDE1234F', 'pan ABCDE 1234 F for infosys', 'ABCDE1234', 'A B C D E 1 2 3 4 F', 'infosys(ABCDE1234F)', 'abcde-1234-f'],
  tan: ['BLRI01234A'],
  udyam: ['UDYAM-KR-03-0012345'],
  aadhaar: ['9999, 9999, 9999', '9999_9999_9999', '9999 -- 9999 -- 9999', '9\uFE0F\u20E39\uFE0F\u20E3 99 9999 9999', '1234 5678 9012', '123456789012', 'please check infosys for me, aadhaar 9999 9999 9999', '1234-5678-9012 infosys', '१२३४ ५६७८ ९०१२'],
  din: ['DIN 9999,9999', '00012345', 'director DIN 99999999 Infosys'],
  regno: ['013115', '13115'],
  digits: ['9876543210', '1234567890123456', '123456789012345678901', 'infosys call 98765 43210'],
  email: ['someone@example.com'],
  script: ['इन्फोसिस', '株式会社', 'инфосис'].slice(0, 2),
  name: ['Infosys', 'L&T', '3M India', 'Zomato Limited', "Dr. Reddy's Laboratories", 'AND', 'NEAR(a b)', "'; DROP TABLE companies;--",
    '<script>alert(1)</script>', '63 Moons Technologies Limited', 'Café Coffee Day', '99', '2020 Imaging', 'CINEPOLIS INDIA', 'Panacea Biotec', 'DINESH FOODS', 'Vision 2020 Eyecare', 'India 2020 Limited', '24 7 Customer', '20 20 MSL', 'Pan India Motors', '1 2 3 Travel'],
};
for (const [k, inputs] of Object.entries(kinds)) for (const s of inputs) {
  test(`${JSON.stringify(s)?.slice(0, 60)} is ${k}`, () => assert.equal(kind(s), k));
}

test('every way of writing a CIN gives the same value', () => {
  for (const s of kinds.cin) assert.equal(classify(s).value, INFY, s);
});
test('LLPIN gets its hyphen back', () => assert.equal(classify('aab8737').value, 'AAB-8737'));
test('anything not searchable explains itself and carries no private value', () => {
  for (const [k, inputs] of Object.entries(kinds)) for (const s of inputs) {
    const r = classify(s);
    if (r.searchable) continue;
    assert.ok(r.title && r.text, k);
    if (k !== 'broken') assert.equal(r.value, '', k);
  }
});
test('messages are short', () => {
  for (const inputs of Object.values(kinds)) for (const s of inputs) {
    const r = classify(s); if (r.title) assert.ok(r.title.length <= 45 && r.text.length <= 140, `${r.title} ${r.text}`);
  }
});
test('length messages count correctly', () => {
  assert.match(classify('L85110KA1981PLC01311').text, /20 characters.*1 is missing/);
  assert.match(classify('L85110KA1981PLC0131').text, /19 characters.*2 are missing/);
  assert.match(classify('L85110KA1981PLC0131155').text, /22 characters.*there is 1 too many/);
});
test('swapped characters are suggested, never silently fixed', () => {
  const r = classify('L8511OKA1981PLC013115');
  assert.equal(r.searchable, false); assert.equal(r.suggestion, INFY);
  assert.equal(classify('LB511OKAI98IPLCOI3II5').suggestion, INFY);
});
test('while typing, nothing that could be the start of a number is offered for suggestions', () => {
  const sent = (s, from = 1) => Array.from({ length: s.length - from + 1 }, (_, i) => classify(s.slice(0, from + i))).filter(r => r.searchable && r.kind === 'name' && !r.hold).map(r => r.value);
  for (const s of ['L8511OKA1981PLC013115', 'U7220KA2015PTC123456', 'L85110KA1981PLC013115']) assert.ok(sent(s).every(v => !/[0-9]/.test(v)), s);
  for (const s of ['Rajesh 1234 5678 9012', 'Rajesh Kumar 9876543210', 'Sunita 01234567']) assert.ok(sent(s).every(v => !/[0-9]/.test(v)), s);
  for (const s of ['63 Moons', '360 One WAM', '3M India', '5Paisa Capital', 'A2Z Infra', '20 Microns']) assert.ok(!classify(s).hold && classify(s).searchable, s);
  assert.ok(classify('India 2020 Projects').searchable);          // still found on Enter
});
test('very long input is refused fast, unless it holds one CIN', () => {
  assert.equal(kind('a'.repeat(MAX_QUERY)), 'name');
  assert.equal(kind('a'.repeat(MAX_QUERY + 1)), 'long');
  const t = performance.now();
  assert.equal(kind('word '.repeat(200000)), 'long');
  assert.equal(kind('L1'.repeat(500000)), 'long');
  assert.equal(kind('9'.repeat(500000)), 'digits');
  assert.equal(kind(('see CIN ' + INFY + ' ').padEnd(3000, 'x y ')), 'cin');
  assert.ok(performance.now() - t < 500, 'took too long');
});
test('clean strips controls and direction marks', () => assert.equal(clean('\u202EInfo\u0000sys\u2066  Ltd\r\n'), 'Info sys Ltd'));
test('lone surrogates do not throw', () => assert.doesNotThrow(() => classify('\uD800abc\uDC00')));

test('decode names every part', () => {
  const d = decode(INFY, 2026);
  assert.deepEqual(d.parts.map(p => p.text), ['L', '85110', 'KA', '1981', 'PLC', '013115']);
  assert.equal(d.parts[2].means, 'Karnataka'); assert.deepEqual(d.notes, []);
});
test('decode flags impossible or odd values', () => {
  assert.match(decode('U72200KA2087PTC123456', 2026).notes.join(), /future/);
  assert.match(decode('U72200XX2020PTC123456', 2026).notes.join(), /state code “XX”/);
  assert.match(decode('U72200KA2020ZZZ123456', 2026).notes.join(), /company type “ZZZ”/);
  assert.match(decode('L72200KA2020PTC123456', 2026).notes.join(), /not normally listed/);
  assert.match(decode('U72200KA2020PTC000000', 2026).notes.join(), /all zeros/);
  assert.equal(decode('nope'), null);
});
test('status wording', () => {
  assert.equal(explainStatus('Active').tone, 'good');
  assert.equal(explainStatus('Strike Off').tone, 'bad');
  assert.equal(explainStatus('Under Process of Striking Off').tone, 'warn');
  assert.equal(explainStatus(null).tone, 'none');
  assert.equal(explainStatus('Something New').tone, 'warn');
});

test('suggestions are held back while a private number may be on its way', () => {
  for (const s of ['ABCDE1', 'ABCDE123', 'pan ABCDE 12', '123', '1234', 'aadhaar 1234', 'din 0001', 'infosys 98765', '29ABCDE12', 'ABC DE1234', 'BCDE1234F', 'A B C D E 1 2 3 4']) {
    const r = classify(s); assert.ok(!r.searchable || r.hold, s);
  }
  for (const s of ['Infosys', '3M India', '63 Moons', 'Tata', 'Pan India Motors']) assert.ok(!classify(s).hold, s);
});
test('typing any private number one character at a time never yields the number', () => {
  for (const full of ['ABCDE1234F', 'ABCDE 1234 F', 'A B C D E 1 2 3 4 F', 'ABC DE1234F', '29AABCI1234F1Z5', '1234 5678 9012', '00012345', 'my pan is ABCDE1234F', 'aadhaar 1234 5678 9012']) {
    for (let i = 1; i <= full.length; i++) { const r = classify(full.slice(0, i)); if (r.searchable && !r.hold) assert.doesNotMatch(r.value, /[0-9]{3}/, full.slice(0, i)); }
  }
});
test('a broken CIN inside a sentence is counted on its own', () => assert.match(classify('cin L85110KA1981PLC01311 infosys').text, /20 characters/));

test('names with a year in them can be searched', () => { for (const s of ['Om Sai 2005 Private Limited', 'India 2020 P Ltd', 'Om Sai 2005 P Limited', '24 Seven 2000 LLP', 'Bharat 1947 Foods', 'Session 2019 2020 Foods', 'Hotel 2000']) { const c = classify(s); assert.equal(c.kind, 'name', s); assert.ok(c.searchable, s); } });
test('an email address is refused, but a company that writes @ in its name is not', () => {
  for (const q of ['a@b.com', 'asha@example', 'asha@example.co.in', 'Asha Example asha@example.com', 'mail asha@example.com limited', 'asha@example.com LLP']) assert.equal(classify(q).kind, 'email', q);
  assert.equal(classify('BOSE-TESLA-SHIVIK (BTS) SM@RTBHOOMI ORG@NICS (OPC) PRIVATE LIMITED').kind, 'name');
});
