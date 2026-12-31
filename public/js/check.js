// The main page: one box for a company name, a CIN, an LLPIN or a whole list.
//   One name or number  is looked up on our server, and its address is /check?q=…
//   Several numbers, or one that is wrong,  are checked here in the browser and never sent.
import { classify, hasLookalikes, CIN_LENGTH } from './cin.js';
import { readList } from './inspect.js';
import { el, many, num, short } from './dom.js';
import { listView } from './list.js';
import { arrive, choices, company, failed, missing, refused } from './record.js';

const $ = id => document.getElementById(id);
const form = $('form'), box = $('q'), go = $('go'), clear = $('clear'), add = $('add'), hint = $('hint'), problem = $('problem'), options = $('options');
const answer = $('answer'), table = $('table'), start = $('start'), live = $('say');
const HINT = hint.textContent, TITLE = document.title, TIMEOUT = 8000;
const SAMPLE = ['L17110MH1973PLC019786', 'AAA-1234', 'U72200KA2015OPC081234', 'L8511OKA1981PLC013115', 'U74899DL1997PTC08561', 'U40100TN2031GOI075961'].join('\n');
const LINES = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/;

let sayTimer = 0;
const say = (text, wait = 0) => { clearTimeout(sayTimer); sayTimer = setTimeout(() => { live.textContent = text; }, wait); };
const hush = () => { clearTimeout(sayTimer); live.textContent = ''; };
const lines = () => box.value.split(LINES).filter(l => l.trim());

