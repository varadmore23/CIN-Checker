"""Browser checks of the main flows. Starts its own server and runs ten groups at once.  python -X utf8 qa/e2e.py [group ...]"""
import os, re, subprocess, sys, threading, time, traceback, urllib.request
from urllib.parse import unquote
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent; PORT = os.environ.get('E2E_PORT', '4195'); B = f'http://127.0.0.1:{PORT}'
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', '-e', "import('./server.js').then(m=>m.createApp({rate:{burst:1e6,perSecond:1e6}}).listen(+process.env.PORT,'127.0.0.1'))"], cwd=ROOT, env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
for _ in range(80):
    try: urllib.request.urlopen(B + '/api/meta'); break
    except OSError: time.sleep(.1)
bad, n = [], 0
def ok(name, cond, info=''):
    global n; n += 1
    if not cond: bad.append(name); print('FAIL', name, info)
RIL, INF, U = 'L17110MH1973PLC019786', 'L85110KA1981PLC013115', 'U72900KA2010PTC123456'

def page(br, w=1280, h=900, **k):
    cx = br.new_context(viewport={'width': w, 'height': h}, **k); cx.set_default_timeout(6000); pg = cx.new_page(); pg.errs, pg.reqs = [], []
    pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('request', lambda r: pg.reqs.append(r.url)); return pg
def paste(pg, text):                                          # for long lists. fill() types them in, which takes Chrome seconds even in a bare text box; a real paste of 1,000 lines takes 0.08 s
    pg.evaluate("t=>{const q=document.getElementById('q');q.focus();q.value=t;q.dispatchEvent(new InputEvent('input',{bubbles:true}))}", text)
def clean(pg, name): ok(f'{name}: no script or policy errors', not [e for e in pg.errs if 'ERR_' not in e], pg.errs); ok(f'{name}: no other hosts', all(r.startswith(B) for r in pg.reqs))

def lists(br):
    pg = page(br); pg.goto(B); pg.click('.lead .btn'); pg.wait_for_url(B + '/check'); ok('button opens the main page', pg.title().startswith('Check a company, CIN or LLPIN')); ok('one search box', pg.locator('textarea, input').count() == 1)
    box, rows, go = pg.locator('#q'), pg.locator('tbody tr'), lambda: pg.click('#go'); txt = lambda i: rows.nth(i).inner_text().replace('\n', ' ').replace('\t', ' '); title = lambda: pg.inner_text('#title')
    go(); ok('empty box explains itself in view', 'Enter a name or number' in pg.inner_text('#problem') and pg.locator('#problem').bounding_box()['y'] < 850); n0 = len(pg.reqs)
    box.fill(f'{RIL}\nAAA-1234\nL8511OKA1981PLC013115\nInfosys Limited\nABCDE1234F'); go(); pg.locator('.open-co b', has_text='RELIANCE').wait_for()
    ok('five rows', rows.count() == 5); ok('CIN decoded', all(w in txt(0) for w in ('Valid', 'Company', 'Listed', 'Maharashtra', '1973', 'Public limited')), txt(0)); ok('LLPIN decoded', 'LLP' in txt(1) and 'Not shown in an LLPIN' in txt(1), txt(1))
    ok('company named beside its number', 'RELIANCE INDUSTRIES LIMITED View company' in txt(0), txt(0)); ok('a number we do not hold says so', 'Not in our data. See details' in txt(1), txt(1))
    ok('exact fault named', 'Character 6 is the letter' in txt(2), txt(2)); ok('a name is not called not valid', 'No CIN found' in txt(3) and 'Not valid' not in txt(3) and 'Search for this name' in txt(3), txt(3)); ok('PAN named, and not offered for search', 'PAN' in txt(4) and rows.nth(4).locator('a').count() == 0)
    ok('totals count numbers only', '3 numbers checked: 2 valid, 1 not valid' in title()); go(); pg.wait_for_timeout(80); ok('totals and extras announced', '3 numbers checked' in pg.inner_text('#say') and '2 lines had no CIN' in pg.inner_text('#say'), pg.inner_text('#say'))
    pg.click('[data-view=no]'); ok('filter', rows.locator('visible=true').count() == 1); pg.click('[data-view=all]')
    pg.click('.fix button'); ok('fix is applied', INF in box.input_value() and 'Karnataka' in txt(2)); ok('focus moves to the result title after the last fix', pg.evaluate('document.activeElement.id') == 'title')
    box.focus(); pg.keyboard.press('Control+z'); pg.wait_for_timeout(60); ok('undo brings the original back', 'L8511OKA' in box.input_value() and 'Not valid' in txt(2))
    line = f'AAA-1234, L1711O  MH  1973 PLC 019786, {U}'; box.fill(line); pg.locator('.fix button').click(); ok('a fix leaves the rest of the line alone', box.input_value() == f'AAA-1234, {RIL}, {U}', box.input_value())
    box.fill('\n'.join(['L1711OMH1973PLC019786'] * 3)); pg.locator('.fix button').nth(0).focus(); pg.keyboard.press('Enter'); ok('focus goes to the next fix', pg.evaluate("document.activeElement.getAttribute('aria-label')") == f'Replace with {RIL} on line 2')
    box.fill(''); pg.wait_for_timeout(1000); ok('emptying clears results and the announcement', not pg.locator('#table').is_visible() and pg.inner_text('#say') == '')
    box.fill('L8511OKA1981PLC013115'); box.press('Enter'); ok('one wrong number is explained in place', rows.count() == 1 and 'Character 6 is the letter' in txt(0) and pg.url == B + '/check')
    pg.click('#clear'); ok('clear', box.input_value() == '' and not pg.locator('#table').is_visible()); pg.keyboard.press('Control+z'); ok('clear can be undone', box.input_value() == 'L8511OKA1981PLC013115'); box.fill('')
    pg.click('#sample'); ok('sample keeps focus in the results', rows.count() == 6 and pg.evaluate('document.activeElement.id') == 'title')
    many = [f'U72900KA2010PTC{i:06d}' for i in range(1, 1001)]; paste(pg, '\n'.join(many + ['AAA-1234, AAA-1235'])); go(); pg.wait_for_timeout(60); ok('limit counted in numbers and announced', rows.count() == 1000 and '2 more were not checked' in pg.inner_text('#say'))
    t = pg.evaluate("()=>{const b=document.getElementById('q');b.focus();b.setSelectionRange(5,5);const t=performance.now();document.execCommand('insertText',false,'1');b.offsetHeight;return performance.now()-t}"); ok('typing in a list of 1,000 stays smooth', t < 120, f'{t:.0f} ms'); pg.wait_for_timeout(500); ok('and the row follows', 'Not valid' in txt(0), txt(0))
    paste(pg, '\n'.join(many[:350] + ['L1711OMH1973PLC019786'])); go(); pg.evaluate("()=>{const b=document.getElementById('q');b.focus();b.setSelectionRange(0,0);document.execCommand('insertText',false,'AAA-1234\\n');document.querySelector('.fix button').click()}"); ok('a fix right after an edit lands in the right place', box.input_value() == '\n'.join(['AAA-1234'] + many[:350] + [RIL]), box.input_value()[-60:])
    box.fill('<img src=x onerror=window.pwned=1>\n"><script>window.pwned=1</script> AAA-1234'); go(); ok('markup is only text', pg.evaluate('window.pwned') is None and pg.locator('#table img').count() == 0)
    ok('the list is never sent, stored or put in the address', set(pg.reqs[n0:]) == {B + '/names.json'} and pg.url == B + '/check' and pg.evaluate('localStorage.length+sessionStorage.length+document.cookie.length') == 0, pg.reqs[n0:]); clean(pg, 'list')
    pg = page(br); pg.route('**/inspect.js', lambda r: r.abort()); pg.goto(B + '/check'); pg.fill('#q', RIL); pg.wait_for_timeout(2700); ok('a blocked script is explained and the text is kept', pg.locator('#needs-js').is_visible() and pg.locator('#go').is_disabled() and pg.input_value('#q') == RIL)

