# SEC report: security and privacy

## Round 4

Tested 31 December 2026, 23:34 to 23:45 IST, on fresh servers at `http://127.0.0.1:4201`, with Chromium through Playwright, raw socket requests, and the page's own rules run in Node.
`public/js/check.js` changed at 23:36, during the test. The privacy findings below were repeated on the changed file with the same result. Hostile names and reviews were tested on a scratch copy, so no project file was edited.

**Result: not ready.** 2 majors and 3 minors. No complete PAN, GSTIN, Aadhaar, DIN or phone number was sent by the page's own requests.

### SEC-18, major, `/check`: suggestions send a wrong CIN
- **Steps, typing:** type `L8511OKA1981PLC013115` (letter O in place of 0) with about 0.3 s between keys. Do not press Check.
- **Steps, pasting:** paste `Tata Consultancy Services Limited L8511OKA1981PLC0131I5` and wait 0.3 s.
- **Expected (R20):** one number that is wrong is never sent.
- **Actual, typing:** `/api/suggest?q=` receives `L8511OK`, `L8511OKA`, and so on up to `L8511OKA1981PLC`, 15 of the 21 characters. `U7220KA2015PTC123456` is sent up to `U7220KA2015PTC`.
- **Actual, pasting:** the name and the whole wrong number are sent. This needs a longer text around the number and fewer than five digits in a row in it.
- **Not affected:** pressing Check on the same text sends nothing. The same number pasted alone sends nothing.
- **Cause:** `suggest()` in `public/js/check.js` asks only `classify()`, not `read()`. `mayBecomePrivate()` and `looksLikeCin()` in `public/js/cin.js` let these through as names.

### SEC-19, major, rare in practice, `/check`: an address is not judged by the same rule as the box
- **Steps and actual:**
  - `/company?q=Infosys%0AWipro%0AZomato`: the page sends `/api/lookup?q=Infosys Wipro Zomato`, while the hint says "3 lines. This list is checked in this browser and is not sent."
  - `/company?q=Tata Consultancy Services Limited L8511OKA1981PLC013115`: name and wrong number are sent, and stay in the address.
  - `/company?q=L17110XX1973PLC019786` (unknown state code): sent, and answered "not in our data". Pressing Check on the same number sends nothing and says it is not valid.
- **Expected (R20):** several lines, or one wrong number, are checked in the browser. The page load itself cannot be prevented (R3), but the page should not send them again, and the hint must be true.
- **Cause:** `fromAddress()` in `public/js/check.js` calls `look()` directly and never calls `read()`.

### SEC-20, minor, `/check`: the first four digits of an Aadhaar number after a name are sent while typing
- **Steps:** type `Rajesh 1234 5678 9012` with about 0.3 s between keys.
- **Expected:** nothing from the number is sent.
- **Actual:** `/api/suggest?q=Rajesh 1`, then `12`, `123` and `1234`. It stops at the fifth digit. By the page's own rules, a phone number or DIN after such a name does the same. It needs a last word of six letters or more.
- **Note:** `/data` promises only complete numbers, so that promise holds.
- **Cause:** `mayBecomePrivate()` in `public/js/cin.js` waits for five digits.

### SEC-21, minor, server: some gzip and ETag requests are answered wrongly
- `Accept-Encoding: gzip;Q=0`, `br, gzip;q=0;x=1` and `not-gzip` get a gzip body. The usual refusals (`gzip;q=0`, `gzip; q=0.000`) are respected.
- `If-None-Match: W/"<etag>"`, a list containing the ETag, and `*` get 200 with the whole file where 304 is right. A proxy that weakens ETags would never get a 304.
- The gzip and plain versions share one strong ETag. `Vary: Accept-Encoding` is sent.
- **Expected:** RFC 9110. No browser sends the odd `Accept-Encoding` forms.
- **Cause:** the `zip` and `if-none-match` lines in `handle()`, and `add()`, in `server.js`.