/* ---------- What is on the page: the start, one answer, or the list ---------- */
let shown = 'start';
function show(what) { shown = what; start.hidden = what !== 'start'; answer.hidden = what !== 'answer'; table.hidden = what !== 'list'; }
function reply(node, extra) { answer.replaceChildren(...[extra, node].filter(Boolean)); show('answer'); }
function complain(title, text) {
  problem.hidden = !title;
  problem.replaceChildren(...(title ? [el('strong', {}, title + '. '), text] : []));
  if (title) { box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', 'hint problem'); } else { box.removeAttribute('aria-invalid'); box.setAttribute('aria-describedby', 'hint'); }
}
/** Bring the result into view without hiding the top of it under the menu. */
function reveal(node, always) { const r = node.getBoundingClientRect(); if (always || r.top > innerHeight * .6 || r.top < 0) node.scrollIntoView({ block: 'start', behavior: always ? 'instant' : 'auto' }); }
/** A double-click opens a company once. Its second click would land on whatever has just appeared under the pointer. */
let click = { t: -1e4 };
addEventListener('click', e => {
  if (e.detail > 0 && performance.now() - click.t < 400 && Math.hypot(e.clientX - click.x, e.clientY - click.y) < 6 && e.target !== click.on) { e.preventDefault(); e.stopPropagation(); return; }
  click = { t: performance.now(), x: e.clientX, y: e.clientY, on: e.target };
}, true);

/** What the text in the box is asking for. */
function read() {
  const n = lines().length;
  if (!n) return { mode: 'empty' };
  if (n === 1) {
    const one = readList(box.value);
    if (one.numbers === 1 && one.valid === 1) return { mode: 'one', c: classify(one.rows.find(r => r.valid).value) };
    if (!one.numbers) { const c = classify(box.value); return { mode: c.searchable ? 'one' : 'refuse', c }; }
  }
  return { mode: 'list' };
}

/* ---------- A list, checked here ---------- */
let checked = false, behind = false, waiting = 0, asked = false, missed = false;
const list = listView(table, {
  fix(tr) {
    if (behind) checkList(false);                           // the text moved since these rows were drawn, so find the row again
    const i = list.rows.findIndex(d => d.tr === tr); if (i < 0) return;
    const { r } = list.rows[i];
    type(r.from, r.to, r.fix);
    const text = checkList(false), next = [...list.rows.slice(i), ...list.rows.slice(0, i)].map(x => x.tr.querySelector('.fix button')).find(b => b?.offsetParent);
    (next ?? list.title).focus();                           // the title holds the totals, so they are not read out twice
    say(`Line ${num(r.line)} is now ${r.fix}. ${next ? text : ''}`.trim());
  },
  open(q, link) { held = { y: scrollY, row: link.closest('tr') ? [...link.closest('tbody').children].indexOf(link.closest('tr')) : -1 }; look(q, { push: true, fromList: true }); },
});
/** The names of the companies we hold: one public file, the same for everyone, so asking for it says nothing about the list. */
async function names(pressed) {
  if (asked || (missed && !pressed)) return; asked = true;                       // after a failure, only pressing Check asks again
  try { const r = await fetch('/names.json'); if (!r.ok) throw r; const all = await r.json(); missed = false; list.setNames(all); } catch { asked = false; missed = true; list.setNames(null); }
}
function checkList(pressed) {
  clearTimeout(waiting); behind = false;
  const result = readList(box.value);
  if (!result.rows.length) {
    if (!pressed) { show('start'); return ''; }
    const t = 'There is only a heading here', d = 'Add at least one CIN or LLPIN below it.';
    show('start'); complain(t, d); box.focus({ preventScroll: true }); return `${t}. ${d}`;
  }
  complain(); checked = true; names(pressed);
  const all = list.draw(result), text = pressed ? all : list.title.textContent + '.';       // while someone edits, only the totals are read out
  show('list');
  if (!location.search) remember();
  if (pressed) reveal(table);
  const one = result.rows.length === 1 && !result.valid && result.rows[0];
  if (!pressed || !one) return text;
  if (one.type !== 'other') { box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', 'hint title'); }
  return `${text} ${one.problems.join(' ')}${one.fix ? ` Did you mean ${one.fix}?` : ''}`;
}

/* ---------- One name or number, looked up on the server. Anything older is cancelled, and a late reply is dropped. ---------- */
let current = 0, abort = null, pending = null, held = null, slow = 0, sent = false;       // sent: part of what is in the box has been to the server
function cancel() { current++; clearTimeout(slow); abort?.abort(); abort = null; pending = null; go.removeAttribute('aria-disabled'); go.textContent = 'Check'; }
async function ask(path, q, signal) {
  const res = await fetch(`/api/${path}?q=${encodeURIComponent(q)}`, { signal, headers: { Accept: 'application/json' } });
  if (res.status === 429) throw Object.assign(new Error('busy'), { why: 'busy' });
  if (!res.ok) throw Object.assign(new Error('server'), { why: 'server' });
  const data = await res.json();
  if (data?.q !== q) throw Object.assign(new Error('mismatch'), { why: 'server' });         // a reply must answer this exact query
  return data;
}
const open = (q, props, ...kids) => el('a', { href: '/check?q=' + encodeURIComponent(q), ...props, onclick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); look(q, { push: true, fromList: !!held }); } }, ...kids);