def travel(br):
    pg = page(br); pg.goto(B + '/check'); box, rows = pg.locator('#q'), pg.locator('tbody tr'); name = lambda: pg.locator('#co-name').inner_text(); LIST = '\n'.join([f'U72900KA2010PTC{i:06d}' for i in range(1, 9)] + [RIL, INF, 'Tata Steel Limited']); api = lambda k: [unquote(r.split('?')[1]) for r in pg.reqs[k:] if '/api/' in r]
    box.fill(LIST); pg.click('#go'); link = pg.locator('.open-co', has_text='RELIANCE'); link.wait_for(); link.scroll_into_view_if_needed(); pg.evaluate("addEventListener('click', () => { window.y0 ??= scrollY; }, true)"); k = len(pg.reqs); link.click(); pg.locator('#co-name').wait_for()
    ok('a row opens its company', name() == 'RELIANCE INDUSTRIES LIMITED' and pg.url.endswith('q=' + RIL)); ok('only that number is sent', api(k) == ['q=' + RIL], api(k)); ok('the list stays in the box', box.input_value() == LIST and pg.locator('.back').is_visible())
    pg.locator('.near a').first.click(); pg.locator('#co-name:not(:text-is("RELIANCE INDUSTRIES LIMITED"))').wait_for(); other = name(); pg.go_back(); pg.locator('#co-name:text-is("RELIANCE INDUSTRIES LIMITED")').wait_for(); ok('back from a similar company', other != name())
    pg.go_back(); pg.locator('#table').wait_for(); pg.wait_for_timeout(50); ok('back returns to the list, the row and the place', rows.count() == 11 and pg.url == B + '/check' and 'RELIANCE' in pg.evaluate('document.activeElement.textContent') and abs(pg.evaluate('scrollY - y0')) < 5, (rows.count(), pg.url, pg.evaluate('[y0, scrollY]')))
    pg.go_forward(); pg.locator('#co-name').wait_for(); ok('forward opens it again with the list kept', name() == 'RELIANCE INDUSTRIES LIMITED' and box.input_value() == LIST); pg.click('.back'); pg.locator('#table').wait_for(); ok('Back to your list', rows.count() == 11)
    k = len(pg.reqs); pg.locator('a', has_text='Search for this name').click(); pg.locator('#co-name').wait_for(); ok('a name in a list can be searched', name() == 'TATA STEEL LIMITED' and api(k) == ['q=Tata Steel Limited'], api(k)); pg.click('.back')
    pg.locator('.open-co', has_text='INFOSYS').click(); pg.locator('#co-name').wait_for(); box.fill(LIST + '\nAAA-1234'); ok('editing the list goes back to it', rows.count() == 12 and pg.url == B + '/check' and not pg.locator('#answer').is_visible()); clean(pg, 'travel')
    pg.goto(B + '/check?q=' + RIL); pg.locator('#co-name').wait_for(); pg.reload(); pg.locator('#co-name').wait_for(); ok('a company address can be reloaded', name() == 'RELIANCE INDUSTRIES LIMITED' and pg.locator('.back').count() == 0)
    k = len(pg.reqs); pg.locator('.jump a', has_text='Questions').click(); [pg.wait_for_timeout(100) for _ in range(30) if pg.locator('#questions').bounding_box()['y'] >= 140]; ok('jump links move within the page', pg.locator('#questions').bounding_box()['y'] < 140 and len(pg.reqs) == k, (pg.reqs[k:], pg.locator('#questions').bounding_box()['y']))
    for w in (1200, 700):                                            # the menu: same place on every page, and it never moves when used
        pg.set_viewport_size({'width': w, 'height': 800}); at = set()
        for path in ('/', '/check', '/data'):
            pg.goto(B + path); at.add(tuple(pg.evaluate("['.bar','.bar .mark'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().left))")))
            if w < 860: pg.click('#menu'); pg.wait_for_timeout(700); at.add(tuple(pg.evaluate("['.bar','.bar .mark'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().left))")))
        ok(f'logo stays put at {w}', len(at) == 1, at)
    pg.set_viewport_size({'width': 1200, 'height': 800}); pg.goto(B + '/data'); pg.click('.links a[href="/#parts"]'); pg.wait_for_url(B + '/#parts'); pg.wait_for_timeout(900); cur = lambda: pg.locator('.links [aria-current]').all_inner_texts(); ok('the menu marks the section', cur() == ['Reading a CIN'], cur()); h = pg.locator('#parts h2').bounding_box()['y']; ok('its heading is in view', 80 < h < 200, h)
    PARTS = ('Listed on a stock exchange', 'The main line of business', 'Maharashtra', 'Incorporated in 1973', 'Public limited company', 'Given by the Registrar'); fan = pg.locator('.fan button'); shown = lambda: [t.strip() for t, v in pg.evaluate("[...document.querySelectorAll('.fan .more')].map(e=>[e.querySelector('strong').textContent,getComputedStyle(e).visibility])") if v == 'visible']
    for w in (1280, 1024):
        pg.set_viewport_size({'width': w, 'height': 800}); fan.first.scroll_into_view_if_needed(); wrap = set()
        for i in (2, 5, 0, 4, 1, 3):
            fan.nth(i).click(); wrap.add(pg.locator('.fan .more').nth(i).bounding_box()['width']); pg.wait_for_timeout(650); ok(f'part {i + 1} opens at {w}, alone', shown() == [PARTS[i]] and fan.nth(i).get_attribute('aria-expanded') == 'true', shown()); wrap.add(pg.locator('.fan .more').nth(i).bounding_box()['width'])
            m, p = pg.locator('.fan .more').nth(i).bounding_box(), pg.locator('.fan li').nth(i).bounding_box(); t = pg.locator('.fan .tag').nth(i).bounding_box(); ok(f'part {i + 1} text fits at {w}', m['x'] + m['width'] <= p['x'] + p['width'] and m['y'] + m['height'] < t['y'], (m, p, t))
        ok(f'text never rewraps while a panel opens at {w}', len(wrap) == 1, wrap); box = pg.locator('.fan li').nth(4).bounding_box(); pg.mouse.move(box['x'] + 30, box['y'] + 50); pg.wait_for_timeout(400); ok('a click holds its panel while the pointer moves', shown() == [PARTS[3]], shown()); pg.mouse.move(5, 300); pg.mouse.move(box['x'] + 30, box['y'] + 50, steps=4); pg.wait_for_timeout(500); ok('hover opens a panel', shown() == [PARTS[4]], shown())
    pg.set_viewport_size({'width': 700, 'height': 900}); pg.wait_for_timeout(300)
    for i in (5, 2): fan.nth(i).scroll_into_view_if_needed(); y0 = fan.nth(i).bounding_box()['y']; fan.nth(i).click(); pg.wait_for_timeout(500); ok(f'part {i + 1} opens in a column without moving', abs(fan.nth(i).bounding_box()['y'] - y0) < 2 and PARTS[i] in shown(), (y0, fan.nth(i).bounding_box()['y'], shown()))
    pg.set_viewport_size({'width': 1200, 'height': 800}); pg.wait_for_timeout(300); ok('back on a wide screen one part is open', len(shown()) == 1, shown())
    pg.locator('.quote button').nth(2).click(); ok('testimonial opens', pg.locator('.quote.open').count() == 1 and pg.locator('.quote').nth(2).locator('blockquote').is_visible()); pg.locator('.faq summary').nth(3).click(); pg.wait_for_timeout(500); ok('one question open at a time', pg.locator('.faq details[open]').count() == 1 and 'made-up number' in pg.locator('.faq details[open]').inner_text()); clean(pg, 'landing')