### SEC-22, minor, landing page: placeholders inside a review are filled in, and names show on sample quotes
- **Steps (scratch copy):** in `data/reviews.json`, put `{{nav}}` or `{{constructor}}` in a review, and a `name` while `sample` is true.
- **Expected:** shown as text. No name while `sample` is true (R26).
- **Actual:** `{{nav}}` puts a second menu inside the quote, `{{constructor}}` prints `function Object() { [native code] }`, and the name is shown beside "Sample quotes, not real customers". No script can run this way. Today's file has neither.
- **Cause:** `fill()` in `server.js` runs twice over text that already holds the reviews, and looks names up on a plain object. The review template uses `r.name` without looking at `sample`.

### Checked with no problem found
- **Lists:** pasting and checking 7 mixed lines asked only for `/names.json`. Opening a company, "Search for this name" and Ctrl+click each sent only that one number or name. Address, title, history state, cookies, local and session storage, IndexedDB and caches held nothing from the list. No request had a referrer. Leaving and coming back gave an empty box.
- **Private numbers:** 31 written forms in 13 surroundings, run through the page's rules: no complete number would be sent by Check, suggestions, an address or a list link. In the browser: PAN, GSTIN, Aadhaar, DIN and phone alone, a PAN and a GSTIN beside a CIN, and a PAN and an Aadhaar number inside a list. A PAN in an old address is removed, and Back, Forward and reload do not send it.
- **Redirect:** 27 addresses, including encoded line breaks, `//evil.com/company`, a full foreign address, backslashes and broken encodings. Every 302 had a `Location` of `/check` plus the query. No header was added.
- **Markup and script:** hostile reviews, names, former names, status, state, type, office, activity, GST fields and `q` were shown as text on the landing page, company page, choices, suggestions and list. No script ran and no element was created.
- **Headers:** all seven security headers on 37 requests, covering 200, 302, 304, 400, 404, 405, 414 and also 429. `HEAD` sends no body and the right length. Data files, views and `server.js` give 404.
- **Rate limit:** 100 calls at once: 42 answered, 58 refused with `Retry-After`. `HEAD` and a forged `X-Forwarded-For` count too.
- **Server output:** nothing but the start line.

### Notes, not findings
- The rate limit covers `/api/` only. 300 of 300 calls to `/names.json` (116 KB, uncompressed) were answered in 3.5 s. Put a limit on it at the proxy before launch.
- `Infosys, Wipro, Zomato` on one line is sent as one name. R20 speaks of several lines or numbers, so I did not count it.

### Not tested in round 4
Firefox, Safari, phones, the system clipboard, the full register, HTTPS and a real proxy. The changed `check.js` was not run through every private-number form in the browser again, only the ones in SEC-18 to SEC-20, the address forms and the list flow.

---

## Round 2

Tested 31 December 2026, 17:46 to 18:00 IST, on a fresh server at `http://127.0.0.1:4181`. Same tools as round 1.
The product code did not change during the test. `docs/BRIEF.md` did, by someone else.

**Result: not ready.** 9 of the 13 round 1 findings are fixed and 4 are partly fixed. There are 2 new blockers, 1 new major and 1 new minor. Both blockers are rare in practice. I rated them by the wording of the guide, which says to choose the higher level when unsure.

### Round 1 findings

