// Shared by the browser and the server: works out what a piece of text is,
// and what to tell the person about it. No network, no DOM.

export const CIN_LENGTH = 21;
export const MAX_QUERY = 160;     // longest company name we will search
const MAX_SCAN = 5000;            // never inspect more of a paste than this

const CIN_RE = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
export const CIN_IN_TEXT = /(?<![A-Z0-9])[LU][ -]?[0-9]{5}[ -]?[A-Z]{2}[ -]?[0-9]{4}[ -]?[A-Z]{3}[ -]?[0-9]{6}(?![A-Z0-9])/g;

// Position by position: A = letter, 9 = digit
export const SHAPE = 'A99999AA9999AAA999999';
export const SEGMENTS = [
  { key: 'listing', from: 0, to: 1, label: 'Listing' },
  { key: 'industry', from: 1, to: 6, label: 'Industry code' },
  { key: 'state', from: 6, to: 8, label: 'State' },
  { key: 'year', from: 8, to: 12, label: 'Year' },
  { key: 'type', from: 12, to: 15, label: 'Company type' },
  { key: 'number', from: 15, to: 21, label: 'Registration number' },
];

export const STATES = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam',
  BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh', DN: 'Dadra and Nagar Haveli', DD: 'Daman and Diu',
  DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir',
  JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala', LH: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
  MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha',
  PY: 'Puducherry', PB: 'Punjab', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TG: 'Telangana',
  TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh', UR: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal',
  PN: 'Maharashtra (Pune registrar)', TZ: 'Tamil Nadu (Coimbatore registrar)',
  DC: 'Delhi (second registrar)', MR: 'Maharashtra (second Mumbai registrar)', ME: 'Maharashtra (Nagpur registrar)',
  UW: 'Uttar Pradesh (second registrar)', WR: 'West Bengal (second Kolkata registrar)',
};

export const TYPES = {
  PTC: 'Private limited company', PLC: 'Public limited company', OPC: 'One person company',
  PLN: 'Public limited Nidhi company', NPL: 'Not-for-profit company (Section 8)', FTC: 'Private subsidiary of a foreign company',
  FLC: 'Public subsidiary of a foreign company', GOI: 'Company owned by the Government of India',
  SGC: 'Company owned by a state government', GAP: 'Public company limited by guarantee',
  GAT: 'Private company limited by guarantee', ULL: 'Public company with unlimited liability',
  ULT: 'Private company with unlimited liability',
};

export const INVISIBLE = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/g;
export const LOOKALIKES = {
  'А': 'A', 'В': 'B', 'С': 'C', 'Е': 'E', 'Н': 'H', 'І': 'I', 'Ј': 'J', 'К': 'K', 'М': 'M', 'О': 'O', 'Р': 'P',
  'Ѕ': 'S', 'Т': 'T', 'Х': 'X', 'У': 'Y', 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M',
  'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X', 'Ζ': 'Z',
};

/** Normalise pasted text: one alphabet of digits, no invisible or control characters, single spaces. */
export function clean(raw) {
  return String(raw ?? '').trimStart().slice(0, MAX_SCAN).normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(/\p{Nd}/gu, digit)
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[\p{Cc}\p{Z}\uFFFD]+/gu, ' ')
    .replace(/[\uD800-\uDFFF]/gu, '')
    .trim();
}

// Unicode puts each script's ten digits in one run, so step back to that run's zero.
export function digit(ch) {
  if (ch >= '0' && ch <= '9') return ch;
  let c = ch.codePointAt(0), n = 0;
  while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - 1))) { c--; n++; }
  return String(n);
}