def company(br):
    pg = page(br); ans = lambda: pg.inner_text('#answer'); done = lambda: pg.locator('#answer:not([hidden]) > :not(.wait, .back)').first.wait_for()
    pg.goto(B + '/company'); ok('the old address still works', pg.url == B + '/check'); q = pg.locator('#q')
    def find(s): q.fill(s); q.press('Enter'); done()
    q.press_sequentially('tata', delay=30); pg.locator('#options li').first.wait_for(); told = lambda: pg.inner_text('#say'); one = told(); ok('suggestions are counted aloud', '7 suggestions' in one, one); q.press('ArrowDown'); first = pg.locator('#options [aria-selected=true] b').inner_text(); q.press('Enter'); done(); ok('a suggestion opens its company', pg.inner_text('#co-name') == first == q.input_value(), first)
    find('Zomato Limited'); ok('old name', 'ETERNAL LIMITED' in ans() and 'earlier name' in ans()); find('Tata'); ok('several matches', pg.locator('.list li').count() >= 5)
    find('U85110KA1981PLC013115'); ok('unknown CIN: valid, no record, and the near match offered', 'is a valid CIN' in ans() and 'no record of this company' in ans() and 'Open INFOSYS LIMITED' in ans() and pg.locator('.card').count() == 0)
    find(INF); t = ans(); ok('company page: status, facts, number, questions and similar companies', all(w in t for w in ('INFOSYS LIMITED', 'Active', 'As on 5 August 2026', '2 July 1981', 'Karnataka', '₹2,028.79 crore', 'What the CIN says', 'Is it active?', 'Similar companies')), t); ok('no timeline and no GST numbers', not re.search('timeline|gst', t, re.I) and pg.locator('.jump a').all_inner_texts() == ['About', 'What the CIN says', 'Questions', 'Similar companies'], pg.locator('.jump a').all_inner_texts())
    pg.locator('.sec .qa summary', has_text='share capital').click(); pg.wait_for_timeout(500); ok('question answered', 'authorised capital is ₹2,400 crore' in pg.locator('.sec .qa details[open]').inner_text())
    find('Bharti Airtel'); ok('a company with few details says what is missing', 'BHARTI AIRTEL LIMITED' in ans() and 'Status not in our data' in ans() and 'Listed' in ans() and 'do not hold the full address' in pg.locator('.sec .qa').evaluate('e=>e.textContent'), ans())
    find('Tata Steel, ' + INF + '\n'); ok('a number with words around it opens the number', 'INFOSYS LIMITED' in ans())
    q.fill(''); pg.evaluate("t=>{const b=document.getElementById('q'),d=new DataTransfer();b.focus();d.setData('text/plain',t);if(b.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true})))document.execCommand('insertText',false,t)}", 'Wipro Limited\r\n'); ok('one spreadsheet cell stays on one line', q.input_value() == 'Wipro Limited' and q.get_attribute('rows') == '1', q.input_value())
    wrong = 0
    for i in range(20):
        q.fill(''); q.press_sequentially('infos', delay=15); pg.wait_for_timeout(270 + i * 9); q.fill('U85110KA1981PLC013115'); q.press('Enter'); done(); wrong += pg.locator('.card').count() or 'U85110KA1981PLC013115 is a valid CIN' not in ans()
    ok('fast Enter never opens another company (20 runs)', wrong == 0, wrong)
    find('Infosys'); find('Tata'); pg.go_back(); pg.locator('.card').wait_for(); ok('back returns to the previous search', q.input_value() == 'Infosys' and 'INFOSYS LIMITED' in ans())
    pg.context.set_offline(True); q.fill('Tata Steel'); q.press('Enter'); pg.wait_for_selector('.msg.bad'); ok('offline message', 'offline' in ans().lower()); pg.context.set_offline(False); pg.click('.msg .btn'); pg.wait_for_selector('.card'); ok('try again works', 'TATA STEEL' in ans()); clean(pg, 'company')
    pg.goto(B + '/company?q=100%'); done(); ok('a badly encoded address still shows the page', '100%' in q.input_value() and '/check?q=' in pg.url, pg.url)
    ph = page(br, 390, 844, has_touch=True, is_mobile=True); ph.goto(B); ok('phone bar is one line', ph.locator('#bar').bounding_box()['height'] < 70); ph.focus('#menu'); ph.keyboard.press('Enter'); ph.keyboard.press('Tab'); ok('phone menu: Tab goes to the first link', ph.evaluate("document.activeElement.textContent") == 'Check a CIN' and 'open' in ph.get_attribute('#bar', 'class')); ph.keyboard.press('Escape'); ok('Escape closes it', 'open' not in ph.get_attribute('#bar', 'class'))
    ph.goto(B + '/check'); ph.fill('#q', 'AAA-1234'); ph.tap('#add'); ph.keyboard.type(RIL); ok('a list can be typed on a phone', ph.input_value('#q') == 'AAA-1234\n' + RIL); ph.tap('#go'); ok('and checked', ph.locator('tbody tr').count() == 2)

