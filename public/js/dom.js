// Small helpers shared by the main page's scripts.

/** Build an element. Text only ever goes in as text, never as markup. */
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
  }
  n.append(...kids.flat(2).filter(x => x != null && x !== false));
  return n;
}
export const button = (label, onclick, cls = 'btn quiet') => el('button', { type: 'button', class: cls, onclick }, label);
export const num = n => n.toLocaleString('en-IN');
export const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`;
export const day = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const short = s => (s.length > 60 ? s.slice(0, 57).trimEnd() + '…' : s);
/** CINs and LLPINs are always set in type where 0 and O differ. */
export const ids = s => String(s).split(/([LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|\b[A-Z]{3}-\d{4}\b)/).map((x, i) => (i % 2 ? el('span', { class: 'mono' }, x) : x));
export const and = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** Whole rupees as people read them in India: ₹202.88 crore, ₹3.5 lakh, ₹50,000. */
export function rupees(n) {
  if (n == null) return null;
  const f = x => x.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return n >= 1e7 ? `₹${f(n / 1e7)} crore` : n >= 1e5 ? `₹${f(n / 1e5)} lakh` : `₹${f(n)}`;
}
/** Full years between an ISO date and today. */
export function years(iso, now = new Date()) {
  const [y, m, d] = iso.split('-').map(Number);
  return now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
}

export const MCA_CIN = 'https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html';
export const MCA_LLP = 'https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html';
export const outside = (href, label, cls = 'btn quiet') => el('a', { class: cls, href, target: '_blank', rel: 'noopener noreferrer' }, label, el('span', { class: 'sr' }, ' (opens in a new tab)'));