export const upper = s => s.toUpperCase().replace(/[\u0370-\u04FF]/g, c => LOOKALIKES[c] ?? c);
export const compact = s => upper(s).replace(/[^\p{L}\p{N}]/gu, '');
const stripLabel = s => s.replace(/^(?:CORPORATE IDENTI(?:TY|FICATION) (?:NUMBER|NO)|CIN|LLPIN|GSTIN?|PAN|DIN)\b(?:\s*(?:NUMBER|NUM|NO|IS))?[\s.:#=\-]*/i, '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * What is this text? Returns { kind, value, searchable, title, text, suggestion? }.
 * `searchable` is the only thing that may be sent to the server, and only as `value`.
 */
export function classify(raw) {
  const given = String(raw ?? '');
  const text = clean(given);
  if (!text) return say('empty', '', 'Enter a company name, CIN or LLPIN', 'Type a name such as Infosys, or paste a 21-character CIN.');

  const up = upper(text);
  const cins = [...new Set((up.match(CIN_IN_TEXT) ?? []).map(compact))];
  if (cins.length > 1) {
    return { ...say('many', '', `We found ${cins.length} CINs`, 'Search one at a time. Choose which to find first.'), options: cins.slice(0, 6) };
  }
  if (cins.length === 1) return found('cin', cins[0], compact(up) !== cins[0]);

  const bare = compact(stripLabel(up));
  const tight = stripLabel(up).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/[\s.\-]/g, '');
  if (CIN_RE.test(bare) && tight !== bare) return say('broken', bare, 'There is a symbol inside this CIN', 'A CIN has only letters and digits. Check it against your document.', { suggestion: bare });
  if (CIN_RE.test(bare)) return found('cin', bare, false);
  if (CIN_RE.test(bare.replace(/^CIN/, ''))) return found('cin', bare.slice(3), false);

  const other = otherId(up, bare);
  if (other) return other;

  if (!/[\p{L}\p{N}]/u.test(text)) return say('symbols', '', 'That has no letters or numbers', 'Enter a company name or a 21-character CIN.');
  if (looksLikeCin(bare, text)) {
    const word = up.split(/[^A-Z0-9]+/).find(w => /^[A-Z0-9]{14,30}$/.test(w) && w.replace(/[^0-9]/g, '').length >= 9);
    return broken(word ?? bare);
  }

  if (given.length > MAX_QUERY && text.length > MAX_QUERY) {
    const n = given.length;
    return say('long', '', 'That is too long to search', `You entered ${n.toLocaleString('en-IN')} characters. Enter just the company name or the CIN.`);
  }
  if (!/[A-Z0-9]/.test(up.normalize('NFD')) ) return say('script', '', 'Use English letters', 'The register lists company names in English letters, for example Infosys Limited.');
  const label = !bare && /^(?:CORPORATE|CIN|LLPIN)/.exec(up.trim());
  if (label) { const w = label[0] === 'LLPIN' ? 'LLPIN' : 'CIN'; return say('label', '', `Add the number after ${w}`, `Paste the ${w === 'CIN' ? '21-character CIN' : 'LLPIN, such as AAA-1234'}, or enter the company name.`); }
  if (bare.length < 2) return say('short', '', 'Enter at least 2 characters', 'One letter matches too many companies. Add more of the name.');
  return { kind: 'name', value: text, searchable: true, hold: mayBecomePrivate(up) };
}

const say = (kind, value, title, text, extra) => ({ kind, value, searchable: false, title, text, ...extra });
const found = (kind, value, extracted) => ({ kind, value, searchable: true, extracted });

/** True when letters from another alphabet were read as English ones. */
export const hasLookalikes = raw => /[\u0370-\u04FF]/.test(String(raw ?? '').slice(0, MAX_SCAN));

// Other Indian identifiers people paste by mistake. The private ones never leave the browser. They are looked for as
// runs of neighbouring pieces, so it does not matter what separates the pieces or which label is stuck to the front.
const LABEL = '(?:(?:MY|THE)?(?:PAN|GSTIN|GST|TAN|DIN|UID|AADHAAR|AADHAR|ADHAR)?(?:CARD)?(?:NO|NUMBER|NUM|IS)?)?';
const PRIVATE = [
  ['gstin', new RegExp(`^${LABEL}[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]?[0-9A-Z]{0,3}$`)],
  ['pan', new RegExp(`^${LABEL}[0-9]?[A-Z]{5}[0-9]{4}[A-Z]$`)],
  ['tan', new RegExp(`^${LABEL}[A-Z]{4}[0-9]{5}[A-Z]$`)],
];
const SPLIT_GSTIN = new RegExp(`^${LABEL}[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$`);   // in pieces, only a whole one: "24 Seven 2000 LLP" is a name
const TWO_YEARS = /^(?:1[89]|20)[0-9]{2}[^0-9]+(?:1[89]|20)[0-9]{2}$/;
const HALF_PAN = new RegExp(`^${LABEL}[0-9]{0,2}(?:[A-Z]{5}[0-9]{1,4}|[A-Z]{1,5}[0-9]{3,4}[A-Z]?)$`);
const LONG_NUMBER = /[0-9](?:[^A-Z0-9]{0,4}[0-9]){6,}/g;

/** Every run of up to 16 neighbouring pieces, joined: [text, how many pieces, the last piece, the piece after it]. */
function* runs(up) {
  const w = up.split(/[^A-Z0-9]+/).filter(Boolean).slice(0, 120);
  for (let i = 0; i < w.length; i++) for (let j = i, t = ''; j < w.length && j < i + 16 && t.length < 34; j++) { t += w[j]; yield [t, j - i + 1, w[j], w[j + 1]]; }
}
function privateKind(up) {
  if (!/[0-9]/.test(up)) return null;
  for (const [t, n, last, next] of runs(up)) {
    if (n > 1 && last === 'P' && /^(?:LTD|LIMITED)$/.test(next)) continue;       // "India 2020 P Ltd": the P stands for Private
    if (n > 1 && SPLIT_GSTIN.test(t)) return 'gstin';
    for (const [kind, re] of PRIVATE) if ((n === 1 || kind !== 'gstin') && re.test(t)) return kind;
    if ((n === 1 || n === 9) && /^[A-Z]{5}[0-9]{4}$/.test(t)) return 'pan';      // one character short, in one piece or letter by letter
    if (n === 1 && /[A-Z]{5}[0-9]{4}[A-Z]/.test(t) && !/^[LU][0-9]{4,6}[A-Z]/.test(t)) return 'pan';   // with something stuck to either end
  }
  return null;
}

function otherId(up, bare) {
  const notCin = 'Enter the company name or its 21-character CIN instead.', kept = 'We did not search for it.';
  const kind = privateKind(up);
  if (kind === 'gstin') return say('gstin', '', 'That looks like a GSTIN', `A GSTIN is a tax number. ${kept} ${notCin}`);
  if (kind === 'pan') return say('pan', '', 'That looks like a PAN', `Keep PANs private. ${kept} ${notCin}`);
  if (kind === 'tan') return say('tan', '', 'That looks like a TAN', `A TAN is a tax number. ${kept} ${notCin}`);
  if (/^UDYAM[A-Z]{2}[0-9]{9}$/.test(bare)) return say('udyam', '', 'That looks like a Udyam number', `Udyam numbers are for small-business registration. ${notCin}`);
  const styled = /\s(?:LIMITED|LTD|LLP)\W*$/.test(up) && !/@[^\s@]*\.[A-Z]{2}/.test(up);                      // a few companies write SM@RT in their name
  if (/[^\s@]@[^\s@]/.test(up) && !styled) return say('email', '', 'That looks like an email address', `${kept} ${notCin}`);
  if (/^[A-Z]{3}[0-9]{4}$/.test(bare)) return found('llpin', `${bare.slice(0, 3)}-${bare.slice(3)}`, false);
  if (/^F[0-9]{5}$/.test(bare)) return say('fcrn', '', 'That looks like a foreign company number', 'Foreign companies have an FCRN, not a CIN. Look it up on the MCA website.');
  if (/^[0-9]+$/.test(bare) && bare.length < 7) return shortNumber(bare);

  const long = (up.match(LONG_NUMBER) ?? []).filter(x => !(TWO_YEARS.test(x) && /[A-Z]{3}/.test(up) && !/DIN/.test(up))).map(compact);
  if (!long.length) return null;
  if (/\+ ?91/.test(up)) return say('phone', '', 'That looks like a phone number', `${kept} ${notCin}`);
  if (long.some(n => n.length === 12)) return say('aadhaar', '', 'That could be an Aadhaar number', `Keep it private. ${kept} ${notCin}`);
  if (long.some(n => n.length === 8)) return say('din', '', 'That looks like a DIN', `A DIN belongs to a director, not a company. ${kept} ${notCin}`);
  if (/[A-Z]/.test(bare)) return looksLikeCin(bare, up) ? null : say('digits', '', 'Leave out the long number', `It could be private, so we did not search for it. ${notCin}`);
  return say('digits', '', 'A CIN has letters as well as numbers', 'Enter all 21 characters, for example L85110KA1981PLC013115.');
}

function shortNumber(d) {
  if (d.length < 2) return say('short', '', 'Enter at least 2 characters', 'Add more of the company name.');
  if (d.length < 5) return { kind: 'name', value: d, searchable: true, hold: true };
  return say('regno', '', 'A registration number is not enough', 'Different states reuse the same numbers. Enter the full CIN or the company name.');
}

// Half-typed private numbers. The text can still be searched on Enter, but is not sent for suggestions.
// A name may open with a short number (63 Moons, 360 One) or hold a digit or two (3M, A2Z). Anything else with digits could be the start of a CIN or a private number.
function mayBecomePrivate(up) {
  if (/^\s*[A-Z]{3}\s*[-–—]\s*[0-9]*\s*$/.test(up)) return true;             // an LLPIN on its way
  if (!/[0-9]/.test(up)) return false;
  if (up.split(/[^A-Z0-9]+/).filter(Boolean).some((w, i) => /^[LU][0-9]/.test(w) || (/^[0-9]+$/.test(w) ? i > 0 || w.length > 3 : w.replace(/[^0-9]/g, '').length > 2))) return true;
  if (/(?:PAN|DIN|GST|AADHAA?R|UID|TAN)\b.*[0-9]/.test(up) || /[0-9](?:[^A-Z0-9]{0,4}[0-9]){4,}/.test(up)) return true;
  for (const [t] of runs(up)) if (HALF_PAN.test(t)) return true;
  return false;
}

function looksLikeCin(bare, text) {
  if (!/^[A-Z0-9]{14,30}$/.test(bare)) return false;
  const nums = bare.replace(/[^0-9]/g, '').length;
  // A CIN written with gaps still opens with one letter and then digits. Ordinary words do not.
  if (/[A-Z0-9][^A-Z0-9]+[A-Z0-9]/i.test(text) && !/^.[0-9]{2}/.test(bare) && !text.split(/[^A-Z0-9]+/i).some(w => w.length > 13)) return false;
  if (nums >= 9) return true;
  // 21 characters with most positions right, for example every 0 typed as O
  if (bare.length !== CIN_LENGTH || /\s\S+\s/.test(text)) return false;
  return !!repair(bare) && nums >= 4;
}

export const TO_DIGIT = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8' };
export const TO_LETTER = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 6: 'G', 8: 'B' };
export function repair(s) {
  if (s.length !== CIN_LENGTH) return null;
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], isNum = ch >= '0' && ch <= '9';
    if (SHAPE[i] === '9') out += isNum ? ch : TO_DIGIT[ch] ?? '?';
    else if (i === 0) out += ch === '1' || ch === 'I' ? 'L' : ch === 'V' ? 'U' : ch;
    else out += isNum ? TO_LETTER[ch] ?? '?' : ch;
  }
  return CIN_RE.test(out) && out !== s ? out : null;
}

