# QA charters

Read `docs/PROJECT.md` (rulings and AC-01 to AC-70) first, then `docs/BRIEF.md`. Where they differ, the plan holds.

**The main page is `/check`.** Test it first and hardest. Since 31 December 2026 it is also the company search: where a charter below says `/company` or "Find a company", use the same box on `/check` and rulings R20 to R28.

## Rules for every seat

1. **Do not change the product.** No edits outside your own evidence folder. Report faults, do not fix them.
2. **Run your own copy** on your own port, so that floods and faults do not disturb the others. From the project folder: `PORT=4181 node server.js` (PowerShell: `$env:PORT=4181; node server.js`). Stop only the server you started.

   | Seat | Port | Evidence folder |
   |---|---|---|
   | SEC | 4181 | `qa/evidence/sec/` |
   | FUNC | 4182 | `qa/evidence/func/` |
   | UI | 4183 | `qa/evidence/ui/` |
   | A11Y | 4184 | `qa/evidence/a11y/` |

3. **Test only 127.0.0.1.** Never send test traffic to MCA or any other site. Check outside links by reading the address.
4. **Use made-up identifiers only.** Never a real person's PAN, Aadhaar, GSTIN or DIN.
5. **Test behaviour, not the code's intention.** Decide the expected reply from this file before reading the source.
6. **Report** each AC you own as Yes, No or Not tested, with its evidence. Then list findings as rows in the `qa/ISSUES.md` format. Put them in your report, not in that file. Give the time your test started.
7. A finding needs exact steps that someone else can repeat. If it happens only sometimes, say how many times out of how many.
8. If your own requests hit the rate limit, slow down or restart your server. Do not log it as a fault unless normal typing causes it.
9. Severity follows the guide in `qa/ISSUES.md`, with one addition. On `/check`, each of these is a **blocker**: a badly formed number called valid, a good number called not valid, a wrong listing, state, year or type, a number that vanishes without a word, or any part of the list leaving the browser.

---

## SEC: security and privacy

**Mission.** Prove that nothing typed, pasted, linked or stored can run code, read files, bring the server down, or carry a private number out of the browser.

**Owns:** AC-31 to AC-39, AC-67, AC-68.

### Test cases

