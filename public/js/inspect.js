// Reads a pasted list of CINs and LLPINs and says what each one means, or exactly what is wrong with it.
// Pure functions: nothing here touches the page or the network.
//
// Every number keeps its exact place in the original text, so a correction can only ever change its own characters,
// and whatever is left over on a line can be shown instead of being dropped.
import { classify, clean, compact, decode, digit, fault, isCin, repair, CIN_LENGTH, INVISIBLE, LOOKALIKES, SEGMENTS, SHAPE, STATES, TO_DIGIT, TO_LETTER, TYPES } from './cin.js';

export const MAX_ROWS = 1000;
const MAX_LINE = 400;            // a line longer than this with no number in it is not worth taking apart
const BREAK = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/g;
const SIZE = SEGMENTS.map(g => g.to - g.from);
const lower = s => s.toLowerCase();
const count = (n, w) => `${n.toLocaleString('en-IN')} ${w}${n === 1 ? '' : 's'}`;
const and = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/* ---------- Folding: capitals, one alphabet, one set of digits, with a map back to the original ---------- */
const folded = new Map();
function foldChar(ch) {
  let out = folded.get(ch);
  if (out === undefined) {
    out = ch === '\t' ? ch : ch.normalize('NFKC').replace(INVISIBLE, '').replace(/\p{Nd}/gu, digit).replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/[\p{Cc}\p{Z}\uFFFD\uD800-\uDFFF]/gu, x => (x.length > 1 ? x : ' ')).toUpperCase().replace(/[\u0370-\u04FF]/g, c => LOOKALIKES[c] ?? c);
    if (folded.size < 5000) folded.set(ch, out);
  }
  return out;
}
function fold(line) {
  if (/^[\x20-\x7E\t]*$/.test(line)) return { s: line.toUpperCase(), from: i => i, to: i => i, foreign: () => false };
  const parts = [], start = [], end = [], odd = [];
  let i = 0;
  for (const ch of line) {
    const out = foldChar(ch);
    for (let k = 0; k < out.length; k++) { start.push(i); end.push(i + ch.length); odd.push(/[\u0370-\u04FF]/.test(ch) && /[A-Z]/.test(out)); }
    parts.push(out); i += ch.length;
  }
  return { s: parts.join(''), from: a => start[a] ?? i, to: b => (b ? end[b - 1] : 0), foreign: (a, b) => odd.slice(a, b).includes(true) };
}
const blank = (s, hits) => { let at = 0; const out = []; for (const h of hits) { out.push(s.slice(at, h.a), '\0'.repeat(h.b - h.a)); at = h.b; } out.push(s.slice(at)); return out.join(''); };

/* ---------- Finding numbers in a line ----------
   In order: whole CINs, dates and serial numbers (set aside), broken CINs written in pieces, LLPINs, then broken numbers
   written in one piece. Whatever is found is blanked out, so nothing is read twice. */