| ID | Status | Evidence |
|---|---|---|
| SEC-01 lost numbers | Fixed | 300 CINs on one line give 300 results. Up to 3,000 CINs with 14 different separators were all accounted for. |
| SEC-02 private numbers sent | Partly fixed | All ten round 1 forms are held in the browser, and so are the other separators listed there. A PAN with letters straight after it now gets through: see SEC-14. |
| SEC-03 plain form | Fixed | With JavaScript off, `company.js` or `cin.js` blocked, or `company.js` slow, Enter and Find sent nothing. |
| SEC-04 PAN while typing | Fixed | `A B C D E 1 2 3 4 F` and `ABC DE1234F` stop being sent at the first digit. Deleting the first letter of a pasted PAN sends nothing. |
| SEC-05 slow searches | Partly fixed | Same 40-request burst, 500,000 invented companies: another visitor waits 2.1 s, down from 38 s. Twelve single letters (`s a p r m v k n g t b d`) are now the slowest search, and cause a wait of 4.2 s (`lib/register.js:107`). Expect longer waits on the full register. The preview is not affected. |
| SEC-06 clients that never read | Fixed | 100 such clients were all dropped by 60 s, and memory went back to 53 MB by 36 s. 40 clients reading 4 KB every 6 s were dropped too. |
| SEC-07 headers | Fixed | 400, 408, 417 and 431 replies all carry them. `CONNECT` is closed with no reply. |
| SEC-08 no message | Fixed | The message shows at once with JavaScript off, and by 3 s when a script is blocked or slow. The list stays in the box. |
| SEC-09 damaged import files | Partly fixed | Unclosed quotes, cut-off rows and a halved file are refused, and the old data is kept. Two gaps remain, below. |
| SEC-10 import while in use | Fixed | The old data stays, `register.db.new` is complete and opens, and the message says what to do. |
| SEC-11 source text as markup | Fixed | Shown as text on all four pages. |
| SEC-12 freezes | Partly fixed | Dots: 0.03 s, down from 3.0 s. 1 MB of `a,`: 0.2 s, down from 3.3 s. 200,000 short lines: 2.0 s. One new slow shape: 5,555 copies of `AAA 1234` on one line take 2.0 s in the page, and 50,000 characters of it took 3.3 s outside the browser. Time grows with the square of the length (`public/js/inspect.js:64`). |
| SEC-13 raw code page | Fixed | `/%` shows the normal "page does not exist" page. `/company?q=100%` works. |

**Gaps left in SEC-09**
- A stray quote that a later quoted cell happens to close still loses rows. With a stray quote in row 10 and a quoted name in row 14, the import reported "total 996, skipped 0". Four companies were gone, and one record had their rows as its name. A line break inside a name, or text straight after a closing quote, would be a good reason to refuse.
- On a first import there is no old count to compare with, so a file cut exactly at the end of a row is accepted (500 of 1,000).

### New findings

#### SEC-14, blocker by the guide, rare in practice, `/company`: a complete PAN is sent when letters follow it
- **Steps:** paste `ABCDE1234FINFOSYS` or `ABCDE1234FRamesh`. Wait, then press Enter.
- **Expected (AC-31, and `/data`: "A complete PAN ... is not sent"):** no request.
- **Actual:** sent to `/api/suggest` and `/api/lookup`, and put in the address. `ABCDE 1234 FRamesh` is sent on Enter.
- **New in this version:** round 1 held `ABCDE1234FINFOSYS` back.
- **Cause:** `(?![A-Z])` at `public/js/cin.js:143`, and the `$` at the end of the PAN pattern at `:127`.

#### SEC-15, major, `/company`: ordinary names with a year are refused as private numbers
- **Steps:** search `Om Sai 2005 Private Limited`, `India 2020 P Ltd`, `24 Seven 2000 LLP` or `1000 2000 Trading`.
- **Expected:** a search.
- **Actual:** "That looks like a PAN" (or GSTIN, or DIN). No search is made and no way to go on is offered. Leaving out a word gets round it.
- **Not affected:** `Tata Steel`, `Studio 2000`, `Hotel 2000`, `Bharat 1947 Foods`, `3M India`, and every name in the preview data.
- **Cause:** neighbouring words are joined before testing, so `OM SAI 2005` becomes `OMSAI2005` (`public/js/cin.js:142`) and `INDIA 2020 P` becomes `INDIA2020P` (`:127`). The GSTIN pattern does the same (`:126`).
- **Suggestion:** join pieces only when they are single characters or split the way a PAN is (5, 4, 1). Or offer "Search for it anyway".

