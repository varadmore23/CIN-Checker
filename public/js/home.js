const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- The demo ----------
   Each frame is worked out from the step and the time into it, so pausing, jumping and looping need no timers. */
const screen = $('screen'), lines = [...$('d-input').children], go = $('d-go'), rows = [...$('d-list').children], hand = $('d-hand');
const cells = [...$('d-cin').children], stepItems = [...$('steps').querySelectorAll('button')], features = [...$('features').children], pause = $('pause');
const PARTS = [['Listing', 'L means it is listed on a stock exchange.'], ['Industry code', 'The main line of business when the number was issued.'],
  ['State', 'MH is Maharashtra, where the registered office is.'], ['Year', 'The company was incorporated in 1973.'],
  ['Company type', 'PLC is a public limited company.'], ['Registration number', 'Given by the Registrar of Companies.']];
const TOLD = ['Three numbers are pasted into the box, one per line. You can also type a company name.', 'Check is pressed, and a result appears for each number.', 'The third number is not valid: character 6 is a letter, not a digit.', 'The first company is opened: Reliance Industries Limited. Its number is explained part by part.'];
const LENGTH = [2400, 2600, 5200, 9600], PRESS = 1300, OPEN = 4600;   // OPEN: when the hand presses the first company, in step 3
let step = 0, t = 0, last = 0, playing = false, wanted = true, visible = true, frame = 0;

const set = (el, name, on) => { if (el.classList.contains(name) !== on) el.classList.toggle(name, on); };
const write = (el, s) => { if (el.textContent !== s) el.textContent = s; };

function draw() {
  lines.forEach((l, i) => set(l, 'in', step > 0 || t > 350 + i * 320));
  const checked = step > 1 || (step === 1 && t > PRESS + 250);
  const view = step === 3 ? 'card' : checked ? 'list' : 'empty';
  if (screen.dataset.view !== view) screen.dataset.view = view;
  const opening = step === 2 && t > OPEN - 1000, name = $('d-open');
  set(rows[2], 'hot', step === 2 && !opening); set(rows[0], 'hot', opening);
  const down = (step === 1 && t > PRESS && t < PRESS + 260) || (step === 2 && t > OPEN && t < OPEN + 260);
  set(go, 'press', step === 1 && down); set(hand, 'press', down);
  set(hand, 'show', (step === 1 && t > 150 && t < PRESS + 700) || opening);
  const box = screen.getBoundingClientRect(), aim = opening ? name : step === 1 && t > 350 ? go : null, to = aim?.getBoundingClientRect();
  hand.style.translate = to ? `${to.left - box.left + to.width * .6}px ${to.top - box.top + to.height * .55}px` : `${box.width * .5}px ${box.height * .75}px`;
  const part = step === 3 ? Math.min(5, Math.floor(t / 1600)) : -1;
  cells.forEach((c, i) => set(c, 'on', i === part));
  const [label, mean] = step === 3 ? PARTS[part] : ['Six parts', 'Each part of the CIN has its own meaning.'];
  write($('d-part'), label); write($('d-mean'), mean);
  stepItems.forEach((b, i) => {
    if ((i === step) !== b.hasAttribute('aria-current')) { if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }
    b.style.setProperty('--p', i < step ? 1 : i === step ? Math.min(1, t / LENGTH[i]) : 0);
  });
  features.forEach((f, i) => set(f, 'on', i === step));
}
function tick(now) {
  t += Math.min(100, now - last); last = now;
  if (t >= LENGTH[step]) { t = 0; step = (step + 1) % 4; }
  draw();
  frame = requestAnimationFrame(tick);
}
function update() {
  const go = wanted && visible && !document.hidden;
  if (go === playing) return;
  playing = go;
  cancelAnimationFrame(frame);
  if (go) { last = performance.now(); frame = requestAnimationFrame(tick); }
}
function setWanted(on) { wanted = on; pause.textContent = on ? 'Pause' : 'Play'; pause.setAttribute('aria-label', on ? 'Pause the demo' : 'Play the demo'); update(); }

pause.addEventListener('click', () => setWanted(!wanted));
stepItems.forEach((b, i) => b.addEventListener('click', () => { step = i; t = wanted ? 0 : LENGTH[i] - 1; draw(); $('step-say').textContent = TOLD[i]; }));
new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { threshold: .15 }).observe(screen);
document.addEventListener('visibilitychange', update);

function applyMotion() {
  pause.hidden = still.matches;
  $('features').classList.toggle('live', !still.matches);
  if (still.matches) { step = 3; t = 1; }
  setWanted(!still.matches);
  draw();
}
still.addEventListener('change', applyMotion);
applyMotion();

// "How it works" in the menu leads here, where the demo may already be in view. Start it again so the click always does something.
function replay() { if (location.hash !== '#how') return; step = 0; t = 0; if (still.matches) { step = 3; t = 1; } else setWanted(true); draw(); }
addEventListener('hashchange', replay);
document.addEventListener('click', e => { if (e.target.closest('a[href="/#how"]') && location.hash === '#how') replay(); });

/* ---------- Six parts ---------- */
const fan = $('fan'), panels = [...fan.children], wide = matchMedia('(min-width:1000px)');
const mark = (li, on) => { li.classList.toggle('open', on); li.firstElementChild.setAttribute('aria-expanded', on); };
const only = li => panels.forEach(p => mark(p, p === li));
let pinned = false, soon = 0;                                 // a click holds its panel open until the pointer leaves
for (const li of panels) {
  li.firstElementChild.addEventListener('click', () => { clearTimeout(soon); if (wide.matches) { pinned = true; only(li); } else mark(li, !li.classList.contains('open')); });
  li.addEventListener('pointerenter', e => { clearTimeout(soon); if (e.pointerType === 'mouse' && wide.matches && !pinned) soon = setTimeout(only, 90, li); });
}
fan.addEventListener('pointerleave', () => { clearTimeout(soon); pinned = false; });
wide.addEventListener('change', () => { if (wide.matches) only(panels.find(p => p.classList.contains('open')) ?? panels[0]); });

/* ---------- Testimonials: one open at a time ---------- */
const quotes = [...document.querySelectorAll('#quotes .quote')];
for (const q of quotes) q.firstElementChild.addEventListener('click', () => { for (const x of quotes) { x.classList.toggle('open', x === q); x.firstElementChild.setAttribute('aria-expanded', x === q); } });

/* ---------- Closing line fills in word by word ---------- */
const sweep = $('sweep');
sweep.replaceChildren(...sweep.textContent.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
const words = [...sweep.children];
function light() {
  const r = sweep.getBoundingClientRect();
  const p = still.matches ? 1 : (innerHeight * .92 - r.top) / (innerHeight * .5);
  words.forEach((w, i) => w.classList.toggle('lit', p * words.length > i));
}
addEventListener('scroll', light, { passive: true }); addEventListener('resize', light); still.addEventListener('change', light); light();