function broken(s) {
  if (s.length !== CIN_LENGTH) {
    const gap = Math.abs(CIN_LENGTH - s.length);
    const how = s.length < CIN_LENGTH ? `${gap === 1 ? '1 is' : gap + ' are'} missing` : `there ${gap === 1 ? 'is 1' : 'are ' + gap} too many`;
    return say('broken', s, s.length < CIN_LENGTH ? 'That CIN is too short' : 'That CIN is too long', `You entered ${plural(s.length, 'character')}. A CIN has 21, so ${how}. Check it against your document.`);
  }
  const suggestion = repair(s);
  if (suggestion) return say('broken', s, 'Some characters look swapped', 'Letters and numbers such as O and 0 are easy to mix up. Check this against your document.', { suggestion });
  if (!/^[LU]/.test(s)) return say('broken', s, 'A CIN starts with L or U', `Yours starts with ${s[0]}. L means listed and U means unlisted. Check it against your document.`);
  const i = [...s].findIndex((ch, k) => (SHAPE[k] === '9') !== (ch >= '0' && ch <= '9'));
  const seg = SEGMENTS.find(g => i >= g.from && i < g.to);
  return say('broken', s, 'One part of this CIN is wrong', `Character ${i + 1} is the ${SHAPE[i] === '9' ? 'letter' : 'digit'} ${s[i]}. The ${seg.label.toLowerCase()} has only ${SHAPE[i] === '9' ? 'digits' : 'letters'}. Check it against your document.`, { at: i });
}

