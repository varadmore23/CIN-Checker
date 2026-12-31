# CIN Check: project plan

Written 31 December 2026 from `docs/BRIEF.md`. QA cases are in `qa/CHARTERS.md`. Issues are in `qa/ISSUES.md`.

**Changed the same day.** The client made the main page a list checker: paste CINs and LLPINs, one per line, and see what each one means. Where this plan and the brief differ, this plan holds. The client asked for these answers for each number: valid or not (and if not, exactly what is wrong), company or LLP, listed or unlisted, state, year of incorporation, company type.

## 1. Scope

**In scope**
- **Search page (`/check`), the main page.** One box for a company name, a CIN, an LLPIN, or a list of up to 1,000 numbers. A list is worked out entirely in the browser. One name or number opens the company: key facts, what its CIN says, questions, similar companies.
- Landing page (`/`) that leads to it, with the six parts of a CIN, testimonials and questions, and a data page (`/data`).
- `/company`, the old search page, leads to `/check` (R20).
- Shared parser, search API, preview data set, and the script that imports the full register.
- Automated tests and four QA seats.

**Out of scope for now**
- Deployment, hosting, HTTPS, domain name, repository, commits and pushes.
- Live lookups on the MCA website, paid data APIs, company reports, accounts, directors' details.
- Running the full register import. The script is in scope; the full data file is not.
- Languages other than English.

## 2. Rulings where the brief is silent

These hold unless the lead developer or the client says otherwise.

| ID | Question | Ruling |
|---|---|---|
| R1 | Does "opens a new page" mean a new tab? | No. `/check` opens in the same tab, because the brief also asks for a diagonal reveal between the two pages. |
| R2 | May a query appear in the page address? | On `/company`, a CIN, LLPIN or company name may. PAN, Aadhaar-like, GSTIN and DIN never. On `/check`, nothing from the list ever does. |
| R3 | What if someone opens `/company?q=` with a PAN already in it? | The page request reaches the server before our code runs, so this cannot be prevented. The page must remove it from the address, must not call the API with it, and the server must not log or repeat it. |
| R4 | Is an unknown state or type code an error? | On `/check`, yes: see R9. On `/company` it is a warning, and the search still runs. |
| R5 | What is a "future year"? | Any year after the current year on the day of the search. It must never be fixed in the code. The year changes tomorrow. |
| R6 | What about a typed CIN that nearly matches a record, such as U in place of L? | Say it was not found. The near match may be offered as a labelled choice. It never opens by itself. |
| R7 | What about foreign company numbers (FCRN)? | Recognise them and explain. No lookup. |
| R8 | On phones, where do the features go? | Above the demo, in one column, with the button in the first view. |
| R9 | What makes a CIN "not valid" on `/check`? | Only these: the wrong shape (length, or a letter where a number belongs), a first letter other than L or U, a state code or company type we do not recognise, a year after this year or before 1850, or a registration number of all zeros. Nothing else. |
| R10 | What about a listed private company, or a listed one-person company? | Valid, with a note that the combination is unusual. |
| R11 | What makes an LLPIN valid? | Three letters and four digits. The hyphen may be missing. No other test applies, so `AAA-0000` is valid. |
| R12 | What does "valid" mean on the page? | The number is correctly formed. The page says this, and says that it does not prove the company exists. |
| R13 | What does the limit of 1,000 count? | Numbers, not lines. Blank lines and headings do not use it up. |
| R14 | May a row on `/check` link to `/company`? | Yes, for one number at a time and only when the visitor chooses it. It must not load in advance. Any promise that "nothing leaves your browser" must stay true beside it. |
| R15 | May the page correct a number? | It may offer a correction. The number stays not valid until the visitor accepts, and an offered correction must itself be valid under R9. |
| R16 | When is an LLPIN without its hyphen accepted? | When its cell or line holds only numbers and labels, or when "LLP" stands right before it. Among other words, "Taj 2015" is text. If text could be an LLPIN, the page says to write it with a hyphen. |
| R17 | May a CIN have gaps inside a part? | Yes, spaces, dots and hyphens anywhere. If a gap falls inside a part, a note says it was read as one number. |
| R18 | What about dates, amounts and references that look like LLPINs? | Dates are set aside. A month or an everyday word (INR, INV, PIN, ISO) with a year, or with the wrong number of digits, is text and is quoted. Alone on a line, "Mar-2021" is valid with a note. |
| R19 | Which lines count towards the limit? | Only lines with numbers. Lines without one are counted apart, and the first 1,000 are shown. |

