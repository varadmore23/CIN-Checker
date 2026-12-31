// The result of a pasted list: one row for each number. Makes no requests: names come from a file that is the same for everyone.
import { classify } from './cin.js';
import { MAX_ROWS } from './inspect.js';
import { el, many, num, outside, MCA_CIN } from './dom.js';

// O and 0 look alike in most type, so anything quoted from a number is set in the same type as the number.
const quoted = s => s.split(/(“[^”]*”)/).map(x => (x.startsWith('“') ? el('span', { class: 'mono' }, x.slice(1, -1)) : x));
const cell = (key, value, span) => el('td', { role: 'cell', 'data-k': key, colspan: span }, span ? el('span', { class: 'none' }, value) : value ?? '');
const VIEWS = { all: 'All', yes: 'Valid', no: 'Not valid', none: 'No CIN found' };

/** root: where to draw. on.fix(row): apply a correction. on.open(id, link) and on.find(name, link): look one up. */
export function listView(root, on) {
  let drawn = [], page = null, view = 'all', result = null, names = null, loaded = false;

  /* ---------- Rows. Only rows that changed are redrawn, so long lists stay quick to edit. ---------- */
  const sign = r => JSON.stringify([r.type, r.valid, r.value, r.parts, r.problems, r.notes, r.fix, r.valid && [loaded, !!names, names?.[r.value]]]);
  const go = (q, label, sub, cls = '') => el('a', { class: 'open-co ' + cls, href: '/check?q=' + encodeURIComponent(q), onclick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); on.open(q, e.currentTarget); } }, el('b', {}, label), ' ', sub && el('span', {}, sub));
  function company(r) {
    const name = names?.[r.value];
    if (name) return go(r.value, name, 'View company');
    const known = loaded && names;
    return el('span', { class: 'note' }, known && 'Not in our data. ', go(r.value, known ? 'See details' : `Look up this ${r.type === 'llpin' ? 'LLP' : 'company'}`, '', 'plain'));
  }
  function row(r) {
    const kind = r.valid ? 'yes' : r.type === 'other' ? 'none' : 'no';
    const ln = el('td', { role: 'cell', class: 'ln' });
    const tr = el('tr', { role: 'row', class: 'is-' + kind }, ln,
      el('th', { role: 'rowheader', scope: 'row', class: kind === 'none' ? 'num words' : 'num' }, r.type === 'other' ? r.parts.map(p => p.text) : r.parts.map(p => (p.bad ? el('i', {}, p.text) : p.text)), r.notes.map(n => el('span', { class: 'note' }, n)), r.valid && company(r)),
      el('td', { role: 'cell', class: 'res' }, el('span', { class: 'verdict ' + kind }, { yes: 'Valid', no: 'Not valid', none: 'No CIN found' }[kind])));
    if (r.valid) {
      const f = r.facts;
      if (r.type === 'llpin') tr.append(cell('Company or LLP', f.entity), cell('Listing, state, year', 'Not shown in an LLPIN', 3), cell('Type', f.kind));
      else tr.append(cell('Company or LLP', f.entity), cell('Listed or unlisted', f.listing), cell('State', f.state), cell('Year', f.year), cell('Type', f.kind));
    } else {
      const c = r.type === 'other' ? classify(r.parts.map(p => p.text).join('')) : null, name = c?.kind === 'name' && c.searchable && c.value.length <= 120 ? c.value : null;
      tr.append(el('td', { role: 'cell', class: 'why', colspan: 5 }, el('span', { class: 'sr' }, 'What is wrong: '), el('ul', {}, r.problems.map(p => el('li', {}, quoted(p)))),
        name && el('div', { class: 'fix' }, go(name, 'Search for this name', '', 'plain')),
        r.fix && el('div', { class: 'fix' }, 'Did you mean', el('button', { type: 'button', class: 'btn quiet mono', onclick: () => on.fix(tr) }, r.fix))));
    }
    return { tr, ln };
  }
  function sync(rows, body) {
    const sigs = rows.map(sign), n = rows.length, was = drawn.length;
    let a = 0, z = 0;
    while (a < was && a < n && drawn[a].sig === sigs[a]) a++;
    while (z < was - a && z < n - a && drawn[was - 1 - z].sig === sigs[n - 1 - z]) z++;
    const before = drawn[was - z]?.tr ?? null, fresh = rows.slice(a, n - z).map((r, i) => ({ sig: sigs[a + i], ...row(r) }));
    for (const d of drawn.slice(a, was - z)) d.tr.remove();
    const bits = document.createDocumentFragment(); bits.append(...fresh.map(d => d.tr)); body.insertBefore(bits, before);
    drawn = [...drawn.slice(0, a), ...fresh, ...drawn.slice(was - z)];
    drawn.forEach((d, i) => { d.r = rows[i]; const t = num(rows[i].line); if (d.ln.textContent !== t) d.ln.textContent = t; d.tr.querySelector('.fix button')?.setAttribute('aria-label', `Replace with ${rows[i].fix} on line ${t}`); });
  }

  /* ---------- The whole result: built once, then kept up to date ---------- */
  function build() {
    const tabs = Object.fromEntries(Object.entries(VIEWS).map(([key, label]) => { const n = el('b'); return [key, { n, b: el('button', { type: 'button', 'data-view': key, onclick: () => { view = key; choose(); } }, label, ' ', n) }]; }));
    const title = el('h2', { tabindex: '-1', id: 'title' }), show = el('div', { class: 'show', role: 'group', 'aria-label': 'Show' }, Object.values(tabs).map(t => t.b)), also = el('ul', { class: 'also' }), body = el('tbody', { role: 'rowgroup' });
    page = { tabs, title, show, also, body };
    root.replaceChildren(el('div', { class: 'sum' }, title, show),
      el('p', { class: 'means' }, 'Valid means the number is correctly formed. It does not prove that the company exists. If a number is not valid, compare the marked part with your document.'), also,
      el('table', { role: 'table', 'aria-labelledby': 'title' }, el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ['Line', 'Number and company', 'Result', 'Company or LLP', 'Listed or unlisted', 'State', 'Year', 'Type'].map(h => el('th', { role: 'columnheader', scope: 'col' }, h)))), body),
      el('div', { class: 'after' }, el('p', {}, el('strong', {}, 'Need to know that a company is real? '), 'Look up its number on the Ministry of Corporate Affairs website.'), outside(MCA_CIN, 'Open the MCA search')));
    drawn = [];
  }
  function choose() {
    const n = { all: result.rows.length, yes: result.valid, no: result.numbers - result.valid, none: result.shown };
    if (!n[view]) view = 'all';
    for (const [k, t] of Object.entries(page.tabs)) { t.n.textContent = num(n[k]); t.b.hidden = !n[k]; t.b.setAttribute('aria-pressed', String(view === k)); }
    page.show.hidden = [n.yes, n.no, n.none].filter(Boolean).length < 2;
    page.body.dataset.view = view;
  }
  /** Returns what to announce. */
  function draw(res) {
    result = res;
    const { rows, left, atLeast, headings, repeats, numbers, empty, valid } = result;
    if (!page) build();
    const title = numbers ? `${many(numbers, 'number')} checked: ${num(valid)} valid, ${num(numbers - valid)} not valid` : 'No CIN or LLPIN found';
    const also = [
      left > 0 && `We check ${num(MAX_ROWS)} numbers at a time. ${atLeast ? 'More than ' : ''}${many(left, 'more was', 'more were')} not checked. Paste the rest separately.`,
      empty > 0 && numbers > 0 && `${many(empty, 'line')} had no CIN or LLPIN.${empty > result.shown ? ` We show the first ${num(result.shown)}.` : ''}`,
      repeats > 0 && `${many(repeats, 'number repeats', 'numbers repeat')} an earlier line.`,
      headings.length > 0 && (headings.length === 1 ? `Line ${num(headings[0])} looked like a heading, so we skipped it.` : `${num(headings.length)} lines looked like headings, so we skipped them: ${headings.slice(0, 5).map(num).join(', ')}${headings.length > 5 ? ' and more' : ''}.`),
    ].filter(Boolean);
    page.title.textContent = title;
    page.also.replaceChildren(...also.map(t => el('li', {}, t)));
    sync(rows, page.body); choose();
    return [title, ...also].join('. ').replace(/\.\./g, '.');
  }

  return {
    draw,
    get rows() { return drawn; },
    get title() { return page?.title; },
    showAll() { view = 'all'; },
    /** Names to put beside valid numbers. null means the full list is too big to load, so each row offers a look-up instead. */
    setNames(n) {
      names = n; loaded = true; if (!page || !result || !drawn.length) return;
      const had = document.activeElement, at = drawn.findIndex(d => d.tr.contains(had));
      draw(result);
      if (at >= 0 && !had.isConnected) (drawn[at].tr.querySelector('.open-co') ?? page.title).focus({ preventScroll: true });       // the row was redrawn under the keyboard
    },
    row: i => drawn[i]?.tr,
  };
}
