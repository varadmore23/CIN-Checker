// The result for one name or number: a company page, a choice of companies, or a plain explanation of why there is none.
// Builds elements only. The caller decides when to search, so `open(q, props, ...kids)` comes in from outside.
import { decode, explainStatus, isCin, CIN_LENGTH } from './cin.js';
import { and, button, day, el, ids, many, MCA_CIN, MCA_LLP, outside, rupees, short, years } from './dom.js';

const start = document.getElementById('start').dataset, PREVIEW = start.mode === 'preview';
const kindOf = id => (id.length === CIN_LENGTH ? 'CIN' : 'LLPIN');
const official = id => (kindOf(id) === 'CIN' ? MCA_CIN : MCA_LLP);
const confirm = href => outside(href, 'Confirm on the MCA website');

/* ---------- Tidying what the register holds ---------- */
/** Addresses are stored in capitals. Words with digits or dots in them are left as they are. */
const tidy = s => (/[a-z]{4}/.test(s) && !/[A-Z]{5}/.test(s) ? s : s.replace(/[A-Za-z][A-Za-z']+/g, (w, i) => {
  if (/^(?:st|nd|rd|th)$/i.test(w) && /\d\s?$/.test(s.slice(0, i))) return w.toLowerCase();                     // 3 RD FLOOR
  if (/^(?:I{2,3}|IV|VI{0,3}|IX|XI{0,2}|MIDC|GIDC|SIPCOT|RIICO|KIADB|HSIIDC|SEZ|IT)$/.test(w) || /[.\d]/.test(s[i - 1] ?? '') || (/[.\d]/.test(s[i + w.length] ?? '') && w.length < 4)) return w;
  return w[0].toUpperCase() + w.slice(1).toLowerCase();
})).replace(/\s*,(?:\s*,)*\s*/g, ', ').replace(/^[, ]+|[, ]+$/g, '');
const sentence = s => s[0].toUpperCase() + s.slice(1);

function copier(id, label = `Copy ${kindOf(id)}`, cls = 'btn quiet') {
  const b = button(label, async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(id); } catch { ok = false; }
    b.textContent = ok ? 'Copied' : 'Select it to copy';
    document.getElementById('say').textContent = b.textContent;
    setTimeout(() => { b.textContent = label; }, 2500);
  }, cls);
  return b;
}
const pill = (tone, text) => el('span', { class: `tag ${tone}` }, text);

/* ---------- Messages ---------- */
export function message(tone, title, ...body) { return el('div', { class: `msg ${tone}` }, el('h2', { id: 'reply', tabindex: '-1' }, ids(title)), ...body); }

export function refused(c, open) {
  const extra = [];
  if (c.suggestion) extra.push(el('div', { class: 'pick' }, el('p', {}, 'Did you mean this?'), open(c.suggestion, { class: 'btn quiet mono' }, c.suggestion)));
  if (c.kind === 'fcrn') extra.push(el('div', { class: 'acts' }, confirm(MCA_CIN)));
  return [message('warn', c.title, el('p', {}, ids(c.text)), ...extra), `${c.title}. ${c.text}${c.suggestion ? ` Did you mean ${c.suggestion}?` : ''}`];
}

const FAIL = {
  offline: ['You are offline', 'Connect to the internet, then try again. Your search is still in the box.'],
  slow: ['This is taking too long', 'We stopped waiting for a reply. This says nothing about the company.'],
  busy: ['Too many searches at once', 'Wait a few seconds, then try again.'],
  network: ['We could not reach our service', 'Check your connection, then try again. This says nothing about the company.'],
  server: ['Something went wrong on our side', 'The search did not finish. This says nothing about the company.'],
};
export function failed(why, value, retry) {
  const [title, text] = FAIL[why];
  return [el('div', {}, message('bad', title, el('p', {}, text), el('div', { class: 'acts' }, button('Try again', retry, 'btn'))),
    isCin(value) && section('What this number says', [el('p', { class: 'lead-in' }, 'We can still read the number itself.'), parts(value)])), `${title}. ${text}`];
}

/* ---------- Several companies, or none ---------- */
const didYouMean = (s, open) => el('div', { class: 'acts' }, open(s, { class: 'btn quiet' }, `Did you mean ${s}?`));

