# CIN Check: build brief

## What the client asked for
- A website for checking an Indian company's CIN (Corporate Identification Number).
- **Landing page.** The opening shot shows the project's features on the LEFT, and an animated demo of how to search a CIN, with instructions shown in parts and a sample search run. A button: "Check your CIN number now".
- **Main page (updated by the client on 31 December 2026).** The button opens `/check`, where someone pastes a list of CINs and LLPINs, one per line, and gets back for each: valid or not (and if not, exactly what is wrong), company or LLP, listed or unlisted, state, year of incorporation, company type.
- **Changed later that day.** One search box on `/check` for names, CINs, LLPINs and lists. More listed companies. Fuller company pages with a timeline, GST numbers and questions. Links from a list to its companies. FAQ and testimonial sections. A steadier menu with a filled selection instead of underlines.
- **Changed on 1 January 2027.** No timeline and no GST numbers on company pages. The company heading, key facts, the parts of the CIN, questions and similar companies arrive with one consistent animation. Colours from filesure.in. Clear space above the footer on every page. A Check button that matches the rest of the site.
- Style: professional, captivating, catchy, corporate. Nothing quirky. Layout, type, spacing and colour must feel corporate.
- Use professional elements from the client's UI/UX sheet (list below). Professional footer. Testimonials were added later; they are labelled samples until real ones exist.
- Works on phone, tablet, laptop and desktop.
- All edge cases covered. Tricky input must not confuse or break the site. Clear, concise replies for empty, wrong or very long input.
- Deployment and repository work comes later. Do not deploy, commit or push.

## Design rules carried over from the research (must hold)
1. Tie every result to its exact query. Clear the old result on any edit. Never show a company card beside a "no match" message.
2. Enter searches what was typed. Never choose a suggestion the user did not highlight.
3. One box for a company name, CIN or LLPIN. Handle pasted text.
4. Separate messages for wrong format, no match, and service down. On `/check`, "valid" means correctly formed, and the page says this does not prove that the company exists.
5. Show status, source and data date, with a link to confirm on MCA.

## Honesty rules
- The bundled data is a small preview set of real records. The site must say so wherever a search result or "not found" could mislead. "Not in our data" is never worded as "not registered".
- Not affiliated with the Ministry of Corporate Affairs. Say so in the footer.
- No invented statistics, customers, awards, addresses or contact details.

## Privacy
- PAN, Aadhaar-like, GSTIN and DIN input is recognised in the browser and never sent to the server or put in the URL.
- The list on `/check` is worked out in the browser. It is never sent, stored or put in the address.
- No cookies, no analytics, no third-party requests. Fonts are self-hosted. Queries are not logged.

## Patterns used from the client's sheet
- Decluttered nav: no icons, no badge. Small screens: bar morphs into a frosted panel. Width .65s cubic-bezier(.2,0,0,1), height .65s cubic-bezier(.3,.65,.05,1) starting .12s later, links 1s cubic-bezier(.19,1,.22,1) .06s apart. Other links fade on hover.
- Demo steps: "Spotlight" (active step in full colour, others quieter).
- "Product features" side-by-side panels: the six parts of a CIN, one expands at a time.
- Minimal bento grid with one small visual per card that reacts on hover.
- Colour sweep text, used once.
- Revealing footer.
- Diagonal clip reveal between landing page and search page.
All motion is off under prefers-reduced-motion, and the demo has a pause control.

## Visual system
Taken from filesure.in at the client's request on 1 January 2027: ink #192839, grey text #545454, purple #A158B3 for buttons (theirs is #A860B9; ours is a touch darker so that white text on it passes 4.5:1), plum #864D94 for links and open panels, lilac #C79BD4 and #E4CEE9 for lines, mist #F6EFF8 and peach #FFF6ED for backgrounds, night #101828 and #0A0D12 for the closing section and footer. Status: green #15803D, ochre #864606, red #B42318, always with words, never colour alone. Red Hat Display (headings), Red Hat Text (body), Red Hat Mono (only for CINs, where 0/O and 1/I must be told apart).

## Technical shape
- Node 22, no third-party runtime packages. `node server.js`, port from PORT (default 4173).
- `public/` static files: `index.html` (landing), `check.html` at `/check`, `company.html` at `/company`, `data.html` at `/data`. Shared head, navigation and footer are in `views/`.
- `public/js/cin.js`: shared parser and validator, used by browser and server. `public/js/inspect.js`: reads a pasted list and explains each number.
- `lib/register.js`: SQLite search. Uses `data/register.db` if present, otherwise builds an in-memory index from `data/sample.json`.
- `scripts/import-register.js`: builds `data/register.db` from the MCA company master CSV on data.gov.in.
- API: `GET /api/meta`, `GET /api/suggest?q=`, `GET /api/lookup?q=`.
- Strict Content-Security-Policy: no inline script or style.
- Tests: `npm test`. Browser tests: `python -X utf8 qa/e2e.py` (Python Playwright with Chromium).

## Open before launch
- Replace the 2,138 IncorpX records once the data.gov.in API key arrives: steps in `docs/SOURCES.md`.
- Import the official MCA master data in place of the 24,845-record preview (`scripts/import-register.js`).
- Replace the sample testimonials in `data/reviews.json` with real ones, used with permission.
- Put a rate limit on `/names.json` at the proxy.
- Test in Firefox and Safari, on real phones and with a real screen reader. So far only Chromium has been used.