#### SEC-16, blocker by rule 9 of the charters, rare in practice, `/check`: separate codes are joined into a number nobody typed
- **Steps:** check the line `ABC 1000 ABD 1001 ABE 1002 and Infosys`.
- **Expected:** three LLPINs, as the same line gives without "and Infosys".
- **Actual:** one row, `1000ABD1001ABE1002`, "Not valid. It has 18 characters. A CIN has 21."
- **Also:** `Jan 2021 Feb 2021 Mar 2021` and `INV-2024 INV-2025 INV-2026` give a "Not valid" CIN in the same way, where "No CIN found" is right.
- **Needs:** three or more such codes on one line, separated by spaces. Tabs and commas are fine, and so are LLPINs written with a hyphen.
- **Why a blocker:** good numbers are reported as one that is not valid. If LLPINs written with a space do not count as good numbers, this is a major.
- **Cause:** the pattern for spaced-out CINs (`public/js/inspect.js:44`, used at `:72`) also runs over codes the reader had set aside as unsure, and those are then dropped (`:81`).

#### SEC-17, minor, `/check`: a correction can land in the wrong place just after an edit
- **Steps:** in a list of over 300 rows, change the text above a wrong number and press its correction button within 0.18 s. I could only do this with a script.
- **Expected (AC-66):** only that number changes.
- **Actual:** `U72200KA2020PTC...` became `U72200KAL85110KA1981PLC013115A1981PLC013115`.
- **Cause:** `fix` uses positions from before the edit (`public/js/check.js:139`), and long lists update after a delay (`:130`). Running the check again at the start of `fix` would prevent it.

### Criteria, answered again

| AC | Answer | Evidence |
|---|---|---|
| AC-31 | **No** | SEC-14. Every other form tested in the browser was held back. |
| AC-32 | Yes | All requests went to the same host. No cookies or storage. |
| AC-33 | Yes | A unique search word, bad requests and forced 500 errors left nothing in the server output or the project. |
| AC-34 | Yes | No script ran from boxes, addresses, the API or hostile records, and no elements were created, including from the data source text. |
| AC-35 | Yes | The same 22 queries: all 200, no unrelated companies. |
| AC-36 | Yes | The same paths: all 4xx, now including `/404.html`. |
| AC-37 | Yes | 4xx with no details, and the server kept running. |
| AC-38 | Yes | SEC-07 is fixed. No policy errors on the pages. |
| AC-39 | Yes | 40 allowed and 460 refused with `Retry-After`. 60 of 60 at typing speed. Memory settles, after stuck clients too. See SEC-05 for the full register. |
| AC-67 | Yes | No request, address, history or storage held the list through checking, correcting, undoing, clearing and leaving. Works offline. |
| AC-68 | Yes | SEC-08 is fixed. |

### Checked with no problem found
- Undo restores the exact original after four corrections, including lines with accents, emoji and invisible characters. Only the wrong numbers changed.
- The idle limit does not cut off slow visitors: a font at 1 KB a second (30 s) and a page at 300 bytes a second (20 s) both finished.

### Notes, not findings
- A PAN split by words, by `x`, or by several spaced hyphens (`ABCDE x 1234 x F`, `9999 - - - 9999 - - - 9999`) is still sent. So is one written in small capitals. These were seen in the parser only.
- `ABCDE 1234`, nine of ten characters, is sent on Enter. `/data` promises only complete numbers.
- If a client sends several requests at once and the last is broken, it can lose the reply before it. Browsers do not do this.

### Not tested in round 2
Firefox, Safari, phones, closing the tab while recording, the system clipboard, the real MCA register, HTTPS and a real proxy.

---

## Round 1

Tested 31 December 2026, 17:16 to 17:33 IST, on `http://127.0.0.1:4181`. Node 22.18.0, Chromium through Python Playwright.
Checksums of every project file outside `qa/` were the same at 17:16 and 17:33, so all results describe one version of the code.
All identifiers below are made up. Test scripts are in `C:/Users/zerfe/AppData/Local/Temp/claude/s/213918120238/scratchpad/qa-sec`.

**Result: not ready.** 3 blockers, 6 majors, 4 minors. Four of the findings (SEC-05, 09, 10 and 11) matter only once the full register is imported.

Held up well: no script ran anywhere, no file outside `public/` was served, the pasted list never left the browser, and nothing typed was logged.

## Findings

Severity follows `qa/ISSUES.md` and rule 9 of the charters.