**Changed again the same day, on the client's request.** One search box, more companies, fuller company pages, links from a list to its companies, questions and testimonials on the landing page, and a steadier menu. These rulings replace any above that differ.

| ID | Question | Ruling |
|---|---|---|
| R20 | Where do searches happen? | On one page, `/check`, in one box. `/company` leads there and keeps its search. One name or number is looked up on the server and appears as `/check?q=`. Several lines, several numbers, or one number that is wrong are checked in the browser and never sent. The same rule holds for suggestions and for an address. While a name is typed it is sent for suggestions, and the hint and the data page say so; nothing with the start of a CIN, an LLPIN or a private number is. |
| R21 | How can a list show company names without being sent? | The page loads `/names.json`, one public file that is the same for everyone, and matches in the browser. The file holds up to 30,000 names (now 24,845, about 380 KB to download). Above that there is no such file, and each row offers a look-up instead. |
| R22 | What is sent when a company is opened from a list? | Only that one number, when the visitor chooses it. The list stays in the box, and Back returns to the same row. |
| R23 | When does a name open a company at once? | When exactly one company has that name, with or without "Limited". Other matches are mentioned under it. An earlier name typed only in part, or several companies with the same name, gives a choice. |
| R24 | What may the company page state? | Only what is in the record, with its date. Missing details are named as missing. Similar companies are listed ones in the same state with the closest paid-up capital. |
| R25 | Are GST numbers and a timeline shown? | No. The client removed both on 1 January 2027. `data/sample.json` still holds the GST numbers, but the server does not send them. |
| R26 | Testimonials | They live in `data/reviews.json`. While `sample` is true the section says "Sample quotes, not real customers" and no name may appear. Real quotes, used with permission, replace them before launch. |
| R27 | Where does the preview data come from? | `source` in each record says. 22,673 come from India Data Portal under an open licence, 2,138 from IncorpX, 25 from company filings and 9 from elsewhere: see `docs/SOURCES.md`. The client chose on 1 January 2027 to keep this selection and not load the full open set of about 1.8 million. The IncorpX records may not be republished without consent, so before launch replace all of it with the official file from data.gov.in through `npm run import`. |
| R28 | Reading a CIN | The six expanding panels, as the client prefers. From 1,000 px one is always open; hover opens a panel and a click holds it. Below that each row opens on its own and never moves. |
| R29 | Which colours? | Those of filesure.in, listed in the brief and named once in `public/css/site.css`. Every text and background pair is measured by `qa/e2e.py looks`. |
| R30 | How does a company page move? | One entrance for every piece: a 16 px rise in half a second, 50 ms apart, in reading order, the first time the piece is on screen. The line in each CIN tile is drawn left to right. Nothing moves with reduced motion on, in print, or for a piece already shown. |
| R31 | How much room is above the footer? | At least 72 px on every page, in every state, including errors. `qa/e2e.py footer` checks 18 states at three widths. |
| R32 | What does the menu bar look like while a page changes? | Solid white, with no blur and no shadow: the browser draws either one as a square block behind the round ends. A link to a section opens there in the first frame. |
| R33 | In what order do matches come? | Closest name first. Among equally close names, listed companies come first, the largest paid-up capital at the top, then shorter names. "Titan" counts as Titan Company Limited. |
| R34 | When is a spelling suggested? | Not when any match already starts with what was typed. |
| R35 | What does an LLP page show? | Contribution in place of capital, and nothing about shares, category or listing. |
| R36 | What if the source looks wrong? | Leave it out. A missing address is better than another company's address. `test/server.test.js` holds the rules. |

## 3. Work breakdown

Status is one of: Not started, In progress, Done, Blocked.