export function choices(d, value, open) {
  const n = d.items.length, title = d.more ? `Showing the first ${n} matches for “${short(value)}”` : `${n} ${n === 1 ? 'match' : 'matches'} for “${short(value)}”`;
  return [el('div', {},
    message('', title, el('p', {}, d.more ? 'Add another word to narrow this down, or choose one.' : n === 1 ? 'The name is not exactly the same. Open it if it is the company you mean.' : 'Choose the company you mean.')),
    d.didYouMean && didYouMean(d.didYouMean, open),
    el('ul', { class: 'list' }, d.items.map(r => el('li', {}, open(r.id, {}, el('b', {}, r.name),
      el('small', {}, el('span', { class: 'mono' }, r.id), [r.state, r.year].filter(Boolean).map(x => ', ' + x).join(''), r.was && `. Formerly ${r.was}`),
      r.status && pill(explainStatus(r.status).tone, r.status)))))), title];
}

export function missing(d, value, open) {
  const isName = d.kind === 'name', wrong = d.kind === 'cin' && decode(d.id)?.wrong.length > 0;
  const title = isName ? `“${short(value)}” is not in our data` : wrong ? `${d.id} is not in our data` : `${d.id} is a valid ${kindOf(d.id)}`;
  const text = isName || wrong ? 'It may still be registered.' : 'It is correctly formed, but we have no record of this ' + (d.kind === 'llpin' ? 'LLP' : 'company') + '. It may still be registered.';
  const limits = PREVIEW ? `We hold ${start.count} companies and LLPs, which is a small part of the register.` : `Our data is dated ${start.date}, so newer companies may be missing.`;
  return [el('div', {}, message('', title,
    el('p', {}, `${text} ${limits}`),
    isName && el('p', {}, 'Check the spelling, or try fewer words. If the company has changed its name, try the current one.'),
    d.didYouMean && didYouMean(d.didYouMean, open),
    el('div', { class: 'acts' }, confirm(d.kind === 'llpin' ? MCA_LLP : MCA_CIN))),
  d.similar && el('div', { class: 'odd' }, el('strong', {}, 'A different CIN shares most of this number'),
    el('p', {}, `${d.similar.name} has the CIN `, el('span', { class: 'mono' }, d.similar.id), '. A CIN can change, for example when a company lists.'),
    el('div', { class: 'acts' }, open(d.similar.id, { class: 'btn quiet' }, `Open ${d.similar.name}`))),
  d.kind === 'llpin' && d.notes?.length > 0 && el('div', { class: 'odd' }, el('strong', {}, 'Worth a second look'), el('p', {}, d.notes.join(' '))),
  d.kind === 'cin' && section('What this number says', [parts(d.id), oddities(d.id)])), `${title}. ${text} You can confirm on the MCA website.`];
}

/* ---------- Arriving ---------- */
const PIECES = '.who>*, .state, .key, .key>div, .jump>a, .sec>h3, .lead-in, .facts>div, .gap, .ribbon>li, .odd, .sec .qa>details, .near>li, .source';
/** Each piece plays the one entrance the first time it is on screen. Pieces seen together follow each other in reading order. */
export function arrive(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const all = [...root.querySelectorAll(PIECES)], play = (n, i) => { n.style.setProperty('--i', Math.min(i, 14)); n.classList.add('in'); eye.unobserve(n); };
  const eye = new IntersectionObserver(seen => seen.filter(e => e.isIntersecting).map(e => e.target).sort((a, b) => all.indexOf(a) - all.indexOf(b)).forEach(play), { rootMargin: '0px 0px -6% 0px' });
  for (const n of all) { n.classList.add('rise'); eye.observe(n); }
  root.addEventListener('focusin', e => { const n = e.target.closest('.rise:not(.in)'); if (n) play(n, 0); });       // the keyboard can get there first
}