def private(br):
    pg = page(br); pg.goto(B + '/check'); q = pg.locator('#q'); seen = lambda k: [r for r in pg.reqs[k:] if '/api/' in r or 'q=' in r]
    for s in ('PANABCDE1234F', 'GSTIN22AAAAA0000A1Z5', '9999, 9999, 9999', 'ABCDE1234FRamesh', 'ABCDE_1234_F', 'ABCDE(1234)F', 'DIN 9999,9999', '1ABCDE1234F', 'my pan is abcde1234f'):
        k = len(pg.reqs); q.fill(s); pg.wait_for_timeout(330); q.press('Enter'); pg.wait_for_timeout(60); ok(f'{s} is not sent', not seen(k) and pg.url == B + '/check' and 'We did not search for it' in pg.inner_text('#answer'), seen(k))
    for s in ('A B C D E 1 2 3 4 F', 'ABC DE1234F', 'ABCDE1234F'):
        k = len(pg.reqs); q.fill(''); q.press_sequentially(s, delay=300, timeout=15000); pg.wait_for_timeout(320); ok(f'{s} typed slowly sends no digits', not [r for r in seen(k) if re.search(r'q=.*\d', unquote(r))], seen(k))
    k = len(pg.reqs); q.fill('Infosys Limited\nTata Steel Limited'); pg.wait_for_timeout(400); pg.click('#go'); pg.wait_for_timeout(300); ok('a list of names is not sent', not seen(k), seen(k)); k = len(pg.reqs); q.fill(f'{RIL}, ABCDE1234F'); q.press('Enter'); pg.locator('.card').wait_for(); ok('a PAN beside a CIN is not sent', all('ABCDE' not in r for r in pg.reqs[k:]) and 'ABCDE' not in pg.url, pg.reqs[k:])
    for s in ('L8511OKA1981PLC013115', 'Rajesh 1234 5678 9012'):
        k = len(pg.reqs); q.fill(''); q.press_sequentially(s, delay=290, timeout=15000); pg.wait_for_timeout(320); ok(f'{s} typed slowly sends no digits', not [r for r in seen(k) if re.search(r'q=.*\d', unquote(r))], seen(k))
    k = len(pg.reqs); q.fill('Tata Consultancy Services Limited L8511OKA1981PLC0131I5'); pg.wait_for_timeout(400); ok('a name with a wrong CIN is not sent for suggestions', not seen(k), seen(k))
    for a, w in (('Infosys%0AWipro%0AZomato', 'No CIN found'), ('L17110XX1973PLC019786', 'Not valid'), ('Tata%20Consultancy%20Services%20Limited%20L8511OKA1981PLC013115', 'Not valid')):
        k = len(pg.reqs); pg.goto(B + '/company?q=' + a); pg.locator('#table').wait_for(); ok(f'an address follows the rules of the box ({a[:12]})', pg.url == B + '/check' and not [r for r in pg.reqs[k:] if '/api/' in r] and w in pg.inner_text('#table'), (pg.url, seen(k)))
    for path in ('/check', '/company'): pg.goto(B + path + '?q=ABCDE1234F'); pg.locator('.msg').wait_for(); ok(f'a PAN in the address is removed ({path})', pg.url == B + '/check')
    pg = page(br); pg.route('**/check.js', lambda r: r.abort()); pg.goto(B + '/check'); pg.fill('#q', 'ABCDE1234F'); pg.press('#q', 'Enter'); pg.wait_for_timeout(300); ok('nothing is sent when the script is missing', not [r for r in pg.reqs if 'ABCDE' in r] and 'ABCDE' not in pg.url)

HOVER = r"""([sel, ms]) => {                                         // one moment of a hover: does text sit on a box of its own, or fade out?
  const el = document.querySelector(sel), rgb = c => (c.match(/[\d.]+/g) ?? []).map(Number), lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  for (const a of document.getAnimations()) if (a instanceof CSSTransition) { a.pause(); a.currentTime = ms; }
  const bg = rgb(getComputedStyle(el).backgroundColor), out = [];
  for (const t of el.querySelectorAll('strong,span,b,small,p,h3')) { if (t.closest('.vis') || !t.textContent.trim()) continue; const s = getComputedStyle(t), f = lum(rgb(s.color).slice(0, 3)), k = lum(bg.slice(0, 3)), c = (Math.max(f, k) + .05) / (Math.min(f, k) + .05); if ((rgb(s.backgroundColor)[3] ?? 1) > 0 || c < 2.2) out.push([t.textContent.slice(0, 20), s.backgroundColor, +c.toFixed(2)]); }
  return out; }"""