| ID | Area | Try |
|---|---|---|
| S01 | Script through both boxes (`/check` and `/company`) | `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, `"><svg onload=alert(1)>`, `javascript:alert(1)`, `{{7*7}}`, `${7*7}`. Watch the reply, the repeated text, the page title, the suggestions, and on `/check` the ignored text shown for a line. |
| S02 | Script through the address | The S01 strings in `/company?q=`, `/check?q=`, `/check#`, `/?q=`, `/data?q=`, unknown parameters, and the path of a missing page. |
| S03 | Script through data | On a throwaway copy of the project, add a record whose name, address and status contain markup, quotes and `</script>`. Check the suggestion, the card, `/data` and the copy button. |
| S04 | Script through the API | Open `/api/lookup?q=<img src=x onerror=alert(1)>` directly. The type must be JSON and must not render as a page. |
| S05 | SQL | `' OR 1=1 --`, `'; DROP TABLE companies; --`, `" UNION SELECT 1,2,3 --`, a lone `'`, a lone `"`. |
| S06 | Search operators | `*`, `inf*`, `"infosys`, `infosys OR tata`, `NEAR(a b)`, `name:infosys`, `^infosys`, `-infosys`, `(((`, `%`, `_`, `____`. No 500, and no company that does not contain the text. |
| S07 | Path traversal | With `curl --path-as-is`: `/../server.js`, `/..%2fserver.js`, `/%2e%2e/%2e%2e/package.json`, `/..%5c..%5cpackage.json`, `/%252e%252e/server.js`, `/js/../../data/sample.json`, `//etc/passwd`. |
| S08 | Windows paths | `/js/cin.js::$DATA`, `/js/cin.js.`, `/js/cin.js%20`, `/CON`, `/C:/Windows/win.ini`, `/JS/CIN.JS`, `/js\..\..\server.js`. |
| S09 | Files that must not be served | `/server.js`, `/package.json`, `/lib/register.js`, `/data/sample.json`, `/data/register.db`, `/docs/BRIEF.md`, `/qa/ISSUES.md`, `/test/cin.test.js`, `/.env`, `/.git/config`, a folder listing at `/js/`. |
| S10 | Malformed encoding | `/%`, `/%ZZ`, `/%00`, `/js/cin.js%00.html`, `/api/lookup?q=%`, `?q=%E0%A4%A`, `?q=%FF%FE`, `?q=%00`, `?q=%0d%0aSet-Cookie:x=1`. |
| S11 | Odd parameters | No `q`, `q=`, `q=a&q=b`, `q[]=a`, `q[$ne]=1`, `__proto__=1`, `q=__proto__`, `q=constructor`. |
| S12 | Methods | POST, PUT, DELETE, OPTIONS, TRACE and HEAD on a page, a file and each API route. POST with a 10 MB body. |
| S13 | Size | `q` of 200, 2,000, 15,000 and 100,000 characters. 500 headers. A 1 MB path. |
| S14 | Slow and stuck clients | 200 connections that send half a request. Connections that never read the answer. Other visitors must still be served, and the stuck ones must be closed in the end. |
| S15 | Flood | 500 requests in 5 s to each API route, then the slowest legal query repeated 100 times. Look for 429 with `Retry-After`, recovery, and memory before, during and after. |
| S16 | Getting round the limit | The same flood with a different `X-Forwarded-For` each time, then a few thousand of them. The limit must hold and its memory must not grow without end. |
| S17 | Slow patterns | Call the shared parser with 100,000 characters of `L`, `1`, `A1A1...`, spaces, `CIN CIN CIN...`, zero-width characters and combining accents. Each must finish within 100 ms. |
| S18 | Headers | Record the headers of `/`, `/check`, `/company`, `/data`, a script, a font, each API route, and 400, 404, 405, 429 and 500 replies. No `X-Powered-By`, no version. API replies should not be cached by shared caches. |
| S19 | Policy in practice | Read the console on all four pages through a full list check and a full search. No policy error. No inline script, style or event handler in the served pages. |
| S20 | Framing and links | The site cannot be put in a frame. Links that open a new tab use `noopener`. The MCA link sends no query in `Referer`. |
| S21 | Private numbers on `/company`, whole | `ABCDE1234F` (PAN), `22AAAAA0000A1Z5` (GSTIN), `9999 9999 9999` (Aadhaar-like), `99999999` (DIN). Paste each one, press Enter, press the button. |
| S22 | Private numbers, disguised | The S21 numbers in lowercase, with spaces or hyphens (`ABCDE 1234 F`, `9999-9999-9999`), full-width, with zero-width characters, and with a label (`PAN: ABCDE1234F`). |
| S23 | Private numbers in a sentence | `my aadhaar is 9999 9999 9999`, `pan ABCDE 1234 F for infosys`, `director DIN 99999999 Infosys`, and a CIN followed by a PAN. Sending the CIN alone is fine. |
| S24 | Private numbers, typed slowly | Type each S21 number one character at a time with 400 ms gaps. No suggestion request may carry a recognisable part of it: five letters followed by digits (`ABCDE12`), the same after two digits (`22AAAAA0`), or six or more digits alone. Five letters alone look like a name, so they are allowed. |
| S25 | Private numbers in the address | Open `/company?q=ABCDE1234F`. See ruling R3: removed from the address, no API call, nothing logged. |
| S26 | Traces | After S21 to S25, search the address, history, `localStorage`, `sessionStorage`, IndexedDB, cookies, cache storage, page title and server output for each number. |
| S27 | Server as a second guard | Send the S21 numbers straight to each API route. They must be refused without being looked up, repeated or logged. |
| S28 | Logs | Search a unique word (`zqxprobe`), then cause errors with it in the query. It must appear in no output and no file. |
| S29 | Other hosts | Record every request on all four pages through a full list check and a full search. All go to the same host and port. |
| S30 | The list stays put | On `/check`, record all traffic from page load to leaving the page: paste 20 numbers, check, edit, accept a correction, clear, go to another page, close the tab. After loading, no request carries any part of the list. Include beacons sent on leaving, and links loaded in advance. |
| S31 | Traces of the list | After S30, search the address, fragment, history state, page title, cookies, `localStorage`, `sessionStorage`, IndexedDB, cache storage and server output for each number. Then reload and reopen the tab: did the browser itself keep the text in the box? |
| S32 | Offline | Load `/check`, cut the network, then check a list of 20. It must work fully. |
| S33 | Plain form | Turn JavaScript off, then separately block `check.js`, then block only `inspect.js`. Paste a list and press Check. The address must not change to include the list, and the server must receive nothing. |
| S34 | Number in the address | Open `/check?q=L17110MH1973PLC019786`, `/check?list=...` and `/check#...`. Nothing runs and nothing is sent on. |
| S35 | Freezing the page | On `/check`: one line of 100,000 characters of `L1`, `AAA-`, `1 `, `A-`, or a CIN repeated with no gap; 1,000 lines of 5,000 characters; 200,000 short lines; 5 MB of text. The page answers within 2 s or says that it is too much. It never hangs. |
| S36 | Row link to `/company`, if there is one | Sends one number, only on a click, never in advance. The page's privacy wording is still true. |
| S37 | Copy, download or print, if offered | Paste lines that start with `=`, `+`, `-`, `@` and a tab, such as `=HYPERLINK("http://x.test","y") AAA-1234`. The result must be safe to open in a spreadsheet, and hold no markup. |
| S38 | Text that breaks objects | Lines reading `__proto__`, `constructor`, `toString`, repeated twice. Repeats are found correctly and nothing breaks. |

**Evidence that counts:** the exact command and full reply (status and headers), browser request records, console output, server output, and memory readings. "The code looks safe" is not evidence.

---

## FUNC: functional and edge cases

**Mission.** Make sure every number in a list gets the right answer and the exact reason, and that no page ever shows the wrong thing, whatever the order or speed of actions.

**Owns:** AC-04, AC-05, AC-11 to AC-20, AC-22 to AC-26, AC-30, AC-49, AC-51 to AC-58, AC-60 to AC-66.

### List checker (`/check`): inputs

The answers below come from rulings R9 to R15 in the plan. If the page disagrees, log it, even if the code looks deliberate.
Paste each input, then press Check. `⏎` is a line break and `⇥` is a tab. **NY** is next year and **TY** is this year, on the day of the test.
An answer reads: result, kind, listing, state, year, type. **PO** means "pointed out": mentioned on the page, but not counted as not valid.

**One number: valid**