### SEC-01, blocker, `/check`: numbers vanish from a long line
- **Steps:** paste 300 CINs on one line, separated by spaces. Press Check.
- **Expected (AC-60, AC-63):** 300 results, or a note saying how many were left out.
- **Actual:** "227 numbers checked: 227 valid, 0 not valid". The other 73 are gone and nothing says so. Running the same code outside the browser: with 1,000 CINs, 773 are lost. Separated by ` / `, only 208 are read. Separated by commas, none are lost.
- **Cause:** `clean()` cuts text at 5,000 characters (`public/js/cin.js:6` and `:53`). `readLine` calls it on each piece of a line, and splits only on comma, semicolon, bar and tab (`public/js/inspect.js:100`).

### SEC-02, blocker, `/company`: private numbers are sent when written in some common ways
- **Steps:** paste any of these into the search box and wait, or press Enter.
- **Expected (AC-31):** recognised in the browser, no request.
- **Actual:** each was sent to `/api/lookup`, and put in the address, the page title and so the browser history. Those marked * were also sent to `/api/suggest` without pressing Enter.

| Kind | Sent |
|---|---|
| Label joined on | `PANABCDE1234F`*, `GSTIN22AAAAA0000A1Z5`, `GST22AAAAA0000A1Z5` |
| Commas | `9999, 9999, 9999`*, `ABCDE,1234,F`*, `DIN 9999,9999` |
| Underscores | `9999_9999_9999`*, `ABCDE_1234_F`* |
| Brackets | `ABCDE(1234)F`* |
| Digit in front | `1ABCDE1234F` |

- The parser also passes the same numbers split by `:`, `|`, `+`, `*`, `&`, quotes, a backslash, middle dots, bullets, or a double hyphen with spaces, and digits typed as keycap emoji. These were checked in the parser, not in the browser.
- In this test the script answered the API calls itself, so that the rate limit did not interfere. What counts is that the browser made the requests.
- **Cause:** only space, dot, hyphen and slash count as gaps (`public/js/cin.js:119` to `127`), and the "no letter or digit before it" test fails when a label is joined on. The label remover needs a word break (`cin.js:73`).
- **Suggestion:** also run the private-number tests on the text with everything except letters and digits removed.
- The server uses the same parser, so it does not catch these either.

### SEC-03, blocker, `/company`: the plain form sends a PAN when the script has not run
- **Steps:** turn JavaScript off, or block `company.js` or `cin.js`, or press Enter while `company.js` is still loading. Type `ABCDE1234F`. Press Enter.
- **Expected (AC-31, and the promise on `/data`):** nothing is sent.
- **Actual:** the browser requests `/company?q=ABCDE1234F`. Same for `9999 9999 9999`. The loading case affects ordinary visitors on a slow connection.
- **Cause:** the form has `action="/company" method="get"` and the box has `name="q"` (`public/company.html`). `/check` avoids this by leaving out the name.

### SEC-04, major, `/company`: most of a PAN is sent while it is being typed
- **Steps:** type `A B C D E 1 2 3 4 F` one character at a time, about a third of a second apart. Or type `ABC DE1234F`. Or paste `ABCDE1234F`, press Home, then Delete.
- **Expected (AC-31, charter S24):** no suggestion request carries letters followed by digits from a PAN.
- **Actual:** suggestion requests carried `A B C D E 1 2 3 4`, `ABC DE1234` and `BCDE1234F`: nine of the ten characters each time.
- **Not affected:** `ABCDE1234F`, `ABCDE-1234-F`, GSTIN, Aadhaar and DIN typed normally.
- **Cause:** `mayBecomePrivate` needs five letters with no gap between them (`public/js/cin.js:155`).