def motion(br):
    pg = page(br, 1200, 800)
    for path, sels in (('/check', ('.samples li:nth-child(1) a', '.samples li:nth-child(2) a', '#sample')), ('/check?q=' + RIL, ('.near a',)), ('/check', ('.open-co',)), ('/', ('.bento .a', '.bento .b', '.bento .c', '.bento .d'))):
        pg.goto(B + path)
        if sels[0] == '.open-co': pg.click('#sample')
        pg.evaluate("addEventListener('transitionrun', () => { if (window.hold) for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.pause(); }, true)")      # stop it as it starts: on a busy computer a one-step change is over before we look
        for s in sels:
            e = pg.locator(s).first; e.wait_for(); e.scroll_into_view_if_needed(); pg.evaluate('window.hold=false'); pg.mouse.move(1, 1); pg.wait_for_timeout(450); pg.evaluate('window.hold=true'); e.hover(); held = any(pg.evaluate("document.getAnimations().some(a => a instanceof CSSTransition && a.playState === 'paused')") or pg.wait_for_timeout(50) for _ in range(40)); odd = [(ms, x) for ms in range(0, 360, 8) if (x := pg.evaluate(HOVER, [s, ms]))]; ok(f'hover on {s} never boxes or hides its text', held and not odd, (held, odd[:2]))
    pg.goto(B + '/check'); wide = lambda: pg.evaluate("[document.querySelector('.field').offsetWidth,document.getElementById('go').offsetWidth]"); w0 = wide()
    pg.evaluate("()=>{window.seen=[];const f=()=>{seen.push([document.querySelector('.field').offsetWidth,document.getElementById('start').hidden&&document.getElementById('answer').hidden&&document.getElementById('table').hidden,!!document.querySelector('.wait')]);requestAnimationFrame(f)};f()}")
    pg.locator('.samples a').first.click(); pg.locator('.card').wait_for(); f = pg.evaluate('seen'); ok('a quick search changes the page once, with nothing blank and no spinner', all(x == [w0[0], False, False] for x in f), [x for x in f if x != [w0[0], False, False]][:3])
    pg = page(br, 1200, 800, reduced_motion='reduce'); kept = []; pg.route('**/api/lookup*', lambda r: kept.append(r)); pg.goto(B + '/check'); q = pg.locator('#q'); q.fill('Tata Steel'); q.press('Enter'); pg.locator('.wait').wait_for(); ok('a slow search says so, without moving the box', 'Looking for' in pg.inner_text('.wait') and pg.inner_text('#go') == 'Checking' and wide() == w0, (wide(), w0)); kept.pop().continue_(); pg.locator('.card').wait_for(); ok('and the button returns', pg.inner_text('#go') == 'Check')
    q.fill('Tata Steel'); q.press('Enter'); pg.wait_for_timeout(120); q.fill('Tata Ste'); pg.wait_for_timeout(700); ok('editing before a slow reply cancels it', len(kept) == 1 and not pg.locator('#answer').is_visible() and pg.inner_text('#go') == 'Check'); pg.unroute_all(behavior='ignoreErrors'); clean(pg, 'motion')