| ID | Work | Owner | Status |
|---|---|---|---|
| W01 | Brief | Lead developer | Done |
| W02 | Plan, acceptance criteria, charters, issue log | Orchestrator | Done |
| W03 | Self-hosted fonts and licence file | Lead developer | Done |
| W04 | Shared parser `public/js/cin.js` and its tests | Lead developer | Done |
| W04a | List checking logic `public/js/inspect.js` and `test/inspect.test.js` | Lead developer | Done |
| W04b | List checker page `/check`: box, summary, table, live updates | Lead developer | Done |
| W05 | Preview data set, with source and date for each record | Lead developer | Done |
| W06 | Search index and API: `/api/meta`, `/api/suggest`, `/api/lookup` | Lead developer | Done |
| W07 | Server: static files, headers, rate limit, error replies | Lead developer | Done |
| W08 | Import script for the full register | Lead developer | Done |
| W09 | Landing page: features, list demo, button, six-part panels, bento grid | Lead developer | Done |
| W10 | Company search and company pages, now part of `/check` (R20) | Lead developer | Done |
| W11 | Data page | Lead developer | Done |
| W12 | Shared navigation, footer, page transition, reduced motion | Lead developer | Done |
| W13 | Build freeze for QA round 1 | Lead developer | Done |
| W14 | QA round 1: security and privacy | SEC seat | Done |
| W15 | QA round 1: functional and edge cases | FUNC seat | Done |
| W16 | QA round 1: visual and responsive | UI seat | Done |
| W17 | QA round 1: accessibility and wording | A11Y seat | Done |
| W18 | Triage of round 1 | Orchestrator | Done |
| W19 | Fixes | Lead developer | Done |
| W20 | QA round 2: retest fixes, then a short pass over all pages | All seats | Done, rounds 2 to 4. No separate retest after round 4 |
| W21 | Go or no-go | Orchestrator | Go, 1 January 2027, for showing the client. Not yet for launch: see the open points in the brief |

## 4. Acceptance criteria

Each one is answered yes or no. The seat shown owns the answer and the evidence.
The **six widths** are 360, 390, 768, 1024, 1440 and 1920 px. The **four pages** are `/`, `/check`, `/company` and `/data`.
The list checker's criteria are AC-51 to AC-70, placed first because it is the main page. The other numbers have not changed.

### List checker (`/check`): what the client asked for
"Number" means a CIN or an LLPIN. The expected answers are in the L list of the FUNC charter.

| ID | Criterion | Seat |
|---|---|---|
| AC-51 | **Valid or not.** Every number gets a clear "Valid" or "Not valid" in words, decided only by R9 to R11. All L cases match. | FUNC |
| AC-52 | **Exactly what is wrong.** Every "Not valid" names the part, what was found and what was expected (for example "Character 6 is the letter O. It should be a number."). If several parts are wrong, all are named. | FUNC |
| AC-53 | **Company or LLP** is stated for every valid number. | FUNC |
| AC-54 | **Listed or unlisted** is stated for every valid CIN. | FUNC |
| AC-55 | **State** is given by name for every valid CIN, including older and registrar codes such as `OR`, `UR`, `PN` and `TZ`. | FUNC |
| AC-56 | **Year of incorporation** is given for every valid CIN. | FUNC |
| AC-57 | **Company type** is given in plain words for every valid CIN, for all 13 type codes. | FUNC |
| AC-58 | For an LLPIN, the page says that it carries no listing, state or year. It never fills one in or leaves an unexplained blank. | FUNC |
| AC-59 | The page says, in view of the results, that "valid" means correctly formed and does not prove that the company exists. "Not valid" always describes the number, never the company. This replaces AC-19 on `/check`. | A11Y |

### List checker: lists
| ID | Criterion | Seat |
|---|---|---|
| AC-60 | **Mixed lists.** Results keep the order of the list and show which line each came from. The totals add up, and every line that is not blank is accounted for. | FUNC |
| AC-61 | **Spreadsheet pastes.** Rows with tabs, quotes, serial numbers, names, headings and Windows line ends give the right numbers. | FUNC |
| AC-62 | **Separators.** Several numbers on one line, split by comma, semicolon, tab, slash, vertical bar or space, each get their own result. Spaces and hyphens inside one CIN do not split it. | FUNC |
| AC-63 | Repeats, headings and ignored text are each pointed out, and none is counted as "Not valid". A line with no CIN or LLPIN in it says so. Nothing vanishes. | FUNC |
| AC-64 | **1,000 numbers** are checked within 2 seconds, and the page stays usable. Beyond 1,000, the page says how many were left out. | FUNC |
| AC-65 | Nothing is judged before the first Check. After it, the table and totals follow every edit within half a second (1 second for 1,000 numbers), and never describe text that is no longer in the box. | FUNC |
| AC-66 | A likely correction is offered as a choice. Accepting it changes only that number in the box, and can be undone. | FUNC |
| AC-67 | No request carries any part of the list. It is in no address, history entry, page title, cookie or browser storage. Once loaded, the page works offline. | SEC |
| AC-68 | With JavaScript off or blocked, the page says it is needed, and pressing Check or Enter does not put the list in the address or send it. | SEC |
| AC-69 | **Phone layout.** At 320, 360 and 390 px, every answer for a number can be read with its label, without sideways scrolling. The totals come before the rows. | UI |
| AC-70 | A screen reader gets a labelled list box with instructions, the totals announced once per check, short and infrequent updates while editing, and results whose labels stay tied to their values at every width. | A11Y |

