// What the API says. Every reply repeats the query it answers, so the page can refuse a late or mismatched one.
import { classify, decode } from '../public/js/cin.js';
import { inspect } from '../public/js/inspect.js';
import { norm } from './register.js';

/** The register file also holds GST numbers. No page shows them, so they are not sent. */
const open = ({ gst, ...record }) => record;
const brief = r => ({ id: r.id, kind: r.kind, name: r.name, status: r.status, state: r.state, year: r.incorporated?.slice(0, 4) ?? (r.id.length === 21 ? r.id.slice(8, 12) : null), was: r.matchedFormer ?? null });

export function suggest(reg, raw) {
  const c = classify(raw);
  if (!c.searchable) return { items: [] };
  if (c.kind !== 'name') { const r = reg.byId(c.value); return { items: r ? [brief(r)] : [] }; }
  return { items: reg.search(c.value, 7).rows.map(brief) };
}

export function lookup(reg, raw) {
  const c = classify(raw);
  if (!c.searchable) return { type: 'invalid', kind: c.kind, title: c.title, text: c.text };

  if (c.kind === 'cin' || c.kind === 'llpin') {
    const record = reg.byId(c.value);
    if (record) return { type: 'record', record: open(record), near: reg.near(record) };
    return { type: 'none', kind: c.kind, id: c.value, notes: c.kind === 'cin' ? decode(c.value).notes : inspect(c.value).notes, similar: c.kind === 'cin' ? reg.sameNumber(c.value) : null };
  }

  const { rows, generic, more } = reg.search(c.value, 20);
  if (generic) return { type: 'invalid', kind: 'generic', title: 'Add a more specific word', text: 'Words such as Private, Limited and India appear in too many names.' };
  const typed = norm(c.value), didYouMean = rows.some(r => norm(r.name).startsWith(typed)) ? null : reg.suggestSpelling(c.value);       // a name that starts this way is not a slip
  if (!rows.length) return { type: 'none', kind: 'name', didYouMean };
  const full = rows.filter(r => r.fullName);
  const same = rows.filter(r => r.exact);                              // "Infosys" is Infosys Limited, even though HCL Infosystems matches too
  const one = full.length === 1 ? full[0] : same.length === 1 && (rows.length === 1 || !same[0].matchedFormer) ? same[0] : null;
  if (one) { const { matchedFormer, fullName, exact, ...record } = one; return { type: 'record', record: open(record), was: matchedFormer, near: reg.near(record), others: full.length === 1 ? [] : rows.filter(r => r !== one).slice(0, 5).map(brief) }; }
  return { type: 'list', items: rows.map(brief), more, didYouMean };
}