### SEC-05, major once the full register is in, API: one visitor can stop the site for everyone
- **Steps:** serve a register of 500,000 invented companies with the default rate limit. From one address send 40 requests at once for `/api/lookup?q=` plus twelve misspelled words (`SAMAKANAQ SAMAKANAW ...`). Open `/check` from another connection.
- **Expected:** other visitors are still served quickly.
- **Actual:** all 40 were allowed (the limit is a burst of 40). `/check` took 38 seconds. One such search took 0.6 to 1.0 seconds.
- **Not affected:** the 16-record preview. The full register is larger than my test set, so expect worse.
- **Cause:** `suggestSpelling` compares every word against every similar word on the register (`lib/register.js:118` to `140`), on the only thread the server has. The limit counts requests, not work.

### SEC-06, major, server: connections that never read the answer are never closed
- **Steps:** open 100 connections, send 900 requests for a font file on each, and never read.
- **Expected (charter S14):** stuck clients are dropped in the end.
- **Actual:** memory went from 50 MB to 414 MB and all 100 were still open at 58 seconds. In a second run, 20 were still open at 151 seconds. After they closed, memory fell only to 170 MB. Other visitors were still served.
- **Works:** 200 half-sent requests and 20 silent connections were all closed within 22 seconds, with a 408 reply.
- **Cause:** no idle time limit is set for sending (`server.js:108`; `server.timeout` is 0 by default). Pages and files have no rate limit.

### SEC-07, major by the rule for failed criteria, low real risk: some error replies have no security headers
- **Steps:** send a header of 20,000 characters, or a `q` of 17,000, or `nonsense`, or a request with no `Host`, or `Expect: foo`, or half a request.
- **Expected (AC-38):** every reply carries the Content-Security-Policy, `nosniff` and Referrer-Policy.
- **Actual:** 431, 400, 417 and 408 replies carry none of them. Their bodies are empty and leak nothing.
- **Cause:** Node writes these itself, and there is no `clientError` handler (`server.js:108`).
- **Correct on:** 200, 304, 400 for bad encoding, 404, 405, 414, 429 and 500.

### SEC-08, major, `/check`: no message when the script is blocked
- **Steps:** block `check.js` or `inspect.js`, or press Check while `check.js` is still loading. Paste a CIN. Press Check.
- **Expected (AC-68):** the page says JavaScript is needed.
- **Actual:** no message. The page reloads as `/check?` and the list is lost. Nothing is sent. With JavaScript fully off, the message does appear.
- **Cause:** the message is inside `<noscript>`, which browsers show only when JavaScript is off (`public/check.html`).

### SEC-09, major once the import is used, importer: damaged files replace good data and report success
- **Steps and actual,** starting from a working database of 1,000 records:
  - One stray opening quote in row 10 of 1,000: "total 11, skipped 0". The live database now has 11 records, and one name is 93,921 characters long. A record with a name that long kept the page busy for more than 15 seconds.
  - The same file cut off halfway: "total 500, skipped 1". The live database now has 500.
- **Expected (risk K11):** stop, or warn, and keep the old data.
- **Cause:** a quoted cell may run on without limit, and an unclosed quote at the end of the file is not an error (`scripts/import-register.js:24` to `40`). The new file is swapped in without comparing it to the old count (`:84` to `:87`).
- **Works:** a wrong heading row, an empty file, a file of bad rows, random bytes and a UTF-16 file all fail cleanly and keep the old data.

### SEC-10, minor, importer: fails at the last step while the site is running (Windows)
- **Steps:** hold `register.db` open with `openRegister`, as the server does. Import a good file.
- **Expected:** success, then "Restart the server to use them", as the script says.
- **Actual:** `EPERM: operation not permitted, rename`, after all the work is done. The new file is deleted. The old data is kept.
- **Cause:** `scripts/import-register.js:87`. Windows does not allow replacing an open file.

### SEC-11, minor, all pages: the data source text goes into pages as markup
- **Steps:** serve a database whose `meta.source` is `Register "><img src=x onerror=...><b id=injected>`.
- **Expected (AC-34):** shown as text.
- **Actual:** the elements are created on all four pages. The security policy stopped the script. The importer always writes a fixed source, so today only someone who can write to the database could do this.
- **Cause:** `server.js:32` to `41` fills templates without escaping.