/* ---------- A company ---------- */
const parts = id => el('ul', { class: 'ribbon' }, decode(id).parts.map(p => el('li', {}, el('span', { class: 'code' }, p.text), el('b', {}, p.label), el('span', {}, p.means))));
function oddities(id, r) {
  const notes = [...decode(id).notes];
  if (r?.incorporated && r.incorporated.slice(0, 4) !== id.slice(8, 12)) notes.push(`The number says ${id.slice(8, 12)}, but the register gives ${day(r.incorporated)} as the date of incorporation. This can happen when a company was registered again or moved.`);
  if (r?.listed != null && r.listed !== (id[0] === 'L')) notes.push(`The number says ${id[0] === 'L' ? 'listed' : 'unlisted'}, but the record says ${r.listed ? 'listed' : 'not listed'}. One of the two may be out of date.`);
  return notes.length > 0 && el('div', { class: 'odd' }, el('strong', {}, 'Worth a second look'), el('ul', {}, notes.map(n => el('li', {}, n))));
}
let made = 0;
function section(title, body, key) {
  const id = key ?? 's' + ++made;
  return el('section', { class: 'sec', id, 'aria-labelledby': 'h-' + id }, el('h3', { id: 'h-' + id }, title), el('div', { class: 'sec-in' }, body));
}
const row = (k, v) => v && el('div', {}, el('dt', {}, k), el('dd', {}, v));

/** Common questions, answered only from this record. */
export function questions(r) {
  const what = kindOf(r.id), llp = r.kind === 'LLP', it = llp ? 'LLP' : 'company', q = [], on = r.statusAsOf ? ` on ${day(r.statusAsOf)}` : '';
  q.push([`What is its ${what}?`, [`Its ${what} is `, el('span', { class: 'mono' }, r.id), '.']]);
  if (r.incorporated) { const y = years(r.incorporated); q.push(['When was it incorporated?', [`On ${day(r.incorporated)}. ${y > 0 ? `It is ${many(y, 'year')} old.` : 'It is less than a year old.'}`]]); }
  q.push(['Is it active?', [r.status ? `The register showed it as ${r.status}${on}. ${explainStatus(r.status).text.replace(/^On the register\. /, '')}` : 'Our data does not record a status for it. Check on the MCA website.']]);
  if (!llp && r.listed != null) q.push(['Is it listed on a stock exchange?', [r.source === 'MCA CSR reports' ? 'It was, according to its reports to the Ministry up to 2020. Check with the stock exchange that it still is.' : r.listed === (r.id[0] === 'L') ? (r.listed ? 'Yes. The first letter of its CIN also shows this: L means listed.' : 'No, our data shows it as not listed.') : `Our data shows it as ${r.listed ? 'listed' : 'not listed'}, but its CIN starts with ${r.id[0]}, which means ${r.id[0] === 'L' ? 'listed' : 'unlisted'}. One of the two may be out of date, so check with the stock exchange.`]]);
  if (r.type && !llp) q.push([`What type of ${it} is it?`, [`A ${r.type[0].toLowerCase()}${r.type.slice(1)}${r.category ? `. The register places it under “${r.category}”` : ''}.`]]);
  if (r.activity) q.push(['What does it do?', [`The register gives its main business as “${r.activity}”. This is a broad category and can be out of date.`]]);
  if (r.paidUp != null) q.push(['What is its share capital?', [`${r.authorised != null ? `Its authorised capital is ${rupees(r.authorised)} and its ` : 'Its '}paid-up capital is ${rupees(r.paidUp)}. Paid-up capital is what shareholders have paid in. It is not the company’s market value.`]]);
  if (r.contribution != null) q.push(['What is its contribution?', [`${rupees(r.contribution)}. This is what its partners have agreed to put in. An LLP has no share capital.`]]);
  if (r.office || r.state) q.push(['Where is its registered office?', [r.office ? `${tidy(r.office)}.` : `In ${r.state}. We do not hold the full address.`]]);
  if (r.formerNames?.length) q.push(['Has it changed its name?', [`Yes. It was formerly ${and(r.formerNames.map(f => f.until ? `${f.name}, until ${day(f.until)}` : f.name))}.`]]);
  return q;
}

/** Where a record came from, and what that means for how current it is. */
const FROM = {
  'Company filings': ['from the company’s own filings'],
  'MCA registrations': ['from the Ministry’s registration data, published by India Data Portal', 'Its name, address or capital may have changed since it was registered.'],
  'MCA CSR reports': ['from the Ministry’s CSR data, published by India Data Portal'],
};