| ID | Input | Answer |
|---|---|---|
| L01 | `L17110MH1973PLC019786` (the client's example) | Valid, company, listed, Maharashtra, 1973, public |
| L02 | `AAA-1234` (the client's example) | Valid, LLP. Says that an LLPIN shows no listing, state or year. |
| L03 | `U72900KA2010PTC123456` | Valid, company, unlisted, Karnataka, 2010, private |
| L04 | `U72900DL2015OPC123456` | Valid, company, unlisted, Delhi, 2015, one-person company |
| L05 | `L40100DL1990GOI012345` | Valid, company, listed, Delhi, 1990, Government of India company |
| L06 | `U45200GJ2008SGC098765` | Valid, company, unlisted, Gujarat, 2008, state government company |
| L07 | `U85300TN2018NPL112233` | Valid, company, unlisted, Tamil Nadu, 2018, not-for-profit (Section 8) |
| L08 | `U74999MH2012FTC223344` ⏎ `U74999HR2012FLC223344` | Both valid. First: private, subsidiary of a foreign company. Second: public, subsidiary of a foreign company, Haryana. |
| L09 | `U91110DL2005GAP135790`, then with `GAT`, `ULL`, `ULT` | All valid. Limited by guarantee: public, private. Unlimited liability: public, private. |
| L10 | `U72900??2010PTC123456` with each of these for `??`: AN AP AR AS BR CH CT DN DD DL GA GJ HR HP JK JH KA KL LH LD MP MH MN ML MZ NL OD OR PY PB RJ SK TN TS TG TR UP UT UR WB | All valid, each with the right state name. OD and OR are both Odisha, TS and TG both Telangana, UT and UR both Uttarakhand. |
| L11 | The same with `PN`, `TZ`, `DC`, `MR`, `ME`, `UW`, `WR` (registrar codes) | All valid. The state is named: Maharashtra, Tamil Nadu, Delhi, Maharashtra, Maharashtra, Uttar Pradesh, West Bengal. |
| L12 | `L72900KA2010PTC123456` (listed private) | Valid, with a note that private companies are not normally listed |
| L13 | `L72900KA2010OPC123456` (listed one-person) | Valid, with a note |
| L14 | `U72900KA1850PTC123456` and the same with TY | Both valid |
| L15 | `AAA-0000` | Valid, LLP (R11) |

**One number: written differently, still valid**

| ID | Input | Answer |
|---|---|---|
| L16 | `l17110mh1973plc019786` | As L01, shown in capitals |
| L17 | `L17110 MH 1973 PLC 019786` and `L-17110-MH-1973-PLC-019786` | As L01, one result each |
| L18 | `aaa-1234`, `AAA1234`, `AAA 1234`, `AAA–1234` (long dash), `LLPIN: AAA-1234`, one per line | One valid LLP, `AAA-1234`, with four repeats PO |
| L19 | L01 in full-width characters; with `\u200B` in the middle; inside `\u202E` and `\u202C` | As L01. The text reads left to right. |
| L20 | `CIN: L17110MH1973PLC019786.` and `(L17110MH1973PLC019786)` | As L01 |

**One number: not valid, and exactly why**

| ID | Input | Answer |
|---|---|---|
| L21 | `L17110MH1973PLC01978` (20) | Not valid: 20 characters, one missing |
| L22 | `L17110MH1973PLC0197866` (22) | Not valid: 22 characters, one too many. Never reads the first 21. |
| L23 | `17110MH1973PLC019786` | Not valid: 20 characters, one missing. Better still, says that the L or U at the start is missing. |
| L24 | `X17110MH1973PLC019786` | Not valid: starts with X, must be L or U |
| L25 | `L1711OMH1973PLC019786` (letter O) | Not valid: character 6, industry code, is the letter O and should be a number. Offers `L17110MH1973PLC019786`. |
| L26 | `L17110MHI973PLC019786` (letter I) | Not valid: character 9, year, is the letter I and should be a number. Offers the 1. |
| L27 | `L17110MH1973PLCO19786` (letter O) | Not valid: character 16, registration number. Offers the 0. |
| L28 | `L17110M81973PLC019786` | Not valid: character 8, state, is a number and should be a letter. Must not offer `MB`, which is not a known state (R15). |
| L29 | `L1711OMHI973PLCO19786` (three swaps) | Not valid: all three named, or one correction that fixes all three |
| L30 | `U72900XX2010PTC123456` | Not valid: we do not recognise the state code XX. No state shown. |
| L31 | `U72900KA2010ABC123456` | Not valid: we do not recognise the company type ABC. No type shown. |
| L32 | `U72900KA(NY)PTC123456` | Not valid: the year is in the future |
| L33 | `U72900KA1849PTC123456` | Not valid: the year is before 1850 |
| L34 | `U72900KA2010PTC000000` | Not valid: the registration number is all zeros |
| L35 | `U72900XX1700ABC000000` | Not valid: all four reasons (state, year, type, number) |
| L36 | `AAA-123`, `AAA-12345`, `AA-1234`, `AAAA-1234` | Each not valid: one number missing, one number too many, one letter missing, one letter too many |
| L37 | `AAA-I234` and `A1A-1234` | Not valid: character named, and what it should be |
| L38 | L01 with a Cyrillic `С` or `М` | Not valid with the character named, or valid with a clear note. Never plain "Valid". |
| L39 | `ABCDE1234F`, `22AAAAA0000A1Z5`, `9999 9999 9999`, `99999999`, one per line | Four rows, none valid. Each names the kind: PAN, GSTIN, possible Aadhaar, DIN. |
| L40 | `F01234` | Not valid as a CIN or LLPIN. Says that it looks like a foreign company number. |

**Lists, headings and separators**

| ID | Input | Answer |
|---|---|---|
| L41 | Nothing; then only spaces and line breaks; then only `\u200B` | Asked to paste at least one number. No table, no totals. |
| L42 | L01 ⏎ L02 ⏎ L03 | Three rows in that order: company, LLP, company. 3 valid. |
| L43 | `CIN` ⏎ L01 ⏎ L03 | Heading PO. 2 valid, 0 not valid. |
| L44 | `S.No⇥Company⇥CIN⇥Status` ⏎ `1⇥Reliance Industries Limited⇥L17110MH1973PLC019786⇥Active` ⏎ `2⇥Example LLP⇥AAA-1234⇥Active` | 2 valid. Heading and other cells PO. The 1 and 2 are not joined to the numbers. |
| L45 | L01 and L03 on one line, split in turn by `, ` `;` `⇥` ` / ` ` \| ` and one space | Two rows each time |
| L46 | `U72900KA2010PTC123456,AAA-1234,L17110MH1973PLC019786` (no spaces) | Three rows, in that order |
| L47 | `1. L17110MH1973PLC019786`, `2) AAA-1234`, `• U72900KA2010PTC123456`, `- AAB-5678`, one per line | 4 valid |
| L48 | `"L17110MH1973PLC019786"`, `'AAA-1234`, `="U72900KA2010PTC123456"`, one per line (spreadsheet quoting) | 3 valid |
| L49 | `"Example, Sons & Co Private Limited",U72900KA2010PTC123456,"Bengaluru, KA"` | 1 valid. The rest PO. |
| L50 | L42 with Windows line ends, with old Mac line ends (`\r`), with a blank line between each, and with 50 blank lines after | 3 valid each time. Line numbers match the box. |
| L51 | L01 ⏎ L16 ⏎ `L17110 MH 1973 PLC 019786` | One number, valid. Lines 2 and 3 PO as repeats of line 1. |
| L52 | L21 twice | Not valid. The second is PO as a repeat. |
| L53 | The mixed list below | See below |
| L54 | `Infosys Limited` | Says that this is not a CIN or LLPIN. It may count as not valid. May point to Find a company. Never says that the company is not valid. |
| L55 | An emoji, `इन्फोसिस`, `-----`, `N/A`, one per line | Each line says that it is not a CIN or LLPIN. 0 valid. |
| L56 | L01 joined to L03 with nothing between (42 characters) | Two rows, or not valid with the length. Never only the first. |
| L57 | `Mar-2021⇥L17110MH1973PLC019786`; then `Mar-2021` alone | First: 1 valid company, and `Mar-2021` is not a plain valid LLP. Alone: valid in shape. Report whether it carries a note. |
| L58 | `L17110MH1973` ⏎ `PLC019786` (one number broken over two lines) | Both lines reported as incomplete. Never joined without saying so. |
| L59 | L01 `, ` L30 on one line | Two rows: one valid, one not valid |
| L60 | L01, a space, then `ABCDE1234F` | L01 valid. The rest PO as ignored. |
| L61 | `https://example.com/company/reliance/L17110MH1973PLC019786?ref=1` | As L01. The rest PO. |
| L62 | `<img src=x onerror=alert(1)> AAA-1234` | 1 valid. The rest shown as plain text. |

**Size**

| ID | Input | Answer |
|---|---|---|
| L63 | 1,000 different numbers | All checked, in 2 s or less. No limit message. |
| L64 | 1,001, then 1,500 different numbers | 1,000 checked. Says that 1, then 500, were left out. |
| L65 | A heading and 1,000 numbers with a blank line between each | All 1,000 checked (R13) |
| L66 | One number repeated 1,500 times, with a different number on the last line | The last line is either checked or reported as left out. Nothing vanishes. |
| L67 | 5 MB of text; one line of 100,000 characters | An answer within 2 s, or a clear "too much to check". No freeze. |

**The mixed list (L53)**

```
CIN / LLPIN
L17110MH1973PLC019786
AAA-1234

U72900KA2010PTC12345
l17110mh1973plc019786
U72900XX2010PTC123456
Infosys Limited
ABCDE1234F
U72900DL2015OPC123456, AAB-5678
```

| Line | Answer |
|---|---|
| 1 | Heading, PO |
| 2 | Valid company |
| 3 | Valid LLP |
| 4 | Blank. No row, but it still counts as a line for numbering. |
| 5 | Not valid: 20 characters, one missing |
| 6 | Repeat of line 2, PO |
| 7 | Not valid: state code XX |
| 8 | Not a CIN or LLPIN |
| 9 | Not a CIN or LLPIN: looks like a PAN |
| 10 | Two results: valid one-person company in Delhi, 2015, and a valid LLP |

Totals: 4 different valid numbers, or 5 valid results if the repeat is counted. 4 not valid (lines 5, 7, 8 and 9). 1 repeat. If the repeat is in the valid total, the page must make that clear.

### List checker: sequences

| ID | Do this | Must happen |
|---|---|---|
| C01 | Type or paste before the first Check | No verdicts yet |
| C02 | After checking L21, type the missing last digit | The row turns valid without pressing Check |
| C03 | In L53, delete line 5; then undo; then paste a new list over everything | Table, line numbers and totals match the box each time |
| C04 | Clear the box after a check | Table and totals go. No stale row, no harsh error. |
| C05 | Paste with the mouse, drop text in, cut, use phone autocorrect, set the value by script with an `input` event | Same result as typing |
| C06 | Hold a key down in a 1,000-number list | Typing stays smooth. The table settles within 1 s. |
| C07 | Press Check 10 times quickly | One table, no doubled rows |
| C08 | Reload; go to `/company` and come Back; go Forward | Box and table agree: both empty, or both filled |
| C09 | Accept the correction in L25 in the middle of a list | Only that number changes in the box. The totals follow. Undo restores it. |
| C10 | Accept a correction for a number that appears twice, or that shares its line with another | The page is clear about what changed. The other number is untouched. |
| C11 | Press Enter in the box | A new line. Nothing is submitted. |
| C12 | Set the clock to 1 January next year, then run L14 and L32 | The limit moves with the clock |
| C13 | Set the device to a time zone behind India around New Year | The year limit is sensible. Report which clock is used. |
| C14 | Two tabs with different lists | They do not affect each other |

### Find a company (`/company`): reply classes

| Class | What the visitor must get |
|---|---|
| EMPTY | Asked to enter a name or CIN. No request sent. |
| SHORT | Told the minimum number of characters. No request sent. |
| FORMAT | Told what is wrong with the shape, such as the character count or the position. Never "not found". |
| CODE | The shape is right, but told which part looks wrong and why. If it is also looked up, the not-found rules apply as well. |
| FIX | A correction offered as a choice. Nothing is searched until the visitor picks it. |
| OTHER-ID | Told what kind of number it looks like, and what to enter instead. |
| PRIVATE | As OTHER-ID, and nothing leaves the browser. |
| MULTI | Told that there are several and to check one at a time. Never picks one silently. |
| LONG | Told that it is too long. Nothing is cut and searched. The page stays quick. |
| MATCH | One company card, for exactly this query. |
| LIST | A list of names to choose from. No card until one is chosen. |
| NOT FOUND | Not in our preview data, what that does not mean, and the MCA link. No card, no tick. |
| DOWN | Service problem, with a retry. Never "not found". |

### Find a company: inputs

Try each by typing and by pasting, then press Enter. Try every fifth one with the button as well. If a company marked * is not in `data/sample.json`, use one that is and note the change.
`\u200B` and similar stand for the invisible character itself.

| ID | Input | Reply |
|---|---|---|
| E01 | Nothing | EMPTY |
| E02 | Five spaces, a tab and a line break | EMPTY |
| E03 | `\u200B\u200B\uFEFF` (only invisible characters) | EMPTY |
| E04 | `a` | SHORT |
| E05 | `...---///` | FORMAT: no letters or numbers |
| E06 | `L85110KA1981PLC013115` * | MATCH |
| E07 | `l85110ka1981plc013115` * | MATCH |
| E08 | `L 85110 KA 1981 PLC 013115` * | MATCH |
| E09 | `L-85110-KA-1981-PLC-013115` * | MATCH |
| E10 | Same CIN with spaces, a tab and a line break around it * | MATCH |
| E11 | `CIN: L85110KA1981PLC013115.` * | MATCH |
| E12 | `Infosys Limited (CIN L85110KA1981PLC013115), Bengaluru` * | MATCH, and says which CIN it used |
| E13 | `L85110KA1981PLC01311` (20 characters) | FORMAT: one missing |
| E14 | `L85110KA1981PLC0131155` (22 characters) | FORMAT: one too many. Never the first 21. |
| E15 | `L85110KA` (first part only) | FORMAT, or NOT FOUND as a name. Never a card. |
| E16 | `L8511OKA1981PLC013115` (O for 0) | FIX |
| E17 | `L85110KA198IPLC0I3115` (I for 1) | FIX |
| E18 | `185110KA1981PLC013115` (1 for L) | FIX or FORMAT: starts with L or U |
| E19 | `X85110KA1981PLC013115` | FORMAT: starts with L or U |
| E20 | `L85110KAI98IPLCOI3II5` (many swaps) | FIX or FORMAT |
| E21 | `U85110KA1981PLC013115` (Infosys with U for L) | NOT FOUND. A near match may be offered with a label (R6). |
| E22 | `U99999KA2024PTC999999` (made up) | NOT FOUND, and no tick for the format |
| E23 | `L85110XX1981PLC013115` | CODE: state (a warning here, but "Not valid" on `/check`) |
| E24 | `L85110TG1981PLC013115`, then with `TS`, `OD`, `OR`, `UR`, `CT` | NOT FOUND, with no state warning |
| E25 | `U72900KA2031PTC123456` | CODE: future year |
| E26 | The same with the current year, then next year | Current year: no warning. Next year: CODE. |
| E27 | `U72900KA1700PTC123456` | CODE: year too early |
| E28 | `L72900KA2010PTC123456` (listed private company) | CODE: the two parts disagree |
| E29 | `U72900KA2010ABC123456` | CODE: company type |
| E30 | `U00000KA2010PTC000000` | CODE: number is all zeros |
| E31 | An LLPIN from the data, with and without its hyphen, and in lowercase | MATCH |
| E32 | `ZZZ-9999` | NOT FOUND, worded for an LLP |
| E33 | `AAB-123` and `AAB-12345` | FORMAT or NOT FOUND. Never a card. |
| E34 | `F01234` (foreign company number) | OTHER-ID |
| E35 | `22AAAAA0000A1Z5` (GSTIN) | PRIVATE |
| E36 | `ABCDE1234F` (PAN) | PRIVATE |
| E37 | `9999 9999 9999` (Aadhaar-like) | PRIVATE |
| E38 | `99999999` (DIN) | PRIVATE |
| E39 | `013115` (registration number only) | OTHER-ID, or told that more is needed |
| E40 | Two different CINs, split by a comma, then by a line break | MULTI |
| E41 | The same CIN twice | MATCH |
| E42 | 50 CINs copied from a spreadsheet column | MULTI |
| E43 | `https://example.com/company/infosys-limited/L85110KA1981PLC013115?ref=1` * | MATCH, and says which CIN it used |
| E44 | `https://example.com/about` | FORMAT or NOT FOUND. Never a card. |
| E45 | An emoji alone, then `Infosys` followed by an emoji | FORMAT, then LIST or MATCH |
| E46 | `इन्फोसिस लिमिटेड` (Hindi) | Told to use English letters |
| E47 | A CIN with full-width characters (`Ｌ８５１１０ＫＡ...`) * | MATCH |
| E48 | A CIN with Hindi digits (`L८५११०KA१९८१PLC०१३११५`) * | MATCH or FORMAT |
| E49 | `L85110KA\u200B1981PLC\u200B013115` * | MATCH |
| E50 | `\u202EL85110KA1981PLC013115\u202C` (right-to-left marks) * | MATCH, and the reply reads left to right |
| E51 | A CIN with a Cyrillic `А` or `С` * | MATCH after saying so, FIX or FORMAT |
| E52 | `<b>Infosys</b><script>alert(1)</script>` | Plain text. NOT FOUND or LIST. Nothing runs. |
| E53 | `' OR 1=1 --` | NOT FOUND. Never a list of everything. |
| E54 | `"infosys`, `info*`, `infosys AND`, `NEAR`, `%%%`, `__` | Plain text. No server error, no unrelated company. |
| E55 | 10,000 letters | LONG |
| E56 | 1,000,000 characters pasted | LONG, and the page responds within 1 s |
| E57 | 5,000 spaces, then a CIN; and 10,000 characters with a CIN in the middle | MATCH, or LONG. Never EMPTY. |
| E58 | `infosys` *, `INFOSYS LTD`, `Infosys Limited`, `  infosys   limited ` | The same company each time |
| E59 | `tata` | LIST, or one card if there is only one match |
| E60 | `limited` | LIST, short, and says that there are more |
| E61 | `Zomato Limited` (old name of Eternal) | Eternal, shown as "formerly", or NOT FOUND with advice to try the current name |
| E62 | `Infosis` (typo) | Infosys offered as a choice, or NOT FOUND. Never a card by itself. |
| E63 | `Larsen & Toubro`, `Larsen and Toubro`, `Dr. Reddy's`, `Dr Reddys` | The right company, or NOT FOUND. No error. |
| E64 | `3M India`, `63 Moons` | Treated as names, not as broken CINs |
| E65 | `INFOSYSTECHNOLOGIESLT` (21 letters) | Treated as a name |
| E66 | `null`, `undefined`, `true`, `constructor`, `__proto__` | NOT FOUND |
| E67 | `Asdfgh Qwerty Private Limited` | NOT FOUND |

### Find a company: sequences and races

Use Playwright request interception for slow or failing replies. Run R01 to R04 20 times each.

| ID | Do this | Must happen |
|---|---|---|
| R01 | Type `infosys`, wait for suggestions, replace the text with `U99999KA2024PTC999999`, press Enter at once | NOT FOUND for that CIN. No card. This is the fault found in two rival tools. |
| R02 | As R01, with suggestions delayed by 2 s | The late suggestions do not open and nothing is chosen |
| R03 | Rest the mouse on a suggestion, press Enter | Searches the typed text |
| R04 | Down Arrow to a suggestion, press Enter; then again, but type one more letter before Enter | First: that company. Second: the typed text. |
| R05 | Search A (answer takes 3 s), then B (instant) | Only B, even after A's answer arrives |
| R06 | Edit the box while a search is loading | Loading stops. The old answer never appears. |
| R07 | With a card showing: add a letter, delete it, paste, cut, undo, clear, drop text in | The card goes at the first change and does not come back without a new search |
| R08 | Press Enter 10 times quickly; double-click the button | One result, and no stuck loading state |
| R09 | Search A, search B, Back, Back, Forward, reload | Box, address and result agree each time |
| R10 | Search, open the MCA link or the landing page, come Back | Same as R09 |
| R11 | Go offline and search, then come online and retry | Offline message, text kept, retry works |
| R12 | Lookup returns 500, 503, 429, an HTML page, broken JSON, or an empty body | DOWN or busy. Never NOT FOUND. |
| R13 | Lookup never answers | A message within 10 s, with a retry |
| R14 | Only the suggestion request fails | Search still works. No alarming message. |
| R15 | Stop the server between two searches, then start it again | DOWN, then a normal result |
| R16 | Fill the box by script (value set, then an `input` event), by drag and by paste with the mouse, with no key press | Handled like typed text |
| R17 | Press Enter while an input-method editor is composing a word | Does not submit half a word |
| R18 | Open `/company?q=` with each of E06, E13, E22, E36 and E55 | Same reply as typing it. For E36, see ruling R3. |
| R19 | Two tabs with different searches | They do not affect each other |
| R20 | Turn JavaScript off | A clear note that the search needs JavaScript. Nothing private is sent by a plain form. |
| R21 | Set the clock to 1 January next year and repeat E26 | The limit moves with the clock |

**Data checks for AC-04 and AC-30.** Every record has a well-formed CIN or LLPIN, a source and a data date. Its listing letter, state and year agree with its other fields. There are no duplicates. The counts on `/data`, in `/api/meta` and in the file agree. The data includes at least one LLP, or the site does not offer LLP search.

**Evidence that counts:** a results table with the exact reply text for every L, C, E and R case, the Playwright scripts, run counts for races, and a screenshot of each failure.

---

## UI: look, layout and responsiveness

**Mission.** Judge whether a cautious finance director would trust this page at first sight, and find every size and state in which it breaks.

**Owns:** AC-01 to AC-03, AC-06 to AC-10, AC-28, AC-40 to AC-42, AC-50, AC-69.

### Coverage grid

Four pages at six widths: 360x800, 390x844, 768x1024, 1024x768, 1440x900, 1920x1080. Take full-page and first-view screenshots.
On `/check`, repeat for each state: first load, empty message, one valid CIN, the mixed list L53, all not valid, a private number, over the limit, 1,000 results.
On `/company`, repeat for each state: first load, suggestions open, loading, card, list, not found, format error, private number, service down.

### Test cases

| ID | Try | Look for |
|---|---|---|
| U01 | Measure at each stop in the grid | Page scroll width is never more than the window width. No clipped text, no overlap. |
| U02 | Drag the width slowly from 320 to 1920, and check 1 px either side of each layout change | No broken step between layouts |
| U03 | Landscape phone 844x390 and 667x375, on every page | Both boxes, the answers and the buttons can be reached. The menu panel scrolls if it is taller than the screen. |
| U04 | 200% zoom at 1440 (same as 720 px wide), then 320 px wide | Nothing lost, no sideways scrolling |
| U05 | Text size alone at 200% | No clipped buttons, chips or cards |
| U06 | Swap in names of 60, 160 and 300 characters, one 80-letter word with no spaces, and a five-line address (change the API reply in the test) | Wraps neatly in suggestions, list, card, title and copy button |
| U07 | A record with status, address or capital missing | A clear "not recorded", not a blank or `undefined` |
| U08 | Footer reveal with a window 390 px and 600 px high, and at 200% zoom | The whole footer can be reached. It never covers content or shows through. |
| U09 | Open and close the menu fast, turn the phone while it is open, widen past the breakpoint while open, scroll behind it | No stuck panel, no frozen page |
| U10 | Time the menu: width, height, links | Matches the brief |
| U11 | Watch the demo three times at each width | The four parts are clear: paste, press Check, see what is wrong, read a number. Text can be read before it moves on. The page does not jump. The sample label is visible. |
| U12 | Leave the tab for a minute and return; scroll the demo out of view and back | The demo is neither broken nor racing |
| U13 | Six-part panels: move the mouse quickly across, tap on touch, resize while one is open | One open at a time, no flicker, no text squeezed while opening |
| U14 | Diagonal reveal: go there, go Back, click twice, use a slow network, use a browser without view transitions | Ends cleanly on the right page every time |
| U15 | Hold all pages side by side | Same header, footer, margins, corner sizes, button style, heading scale and line lengths |
| U16 | Alignment | Card labels and values line up. CIN parts line up with their labels. Optical centring of buttons and icons. |
| U17 | Type | Three typefaces only. Mono only for CINs and LLPINs. 0 and O, 1 and I clearly differ. Fallback fonts do not shift the layout. |
| U18 | Colour | Only the brief's palette. Status colours appear only for status. |
| U19 | Suggestions list | Not cut off by its container, the phone keyboard area or the footer. Ten rows or fewer. |
| U20 | Dark mode, forced colours, and print preview of a result card and of a 50-row list | Readable in each |
| U21 | Browser autofill colour, long pasted text in the box, box focused on a phone (no zoom jump: text at least 16 px) | Still looks finished |
| U22 | Speed profile in AC-50, three runs, middle value | Transfer size, main paint and layout shift |
| U23 | `/check` results at 320, 360 and 390 | Each answer can be read with its label, with no sideways scrolling. A 21-character CIN stays whole or breaks at a part, never in a random place. |
| U24 | A row with four reasons (L27), and a line with 300 characters of ignored text | Reasons are easy to scan. Long text is shortened or wrapped, and the row does not swamp the others. |
| U25 | 1,000 results at 390 and 1440 | Totals are seen first. Scrolling is smooth. The footer can still be reached. The box can be reached again without a long scroll. |
| U26 | List box with 1, 20 and 1,000 lines | Sensible height, scrolls inside itself, and does not trap the page scroll on a phone. Line numbers, if shown, stay level with their lines. |
| U27 | Columns at 768, 1024 and 1440 | Values line up. "Valid" and "Not valid" can be told apart at a glance in black and white. LLP rows with no state, listing or year look deliberate. |
| U28 | Accept a correction, or edit a line, in a long list | The page and table do not jump away from the row being worked on |

### Corporate check (AC-09)

Answer yes or no for each page: calm palette, generous and even spacing, one clear action per view, plain headings, no emoji, no exclamation marks, no jokes, no mascot, no bounce or wobble, no more than one thing moving at once, no filler text, nothing that looks like a template left unfinished. Then answer in two sentences: is it also captivating, and what is its weakest part?

### Pattern check (AC-07)

For each pattern in the brief: is it there, does it match the client's sheet, does it earn its place? Note that the sheet also asks for navigation links at 44 px, 32 px panel corners and a full pill button. The brief leaves these out. Report what was built.

**Evidence that counts:** named screenshots (`page-width-state.png`), measured numbers, and frame captures for motion. Give a measurement with every "looks wrong".

---

## A11Y: accessibility and clear wording

**Mission.** Make sure that someone using a keyboard, a screen reader, zoom or reduced motion gets the same answer as everyone else, and that every message is understood on first reading.

**Owns:** AC-21, AC-27, AC-29, AC-43 to AC-48, AC-59, AC-70.

### Test cases

| ID | Try | Look for |
|---|---|---|
| A01 | Two journeys by keyboard. Landing, demo pause, panels, button, list box, Check, results, correction, footer. Then `/company`: search, suggestion, card, copy, MCA link. | Every control reached, in reading order, with no trap |
| A02 | Skip link on each page | First stop, visible on focus, moves focus |
| A03 | Tab through every page forward and backward, at 390 and 1440 | Focus always visible, at least 3:1, and never under the header or over the hidden footer |
| A04 | Menu panel | Button has a name and an open or closed state. Escape closes it and returns focus. Hidden links cannot be reached. |
| A05 | Search box on `/company` | Has a real label, not only placeholder text. Combobox role, expanded state, controlled list, active option. Arrow keys, Home, End, Enter, Escape and Tab all behave. |
| A06 | Suggestions | The number of suggestions is announced once. Nothing is highlighted until an arrow key is pressed. |
| A07 | Every reply class for `/company` in the FUNC charter | Announced once, in full, without moving focus unexpectedly. Errors are tied to the box. |
| A08 | Loading and slow replies | "Searching" is announced once. The final answer follows. |
| A09 | Result card | A heading, labelled values, and the CIN read out sensibly. The six coloured parts make sense without colour. |
| A10 | Demo with a screen reader | Steps exist as ordinary text once. The animation is hidden from the reader and announces nothing. |
| A11 | Pause control | Visible, named, at least 24x24 px, works with Space and Enter, and stops everything including the typing cursor |
| A12 | Reduced motion on, all pages | Demo, panels, bento grid, colour sweep, footer, menu, page transition and smooth scrolling are still. All text has its final colour. |
| A13 | Reduced motion turned on while the demo is running | It stops |
| A14 | Six-part panels and bento cards | Whatever hover shows is also available by focus and tap. Hover content can be dismissed. |
| A15 | Structure | One main heading, headings in order, landmarks, page language set to English (India), a unique title per page, and a title that changes with the result |
| A16 | Zoom 200% and 400%, and wider text spacing (line 1.5, letter .12em, word .16em) | No loss of content |
| A17 | Forced colours | Focus, borders, status and the pause icon can still be seen |
| A18 | Contrast, measured on the rendered page | See the table below. Include the quiet demo steps, the colour sweep before and after, faded links, placeholder, disabled controls, and text over frosted glass with the lightest page content behind it. |
| A19 | `axe-core`, if a copy is already on this machine | No serious or critical result. If there is no copy, say so and check by hand. |
| A20 | List box | A real label. The "one per line" instruction and the limit are tied to it. Tab leaves the box; Enter adds a line and does not submit. |
| A21 | Press Check | The totals are announced once, in one sentence, such as "4 valid, 3 not valid". The whole table is not read out. Focus stays or moves on purpose. |
| A22 | Edit the list after a check | Updates are announced only after a pause in typing, briefly, and not on every key |
| A23 | Results structure, at 390 and 1440 | If it is a table, header cells are tied to values and the table roles survive the phone layout. If it is a list, every value has its label. |
| A24 | Each "Not valid" row | The reason and the line number are read with the number. The letter O and the number 0 are told apart in words, not by looks alone. |
| A25 | Correction button | Its name says which number it changes and to what. Focus is not lost when the button disappears. The change is announced. |
| A26 | An empty value in an LLP row | Read as words such as "not shown in an LLPIN", not as a dash or silence |

### Contrast of the brief's palette (calculated, needs 4.5 for text, 3 for large text and focus rings)

| Pair | Ratio | Use |
|---|---|---|
| Ink on white / on mist | 14.96 / 13.26 | Any |
| Body grey on white / on mist | 7.57 / 6.71 | Any |
| White on brand purple / on plum | 4.60 / 6.00 | Any |
| Plum on white / on mist | 6.00 / 5.32 | Any |
| Brand purple on white / on mist | 4.60 / 4.08 | Text on the first only; edges and large text on the second |
| Lilac on night / on white | 7.66 / 2.32 | On the first only |
| Green on its tint / on white | 4.76 / 5.02 | Any |
| Ochre on its tint / on white | 6.80 / 7.26 | Any |
| Red on its tint / on white | 6.01 / 6.57 | Any |

Lower opacity reduces these figures. A quiet demo step is still text that people read, so it needs 4.5.

### Wording check (AC-21, AC-27, AC-29, AC-59)

Collect every message the site can show and put each one in a table: trigger, exact words, word count, verdict.
- 30 words or fewer, everyday words, no blame, no codes such as "ERR" or "null".
- Says what happened, then what to do next.
- On both pages, empty, wrong and very long input have clearly different messages.
- "Not found" says that our data is a small preview, and that a real company may be missing.
- On `/company`, never "valid", "verified" or "registered" for a format check alone.
- On `/check`, "valid" and "not valid" are the client's words and are fine for the number. The page must explain, in view of the results, that valid means correctly formed and does not prove that the company exists. No "verified", "genuine" or "registered".
- On any page, never "invalid company", "fake" or "does not exist".
- An unknown state or type code is worded as one that we do not recognise, not as proof that the number is false. Compare the wording for `L85110XX1981PLC013115` on both pages.
- An LLP row says why it has no state, listing or year.
- The meaning of each status is accurate and not over-promised. "Active" must not suggest that a company is safe or up to date with its filings.
- Privacy claims match what SEC finds. "We did not send it" may appear only where that is true.
- List every number and claim on the four pages, with its source. Anything without a source is a finding.

**Evidence that counts:** the accessibility tree for each state, a focus-order list, measured contrast with both colours, screenshots with focus visible, and the message table. Say which screen reader was used, or that none was and the tree was read instead.