const GAP = '[ .\\-]{0,3}';
const CIN = new RegExp(`(?<![A-Z0-9])(?:CIN|NO)?([LU]${[...SHAPE.slice(1)].map(x => GAP + (x === '9' ? '[0-9]' : '[A-Z]')).join('')})(?![A-Z0-9])`, 'g');
const MONTHS = 'JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC';
const DATE = new RegExp(`(?<![A-Z0-9])[0-9]{1,2}(?:ST|ND|RD|TH)?[ .\\-/]{0,2}(?:${MONTHS})[A-Z]{0,6}[ .\\-/']{0,2}(?:(?:19|20)[0-9]{2}|[0-9]{2})(?![A-Z0-9])`, 'g');
const SERIAL = /(?<=(?:^|[,;|\t])[^A-Z0-9,;|\t]{0,9})[0-9]{1,4}(?=[.):\]\- ]{1,3}[A-Z])(?![^A-Z0-9]+[A-Z]{2}[ .\-]{0,3}[0-9]{4}[ .\-]{0,3}[A-Z]{3}(?![A-Z]))/g;
const PIECES = /(?<![A-Z0-9])[A-Z0-9]+(?:[ .\-]{1,3}[A-Z0-9]+)+/g;
const LLPIN = /(?<![A-Z0-9])(?:LLPIN)?([A-Z]{3} ?-? ?[0-9]{4})(?![A-Z0-9])/g;
const WORD = /[A-Z0-9](?:[^\s\0,;|"'“”‘’()<>[\]{}/\\&=:]*[A-Z0-9])?/g;
const CELL_END = /[,;|\t]/g;
const YEAR = /(?:19|20)[0-9]{2}$/;
const EVERYDAY = new RegExp(`^(?:${MONTHS}|INR|USD|EUR|GBP|AED|SGD|ISO|INV|TEL|FAX|MOB|PIN|REF|REG|SEC|ACT|EST|THE|AND|FOR|QTY|AMT|BOX|LOT|NOS|PVT|LTD|LLP|CIN|GST|PAN|DIN|TAN)`);
/** "Mar 2021", "INR 5000" and "INV-2024" have the shape of an LLPIN but are something else. "ACT-1234" may well be one. */
const everyday = (c, hyphen) => EVERYDAY.test(c) && (!hyphen || YEAR.test(c) || c === 'ISO9001');
const TAX = /^[0-9]{0,2}[A-Z]{5}[0-9]{4}[A-Z]/;                                     // a PAN, or a GSTIN, which has a PAN inside it

const CLASS = SEGMENTS.map((g, i) => `${SHAPE[g.from] === '9' ? '[0-9]' : '[A-Z]'}{${SIZE[i]}}`);
/** [parts left out, the pattern that remains] */
const LEFT_OUT = SEGMENTS.flatMap((g, k) => [[[g], new RegExp(`^${CLASS.filter((_, i) => i !== k).join('')}$`)], ...(k > 1 && k < 5 ? [[SEGMENTS.slice(k), new RegExp(`^${CLASS.slice(0, k).join('')}$`)]] : [])]);
const ANY_LEFT_OUT = new RegExp(LEFT_OUT.map(([, re]) => re.source).join('|'));
const swap = (s, map) => [...s].map(ch => map[ch] ?? ch).join('');

/** How much this looks like a CIN with something wrong: the number of its six parts that are right, or 0 if too few are. */
function likeness(c) {
  if (c.length < 12 || c.length > 26 || TAX.test(c)) return 0;
  const gone = ANY_LEFT_OUT.test(c) && LEFT_OUT.find(([, re]) => re.test(c))[0];
  if (gone) return gone.length === 1 ? 5 : /^[LU]/.test(c) ? 4 : 0;
  const groups = c.match(/^([A-Z]{0,2})([0-9]+)([A-Z]+)([0-9]+)([A-Z]+)([0-9]+)$/)?.slice(1);
  const right = groups ? groups.filter((g, i) => g.length === SIZE[i]).length : 0;
  return right >= 4 ? right : 0;
}
/** Long enough, and opens the way a CIN does: at most one letter, then digits (or letters that pass for digits). */
const cinish = c => !TAX.test(c) && (likeness(c) > 0 || (c.length >= 12 && c.length <= 60 && c.replace(/[^0-9]/g, '').length >= 7 && /[A-Z]/.test(c.slice(1)) && /^[A-Z]?[0-9OQILZSGB]{4}/.test(c) && /[0-9]/.test(c.slice(1, 6))) || (c.length === CIN_LENGTH && !!repair(c)));
const unlabel = c => (cinish(c) ? c : c.replace(/^(?:CIN|LLPIN)(?=.{8})/, ''));
const symbols = w => [...new Set(w.replace(/[A-Z0-9 .\-]/g, ''))];
const digits = s => s.replace(/[^0-9]/g, '').length;

/** The two halves of something that is nearly an LLPIN, or null. "Coca-Cola", "Covid-19" and "FY-2024" are not. */
function halves(w) {
  const m = w.match(/^([A-Z0-9]{1,5}) ?- ?([A-Z0-9]{1,8})$/) ?? w.match(/^([A-Z]{2,4})([0-9]{3,5})$/);
  if (!m || digits(m[2]) < 2 || !/[A-Z]/.test(m[1]) || (EVERYDAY.test(w) && !/^(?:ACT|AND|AMT)-?[0-9]{3}/.test(w))) return null;
  const [, a, b] = m;
  if (a.length !== 3 && YEAR.test(b)) return null;
  return (a.length > 1 && a.length < 5) || /^[0-9]{4}$/.test(b) ? [a, b] : null;
}

const OPENING = /^(?:[A-Z]{0,2}[0-9OQILZSGB]{3}|[A-Z]{3}[0-9])/;
/** Broken CINs written in pieces, such as "L1711O MH 1973 PLC 019786": the best run of neighbouring pieces wins. */
function inPieces(run, start, out) {
  const w = [...run.matchAll(/[A-Z0-9]+/g)].map(m => ({ t: m[0], a: start + m.index, d: digits(m[0]) })), found = [];
  const whole = t => t.length > 17 && cinish(t);                                  // already a CIN on its own, so it is not one of the pieces
  for (let i = 0; i < w.length; i++) {
    if (whole(w[i].t)) continue;
    let c = '', d = 0, l = 0, checked = false;
    for (let j = i; j < w.length && c.length + w[j].t.length <= 26; j++) {
      const { t } = w[j]; if (whole(t)) break;
      d += w[j].d; l += t.length - w[j].d;
      c += w[j].d * 2 >= t.length ? (j === i ? t[0] + swap(t.slice(1), TO_DIGIT) : swap(t, TO_DIGIT)) : t;
      if (!checked && c.length > 5) { if (!OPENING.test(c)) break; checked = true; }              // most text stops here, which keeps this quick
      if (j === i || c.length < 12 || d < 6) continue;
      if (l < 2) { if (c.length > 11) break; continue; }
      const raw = w.slice(i, j + 1).map(x => x.t).join('');
      const like = c.length === CIN_LENGTH && !/^[0-9]$/.test(w[i].t) && repair(raw) ? 6 : likeness(c);
      if (like) found.push({ a: w[i].a, b: w[j].a + t.length, i, j, score: like * 10 - Math.abs(c.length - CIN_LENGTH) + (/^[LU]/.test(c) ? 15 : 0) });
    }
  }
  found.sort((x, y) => y.score - x.score || x.a - y.a);
  const used = new Set();
  for (const h of found) {
    let free = true; for (let k = h.i; k <= h.j; k++) if (used.has(k)) free = false;
    if (!free) continue;
    for (let k = h.i; k <= h.j; k++) used.add(k);
    const text = run.slice(h.a - start, h.b - start); out.push({ a: h.a, b: h.b, kind: 'nearCin', w: text, c: compact(text) });
  }
}

/** True when a gap falls inside one of the six parts instead of between them. */
const split = w => { let n = 0; return w.split(/[ .\-]+/).slice(0, -1).some(t => { n += t.length; return !SEGMENTS.some(g => g.from === n); }); };

function scan(line) {
  const f = fold(line), hits = [], alike = [], maybe = [];
  const take = found => { if (!found.length) return; found.sort((x, y) => x.a - y.a); hits.push(...found); rest = blank(rest, found); };
  const aside = re => { const found = [...rest.matchAll(re)].map(m => ({ a: m.index, b: m.index + m[0].length })); if (found.length) rest = blank(rest, found); };
  let rest = f.s;
  take([...rest.matchAll(CIN)].map(m => { const b = m.index + m[0].length; return { a: b - m[1].length, b, kind: 'cin', c: compact(m[1]), split: split(m[1]) }; }));
  aside(DATE); aside(SERIAL);

  const pieces = [];
  for (const m of rest.matchAll(PIECES)) if (m[0].length > 12) inPieces(m[0], m.index, pieces);
  take(pieces);

  const llpins = [];
  let cellEnd = -1, crowded = false;
  for (const m of rest.matchAll(LLPIN)) {
    const b = m.index + m[0].length, c = compact(m[1]), hyphen = m[1].includes('-'), h = { a: b - m[1].length, b, kind: 'llpin', c };
    // Without a hyphen, "AAA 1234" among other words is as likely to be "Hotel Taj 2015", unless "LLP" stands right before it.
    const named = !hyphen && !YEAR.test(c) && /(?<![A-Z0-9])LLP(?:IN)?[ .:\-]*$/.test(rest.slice(Math.max(0, h.a - 12), h.a));
    while (!hyphen && m.index > cellEnd) {
      const start = cellEnd + 1; CELL_END.lastIndex = start; cellEnd = CELL_END.exec(rest)?.index ?? rest.length;
      crowded = m.index < cellEnd && /[A-Z0-9]/.test(rest.slice(start, cellEnd).replace(LLPIN, '').replace(/\b(?:LLPINS?|CINS?|AND|NO)\b/g, ''));
    }
    if (everyday(c, hyphen)) alike.push({ ...h, everyday: true, spaced: / /.test(m[1]) });
    else if (!hyphen && crowded && !named && (/ /.test(m[1]) || YEAR.test(c))) { if (!YEAR.test(c)) maybe.push(c); }
    else llpins.push(EVERYDAY.test(c) ? { ...h, everyday: true } : h);
  }
  take(llpins);

  const words = [];
  for (const m of rest.matchAll(WORD)) {
    const w = m[0], c = unlabel(compact(w)), h = { a: m.index, b: m.index + w.length, w, c };
    if (w.length < 6) continue;
    if (cinish(c)) words.push({ ...h, kind: 'nearCin' });
    else if ((/-/.test(w) && halves(w)) || (/^[A-Z]{3}[0-9]{4}$/.test(c) && !everyday(c, true) && (symbols(w).length || /-.*-/.test(w)))) words.push({ ...h, kind: 'nearLlpin' });
  }
  take(words);
  // "Mar-2021" with nothing else on the line is taken at its word, with a note.
  if (!hits.length && alike.length === 1 && !alike[0].spaced && !/[A-Z0-9]/.test(blank(rest, alike))) hits.push(alike[0]);
  hits.sort((x, y) => x.a - y.a);
  return { f, hits, maybe, date: !hits.length && /[A-Z]/.test(f.s) && !/[A-Z0-9]/.test(f.s.replace(DATE, '')) };
}

/* ---------- Answers ---------- */
const UNKNOWN = /^(We do not recognise the .+”)\. Check it with/;
/** Two codes we do not know need the advice about the MCA only once. */
function brief(problems) {
  const two = problems.filter(p => UNKNOWN.test(p)); if (two.length < 2) return problems;
  const one = `${two[0].match(UNKNOWN)[1]} or ${two[1].match(UNKNOWN)[1].replace('We do not recognise ', '')}. Check both with the MCA first.`;
  return problems.flatMap(p => (p === two[0] ? [one] : p === two[1] ? [] : [p]));
}
const bad = (type, value, problems, extra) => ({ type, valid: false, value, problems: brief(problems), parts: [{ text: value, bad: true }], notes: [], ...extra });

function cin(value, thisYear, split) {
  const d = decode(value, thisYear), wrong = new Set(d.wrong.map(w => w.key));
  const [listing, , state, year, type] = d.parts.map(p => p.text);
  return {
    type: 'cin', valid: !d.wrong.length, value, problems: brief(d.wrong.map(w => w.text)), notes: [...(split ? ['There were gaps inside this number. We read it as one number.'] : []), ...d.odd.map(o => o.text)],
    parts: d.parts.map(p => ({ text: p.text, bad: wrong.has(p.key) })),
    facts: { entity: 'Company', listing: listing === 'L' ? 'Listed' : 'Unlisted', state: STATES[state] ?? null, year: wrong.has('year') ? null : year, kind: TYPES[type] ?? null },
  };
}
function llpin(c, everyday) {
  const value = `${c.slice(0, 3)}-${c.slice(3)}`;
  return { type: 'llpin', valid: true, value, problems: [], notes: everyday ? ['This could also be a date, an amount or a reference. Make sure it is an LLPIN.'] : [], parts: [{ text: value }], facts: { entity: 'LLP', listing: null, state: null, year: null, kind: 'Limited liability partnership' } };
}
const withSymbols = (w, sym) => w.split(/([^A-Z0-9 .\-]+)/).filter(Boolean).map(text => ({ text, bad: sym.includes(text[0]) }));
const strange = (sym, what) => `It contains ${and(sym.map(x => `“${x}”`))}. ${what} has only letters and digits.`;

function nearLlpin(w) {
  const sym = symbols(w), c = compact(w);
  if (/^[A-Z]{3}[0-9]{4}$/.test(c)) {
    const fix = `${c.slice(0, 3)}-${c.slice(3)}`;
    return bad('llpin', w, [sym.length ? strange(sym, 'An LLPIN') : 'An LLPIN has one hyphen, after the third letter.'], { parts: sym.length ? withSymbols(w, sym) : [{ text: w, bad: true }], fix });
  }
  const m = halves(w);
  if (!m) return null;
  const [a, b] = m, problems = [], notA = a.match(/[0-9]/g), notB = b.match(/[A-Z]/g);
  const part = (n, t, stray, want, word) => {
    if (stray) problems.push(`The ${n} part has the ${word === 'letter' ? 'digit' : 'letter'}${stray.length > 1 ? 's' : ''} ${and(stray.map(x => `“${x}”`))}. It should be ${want} ${word}s.`);
    else if (t.length !== want) problems.push(`The ${n} part has ${count(t.length, word)}. An LLPIN has ${want}.`);
  };
  part('first', a, notA, 3, 'letter'); part('second', b, notB, 4, 'digit');
  if (!problems.length) return null;
  const fix = a.length === 3 && b.length === 4 ? `${swap(a, TO_LETTER)}-${swap(b, TO_DIGIT)}` : '';
  return bad('llpin', `${a}-${b}`, problems, { parts: [{ text: a, bad: !!notA || a.length !== 3 }, { text: '-' }, { text: b, bad: !!notB || b.length !== 4 }], fix: /^[A-Z]{3}-[0-9]{4}$/.test(fix) ? fix : undefined });
}

function nearCin(w, thisYear) {
  const sym = symbols(w), s = unlabel(compact(w));
  const problems = sym.length ? [strange(sym, 'A CIN')] : [];
  const sound = x => (x && isCin(x) && !decode(x, thisYear).wrong.length ? x : undefined);
  if (isCin(s) && !sym.length) return cin(s, thisYear);
  if (isCin(s)) return bad('cin', s, [...problems, ...decode(s, thisYear).wrong.map(x => x.text)], { parts: withSymbols(w, sym), fix: sound(s) });

  const done = (parts, fix) => bad('cin', s, problems, { parts: sym.length ? withSymbols(w, sym) : parts, fix });
  const judge = (g, t) => { const text = g.key === 'listing' ? (/^[LU]$/.test(t) ? null : `It starts with ${t}. A CIN starts with L (listed) or U (unlisted).`) : fault(g.key, t, thisYear); if (text) problems.push(text); return !!text; };

  if (s.length !== CIN_LENGTH) problems.push(`It has ${count(s.length, 'character')}. A CIN has ${CIN_LENGTH}.`);
  if (s.length === 2 * CIN_LENGTH && isCin(s.slice(0, CIN_LENGTH)) && isCin(s.slice(CIN_LENGTH))) { problems.push('Two CINs are joined together. Put each one on its own line.'); return done([{ text: s, bad: true }]); }

  // A whole part left out
  const gone = LEFT_OUT.find(([, re]) => re.test(s))?.[0];
  if (gone) {
    const parts = []; let at = 0;
    SEGMENTS.forEach((g, i) => { if (gone.includes(g)) { parts.push({ text: '_', bad: true }); return; } const t = s.slice(at, at += SIZE[i]); parts.push({ text: t, bad: false, g }); });
    problems.push(gone[0].key === 'listing' ? 'The first letter is missing. A CIN starts with L or U.' : `The ${and(gone.map(g => lower(g.label)))} ${gone.length > 1 ? 'are' : 'is'} missing.`);
    for (const p of parts) if (p.g) p.bad = judge(p.g, p.text);
    return done(parts.map(({ text, bad: b }) => ({ text, bad: b })));
  }

  const groups = s.match(/^([A-Z]*)([0-9]+)([A-Z]+)([0-9]+)([A-Z]+)([0-9]+)$/)?.slice(1);
  const wrongKind = [...s].flatMap((ch, i) => (i && i < CIN_LENGTH && (SHAPE[i] === '9') !== /[0-9]/.test(ch) ? [i] : []));
  const slips = wrongKind.every(i => (SHAPE[i] === '9' ? TO_DIGIT : TO_LETTER)[s[i]] !== undefined);

  // Right length: go character by character
  if (s.length === CIN_LENGTH && (slips || !groups)) {
    const letters = wrongKind.filter(i => SHAPE[i] === '9'), digits = wrongKind.filter(i => SHAPE[i] === 'A');
    const parts = [];
    for (const g of SEGMENTS) {
      const t = s.slice(g.from, g.to), off = wrongKind.filter(i => i >= g.from && i < g.to);
      if (off.length) parts.push(...[...t].map((ch, k) => ({ text: ch, bad: off.includes(g.from + k) })));
      else parts.push({ text: t, bad: judge(g, t) });
    }
    const at = [[letters, 'letter', 'digits'], [digits, 'digit', 'letters']].filter(([a]) => a.length).map(([a, is, want]) => (a.length === 1
      ? `Character ${a[0] + 1} is the ${is} “${s[a[0]]}”. The ${lower(SEGMENTS.find(g => a[0] >= g.from && a[0] < g.to).label)} has only ${want}.`
      : `Characters ${and(a.map(i => String(i + 1)))} are ${is}s. They should be ${want}.`));
    const first = problems.findIndex(p => p.startsWith('It starts with'));
    problems.splice(first < 0 ? sym.length : first + 1, 0, ...at);
    return done(parts, sound(repair(s)));
  }
  // Wrong length: if letters and digits still fall into six groups, name the group that is off
  if (groups) {
    const parts = groups.map((t, i) => {
      const g = SEGMENTS[i];
      if (t.length === SIZE[i]) return { text: t, bad: judge(g, t) };
      problems.push(i ? `The ${lower(g.label)} has ${count(t.length, SHAPE[g.from] === '9' ? 'digit' : 'letter')}. It should have ${SIZE[i]}.` : t ? 'It should start with one letter, L or U.' : 'The first letter is missing. A CIN starts with L or U.');
      return { text: t || '_', bad: true };
    });
    return done(parts);
  }
  return done([{ text: s, bad: true }]);
}

/* ---------- A line with no number in it ---------- */
const NOT_THIS = {
  pan: 'This looks like a PAN, not a CIN or an LLPIN.', tan: 'This looks like a TAN, not a CIN or an LLPIN.', gstin: 'This looks like a GSTIN, not a CIN or an LLPIN.',
  aadhaar: 'This looks like an Aadhaar number, not a CIN or an LLPIN.', phone: 'This looks like a phone number, not a CIN or an LLPIN.',
  udyam: 'This looks like a Udyam number, not a CIN or an LLPIN.', email: 'This looks like an email address, not a CIN or an LLPIN.',
  din: 'This looks like a DIN, which belongs to a director, not a company.', fcrn: 'This looks like a foreign company number (FCRN), not a CIN or an LLPIN.',
  regno: 'This looks like only the last part of a CIN. A full CIN has 21 characters.', digits: 'This has only digits. A CIN also has letters.',
};
function alone(text, thisYear) {
  const f = foldLine(text), one = !/[A-Z0-9][^A-Z0-9.\-]+[A-Z0-9]/.test(f), c = unlabel(compact(f)).replace(/^LLPIN(?=.{5})/, '');
  const near = one && !/^[0-9.\- ]+$/.test(f) && !/^F[0-9]{5}$/.test(c) ? nearLlpin(f.replace(/^LLPIN[ .\-]*/, '').replace(/[^A-Z0-9]+$/, '')) : null;
  if (near) return near;
  const kind = classify(text).kind;
  if (NOT_THIS[kind] && !(kind === 'digits' && /[A-Z]/.test(c))) return bad('other', text, [NOT_THIS[kind]]);
  if (one && /^[A-Z0-9]{8,60}$/.test(c) && digits(c) >= 5 && /[A-Z]/.test(c)) return nearCin(f, thisYear);
  return bad('other', text, ['There is no CIN or LLPIN on this line.'], { words: /\p{L}{2}/u.test(text) });
}
const foldLine = text => fold(text).s.replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, '');

/* ---------- One line ---------- */
const LABELS = /(?<![\p{L}\p{N}])(?:CINS?|LLPINS?|NOS?|NUMBERS?|AND|IS|THE)(?![\p{L}\p{N}])/giu;
function leftover(line, f, hits) {
  const out = []; let at = 0, size = 0;
  for (const h of [...hits, { a: f.s.length, b: 0 }]) {
    let piece = line.slice(at, h.b ? f.from(h.a) : line.length);
    if (!at) piece = piece.replace(/^[^\p{L}\p{N}]*[0-9]{1,5}(?=\s*(?:[^\p{L}\p{N}\s]|\t|$))/u, '');                      // a serial number in front says nothing
    at = f.to(h.b);
    if (/[\p{L}\p{N}]/u.test(piece)) { out.push(piece.slice(0, 120)); size += piece.length; if (size > 120) break; }
  }
  const text = clean(out.join(' '));
  if (!/[\p{L}\p{N}]/u.test(text.replace(LABELS, ''))) return '';
  const t = text.replace(/^[\s,;|"'()<>[\]{}:=/\\.\-]+|[\s,;|"'(<[{:=/\\\-]+$/g, '');
  return t.length > 60 ? t.slice(0, 58).trimEnd() + '…' : t;
}

function readLine(line, thisYear, room) {
  const { f, hits, maybe, date } = scan(line);
  if (!hits.length) {
    let text = clean(line.length > 5000 ? line.slice(0, 200) : line);
    if (line.length > MAX_LINE) return { rows: [{ from: 0, to: line.length, ...bad('other', text.slice(0, 60) + '…', ['This line is too long to be a CIN or an LLPIN. Put one number on each line.']) }], total: 1 };
    text = text.replace(/^(?:\(?[0-9]{1,4}[.)] |[-*•·] )/u, '');
    const none = why => ({ rows: [{ from: 0, to: line.length, ...bad('other', text, [why], { words: !date }) }], total: 1 });
    if (date) return none('This looks like a date, not a CIN or an LLPIN.');
    if (maybe.length) { const as = `${maybe[0].slice(0, 3)}-${maybe[0].slice(3)}`; return none(`There is no clear CIN or LLPIN here. If you meant an LLPIN, write it with a hyphen, as in ${as}.`); }
    const cells = text.split(/[,;|]/).map(x => x.trim()).filter(Boolean);
    const each = cells.length > 1 ? cells.map(x => alone(x, thisYear)) : [];
    const r = each.find(x => x.type !== 'other') ? null : each.length ? { ...(each.find(x => !x.words && x.problems[0] !== 'There is no CIN or LLPIN on this line.') ?? alone(text, thisYear)), value: text, parts: [{ text, bad: true }] } : alone(text, thisYear);
    // Joining cells together could make up a number that nobody wrote, so cells are only ever judged one by one.
    const row = r && (cells.length < 2 || r.type === 'other') ? r : bad('other', text, ['There is no CIN or LLPIN on this line.'], { words: true });
    const at = row.fix ? line.search(/\S/) : 0;
    return { rows: [{ from: at, to: row.fix ? line.trimEnd().length : line.length, ...row }], total: 1 };
  }
  const rows = hits.slice(0, room).map(h => {
    const r = h.kind === 'cin' ? cin(h.c, thisYear, h.split) : h.kind === 'llpin' ? llpin(h.c, h.everyday) : h.kind === 'nearCin' ? nearCin(h.w, thisYear) : nearLlpin(h.w);
    if (f.foreign(h.a, h.b)) r.notes.push('Some letters came from another alphabet. We read them as English letters.');
    return { from: f.from(h.a), to: f.to(h.b), ...r };
  });
  const extra = leftover(line, f, hits);
  if (extra && rows.length) rows[0].notes.push(`Not checked on this line: ${extra}`);
  return { rows, total: hits.length };
}

const HEADING = /^(?:LISTOF)?(?:(?:CIN|LLPIN)S?(?:NOS?|NUMBERS?|LIST|CODES?)?|CINS?(?:OR|AND)?LLPINS?(?:NOS?|NUMBERS?|LIST)?|LLPINS?(?:OR|AND)?CINS?(?:NOS?|NUMBERS?|LIST)?|CORPORATEIDENTI(?:TY|FICATION)(?:NOS?|NUMBERS?)(?:CINS?)?|(?:LLP|LIMITEDLIABILITYPARTNERSHIP)IDENTIFICATION(?:NOS?|NUMBERS?)(?:LLPINS?)?)$/;
const isHeading = line => line.length < 300 && !/\p{Nd}/u.test(line) && line.split(/[,;|\t]/).some(c => HEADING.test(compact(clean(c))));

/** One number, or one line. */
export const inspect = (raw, thisYear = new Date().getFullYear()) => readLine(String(raw ?? ''), thisYear, 1).rows[0];

/* ---------- The whole box ---------- */
let cache = new Map(), cachedYear = 0;
/** Every line that is not blank is answered, reported as a heading, or counted in `left`. */
export function readList(raw, thisYear = new Date().getFullYear()) {
  const text = String(raw ?? ''), rows = [], first = new Map(), headings = [];
  let left = 0, atLeast = false, repeats = 0, spent = 0, line = 0, at = 0, numbers = 0, empty = 0, shown = 0;   // `shown`: rows with no number in them
  if (cachedYear !== thisYear || cache.size > 4000) { cache = new Map(); cachedYear = thisYear; }
  const take = (t, start) => {
    line++;
    if (!/[!-~]/.test(t) && (!/\S/.test(t) || (t.length < 200 && !clean(t)))) return;      // blank, or only invisible characters
    const room = MAX_ROWS - numbers;                                             // the limit counts numbers, not lines
    if (room <= 0 || shown >= MAX_ROWS) {
      if (!/\p{Nd}/u.test(t)) { if (!isHeading(t)) empty++; return; }
      if (room <= 0 && /^\s*[A-Za-z0-9-]{1,30}\s*$/.test(t)) { left++; return; }
      if ((spent += t.length) > (room <= 0 ? 300000 : 600000)) { left++; atLeast = true; return; }
      const n = scan(t).hits.length;
      if (!n) empty++;
      if (room <= 0) left += n;
      if (!n || room <= 0) return;
    }
    if (isHeading(t)) { headings.push(line); return; }
    let r = cache.get(t);
    if (!r || r.rows.length < Math.min(r.total, room)) { r = readLine(t, thisYear, MAX_ROWS); if (t.length < 500) cache.set(t, r); }
    left += Math.max(0, r.total - room);
    for (const x of r.rows.slice(0, room)) {
      const row = { ...x, line, from: start + x.from, to: start + x.to, notes: [...x.notes] };
      if (row.type === 'other') { empty++; shown++; } else { numbers++; if (first.has(row.value)) { repeats++; row.notes.push(`Same number as line ${first.get(row.value).toLocaleString('en-IN')}.`); } else first.set(row.value, line); }
      rows.push(row);
    }
  };
  for (const m of text.matchAll(BREAK)) { take(text.slice(at, m.index), at); at = m.index + m[0].length; }
  take(text.slice(at), at);
  return { rows, left, atLeast, headings, repeats, numbers, empty, shown, valid: rows.filter(r => r.valid).length };
}