async function look(q, { push = false, fromList = false } = {}) {
  closeOptions(); complain();
  const c = classify(q), foreign = !fromList && hasLookalikes(box.value);
  if (!c.searchable) return refuse(c, push);
  if (pending === c.value) return;                                                          // the same search is already running
  cancel(); hush();
  if (!fromList) { sent = true; held = null; if (box.value !== q) { box.value = q; } checked = false; }
  dress(); setAddress(c.value, push, fromList);
  const mine = current, ctl = abort = new AbortController(), from = document.activeElement;
  pending = c.value;
  const back = fromList && el('button', { type: 'button', class: 'btn quiet back', onclick: () => { setAddress(null, true); backToList(); } }, 'Back to your list');
  // Most replies take a moment, so the page says it is waiting only when one is slow. An old result never stays beside a new search.
  const wait = () => reply(el('p', { class: 'wait' }, `Looking for “${short(c.value)}”`), back);
  if (shown !== 'start' || !push) wait();
  slow = setTimeout(() => { wait(); go.setAttribute('aria-disabled', 'true'); go.textContent = 'Checking'; }, 300); say('Looking', 300);
  if (fromList) reveal(answer, true);
  let late = false, made;
  const timer = setTimeout(() => { late = true; ctl.abort(); }, TIMEOUT);
  try {
    const d = await ask('lookup', c.value, ctl.signal);
    if (mine !== current) return;
    if (d.type === 'record') { made = company(d, c.value, open); if (foreign) made[0].querySelector('.who').append(el('p', { class: 'was' }, 'Some letters came from another alphabet. We read them as English letters.')); }
    else if (d.type === 'list') made = choices(d, c.value, open);
    else if (d.type === 'none') made = missing(d, c.value, open);
    else if (d.type === 'invalid') made = refused(d, open);
    else throw new Error('unknown reply');
  } catch (e) {
    if (mine !== current) return;
    made = failed(!navigator.onLine ? 'offline' : late ? 'slow' : e.why ?? (e instanceof TypeError ? 'network' : 'server'), c.value, () => look(q, { push, fromList }));
  } finally { clearTimeout(timer); }
  cancel();
  reply(made[0], back); arrive(made[0]); say(made[1]);
  document.title = `${made[0].querySelector('#co-name')?.textContent ?? short(c.value)} | CIN Check`;
  if (![box, go, document.body].includes(from) && !(push && fromList)) answer.querySelector('#co-name, #reply')?.focus({ preventScroll: true });   // what was pressed is gone
  if (push) {
    if (matchMedia('(pointer: coarse)').matches) box.blur();                                // put the phone keyboard away
    if (fromList) { back.focus({ preventScroll: true }); reveal(answer, true); } else reveal(answer);
  }
}
function refuse(c, push) {
  cancel(); held = null; checked = false; dress(); setAddress(null, push);
  const [node, text] = refused(c, open);
  reply(node); say(text);
  box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', 'hint reply');
  if (push) box.focus();
}

/* ---------- Address bar: holds only what was looked up, never a list or a refused entry ---------- */
let seen = location.search;                                    // so a jump within the page does not search again
function setAddress(q, push, fromList = false) {
  const url = q ? '/check?q=' + encodeURIComponent(q) : '/check';
  document.title = TITLE;
  if (location.pathname + location.search === url) return;
  history[push ? 'pushState' : 'replaceState'](fromList ? { fromList } : null, '', url); seen = location.search;
}
/** Back and Forward can return to a list. It is kept only in this open page: a reload forgets it, and it is never stored or put in the address. */
const kept = new Map(); let lists = 0;
function remember() {
  let id = history.state?.list;
  if (!id) { id = `${performance.timeOrigin}-${++lists}`; history.replaceState({ list: id }, ''); }
  kept.delete(id); kept.set(id, box.value); if (kept.size > 20) kept.delete(kept.keys().next().value);
}
const forget = () => kept.delete(history.state?.list);
function backToList() {
  const at = held; held = null; cancel(); hush();
  checkList(false); document.title = TITLE; dress();
  const link = list.row(at.row)?.querySelector('.open-co');
  const put = () => scrollTo({ top: at.y, behavior: 'instant' });
  put(); link?.focus({ preventScroll: true });
  requestAnimationFrame(() => { if (Math.abs(scrollY - at.y) > 1) put(); });       // a scroll that was still gliding can push it off
}
function fromAddress() {
  const q = new URLSearchParams(location.search).get('q'), inList = !!history.state?.fromList && (!!held || shown === 'list');
  seen = location.search; closeOptions(); complain();
  if (inList) held ??= { y: scrollY, row: -1 };
  if (q == null) {
    if (held) return backToList();
    if (shown === 'list') return;
    const text = kept.get(history.state?.list);
    if (text != null) { cancel(); hush(); box.value = text; dress(); list.showAll(); checkList(false); return; }
    cancel(); hush(); if (lines().length < 2) box.value = ''; checked = false; dress(); show('start'); document.title = TITLE; return;
  }
  if (inList) return look(q, { fromList: true });
  held = null; box.value = q.slice(0, 5000);
  const { mode, c } = read();                                // an address follows the same rule as the box
  if (mode === 'one') return look(c.kind === 'name' ? box.value : c.value);       // a name stays as it was written
  if (mode === 'refuse') return refuse(c, false);
  cancel(); hush(); checked = false; dress(); setAddress(null, false);
  if (mode === 'empty') { box.value = ''; dress(); return show('start'); }
  list.showAll(); say(checkList(true));
}
addEventListener('popstate', () => { if (location.search !== seen) fromAddress(); });