export const isCin = s => CIN_RE.test(s);

/** Why this part cannot be right, or null. Expects the right kind and number of characters. */
export function fault(key, t, thisYear) {
  if (key === 'state' && !STATES[t]) return `We do not recognise the state code “${t}”. Check it with the MCA before you reject this number.`;
  if (key === 'type' && !TYPES[t]) return `We do not recognise the company type “${t}”. Check it with the MCA before you reject this number.`;
  if (key === 'year' && Number(t) > thisYear) return `The year ${t} is in the future.`;
  if (key === 'year' && Number(t) < 1850) return `The year ${t} is too early. India began registering companies in 1850.`;
  if (key === 'number' && t === '000000') return 'The registration number is all zeros.';
  return null;
}

/** Split a well-formed CIN into its six parts. `wrong` cannot be true of a real CIN; `odd` is only unusual. */
export function decode(cin, thisYear = new Date().getFullYear()) {
  if (!isCin(cin)) return null;
  const [listing, , state, year, type] = SEGMENTS.map(s => cin.slice(s.from, s.to));
  const wrong = [], odd = [];
  for (const g of SEGMENTS) { const text = fault(g.key, cin.slice(g.from, g.to), thisYear); if (text) wrong.push({ key: g.key, text }); }
  if (listing === 'L') {
    if (type === 'OPC') odd.push({ key: 'type', text: 'A one person company is not normally listed on a stock exchange.' });
    else if (type === 'NPL') odd.push({ key: 'type', text: 'A not-for-profit company is not normally listed on a stock exchange.' });
    else if (['PTC', 'FTC', 'GAT', 'ULT'].includes(type)) odd.push({ key: 'type', text: 'A private company is not normally listed on a stock exchange.' });
  }
  const means = {
    listing: listing === 'L' ? 'Listed on a stock exchange' : 'Not listed on a stock exchange',
    industry: 'Main line of business when the number was issued',
    state: STATES[state] ?? 'Code not recognised',
    year: 'Year the company was incorporated',
    type: TYPES[type] ?? 'Code not recognised',
    number: 'Given by the Registrar of Companies',
  };
  const parts = SEGMENTS.map(s => ({ key: s.key, label: s.label, text: cin.slice(s.from, s.to), means: means[s.key] }));
  return { parts, wrong, odd, notes: [...wrong, ...odd].map(n => n.text) };
}

const STATUS = [
  [/^active/i, 'good', 'On the register. This does not mean its filings are up to date.'],
  [/process of strik/i, 'warn', 'The Registrar has started removing this company from the register.'],
  [/stri(ke|ck)/i, 'bad', 'Removed from the register. Confirm its current status with the MCA.'],
  [/dormant/i, 'warn', 'Registered, but recorded as having no significant activity.'],
  [/liquidat|insolv|cirp/i, 'bad', 'Being wound up, or in insolvency proceedings.'],
  [/amalgam|merge/i, 'bad', 'Merged into another company.'],
  [/dissol/i, 'bad', 'No longer exists as a company.'],
];
export function explainStatus(status) {
  if (!status) return { tone: 'none', text: 'Our data does not record a status for this company.' };
  const hit = STATUS.find(([re]) => re.test(status));
  return hit ? { tone: hit[1], text: hit[2] } : { tone: 'warn', text: 'Check what this status means on the MCA website.' };
}
