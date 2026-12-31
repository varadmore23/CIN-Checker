// Navigation and footer, shared by every page.
const bar = document.getElementById('bar'), menu = document.getElementById('menu'), links = document.getElementById('links');

function setMenu(open) {
  if (open) bar.style.setProperty('--panel', links.scrollHeight + 'px');
  bar.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
}
const isOpen = () => bar.classList.contains('open');
menu.addEventListener('click', () => setMenu(!isOpen()));
links.addEventListener('click', e => { if (e.target.closest('a') && isOpen()) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { setMenu(false); menu.focus(); } });
document.addEventListener('pointerdown', e => { if (isOpen() && !bar.contains(e.target)) setMenu(false); });
bar.addEventListener('focusout', e => { if (isOpen() && e.relatedTarget && !bar.contains(e.relatedTarget)) setMenu(false); });
matchMedia('(min-width:860px)').addEventListener('change', () => { if (isOpen()) setMenu(false); });
addEventListener('pageshow', e => { if (e.persisted && isOpen()) setMenu(false); });

/* Scrolling glides only once a page has settled. A new page opens straight at its section, without racing down to it. */
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glide'), 60));

/* On the landing page the menu marks the section being read. */
const spots = [...links.querySelectorAll('a')].map(a => { const u = new URL(a.href); return [a, u.pathname === location.pathname && u.hash ? document.getElementById(u.hash.slice(1)) : null]; }).filter(x => x[1]);
if (spots.length) {
  const all = [...document.querySelectorAll('main section')];
  let queued = false;
  const mark = () => {
    queued = false;
    const line = innerHeight * .45, here = all.findLast(s => s.getBoundingClientRect().top <= line);
    const quiet = scrollY < 40 && location.hash !== '#how';                 // nothing is marked on first arrival
    for (const [a, spot] of spots) {
      const on = !quiet && !!here && (here === spot || here.contains(spot));
      if (on !== a.hasAttribute('aria-current')) { if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    }
  };
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); addEventListener('hashchange', soon); mark();
}

// The footer sits underneath the page until the end. Tabbing into it has to bring it into view.
const foot = document.querySelector('.foot');
foot.addEventListener('focusin', () => {
  const covered = document.documentElement.scrollHeight - innerHeight - scrollY;
  if (covered > 4 && getComputedStyle(foot).position === 'sticky') scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
});