### SEC-12, minor, `/check`: some pastes freeze the page for about 3 seconds
- **Steps and actual:** 60 lines of 4,990 dots followed by `x` (300,000 characters): 3.0 s. One line of 1 MB of `a,`: 3.3 s. 200,000 short lines: 2.7 s. It repeats on every edit.
- **Expected (charter S35):** within 2 seconds, or a message that it is too much.
- **Normal use is fine:** 1,000 valid numbers take 0.25 s.
- **Cause:** the trimming pattern in `public/js/inspect.js:95` slows with the square of the length. The 1,000 limit is not applied inside a line (`inspect.js:99` to `118`).
- The other patterns are safe: 68 were timed at up to 5,000 characters, and the next slowest took 29 ms.

### SEC-13, minor, server: a badly encoded page address shows raw code
- **Steps:** open `/%`.
- **Expected:** a readable page.
- **Actual:** `{"error":"bad-request"}` on a blank page.
- **Cause:** `server.js:85`.

## Criteria

| AC | Answer | Evidence |
|---|---|---|
| AC-31 | **No** | SEC-02, SEC-03, SEC-04. The plain, lowercase, spaced, hyphenated, in-sentence and Hindi-digit forms were held back in the browser. Tamil, Arabic, Persian, full-width and mathematical digits were held back by the parser. |
| AC-32 | Yes | Every request on the four pages and the 404 page went to 127.0.0.1:4181. No cookies, and local, session, IndexedDB and cache storage were empty. |
| AC-33 | Yes | A unique search word, bad requests and forced 500 errors left nothing in the server output. A search of the project found no copy. |
| AC-34 | Yes | No script ran from either box, any address, the API or hostile records (name, status, state, type, registrar, former names, suggestions). See SEC-11 for the source text. |
| AC-35 | Yes | 22 SQL and search-operator queries: all 200, no errors, no company without the searched text. |
| AC-36 | Yes | About 50 traversal, encoding and private-file paths: all 4xx. The only 200s were `/404.html` and a full address pointing at the normal `/check` page. |
| AC-37 | Yes | Malformed and oversized requests got 4xx with no paths, versions or traces, and the server kept running. `CONNECT` is closed without a reply. |
| AC-38 | **No** | SEC-07. No policy errors on the pages, no inline scripts or styles, and framing is blocked. |
| AC-39 | Yes | 500 requests: 40 allowed, 460 got 429 with `Retry-After: 5`. 60 of 60 allowed at typing speed. Memory went from 47 to 50 MB. 3,000 forged `X-Forwarded-For` values changed nothing. SEC-05 and SEC-06 are ways to overload the server inside this limit. |
| AC-67 | Yes | Pasting, checking, correcting, editing, clearing and leaving made no request with a listed number. Address, title, history and storage were clean. Back and reload gave an empty box. 20 numbers were checked offline. |
| AC-68 | **No** | SEC-08. Nothing leaks in any case, but the message is missing when the script is blocked. |

## Theoretical or for deployment

- With `TRUST_PROXY=1`, a client that reaches the server directly can avoid the limit by changing `X-Forwarded-For` (400 of 400 allowed). Behind a proxy that adds the real address, the limit held. Do not expose the server directly with this setting on.
- Behind a proxy without `TRUST_PROXY=1`, all visitors would share one limit.
- Searches travel in the address, so a hosting provider may log them (risk K5).
- `/company?pan=ABCDE1234F` and `/company#ABCDE1234F` stay in the address. The page makes no API call with them.
- Pressing Enter on part of a PAN, such as `ABCDE123`, sends it.

## Not tested

- Firefox, Safari and real phones.
- Closing the tab while recording traffic. Leaving by link was tested.
- Pasting through the system clipboard. Text was inserted by script.
- The full 1,000 lines of 5,000 characters from S35. I stopped at 60 lines, which already took 3 seconds.
- The real MCA register. SEC-05 used invented names.
- Following the MCA link, because outside contact was not allowed. Its `rel` and the site's Referrer-Policy were read instead.
- The headers of the 503 reply Node gives after 1,000 requests on one connection.
- HTTPS and a real proxy.