/* ---------- Pressing Check ---------- */
function submit() {
  closeOptions();
  const { mode, c } = read();
  if (mode === 'one') return look(c.value, { push: true });
  if (mode === 'refuse') return refuse(c, true);
  cancel(); hush(); held = null;
  if (mode === 'empty') {
    const t = 'Enter a name or number', d = 'Type a company name such as Infosys, or paste a CIN such as L17110MH1973PLC019786.';
    show('start'); complain(t, d); setAddress(null, false); box.focus({ preventScroll: true }); return say(`${t}. ${d}`);
  }
  list.showAll(); setAddress(null, true); say(checkList(true));
}

/* ---------- Suggestions, for one name only ---------- */
let found = [], active = -1, timer = 0, sugAbort = null;
function closeOptions() {
  if (found.length) hush();
  clearTimeout(timer); sugAbort?.abort(); sugAbort = null; found = []; active = -1;
  options.hidden = true; options.replaceChildren(); box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant');
}
function highlight(i) {
  active = i;
  [...options.children].forEach((li, k) => li.setAttribute('aria-selected', k === i));
  if (i < 0) return box.removeAttribute('aria-activedescendant');
  box.setAttribute('aria-activedescendant', 'o' + i); options.children[i].scrollIntoView({ block: 'nearest' });
}
function choose(i) { const o = found[i]; if (!o) return; box.value = o.name; fit(); look(o.id, { push: true }); box.value = o.name; dress(); }
async function suggest() {
  if (LINES.test(box.value.trim())) return;                 // a list is never sent
  const { mode, c } = read();                               // the same rule as pressing Check
  if (mode !== 'one' || c.kind !== 'name' || c.hold) return;
  const ctl = sugAbort = new AbortController(), typed = box.value;
  let data; sent = true;
  try { data = await ask('suggest', c.value, ctl.signal); } catch { return; }               // suggestions are a help, not a need
  if (ctl.signal.aborted || box.value !== typed || document.activeElement !== box || !data.items?.length) return;
  found = data.items;
  options.replaceChildren(...found.map((r, i) => el('li', { id: 'o' + i, role: 'option', 'aria-selected': 'false', onpointerdown: e => e.preventDefault(), onclick: () => choose(i) },
    el('b', {}, r.name), el('small', {}, [r.was && `Formerly ${r.was}`, r.state, r.year, r.status].filter(Boolean).join(', ')))));
  options.hidden = false; active = -1; box.setAttribute('aria-expanded', 'true');
  live.textContent = `${found.length} suggestion${found.length === 1 ? '' : 's'}`;
}