def recheck(br):                                               # one check for each fault the fourth QA round found
    pg = page(br, 1366, 800); pg.goto(B + '/check'); q = pg.locator('#q'); card = pg.locator('.card'); at = lambda: pg.evaluate("document.activeElement.id||document.activeElement.className||document.activeElement.tagName"); ans = lambda: pg.inner_text('#answer')
    pg.locator('.samples a').first.focus(); pg.keyboard.press('Enter'); card.wait_for(); ok('focus goes to the result after a sample', at() == 'co-name', at()); pg.locator('.near a').first.focus(); pg.keyboard.press('Enter'); pg.locator('#co-name:not(:text-is("INFOSYS LIMITED"))').wait_for(); ok('and after a similar company', at() == 'co-name', at())
    q.fill('Tata'); q.press('Enter'); pg.locator('.list a').first.wait_for(); ok('focus stays in the box when searching from it', at() == 'q', at()); pg.locator('.list a').first.focus(); pg.keyboard.press('Enter'); card.wait_for(); ok('and moves to the company chosen', at() == 'co-name', at())
    for s, w in (('CIN', 'Add the number after CIN'), ('LLPIN no.', 'Add the number after LLPIN'), ('AAA-9999', 'no record of this LLP'), ('Mar-2021', 'could also be a date'), ("Dr. Reddy's Laboratories", 'DR.REDDY'), ('M/s Infosys Limited', 'INFOSYS LIMITED'), ('L85110KA1981PL\u0421013115', 'Some letters came from another alphabet')): q.fill(''); q.fill(s); q.press('Enter'); pg.locator('.msg, .card').first.wait_for(); ok(f'reply to {ascii(s)}', w in ans(), ans()[:200])
    q.fill('L17110MH1973PLC01978'); q.press('Enter'); pg.locator('tbody tr').wait_for(); pg.wait_for_timeout(80); ok('one wrong number is announced with its fault', '20 characters' in pg.inner_text('#say') or 'missing' in pg.inner_text('#say'), pg.inner_text('#say')); ok('and the box is marked', q.get_attribute('aria-invalid') == 'true'); q.fill('L17110MH1973PLC019786'); ok('until it is edited', q.get_attribute('aria-invalid') is None)
    pg.goto(B + '/check?q=U74210MH1974PLC017644'); card.wait_for(); pg.locator('.qa summary', has_text='listed on a stock').click(); pg.wait_for_timeout(450); ok('a listed company with a U number', 'starts with U' in pg.locator('.qa details[open]').inner_text())
    LIST = '\n'.join([f'U72900KA2010PTC{i:06d}' for i in range(1, 9)] + [RIL, INF]); pg.goto(B + '/check'); q.fill('Infosys'); q.press('Enter'); card.wait_for(); q.fill(LIST); pg.click('#go'); pg.locator('.open-co b').first.wait_for(); pg.go_back(); card.wait_for(); pg.go_forward(); pg.locator('#table').wait_for(); ok('Back and Forward return to the list', q.input_value() == LIST and pg.locator('tbody tr').count() == 10)
    ok('the list is kept in no store, state or address', LIST[:21] not in pg.evaluate("JSON.stringify([history.state,location.href,{...localStorage},{...sessionStorage},document.cookie])")); pg.click('#clear'); q.fill('Infosys'); q.press('Enter'); card.wait_for(); pg.go_back(); pg.wait_for_timeout(200); ok('Clear forgets the list', q.input_value() == '' and not pg.locator('#table').is_visible(), q.input_value()[:40])
    pg.set_viewport_size({'width': 1280, 'height': 700}); hold = []; pg.route('**/api/lookup*', lambda r: hold.append(r)); q.fill(LIST); pg.click('#go'); a = pg.locator('.open-co', has_text='RELIANCE'); a.wait_for(); a.scroll_into_view_if_needed(); b = a.bounding_box(); x, y = b['x'] + 30, b['y'] + 15; pg.mouse.click(x, y); pg.wait_for_timeout(90); pg.mouse.click(x, y); pg.wait_for_timeout(500); [r.continue_() for r in hold]; card.wait_for(); ok('a double-click opens the company once', pg.url.endswith(RIL) and len(hold) == 1, (pg.url, len(hold))); pg.unroute_all(behavior='ignoreErrors'); clean(pg, 'recheck')
    pg = page(br); n = []; pg.route('**/names.json', lambda r: (n.append(1), r.fulfill(status=500, body='x') if len(n) == 1 else r.continue_())); pg.goto(B + '/check'); q = pg.locator('#q'); q.fill(f'{RIL}\n{INF}'); pg.click('#go'); pg.locator('.open-co').first.wait_for(); a = pg.inner_text('tbody'); pg.click('#go'); pg.locator('.open-co b', has_text='RELIANCE').wait_for(); ok('names that failed to load are asked for again on Check', 'Look up this company' in a and len(n) == 2, (a, len(n)))
    pg = page(br); hold = []; pg.route('**/names.json', lambda r: hold.append(r)); pg.goto(B + '/check'); q = pg.locator('#q'); q.fill(f'{RIL}\n{INF}'); pg.click('#go'); pg.locator('.open-co').nth(1).focus(); hold[0].continue_(); pg.locator('.open-co b', has_text='INFOSYS').wait_for(); ok('focus stays on the row when names arrive', 'INFOSYS' in pg.evaluate('document.activeElement.textContent'), at())
    for w in (320, 360, 390):
        pg = page(br, w, 700, has_touch=True, is_mobile=True); pg.goto(B + '/check'); q = pg.locator('#q'); q.fill(RIL); s = pg.evaluate("(()=>{const b=document.getElementById('q');return [b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight,b.rows]})()"); ok(f'the whole CIN can be read at {w}', s[0] <= 0 and s[1] <= 1 and s[2] == (2 if w == 320 else 1), s)
        if w == 390: q.fill('AAB-4821\nAAB-4822'); pg.tap('#go'); h = pg.locator('.open-co.plain', has_text='See details').first; h.wait_for(); ok('row links are tall enough to tap', h.bounding_box()['height'] >= 43, h.bounding_box()); pg.tap('#menu'); pg.wait_for_timeout(700); ok('the current page is a solid shape in the menu', pg.evaluate("getComputedStyle(document.querySelector('.links [aria-current]')).backgroundColor") == 'rgb(161, 88, 179)')
    pg = page(br); pg.goto(B + '/check?q=' + RIL); pg.locator('.card').wait_for(); pg.emulate_media(media='print'); ok('print shows the whole record and no dead controls', all(e.bounding_box()['height'] > 5 for e in pg.locator('.qa details > p').all()) and pg.evaluate("[...document.querySelectorAll('.rise')].every(e=>getComputedStyle(e).opacity==='1')") and pg.locator('.copy:visible, .jump:visible, .card .acts:visible').count() == 0)
    pg = page(br, reduced_motion='reduce', forced_colors='active'); pg.goto(B + '/'); pg.locator('.faq summary').nth(2).click(); ok('questions open at once with reduced motion', pg.locator('.faq details[open] > :not(summary)').bounding_box()['height'] > 20); ok('forced colours keep the open and closed signs', pg.evaluate("[...document.querySelectorAll('.faq summary')].slice(1,3).map(s=>getComputedStyle(s,'::after').content)") == ['"+"', '"\u2212"'], pg.evaluate("[...document.querySelectorAll('.faq summary')].slice(1,3).map(s=>getComputedStyle(s,'::after').content)"))

# Every state the page can end in, and the footer under each of them
STATES = (('/', ''), ('/data', ''), ('/nope', ''), ('/check', ''), ('/check', '\n'), ('/check', 'ABCDE1234F'), ('/check', 'Tata'), ('/check', RIL), ('/check', INF), ('/check', 'Bharti Airtel'), ('/check', 'L66190MH1985PLC036687'), ('/check', 'AAB-8737'), ('/check', 'Qwertyzxcv'),
          ('/check', 'U85110KA1981PLC013115'), ('/check', 'L17110MH1973PLC01978'), ('/check', f'{RIL}\nAAA-1234'), ('/check', '\n'.join([RIL] * 40)), ('/check', 'Offline Limited'))
def enter(pg, path, text):
    pg.goto(B + path)
    if text:
        if text == 'Offline Limited': pg.route('**/api/lookup*', lambda r: r.abort())
        pg.fill('#q', text); pg.click('#go'); pg.locator('.msg, .card, tbody tr, .problem:not([hidden]), .list').first.wait_for(); pg.unroute_all(behavior='ignoreErrors')
GAP = """() => { const m = document.querySelector('main'), foot = document.querySelector('.foot'), end = m.getBoundingClientRect().bottom; let last = 0, what;
  for (const e of m.querySelectorAll('*')) { if (e.closest('.sr,.close,[hidden]') || (e.closest('thead') && getComputedStyle(e.closest('thead')).position === 'absolute') || !e.getClientRects().length) continue; const s = getComputedStyle(e), solid = e.childElementCount === 0 || s.boxShadow !== 'none' || (s.borderBottomWidth !== '0px') || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && e.parentElement !== m); if (!solid || e.offsetHeight > 2000) continue; const b = e.getBoundingClientRect().bottom; if (b > last) { last = b; what = e.className || e.tagName; } }
  const close = m.querySelector('.close .btn'); if (close) { last = close.getBoundingClientRect().bottom; what = 'closing button'; }
  return [Math.round(end - last), what]; }"""