### Landing page
| ID | Criterion | Seat |
|---|---|---|
| AC-01 | At 1024x768, 1440x900 and 1920x1080, the first view shows the features on the left, the demo on the right, and the whole "Check your CIN number now" button, without scrolling. | UI |
| AC-02 | At 360x800, 390x844 and 768x1024, the features come before the demo and the whole button is in the first view. | UI |
| AC-03 | The demo plays by itself and shows four separate parts: paste a list, press Check, see what is wrong, read a number. It is labelled as a sample. | UI |
| AC-04 | Every answer shown in the demo is what `/check` gives for the same list. Any company name shown matches the bundled record. | FUNC |
| AC-05 | The button opens `/check` by mouse, touch and keyboard, with the list box ready to use. It still works when the page transition is unsupported or switched off. | FUNC |
| AC-06 | The six parts of a CIN are shown as side-by-side panels, one open at a time, and each opens by hover, tap and keyboard. | UI |

### Look and feel
| ID | Criterion | Seat |
|---|---|---|
| AC-07 | Every pattern listed in the brief is present and works as described: navigation, Spotlight demo steps, six-part panels, bento grid, colour sweep used once, revealing footer, diagonal reveal. | UI |
| AC-08 | On small screens the bar grows into one frosted panel with the brief's timings (width .65s, height .65s starting .12s later, links 1s and .06s apart), and closes again by button, by Escape and by choosing a link. | UI |
| AC-09 | Corporate check passes on all four pages: only the brief's colours and three typefaces, mono used only for CINs and LLPINs, one consistent spacing scale, no emoji, mascots, jokes, exclamation marks or bouncing motion. | UI |
| AC-10 | The footer on every page has working links, the data source and date, and the non-affiliation line. There are no dead links and no testimonials anywhere. | UI |

### Search rules (`/company` unless stated)
| ID | Criterion | Seat |
|---|---|---|
| AC-11 | Rule 1: every result or "not found" reply names the exact query it answers. | FUNC |
| AC-12 | Rule 1: any edit to the box (typing, paste, cut, clear, undo) removes the old result at once. | FUNC |
| AC-13 | Rule 1: a company card and a "not found" message are never on screen together, in any sequence. | FUNC |
| AC-14 | Rule 2: with no suggestion highlighted, Enter searches exactly what is in the box. 20 correct out of 20 fast runs. | FUNC |
| AC-15 | Rule 2: a suggestion is chosen only by arrow keys and Enter, by click, or by tap. Resting the mouse on one does not count. | FUNC |
| AC-16 | Rule 3: one box accepts a name, a CIN and an LLPIN, with no mode to switch. | FUNC |
| AC-17 | Rule 3: pasted, dropped and autofilled text works without a key press. Spaces, hyphens, lowercase, full-width and invisible characters are handled. | FUNC |
| AC-18 | Rule 4: wrong format, not found, and service unavailable have clearly different messages. Busy, offline and server errors never read as "not found". | FUNC |
| AC-19 | Rule 4, `/company` only: a well-formed CIN that is not in the data gets no tick and no word such as "valid", "verified" or "registered". | FUNC |
| AC-20 | Rule 5: every company card shows the status in words, the source, the data date, and a working link to confirm on MCA. | FUNC |
| AC-21 | On `/check` and `/company`, empty, wrong and very long input each get their own reply. Each reply is at most 30 words, uses no jargon, and says what to do next. | A11Y |
| AC-22 | Every input in the FUNC search list (E01 to E67) gets the reply class shown there. | FUNC |
| AC-23 | Nothing is changed silently. Possible misreadings (O for 0, I for 1) and near matches are offered as a choice. Over-long text is never cut and then searched. | FUNC |
| AC-24 | The newest search always wins. A late answer to an older search is thrown away. | FUNC |
| AC-25 | Offline, server error, bad response and a server that never answers each give a message within 10 seconds, keep the typed text, and offer a retry that works. | FUNC |
| AC-26 | After Back, Forward and reload, the box, the address and the result agree with each other. | FUNC |

