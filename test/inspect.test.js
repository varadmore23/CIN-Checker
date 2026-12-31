import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, readList, MAX_ROWS } from '../public/js/inspect.js';
const Y = 2026, one = s => inspect(s, Y), list = s => readList(s, Y);
const RIL = 'L17110MH1973PLC019786';

test('the two examples in the request', () => {
  const a = one(RIL); assert.equal(a.valid, true);
  assert.deepEqual(a.facts, { entity: 'Company', listing: 'Listed', state: 'Maharashtra', year: '1973', kind: 'Public limited company' });
  const b = one('AAA-1234'); assert.equal(b.valid, true); assert.equal(b.facts.entity, 'LLP'); assert.equal(b.facts.state, null); assert.equal(b.facts.year, null);
});
test('every company type', () => {
  for (const [code, re] of Object.entries({ PTC: /Private limited/, PLC: /Public limited/, OPC: /One person/, GOI: /Government of India/, SGC: /state government/, NPL: /Not-for-profit/, FTC: /foreign/, FLC: /foreign/, PLN: /Nidhi/, GAP: /guarantee/, GAT: /guarantee/, ULL: /unlimited/, ULT: /unlimited/ }))
    assert.match(one(`U72200KA2020${code}123456`).facts.kind, re);
});
const wrong = {
  'L17110MH1973PLC01978': [/20 characters/, /registration number has 5 digits. It should have 6/],
  'L17110MH1973PLC0197861': [/22 characters/, /registration number has 7 digits/],
  'L1711MH1973PLC019786': [/20 characters/, /industry code has 4 digits/],
  'L17110M1973PLC019786': [/state has 1 letter\. It should have 2/],
  'L17110MH197PLC019786': [/year has 3 digits/],
  'L17110MH1973PL019786': [/company type has 2 letters/],
  '17110MH1973PLC019786': [/first letter is missing/],
  'X17110MH1973PLC019786': [/starts with X/],
  'L1711OMH1973PLC019786': [/Character 6 is the letter “O”. The industry code has only digits/],
  'L17110M11973PLC019786': [/Character 8 is the digit “1”. The state has only letters/],
  'L17110XX1973PLC019786': [/state code “XX”.*Check it with the MCA/],
  'L17110MH2087PLC019786': [/2087 is in the future/],
  'L17110MH1700PLC019786': [/1700 is too early/],
  'L17110MH1973ZZZ019786': [/company type “ZZZ”/],
  'L17110MH1973PLC000000': [/all zeros/],
  'L17110XX2087ZZZ000000': [/XX/, /2087/, /ZZZ/, /zeros/],
  'L17110MH1973': [/12 characters/, /company type and registration number are missing/],
  'U729002010PTC123456': [/19 characters/, /state is missing/], 'U72900KAPTC123456': [/year is missing/], 'U72900KA2010123456': [/company type is missing/], 'UKA2010PTC123456': [/industry code is missing/], 'U72900KA2010PTC': [/registration number is missing/],
  'X1711OXX2099ABC000000': [/starts with X/, /Character 6 is the letter “O”/, /“XX”/, /2099/, /“ABC”/, /zeros/], 'X1711AZZ2031QQQO1978B': [/starts with X/, /Characters 6, 16 and 21 are letters/, /“ZZ”/, /2031/, /“QQQ”/],
  'U7290KAR2010PTC123456': [/industry code has 4 digits/, /state has 3 letters/], 'U72900KA2010PTC12#456': [/contains “#”/, /5 digits/], 'L17110MH1973PLC01978#6': [/contains “#”/], 'AAA#1234': [/contains “#”/], 'AAA-12-34': [/one hyphen/],
  'L17110MH1973PLC019786U72900KA2010PTC123456': [/42 characters/, /Two CINs are joined/], '+91 98765 43210': [/phone/],
  'AAA-123': [/second part has 3 digits/], 'AAA-12345': [/second part has 5 digits/], 'AA-1234': [/first part has 2 letters/], 'AAAA-1234': [/first part has 4 letters/],
  'AA1-1234': [/first part has the digit “1”/], 'AAA-I234': [/second part has the letter “I”/], 'AAA-1234567': [/7 digits/],
  'ABCDE1234F': [/PAN/], '29AABCI1234F1Z5': [/GSTIN/], '1234 5678 9012': [/Aadhaar/], '00012345': [/DIN/], 'F06994': [/FCRN/], '019786': [/last part of a CIN/], '9876543210': [/only digits/], 'a@b.co': [/email/],
  'Reliance Industries Limited': [/no CIN or LLPIN on this line/], '???': [/no CIN or LLPIN on this line/], '🙂': [/no CIN or LLPIN/], '<script>alert(1)</script>': [/no CIN or LLPIN/], 'इन्फोसिस': [/no CIN or LLPIN/], 'x': [/no CIN or LLPIN/],
};
for (const [s, res] of Object.entries(wrong)) test(`${s} says what is wrong`, () => {
  const r = one(s); assert.equal(r.valid, false); for (const re of res) assert.match(r.problems.join(' '), re); assert.ok(r.parts.some(p => p.bad));
});
test('fixes are offered only when they give a sound number', () => {
  assert.equal(one('L1711OMH1973PLC019786').fix, RIL); assert.equal(one('AAA-I234').fix, 'AAA-1234'); assert.equal(one('AA0-1234').fix, 'AAO-1234');
  assert.equal(one('L1711OXX1973PLC019786').fix, undefined); assert.equal(one('AAA-123').fix, undefined);
});
test('this year is fine, next year is not', () => { assert.ok(inspect('U72200KA2026PTC123456', 2026).valid); assert.ok(!inspect('U72200KA2027PTC123456', 2026).valid); assert.ok(inspect('U72200KA2027PTC123456', 2027).valid); });
test('listed private company is valid, with a note', () => { const r = one('L72200KA2020PTC123456'); assert.ok(r.valid); assert.match(r.notes.join(), /not normally listed/); });
for (const t of ['FTC', 'GAT', 'ULT', 'OPC', 'NPL']) test(`listed ${t} gets a note`, () => assert.match(one(`L72200KA2020${t}123456`).notes.join(), /not normally listed/));

test('a plain list keeps its order and line numbers', () => {
  const r = list(`${RIL}\n\nAAA-1234\r\n  hello  \n`); assert.deepEqual(r.rows.map(x => [x.line, x.type, x.valid]), [[1, 'cin', true], [3, 'llpin', true], [4, 'other', false]]); assert.equal(r.valid, 2);
});
test('real-world pastes', () => {
  const values = s => list(s).rows.map(x => x.value);
  assert.deepEqual(values(`1. ${RIL}\n2) AAA-1234\n- aab8737\n• "${RIL.toLowerCase()}"`), [RIL, 'AAA-1234', 'AAB-8737', RIL]);
  assert.deepEqual(values(`${RIL}, AAA-1234; AAB-8737`), [RIL, 'AAA-1234', 'AAB-8737']);
  assert.deepEqual(values(`${RIL} L85110KA1981PLC013115`), [RIL, 'L85110KA1981PLC013115']);
  assert.deepEqual(values(`Sr No\tCompany Name\tCIN\n1\tReliance Industries Limited\t${RIL}\n2\tSome LLP\tAAA-1234`), [RIL, 'AAA-1234']);
  assert.deepEqual(values('L17110 MH 1973 PLC 019786'), [RIL]);
  assert.deepEqual(values(`CIN: ${RIL}\nLLPIN: AAA-1234\nCIN${RIL}`), [RIL, 'AAA-1234', RIL]);
  assert.deepEqual(values(`https://x.in/company/reliance/${RIL}`), [RIL]);
});
test('headings are skipped and reported', () => { for (const h of ['CIN', 'cin number', 'CIN / LLPIN', 'S.No, CIN', 'CINs', 'S.No\tCompany\tCIN\tStatus', 'Company Name,CIN,State', 'Corporate Identification Number (CIN)', 'LLP Identification Number']) { const r = list(`${h}\n${RIL}`); assert.deepEqual(r.headings, [1], h); assert.equal(r.rows.length, 1, h); } });
test('a broken number beside a good one is not dropped', () => { const r = list(`${RIL} L17110MH1973PLC01978`); assert.deepEqual(r.rows.map(x => x.valid), [true, false]); });
test('ignored text is mentioned', () => assert.match(list(`Reliance, ${RIL}`).rows[0].notes.join(), /Not checked on this line: Reliance$/));
test('repeats are pointed out', () => assert.match(list(`${RIL}\nAAA-1234\n${RIL}`).rows[2].notes.join(), /line 1/));
test('empty lists', () => { for (const s of ['', '  \n \n', null, '\u200B\n']) assert.equal(list(s).rows.length, 0); });
test('long lists stop at the limit and say how many are left', () => { const r = list(`${RIL}\n`.repeat(MAX_ROWS + 25)); assert.equal(r.rows.length, MAX_ROWS); assert.equal(r.left, 25); });
/** The best of three runs, stopping at the first that is quick enough: other programs can slow one run, a slow reader slows them all. */
const best = (limit, fn) => { let ms = Infinity; for (let i = 0; i < 3 && ms >= limit; i++) { const t = performance.now(); fn(); ms = Math.min(ms, performance.now() - t); } return ms; };
test('huge input stays quick', () => {
  const ms = best(4000, () => { list('a'.repeat(1e6)); list('L1'.repeat(3e5)); list('AAA-1234,'.repeat(1e5)); list('9 '.repeat(2e5)); list('\n'.repeat(1e6)); list(`${RIL} `.repeat(3e4)); });
  assert.ok(ms < 4000, `${ms} ms`);
});
test('problems are short and plain', () => { for (const s of Object.keys(wrong)) for (const p of one(s).problems) assert.ok(p.length < 110, p); });

/* ---------- Found by QA, round 1 ---------- */
const vals = s => list(s).rows.map(x => x.value), U = 'U72900KA2010PTC123456';
const apply = (text, i) => { const r = list(text).rows[i]; return text.slice(0, r.from) + r.fix + text.slice(r.to); };
test('a fix changes only its own characters, wherever the number is', () => {
  assert.equal(apply(`AAA-1234, L1711O  MH  1973 PLC 019786, ${U}`, 1), `AAA-1234, ${RIL}, ${U}`);
  assert.equal(apply(`AAA-1234,\u00a0L1711O\u200bMH1973PLC019786, x`, 1), `AAA-1234,\u00a0${RIL}, x`);
  assert.equal(apply('AAA-O1234, AAA-O123', 1), 'AAA-O1234, AAA-0123');
  assert.equal(apply('Strauß, L1711OMH1973PLC019786, AAA-1234', 0), `Strauß, ${RIL}, AAA-1234`);
  assert.equal(apply(`\n\nL1711OMH1973PLC019786, L1711OMH1973PLC019786\r\n${U}`, 1), `\n\nL1711OMH1973PLC019786, ${RIL}\r\n${U}`);
  assert.equal(apply('x\u2028AAB–O123', 1), 'x\u2028AAB-0123');
});
test('nothing is lost on very long lines', () => {
  const l = Array.from({ length: 700 }, (_, i) => `AAA-${String(i).padStart(4, '0')}`), c = Array.from({ length: 300 }, (_, i) => `U72900KA2010PTC${String(i + 1).padStart(6, '0')}`);
  for (const sep of [' ', ', ', ' / ', '\t']) { assert.equal(list(l.join(sep)).valid, 700, JSON.stringify(sep)); assert.equal(list(c.join(sep)).valid, 300, JSON.stringify(sep)); }
});
test('LLPINs are found inside other text', () => {
  for (const s of ['Beta LLP (AAA-1234)', 'Beta LLP [AAA-1234]', 'Beta LLP LLPIN:AAA-1234', 'https://example.com/llp/AAA-1234', '<td>AAA-1234</td>']) { const r = list(s); assert.deepEqual(r.rows.map(x => [x.value, x.valid]), [['AAA-1234', true]], s); }
  assert.deepEqual(vals('AAA-1234/AAB-5678'), ['AAA-1234', 'AAB-5678']); assert.deepEqual(vals('AAA 1234 AAB 5678'), ['AAA-1234', 'AAB-5678']); assert.deepEqual(vals('AAA1234 AAB5678'), ['AAA-1234', 'AAB-5678']);
});
test('numbers are never made up from pieces', () => {
  for (const s of ['AAA,1234', 'AAA\t1234', 'L17110MH,1973PLC019786']) assert.equal(list(s).valid, 0, s);
  for (const s of [`${RIL}-6`, `${RIL}_old`, `${RIL}/2023`]) { const r = list(s).rows; assert.equal(r.length, 1); assert.ok(!r[0].valid || /Not checked/.test(r[0].notes.join()), s); }
});
test('a second number on the line always gets its own answer', () => {
  for (const [s, n] of [[`CIN ${RIL} AAB-123`, 2], [`${RIL} U72900 KA 2010 PTC 123456`, 2], ['AAA-1234 AAB-123', 2], ['AAA-1234 AAB1234', 2], [`${RIL}/U72900KA2010PTC12345`, 2], [`${RIL}/L1711OMH1973PLC019787`, 2]]) assert.equal(list(s).rows.length, n, s);
  assert.ok(list(`${RIL} U72900 KA 2010 PTC 123456`).rows[1].valid);
});
test('ordinary spreadsheet cells do not become numbers', () => {
  for (const x of ['31-Mar-2021', 'Estd 1973', 'FY 2024', 'KA 2010', 'Unit 3456', 'Rs 1234', 'Tel 022-12345678', 'INV-00123', 'INR 5000', 'USD 1000', 'Apr 2020', 'Mar-2021', 'ISO 9001', 'INV-2024']) {
    const r = list(`1\tAcme\t${U}\t${x}`); assert.deepEqual(r.rows.map(y => y.value), [U], x); assert.match(r.rows[0].notes.join(), /Not checked on this line: .*Acme/);
  }
  const m = list('Mar-2021').rows[0]; assert.ok(m.valid); assert.match(m.notes.join(), /could also be a date/);
});
test('only slashes or labels between numbers leave no note', () => { for (const s of [`${RIL} / ${U}`, `${RIL} & ${U}`, `1. ${RIL}`, `CIN: ${RIL}.`, `(${RIL})`, `="${RIL}"`]) assert.deepEqual(list(s).rows[0].notes, [], s); });
test('letters from another alphabet are mentioned', () => { for (const s of ['L17110МH1973PLC019786', 'ААА-1234']) { const r = list(s).rows[0]; assert.ok(r.valid); assert.match(r.notes.join(), /another alphabet/); } });
test('the limit counts numbers, not lines', () => {
  const many = Array.from({ length: 1000 }, (_, i) => `U72900KA2010PTC${String(i + 1).padStart(6, '0')}`);
  assert.equal(list([...many, 'AAA-1234, AAA-1235, AAA-1236'].join('\n')).left, 3); assert.equal(list(['CIN', ...many].join('\n\n')).left, 0);
  assert.equal(list([...many.slice(1), 'AAA-1234, AAA-1235, AAA-1236'].join('\n')).left, 2);
});
test('lines without a number do not use up the limit', () => {
  const many = Array.from({ length: 1000 }, (_, i) => `U72900KA2010PTC${String(i + 1).padStart(6, '0')}`);
  let r = list(['Infosys Limited', 'Wipro Limited', ...many].join('\n')); assert.deepEqual([r.numbers, r.left, r.empty, r.rows.length], [1000, 0, 2, 1002]);
  r = list([...many, 'Infosys Limited', 'AAA-1234', 'CIN'].join('\n')); assert.deepEqual([r.numbers, r.left, r.empty], [1000, 1, 1]);
  r = list([...Array.from({ length: 1500 }, (_, i) => `Name ${'abcdefghij'[i % 10]} Limited`), RIL].join('\n')); assert.deepEqual([r.numbers, r.empty, r.shown, r.left], [1, 1500, 1000, 0]);
});
test('two unknown codes share one piece of advice', () => { const p = list('L85110XX1981XYZ013115').rows[0].problems; assert.equal(p.length, 1); assert.match(p[0], /“XX” or the company type “XYZ”\. Check both with the MCA/); });
test('names are not counted as numbers', () => { const r = list(`Infosys Limited\n${RIL}\nABCDE1234F`); assert.equal(r.numbers, 1); assert.equal(r.empty, 2); assert.equal(r.valid, 1); });
test('every broken number twice is a repeat too', () => { const r = list('L17110MH1973PLC01978\nL17110MH1973PLC01978'); assert.equal(r.repeats, 1); assert.match(r.rows[1].notes.join(), /line 1/); });
test('codes and dates written with spaces are not joined into a CIN', () => {
  assert.deepEqual(list('ABC 1000 ABD 1001 ABE 1002 and Infosys').rows.map(x => [x.value, x.valid]), [['ABC 1000 ABD 1001 ABE 1002 and Infosys', false]]); assert.match(list('ABC 1000 ABD 1001 ABE 1002 and Infosys').rows[0].problems[0], /write it with a hyphen, as in ABC-1000/);
  for (const s of ['Jan 2021 Feb 2021 Mar 2021', 'INV-2024 INV-2025 INV-2026', 'Mar 2021', 'INR 5000 USD 2000']) { const r = list(s); assert.equal(r.numbers, 0, s); assert.equal(r.empty, 1, s); }
  const r = list('ref 1000 ABD 1001 then U 72900 KA 2010 PTC 12345'); assert.deepEqual(r.rows.map(x => [x.value, x.valid]), [['U72900KA2010PTC12345', false]]);
});
/* ---------- Found by QA, round 2 ---------- */
const is = (s, want) => assert.deepEqual(list(s).rows.map(x => (x.type === 'other' ? '-' : `${x.valid ? '' : '!'}${x.value}${x.fix ? ' > ' + x.fix : ''}`)), want, s);
test('gaps anywhere inside a CIN are allowed, with a note', () => {
  for (const s of ['L17110MH1973PLC-019-786', 'L17110MH1973PLC019 786', 'L17110M H1973PLC019786', 'L17110MH19 73PLC019786', 'L17 110MH1973PLC019786', [...RIL].join(' ')]) { is(s, [RIL]); assert.match(list(s).rows[0].notes.join(), /gaps inside/, s); }
  for (const s of ['L 17110 MH 1973 PLC 019786', 'L17110-MH-1973-PLC-019786', RIL]) assert.deepEqual(list(s).rows[0].notes, [], s);
});
test('words and years are not LLPINs', () => {
  for (const s of ['Acme Pvt Ltd 2010', 'Hotel Taj 2015', 'Acme Goa 2010', 'Acme LLP 2015', '31 Mar 2021', 'Sub total INR 5000', '01-Apr-2020', '1st April 2020', 'Coca-Cola', 'Hi-Tech', 'Covid-19', 'Nil\t-\tActive', 'Sun-Oils', 'FY-2024', 'B-12', 'Acme INV-2024']) is(s, ['-']);
  is('Mar-2021', ['MAR-2021']); assert.match(list('01-Apr-2020').rows[0].problems[0], /looks like a date/);
});
test('an LLPIN that starts with an everyday word is still checked', () => { is(`${U}, ACT-1234`, [U, 'ACT-1234']); is('AAA-1234, ACT-5678', ['AAA-1234', 'ACT-5678']); is('AAA-1234, MAR-5678', ['AAA-1234', 'MAR-5678']); is(`${U}\tMar-2021`, [U]); });
test('a serial number in front is not part of the number', () => {
  is('1 L7290 KA 2010 PLC 123456', ['!L7290KA2010PLC123456']); is('5. L17110 MH 1973 PLC 01978', ['!L17110MH1973PLC01978']); is('1.L1711OMH1973PLC019786', [`!L1711OMH1973PLC019786 > ${RIL}`]);
  is('1-AAA-1234', ['AAA-1234']); is('12) AAA 1234', ['AAA-1234']); is('1 U7290 KA 2010 PTC 123456', ['!U7290KA2010PTC123456']); is('17110 MH 1973 PLC 019786', ['!17110MH1973PLC019786']); is('Acme 1 L7290 KA 2010 PLC 123456', ['!L7290KA2010PLC123456']);
  assert.equal(apply('1.L1711OMH1973PLC019786 x', 0), `1.${RIL} x`); assert.equal(apply('7 L1711O MH 1973 PLC 019786, AAA-1234', 0), `7 ${RIL}, AAA-1234`);
});
test('text joined to a number with a hyphen', () => { is('AAA-1234-Acme LLP', ['AAA-1234']); is('AAA-1234-AAB-5678', ['AAA-1234', 'AAB-5678']); is(`${RIL}-Reliance`, [RIL]); });
test('tax numbers beside a CIN are other text', () => { is(`${U}\t29GGGGG1314R9Z6`, [U]); is(`${U}\tGGGGG1314R`, [U]); });
test('a part left out is named when the rest has spaces', () => {
  for (const [s, re] of [['U72900 2010 PTC 123456', /state is missing/], ['U72900 KA PTC 123456', /year is missing/], ['U72900 KA 2010 123456', /company type is missing/], ['1 U72900 KA 2010 PTC', /registration number is missing/], ['Acme\tUU72900KA2010PTC123456\tPune', /one letter, L or U/]]) { const r = list(s).rows; assert.equal(r.length, 1, s); assert.equal(r[0].type, 'cin', s); assert.match(r[0].problems.join(' '), re, s); }
});
test('a good LLPIN is not joined to the broken CIN after it', () => { is('wan-5192 L9148OPN2006FTC324581', ['WAN-5192', '!L9148OPN2006FTC324581 > L91480PN2006FTC324581']); is('L99400MH1907PLC219941 AAA-0384 L5622OKA1898FTC241971', ['L99400MH1907PLC219941', 'AAA-0384', '!L5622OKA1898FTC241971 > L56220KA1898FTC241971']); });
test('LLP in front of three letters and four digits settles it', () => { is('Beta LLP AAA 1234 Pune', ['AAA-1234']); is('Beta LLPIN AAA 1234', ['AAA-1234']); is('Beta LLP Taj 2015', ['-']); });
test('words after a number are quoted whole', () => { assert.match(list('2 lakh, AAA-1234').rows[0].notes[0], /: 2 lakh$/); assert.match(list('12\tAcme\tAAA-1234').rows[0].notes[0], /: Acme$/); });
test('nothing is ever called not valid without a reason', () => { for (const s of ['L17110MH1973PLC-019-786', 'L-17110MH1973PLC019786', 'AAA--1234', 'AAA - 1234', 'aaa.1234', 'L17110MH1973PLC.019786.']) for (const r of list(s).rows) assert.ok(r.valid || r.problems.length, s); });
test('hostile pastes stay quick', () => {
  const dots = Array.from({ length: 60 }, () => '.'.repeat(4990) + 'x').join('\n');
  for (const [n, s] of Object.entries({ dots, commas: 'a,'.repeat(5e5), short: 'ab\n'.repeat(2e5), spaced: 'L 17110 MH 1973 '.repeat(4e4), caps: 'A1'.repeat(3e5), llpins: 'AAA 1234 '.repeat(5e4), letters: 'A 1 '.repeat(1e5), digits: '1 '.repeat(2e5), junk: 'row 12 of 90\n'.repeat(2e5), months: 'JAN 2021 '.repeat(5e4), groups: '1000 ABD 1001 '.repeat(4e4), hyphens: 'A-'.repeat(3e5), blanks: ' '.repeat(1e6) + 'x', big: ('L17110MH1973PLC019786 some text\n').repeat(14e4) })) {
    const ms = best(2000, () => list(s)); assert.ok(ms < 2000, `${n} took ${Math.round(ms)} ms`);
  }
});