export function company(d, asked, open) {
  const r = d.record, s = explainStatus(r.status), what = kindOf(r.id), llp = r.kind === 'LLP';
  const when = r.statusAsOf ? `As on ${day(r.statusAsOf)}` : r.status && r.seen ? `As we read it on ${day(r.seen)}` : '';
  const former = d.was ? `You searched for ${d.was}, an earlier name of this company.` : r.formerNames?.length ? `Formerly ${r.formerNames.map(f => f.name).join(', ')}.` : null;
  const dated = r.source === 'MCA CSR reports';
  const facts = [['Incorporated', r.incorporated && day(r.incorporated), r.incorporated && years(r.incorporated) > 0 && `${many(years(r.incorporated), 'year')} old`], ['State', r.state], ['Listed', llp || r.listed == null ? null : r.listed ? 'Yes' : 'No', dated && 'in reports up to 2020'], ['Paid-up capital', rupees(r.paidUp)], ['Contribution', rupees(r.contribution)]].filter(f => f[1]);
  const about = [['Type', r.type], ['Category', llp ? undefined : r.category], ['Main business', r.activity && sentence(r.activity)], ['Registered office', r.office && tidy(r.office)], ['Registrar', r.registrar], ['Authorised capital', llp ? undefined : rupees(r.authorised)]].filter(a => a[1] !== undefined || !llp);
  const gaps = about.filter(a => !a[1]).map(a => a[0].toLowerCase()), known = about.some(a => a[1]);
  const [from, limit] = FROM[r.source] ?? [PREVIEW ? 'from a site that republishes the register' : ''];
  const secs = [
    known && ['About', 'about', [el('dl', { class: 'facts' }, about.map(a => row(...a))), gaps.length > 0 && el('p', { class: 'gap' }, `Not in our data: ${and(gaps)}.`)]],
    !llp && ['What the CIN says', 'number', [parts(r.id), oddities(r.id, r)]],
    ['Questions', 'questions', el('div', { class: 'qa' }, questions(r).map(([q, a], i) => el('details', { name: 'co', open: i === 0 && '' }, el('summary', {}, el('h4', {}, q)), el('p', {}, a))))],
    d.near?.length > 0 && ['Similar companies', 'near', [el('p', { class: 'lead-in' }, `Listed companies in ${r.state} with the closest paid-up capital.`), el('ul', { class: 'near' }, d.near.map(n => el('li', {}, open(n.id, {}, el('b', {}, n.name), el('small', {}, rupees(n.paidUp))))))]],
  ].filter(Boolean);
  const card = el('article', { class: 'card', 'aria-labelledby': 'co-name' },
    el('header', { class: 'card-top' },
      el('div', { class: 'who' }, el('h2', { id: 'co-name', tabindex: '-1' }, r.name), former && el('p', { class: 'was' }, former), dated && el('p', { class: 'was' }, 'Name and listing are from its reports to the Ministry up to 2020. Either may have changed since.'), d.others?.length > 0 && el('p', { class: 'was' }, 'Also found: ', d.others.flatMap((o, i) => [i ? ', ' : '', open(o.id, {}, o.name)]), '.'),
        el('p', { class: 'idline' }, el('span', { class: 'whole mono' }, r.id), pill('good', `Valid ${what}`), copier(r.id, `Copy ${what}`, 'copy'))),
      el('div', { class: `state ${s.tone}` }, el('strong', {}, r.status ?? 'Status not in our data'), when && el('span', {}, when), el('p', {}, r.status ? s.text : 'Check the MCA website for its current status.'))),
    facts.length > 0 && el('dl', { class: 'key' }, facts.map(([k, v, x]) => el('div', {}, el('dt', {}, k), el('dd', {}, v, x && el('small', {}, x))))),
    el('nav', { class: 'jump', 'aria-label': 'On this page' }, secs.map(([t, k]) => el('a', { href: '#' + k, onclick: e => { e.preventDefault(); const to = document.getElementById(k); to.scrollIntoView({ block: 'start' }); to.querySelector('h3').tabIndex = -1; to.querySelector('h3').focus({ preventScroll: true }); } }, t))),
    secs.map(([t, k, body]) => section(t, body, k)),
    el('div', { class: 'source' }, el('p', {}, el('strong', {}, 'Before you rely on this, confirm it at the source. '), `Copy the ${what} and look it up on the official site. ${PREVIEW ? `We read this record on ${day(r.seen)}${from ? ' ' + from : ''}.${limit ? ' ' + limit : ''}` : `Source: MCA company master data, ${start.date}.`}`), confirm(official(r.id))));
  return [card, `${r.name}. ${r.status ?? 'Status not in our data'}.`];
}