### Honesty
| ID | Criterion | Seat |
|---|---|---|
| AC-27 | The preview notice appears on `/company`, inside every "not found" reply, and on `/data`. "Not found" never says or implies that a company is unregistered, fake or closed. | A11Y |
| AC-28 | Every page says the site is not affiliated with the Ministry of Corporate Affairs, and none uses a government emblem or look-alike branding. | UI |
| AC-29 | No invented statistics, customers, awards, addresses or contact details. Every figure and claim on the site traces to `/api/meta`, a data record, a rule in this plan or a cited source. | A11Y |
| AC-30 | Every preview record has a source and a data date, counts on the site match the data file, and every feature the site advertises works with the bundled data (for example LLP search, old names, typing mistakes). | FUNC |

### Privacy
| ID | Criterion | Seat |
|---|---|---|
| AC-31 | On `/company`, PAN, Aadhaar-like, GSTIN and DIN input, including lowercase, spaced and inside a sentence, is recognised in the browser. It appears in no request, address, history entry or browser storage. | SEC |
| AC-32 | No cookies, no analytics, and no request to any other host on any page. | SEC |
| AC-33 | Queries appear in no server output, log or file, including when an error occurs. | SEC |

### Security
| ID | Criterion | Seat |
|---|---|---|
| AC-34 | Markup or script placed in the box, the address, the API or a data record is shown as plain text and never runs. | SEC |
| AC-35 | SQL, full-text and wildcard characters are treated as ordinary text: no server error, no unrelated companies. | SEC |
| AC-36 | Only files in `public/` can be fetched. Every traversal attempt gets a 4xx reply. | SEC |
| AC-37 | Malformed and oversized requests get a 4xx reply with no stack trace, file path or version, and the server keeps running. | SEC |
| AC-38 | Every response, errors included, carries a strict Content-Security-Policy (no `unsafe-inline` or `unsafe-eval`, framing blocked), `X-Content-Type-Options: nosniff`, and a Referrer-Policy that keeps queries off other sites. The pages raise no policy errors. | SEC |
| AC-39 | A request flood gets 429 with `Retry-After`. Normal typing never does. Memory use settles after the flood. | SEC |

### Responsive
| ID | Criterion | Seat |
|---|---|---|
| AC-40 | At the six widths, on the four pages, in every state, there is no sideways scrolling, clipped text or overlap. This includes a 160-character company name. | UI |
| AC-41 | A phone on its side (844x390), 200% zoom at 1440 px, and a 320 px wide view are all fully usable, and the whole footer can be reached. | UI |
| AC-42 | On touch screens the main controls (button, list box, Check, search box, search button, menu, suggestions) are at least 44 px high, and all others at least 24x24 px. | UI |

### Accessibility (WCAG 2.2 AA)
| ID | Criterion | Seat |
|---|---|---|
| AC-43 | Everything works by keyboard alone, in a sensible order, with a skip link and no traps. | A11Y |
| AC-44 | Focus is always visible, has at least 3:1 contrast, and is never hidden behind a fixed bar or the footer. | A11Y |
| AC-45 | Text is at least 4.5:1 (large text and controls 3:1). This includes the quiet demo steps, faded links, placeholder text, and text over frosted glass. Status is never shown by colour alone. | A11Y |
| AC-46 | With reduced motion on, nothing moves, all content is visible, and the demo shows every step as still text. | A11Y |
| AC-47 | The demo has a visible pause control that works by keyboard and touch, stops all of its motion, and stays paused until the visitor restarts it. | A11Y |
| AC-48 | On `/company`, a screen reader gets a labelled search box, a correct combobox, one announcement per result or error, clear headings and page titles. On every page, the demo causes no repeated chatter. | A11Y |

### Build and speed
| ID | Criterion | Seat |
|---|---|---|
| AC-49 | With no packages installed and no `register.db`, `node server.js` starts on Node 22.13 or later, obeys PORT, and all tests pass. | FUNC |
| AC-50 | On a throttled profile (1.6 Mbps, 150 ms delay, 4x slower processor), the landing page transfers at most 500 KB, its main content paints within 2.5 s, and layout shift is at most 0.1. | UI |

## 5. Risks