/* ---------- The box ---------- */
function fit() {
  const n = box.value.split(LINES).length;
  box.classList.toggle('many', n > 1); box.enterKeyHint = n > 1 ? 'enter' : 'search';
  box.rows = n > 1 ? Math.min(10, Math.max(3, n)) : box.value.length > 2000 ? 6 : 1;
  if (n === 1 && box.value.length > 14) while (box.rows < 6 && box.scrollHeight > box.clientHeight + 1) box.rows++;       // a long line wraps, and the box grows to show it
}
addEventListener('resize', fit);
function dress() {                                           // how the box looks for what is in it
  if (!box.value.trim()) sent = false;
  const v = box.value, n = lines().length, bare = v.replace(/[^A-Za-z0-9]/g, ''), cinish = n === 1 && /^[LUlu]\d/.test(bare) && bare.length <= 26, llpin = /^\s*[a-z]{3}\s*-?\s*\d{4}\s*$/i.test(v);
  clear.hidden = !v;
  box.classList.toggle('mono', n > 1 || cinish || llpin);
  fit();                                                     // last: Clear takes room beside the text, and the digits are a wider type
  add.hidden = !(n > 1 || llpin || (cinish && bare.length === CIN_LENGTH));
  hint.textContent = n > 1 ? `${many(n, 'line')}. This list is checked in this browser${sent ? '' : ' and is not sent'}.` : cinish ? `${bare.length} of ${CIN_LENGTH} characters` : HINT;
}
function changed() {
  dress(); complain(); clearTimeout(waiting); closeOptions();
  if (held) { held = null; setAddress(null, false); }        // editing the list leaves the company that was opened from it
  if (pending) { cancel(); hush(); }
  if (shown === 'answer') { cancel(); hush(); show('start'); }  // an edited search never sits beside an old result
  if (checked) {                                             // once checked, the rows always match the box
    hush();
    const still = lines().length > 1 || readList(box.value).numbers > 0;
    if (!still) { checked = false; if (!box.value.trim()) forget(); show('start'); }
    else {
      const update = () => { const t = checkList(false); if (t) say(t, 900); };
      if (list.rows.length > 300 || box.value.length > 20000) { behind = true; waiting = setTimeout(update, 180); } else update();
      return;
    }
  }
  timer = setTimeout(suggest, 260);
}
/** Change part of the box the way typing would, so that Undo works. */
function type(from, to, text) {
  const y = scrollY;
  box.focus({ preventScroll: true }); box.setSelectionRange(from, to);
  if (!document.execCommand(text ? 'insertText' : 'delete', false, text)) { box.setRangeText(text, from, to, 'end'); changed(); }
  scrollTo({ top: y, behavior: 'instant' });
}
box.addEventListener('input', changed);
box.addEventListener('keydown', e => {
  if (e.isComposing) return;
  const n = found.length, several = lines().length > 1;
  if (e.key === 'ArrowDown' && n) { e.preventDefault(); highlight(active + 1 >= n ? -1 : active + 1); }
  else if (e.key === 'ArrowUp' && n) { e.preventDefault(); highlight(active < 0 ? n - 1 : active - 1); }
  else if (e.key === 'Escape' && n) { e.preventDefault(); closeOptions(); }
  else if (e.key === 'Enter' && n && active >= 0) { e.preventDefault(); choose(active); }
  else if (e.key === 'Enter' && !e.shiftKey && (!several || e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }   // in a list, Enter starts a new line
});
box.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== box) closeOptions(); }, 120));
box.addEventListener('paste', e => {                         // one spreadsheet cell arrives with a line break after it: leave that out
  const s = e.clipboardData?.getData('text/plain') ?? '', t = s.replace(/^[\r\n]+|[\r\n]+$/g, '');
  if (s === t || !t || LINES.test(t) || lines().length > 1 || s.length > 20000) return;
  e.preventDefault(); document.execCommand('insertText', false, t);
});
form.addEventListener('submit', e => { e.preventDefault(); submit(); });
add.addEventListener('click', () => { const end = box.value.trimEnd().length; type(end, box.value.length, '\n'); });
$('sample').addEventListener('click', () => { type(0, box.value.length, SAMPLE); submit(); hush(); list.title.focus({ preventScroll: true }); });
clear.addEventListener('click', () => { forget(); type(0, box.value.length, ''); checked = false; cancel(); closeOptions(); dress(); complain(); setAddress(null, false); show('start'); say('Cleared'); });
start.addEventListener('click', e => {
  const a = e.target.closest('a[href*="?q="]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); look(new URL(a.href).searchParams.get('q'), { push: true });
});

go.disabled = false;
$('needs-js').remove();
if (location.search) fromAddress(); else { dress(); if (matchMedia('(pointer: fine)').matches) box.focus({ preventScroll: true }); }