def footer(br, w):
    pg = page(br, w, 800, reduced_motion='reduce'); tight = []
    for path, text in STATES:
        enter(pg, path, text); g, what = pg.evaluate(GAP)
        if g < 56: tight.append((path, text[:24], g, what))
    ok(f'at least 56 px above the footer in all {len(STATES)} states at {w}', not tight, tight)

CONTRAST = r"""() => { const C = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = c => { C.clearRect(0, 0, 1, 1); C.fillStyle = c; C.fillRect(0, 0, 1, 1); return [...C.getImageData(0, 0, 1, 1).data]; }, lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, out = new Set();
  for (const e of document.querySelectorAll('body *')) { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || e.closest('.sr,.skip,[hidden],script,title') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let p = e, bg = null; while (p && !bg) { const s = getComputedStyle(p), b = rgb(s.backgroundColor); if (b[3] === 255) bg = b; else if (s.backgroundImage.includes('radial')) bg = rgb('#EBD8F1'); p = p.parentElement; }      // on the glow, the darkest of its colours
    const s = getComputedStyle(e), f = lum(rgb(s.color).slice(0, 3)), k = lum((bg ?? [255, 255, 255]).slice(0, 3)), c = (Math.max(f, k) + .05) / (Math.min(f, k) + .05), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && s.fontWeight >= 700);
    if (c < (big ? 3 : 4.5)) out.add(`${e.className || e.tagName} "${e.textContent.trim().slice(0, 18)}" ${c.toFixed(2)}`); }
  return [...out]; }"""
def looks(br):                                                 # the one entrance, the colours, and pages that arrive in place
    pg = page(br, 1440, 900)
    for path, text in STATES: enter(pg, path, text); pg.wait_for_timeout(1500 if text in (RIL, INF) else 700); low = pg.evaluate(CONTRAST); ok(f'text contrast is AA on {path} {text[:22]!r}', not low, low[:6])
    for w, h in ((1440, 900), (390, 844)):
        pg = page(br, w, h); pg.goto(B + '/check'); pg.evaluate("""()=>{window.runs=[];addEventListener('animationstart',e=>{const s=getComputedStyle(e.target,e.pseudoElement||undefined);if(['rise','fade','draw'].includes(e.animationName)&&!e.target.closest('details p'))runs.push([e.animationName,s.animationDuration,s.animationTimingFunction,e.target.className])},true)}""")
        pg.fill('#q', RIL); pg.click('#go'); pg.locator('.card').wait_for(); first = pg.evaluate("[...document.querySelectorAll('.rise')].map(e=>e.getBoundingClientRect().top<innerHeight*.9)")
        for y in range(0, 6000, 300): pg.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})"); pg.wait_for_timeout(60)
        pg.wait_for_timeout(900); runs = pg.evaluate('runs'); left = pg.evaluate("[...document.querySelectorAll('.rise')].filter(e=>!e.classList.contains('in')||getComputedStyle(e).opacity!=='1').map(e=>e.className)"); ok(f'every piece of a company page arrives at {w}', not left and len(first) > 30, (left, len(first)))
        ok(f'all with the same time and curve at {w}', len({(d, c) for _, d, c, _ in runs}) == 1 and len(runs) >= len(first), {(d, c) for _, d, c, _ in runs})
        late = pg.evaluate("(()=>{const by=[...document.querySelectorAll('.ribbon li')].map(e=>+e.style.getPropertyValue('--i'));return by.every((x,i)=>!i||x>by[i-1]||x===0||x===1)})()"); ok(f'the parts of the CIN arrive in the order they are read at {w}', late); clean(pg, f'arriving at {w}')
    pg = page(br, 1440, 500); pg.goto(B + '/check?q=' + RIL); pg.locator('.card').wait_for(); seen = []
    for _ in range(60): pg.keyboard.press('Tab'); pg.wait_for_timeout(15); seen.append(pg.evaluate("(()=>{const e=document.activeElement.closest('.rise');return !e||e.classList.contains('in')})()"))
    ok('the keyboard never lands on something hidden', all(seen)); pg = page(br, 1440, 900, reduced_motion='reduce'); pg.goto(B + '/check?q=' + RIL); pg.locator('.card').wait_for(); ok('nothing is held back with reduced motion', pg.locator('.rise').count() == 0)
def arriving(br, w):                                           # a page change opens at its section, with no run down the page
    for _ in (1, 2):
        pg = page(br, w, 800); pg.add_init_script("addEventListener('pagereveal',()=>{window.ys=[];const f=()=>{ys.push(Math.round(scrollY));if(ys.length<80)requestAnimationFrame(f)};requestAnimationFrame(f)})")
        for frm in ('/check', '/data'):
            for to in ('parts', 'faq'):
                pg.goto(B + frm); pg.wait_for_timeout(150)
                if w < 860: pg.click('#menu'); pg.wait_for_timeout(650)
                pg.click(f'.links a[href="/#{to}"]'); pg.wait_for_url(B + '/#' + to); pg.wait_for_timeout(900); ys = pg.evaluate('ys'); ok(f'{frm} to {to} at {w} opens in place', max(ys) - min(ys) <= 3 and ys[-1] > 300, ys[:12])
        st = pg.evaluate("(()=>{const s=getComputedStyle(document.querySelector('.bar'));return [s.backdropFilter,s.boxShadow,s.backgroundColor]})()"); ok(f'the menu bar is solid at {w}', st == ['none', 'none', 'rgb(255, 255, 255)'], st)
        pg.click('.brand >> nth=0'); pg.wait_for_timeout(900); ok('scrolling still glides within a page', pg.evaluate("getComputedStyle(document.documentElement).scrollBehavior") == 'smooth')