| ID | Risk | Level | What is being done |
|---|---|---|---|
| K1 | **Preview data set (`/company`).** Most real companies are not in it, so an honest search usually ends in "not found". A visitor could decide that a genuine company is fake. | High | AC-19, AC-27, AC-30. The notice sits inside the reply, not only in the footer. The search page should offer sample companies to try. The MCA link is part of every "not found" reply. |
| K2 | **Out-of-date records.** Status, name or CIN may have changed since the preview data was collected. | High | AC-20: every card has a data date. Records without a source or date must be removed before QA. |
| K3 | **Wrong company shown.** Two of the nine rival tools given this test (LegalJini, The Company Check) showed an old suggestion after a fast Enter. | High | AC-12 to AC-15 and AC-24. FUNC repeats the exact sequence 20 times, also with slow responses. |
| K4 | **Sensitive numbers leak** through suggestions that fire while someone is typing, through a spaced number, or through the page address. | High | AC-31 and AC-33, ruling R3. SEC types them one character at a time and records all traffic. |
| K5 | **Queries in web addresses.** The API uses `GET ?q=`. Our server does not log, but a hosting provider or proxy usually logs full addresses. | Medium | Safe on one machine. Before deployment, move the query out of the address or switch off address logging. The site must not make a wider promise than that. |
| K6 | **"Not found" after a full import.** The open data reportedly leaves out Chhattisgarh companies registered after 31 March 2021, and it lags the live register. | Medium | "Not in our data" wording must stay after the import. The wording must not depend on preview mode. |
| K7 | **Old names and typing mistakes.** Our research found no former names in the open data, so "Zomato Limited" may not lead to Eternal. | Medium | AC-30: advertise only what works. The reply suggests trying the current name. |
| K8 | **Industry code misread.** The code belongs to whichever edition of the industry list applied at registration, so decoding it can give a wrong or embarrassing answer. | Medium | Show the digits and say what the part is. Do not name an industry unless the source record does. |
| K9 | **Design patterns against accessibility.** Quiet demo steps, faded links, frosted glass, and a footer under the page can all fail contrast or hide content. | Medium | AC-41, AC-44 to AC-46. Palette warnings are in the A11Y charter. |
| K10 | **Built-in SQLite is still marked experimental** in Node 22. | Low | Needs Node 22.13 or later; this machine has 22.18.0. Pin the Node version at deployment. |
| K11 | **Bad rows in an imported file**: markup in names, or a half-finished database. | Medium | AC-34 covers markup in records. The import should build a temporary file and swap it in only when complete. |
| K13 | **A genuine number called "Not valid".** We have no official MCA list of state and type codes, and new registrar codes were reported for 2026. An unknown code now fails the number. | High | The message must say that we do not recognise the code, and point to MCA to confirm. It had happened: `PLN` (Nidhi companies) was missing until 1 January 2027, and government data holds over a thousand such numbers. Codes live in one place, so they are easy to add. The client should be told that the list is unofficial. |
| K14 | **"Valid" read as "genuine".** A made-up number in the right shape passes, because a CIN has no known check digit. | High | AC-59. The wording sits with the results, not only in the footer. |
| K15 | **Two answers for one number.** An unknown state code is "Not valid" on `/check` but only a warning on `/company`. | Medium | Accepted under R4. The two messages must not contradict each other in wording. A11Y compares them. |
| K16 | **The client may expect more from an LLPIN.** It carries no state, year or listing, so those answers cannot be given for LLPs. | Medium | AC-58. Tell the client plainly at handover. |
| K17 | **Pasted lists are confidential.** They may show who a firm deals with. A plain form, a restored tab or a link loaded in advance could leak them. | High | AC-67, AC-68, R14. SEC records all traffic, storage and addresses. |
| K18 | **Spreadsheet text that looks like a number.** `Mar-2021` has the exact shape of an LLPIN. | Medium | FUNC case L57. It must not be reported as a valid LLP without a note. |
| K12 | **Moving target.** QA tests while code is still changing, so findings go stale. | Medium | Freeze before each round (W13). Each seat runs its own copy on its own port and records the time. |

## 6. Go or no-go

**Go** needs all of these:
1. No open blocker.
2. No open major that involves security, privacy, honesty, a wrong company, or a wrong answer on `/check`.
3. Any other open major has a written reason and a planned fix, and the client is told about it.
4. Every criterion is answered yes, or is listed as an open issue under point 3. "Not tested" counts as no.
5. Fixes for blockers and majors were retested by the seat that found them.