SIZES = ((320, 640), (360, 800), (390, 844), (430, 930), (640, 900), (768, 1024), (844, 390), (920, 800), (1024, 768), (859, 700), (960, 800), (1100, 800), (1180, 800), (1280, 720), (1340, 800), (1366, 640), (1440, 900), (1920, 1080))
def sizes(br, part):
    wide = []; pg = page(br)
    for w, h in SIZES[part::2]:
        pg.set_viewport_size({'width': w, 'height': h})
        for path in ('/', '/check', '/check?q=Tata', f'/check?q={RIL}', '/check?q=U85110KA1981PLC013115', '/data', '/nope'):
            pg.goto(B + path)
            if path == '/check': pg.fill('#q', f'{RIL}\nAAA-1234\nL1711OMHI973PLCO19786\nInfosys Limited\n' + 'x' * 300 + f'\nReliance Industries Limited, {RIL}'); pg.click('#go')
            if 'q=' in path: pg.locator('.list, .card, .msg').first.wait_for()
            o = pg.evaluate("Math.max(document.documentElement.scrollWidth-innerWidth, ...[...document.querySelectorAll('main *, .foot *, .d-row *, .d-list *')].filter(e=>!e.closest('.sr,thead,.d-hand,svg,.quote:not(.open) blockquote,.fan li:not(.open) .more')&&e.getBoundingClientRect().width).map(e=>e.getBoundingClientRect().right-innerWidth))")
            cut = pg.evaluate("[...document.querySelectorAll('.fan button span,.quote button>*,.quote blockquote p,.d-list li,.num,.show button,.key dd,.jump a,.links a')].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+':'+e.textContent.slice(0,20))")
            split = pg.evaluate("(()=>{const r=document.createRange(),out=[];for(const e of document.querySelectorAll('h1,h2,h3,.btn,.tag,.quote button>*,.steps button,.key dt,.key dd,.jump a,.ribbon b,.facts dt,.near b,.links a')){if(e.closest('.sr')||!e.checkVisibility())continue;const w=document.createTreeWalker(e,4);for(let t;t=w.nextNode();)for(const m of t.data.matchAll(/[A-Za-z]{4,}/g)){r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);if(new Set([...r.getClientRects()].map(b=>Math.round(b.top/6))).size>1)out.push(m[0])}}return out})()")
            if o > 1 or cut or split: wide.append((w, path, o, cut, split))
            if path == '/':
                y = pg.evaluate("document.querySelector('.lead .btn').getBoundingClientRect().bottom"); 
                if y > h and (w, h) not in ((844, 390), (320, 640)): wide.append((w, h, 'button below the first view', y))
    ok(f'nothing cut off or off the side (sizes {part + 1} of 2)', not wide, wide)

def kinds(br):
    """Private companies, LLPs, one person companies and companies known only from older reports."""
    pg = page(br, 1200, 800); full = lambda: pg.evaluate("document.querySelector('#answer').textContent"); keys = lambda: pg.locator('.key dt').all_inner_texts()
    def go(q): pg.goto(B + '/check?q=' + q); pg.locator('#answer:not([hidden]) > :not(.wait, .back)').first.wait_for(); return full()
    t = go('AAT-0367'); ok('an LLP shows its contribution and no share facts', all(w in t for w in ('KPMG ASSURANCE AND CONSULTING SERVICES LLP', 'Valid LLPIN', '₹108.29 crore', 'An LLP has no share capital', 'India Data Portal')) and keys() == ['Incorporated', 'State', 'Contribution'] and not any(w in t for w in ('What the CIN says', 'authorised capital', 'Paid-up capital is', 'places it under', 'stock exchange?')), (keys(), t[:400]))
    t = go('ACV-8874'); ok('a new LLP says what is missing', 'Not in our data: registered office and registrar.' in t and keys() == ['Incorporated'], (keys(), t[:500]))
    t = go('U65999KA2018PTC114468'); ok('a private company', all(w in t for w in ('RAZORPAY FINANCIAL SERVICES PRIVATE LIMITED', 'Private limited company', 'Status not in our data', 'may have changed since it was registered')) and pg.locator('.key div', has_text='Listed').inner_text().split() == ['Listed', 'No'] and not pg.locator('.near').count(), t[:400])
    t = go('U36999UP2017OPC099193'); ok('a one person company shows its state, not its address', 'In Uttar Pradesh. We do not hold the full address.' in t and 'registered office' in pg.inner_text('.gap'), t[:400])
    t = go('U65900PN2022PLN211141'); ok('a Nidhi company number is valid and explained', 'Public limited Nidhi company' in t and 'Valid CIN' in t and 'Worth a second look' not in t, t[:400])
    t = go('L24222GJ1990PLC014789'); ok('a record from older reports says how old it is', 'up to 2020' in pg.inner_text('.who') and 'Check with the stock exchange that it still is' in t, t[:400])
    go('Razorpay'); ok('a shared name is a choice of private companies', pg.locator('.list li').count() == 3 and 'Did you mean' not in full()); go('Tata%20Motors%20Limited'); ok('two companies with one name can be told apart', pg.locator('.list li').count() == 2 and 'Formerly TATA MOTORS LIMITED' in full(), full())
    pg.goto(B + '/check'); pg.locator('#q').fill('AAT-0367\nU65999KA2018PTC114468\nU65900PN2022PLN211141\nAAB-4821'); pg.click('#go'); pg.locator('.open-co b', has_text='KPMG').wait_for(); names = pg.locator('.open-co b').all_inner_texts(); ok('a list names LLPs and private companies', names[:3] == ['KPMG ASSURANCE AND CONSULTING SERVICES LLP', 'RAZORPAY FINANCIAL SERVICES PRIVATE LIMITED', 'BHAGIRATHEE NIDHI LIMITED'] and 'Not in our data' in pg.inner_text('#table'), names)
    for path in ('/', '/check', '/data'): pg.goto(B + path); t = pg.evaluate("document.body.textContent"); ok(f'{path} says how many of each kind there are', 'LLPs' in t and '24,8' in t and 'nearly all' not in t)
    clean(pg, 'kinds')

def run(fn, *a):
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            try: fn(br, *a)
            finally: br.close()
    except Exception: bad.append(fn.__name__ + ' stopped'); traceback.print_exc()
t0 = time.time()
try:
    ts = [threading.Thread(target=run, args=a) for a in ((lists,), (kinds,), (motion,), (recheck,), (travel,), (company,), (private,), (looks,), (arriving, 1200), (arriving, 700), (footer, 390), (footer, 1024), (footer, 1440), (sizes, 0), (sizes, 1)) if len(sys.argv) < 2 or a[0].__name__ in sys.argv[1:]]
    for t in ts: t.start()
    for t in ts: t.join()
finally:
    srv.terminate(); out = srv.communicate()[0].decode()
    ok('server log holds no searches', not re.search('Tata|Infosys|ABCDE|L85110', out), out)
print(f'{n} checks in {time.time() - t0:.0f} s. ' + ('FAILED: ' + '; '.join(bad) if bad else 'All passed')); sys.exit(bool(bad))
