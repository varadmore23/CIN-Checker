# FUNC report, round 2

17:46 to 18:03 on 31 December 2026. Build frozen at 17:44:59; no file changed during the test. Port 4182, Chromium, Node 22.18.0. `npm test`: 244 of 244 pass.

**Result: not ready.** 23 of the 25 round 1 findings are fixed, one is partly fixed and one is accepted. The rewritten list reader brings or reveals 11 new findings: 4 blockers and 7 majors. `/company` and the landing page have no open findings.

**How much was run.** `/check`: the 401 original list inputs, 81 new ones, 23 fix-button cases, 36 size cases and all sequences. About 76,000 different random lists with known answers, run directly against `inspect.js`. 440 random edits (insert, delete, swap, undo, redo, fix), each compared with a fresh draw of the same text; 60 of them were on a list that stayed above 420 lines. `/company`: 101 inputs (pasted), and R01 to R21 except R15.

## Round 1 findings, retested

| ID | Status | Note |
|---|---|---|
| FUNC-01 to 07 | Fixed | All original inputs. A fix changes only its own characters, Ctrl+Z undoes it, and Clear can be undone. |
| FUNC-08 | Partly fixed | Fixed beside another number. `01-Apr-2020` alone on a line is still "Not valid. It has 9 characters. A CIN has 21." For amounts and dates alone, see FUNC-28. |
| FUNC-09, 10 | Fixed | The missing part is named and all six faults are listed. With spaces between the parts, see FUNC-36. |
| FUNC-11, 12, 13, 14 | Fixed | Each key now takes at most 26 ms with 1,000 rows, or 119 ms with the processor slowed 4 times. |
| FUNC-15 to 20 | Fixed | 5 MB takes about 1.5 s. |
| FUNC-21 to 24 | Fixed | Back returns to the previous search. Long names are quoted, cut at 57 characters. |
| FUNC-25 | Accepted | By the lead developer |
| L38, L44, L56, L57 | Fixed | Each now has a note, a heading message or an exact reason. |

## New findings

All are on `/check`. `⇥` is a tab. Lines are in `public/js/inspect.js` unless named.

| ID | Severity | Exact input | Expected | Actual | Cause |
|---|---|---|---|---|---|
| FUNC-26 | Blocker | `L17110MH1973PLC-019-786` | Valid: spaces and hyphens inside a CIN are allowed | "Not valid" with **no reason at all**, and the same number offered as a fix. `L17110MH1973PLC019 786`: "It has 18 characters." `L17110M H1973PLC019786`: "It has 14 characters." `L17110MH19 73PLC019786`, `L17 110MH1973PLC019786` and a CIN with a space after nearly every character: "No CIN found". | 41-42: gaps are allowed only between the six parts. 130-132: no problem text when the only oddity is a hyphen. |
| FUNC-27 | Major | `U72900KA2010PTC123456, ACT-1234` | Two valid rows | One row, with "Not checked on this line: ACT-1234". Same for `AAA-1234, ACT-5678`, and for any LLPIN starting with a month or one of about 40 words (ACT, AND, SEC, PIN, REG, LOT…). Broken ones too: `Pune \| PIN-276`. In the random lists this was the only way a properly separated valid number was lost. | 46-48, 65, 81 |
| FUNC-28 | Blocker | `Acme Pvt Ltd 2010` | No CIN found | "LTD-2010", **Valid LLP**, with a note that it may be a date or amount. `Hotel Taj 2015` gives "TAJ-2015" and `Acme Goa 2010` "GOA-2010", both valid with no such note. Also `Acme LLP 2015`, `31 Mar 2021`, `Sub total INR 5000`. | 64-66, 81: doubtful matches are used when the line has nothing else |
| FUNC-29 | Blocker | `1 L7290 KA 2010 PLC 123456` | 20 characters, industry code short, no fix | The serial number is read as the first character, and the page offers `L17290KA2010PLC123456`, a number nobody wrote. `5. L17110 MH 1973 PLC 01978` gets false reasons ("It starts with 5…"). `1.L1711OMH1973PLC019786` "has 22 characters" and gets no fix. `1-AAA-1234`, a good LLPIN, is not valid: "It has 8 characters." | 44 (`SPACED`), 45 (`WORD`), 43 |
| FUNC-30 | Major | 399 CINs with `L1711OMH1973PLC019786` on line 201. Edit line 1, then press the fix within 180 ms | Line 201 changes | Lines 200 and 201 merge into `U72900KA2010PTC000L17110MH1973PLC0197869786`. At 300 ms it is right. Lists over 300 rows or 20,000 characters only. Hard to hit by hand; the wait could be longer on a slow phone (not measured). | check.js:130, 141: the fix uses positions from before the edit |
| FUNC-31 | Major | 600 pairs of lines, a name then a CIN | R13: all 600 CINs checked | 500 checked, "200 more were not checked", which counts 100 names. 1,000 names then one CIN: the headline says "No CIN or LLPIN found". | 259, 270 |
| FUNC-32 | Major | One line of `AAA 1234 ` repeated 11,111 times (100 KB) | L67: 2 s | The page freezes for 5 s. In Node, 180 KB takes 49 s. | 64, 66: the whole line is searched again for every match |
| FUNC-33 | Major | `Coca-Cola` | No CIN found | "Not valid. The first part has 4 letters. An LLPIN has 3." Also `Hi-Tech`, `Covid-19`, and the row `Nil⇥-⇥Active`. `Sun-Oils` is offered `SUN-0115`. | 112, 121, 193: no digit is required |
| FUNC-34 | Major | `U72900KA2010PTC123456⇥29GGGGG1314R9Z6` | One row; GSTIN left as other text | An extra "Not valid. It has 15 characters. A CIN has 21." Alone, it is not recognised as a GSTIN either. Affects GSTINs whose third and fourth characters are among O Q I L Z S G B. | 51 (`cinish`) |
| FUNC-35 | Blocker | `AAA-1234-Acme LLP` | Valid LLP, "Acme LLP" as other text | "There is no CIN or LLPIN on this line." `AAA-1234-AAB-5678`: "It has 14 characters. A CIN has 21." | 43: a hyphen after the number rules it out |
| FUNC-36 | Major | `U72900 2010 PTC 123456` | Not valid: state missing | "No CIN found". Same with the year, type or number missing, for `1 U7290 KA 2010 PTC 123456`, and for `Acme⇥UU72900KA2010PTC123456⇥Pune`. | 44, 51 |

Why blocker: the charter makes a good number called not valid, or text wrongly called valid, a blocker on `/check`. FUNC-27 is a major because the page does show the number it skipped.

## New behaviour

| Checked | Result |
|---|---|
| Fix through normal editing, Ctrl+Z | Works, three fixes undone one by one |
| Focus after a fix | Moves to the next fix, then to the results title |
| Only changed rows redrawn | 440 edits, 0 differences in rows, line numbers, notes, buttons, totals or messages. Every fix pressed hit its own number. |
| Leftover text quoted | Works. A number in front (`2 lakh`) loses its digit in the quote. |
| Totals count numbers only; repeats counted; headings anywhere | Work |
| Back on `/company` | Works, also after a rejected search, a PAN, and a choice from a list |

## Criteria, answered again

| AC | Answer | Evidence |
|---|---|---|
| 04, 05, 11 to 16, 18, 19, 22 to 26, 49 | Yes | Reruns above |
| 17 | Yes, in part | Pasted and dropped text work. Autofill not tested. |
| 20 | Yes, in part | 7 of 16 cards opened. MCA links not opened, by rule. |
| 30 | Yes | With FUNC-25 accepted |
| 51 | No | FUNC-26, 28, 29, 35 |
| 52 | No | FUNC-26 (no reason), 29, 36 |
| 53 to 58 | Yes | All codes again |
| 60 | Yes | Order, line numbers and totals right in every random list |
| 61 | No | FUNC-27, 34, and `Nil⇥-⇥Active` in FUNC-33 |
| 62 | No | FUNC-26, 27, 35 |
| 63 | No | FUNC-28, 33 |
| 64 | No | FUNC-31, 32. 1,000 numbers take about 0.2 s. |
| 65 | Yes | Live after emptying the box |
| 66 | No | FUNC-29 (invented fix), 30, 33 (`SUN-0115`) |

## Not tested in round 2

R15 (server stopped mid-search; it passed in round 1). Firefox, Safari, real phones, a real input-method editor, browser autofill, Node 22.13, and the code lists against an official MCA source.
The random lists use numbers whose parts are whole and separated by commas, semicolons, tabs, bars, slashes or spaces, so they do not cover FUNC-26, 29, 35 or 36.

---

# Round 1 (for the record)

Test started 17:14 on 31 December 2026, on the build of 17:12 (`inspect.js`, `check.js`, `cin.js` dated 17:11). Port 4182, Chromium through Playwright, Node 22.18.0.
Expected answers were written from the brief and rulings R9 to R15 before the logic was read.

**How much was run.** `/check`: 401 list inputs, 23 fix-button cases, 28 size cases, and the C sequences. `/company`: 101 inputs, each pasted and typed, and the R sequences (R01 to R04 20 times each). `npm test`: 190 of 190 pass.
**What holds.** All 40 state codes, 7 registrar codes and 12 type codes are read correctly. Every single-number case L01 to L36 is right. `/company` never showed a wrong or stale company.

`⇥` is a tab. "Fault" lines are in `public/js/`.

## Findings

| ID | Severity | Page | Exact input | Expected | Actual | Fault |
|---|---|---|---|---|---|---|
| FUNC-01 | Blocker | /check | `AAA-1234, L1711O  MH  1973 PLC 019786, U72900KA2010PTC123456` (two spaces inside the CIN), then press the offered fix | AC-66: only that number changes | The whole line becomes `L17110MH1973PLC019786`. The other two numbers are deleted from the box, with no warning. The same happens with a non-breaking space, a zero-width character, full-width letters, or a long dash (`AAB–O123`). | check.js:89-91: `typed` is cleaned text, so it is not found in the raw line, and `at < 0` replaces the line |
| FUNC-02 | Blocker | /check | 700 LLPINs on one line with single spaces; 300 CINs the same way | AC-60, AC-63: all answered, or the rest counted | 555 of 700 answered, no message at all. 227 of 300 answered; the only hint is "Other text on this line was ignored" on the first row. | cin.js:6 and 53 cut each piece at 5,000 characters; inspect.js:100 |
| FUNC-03 | Blocker | /check | `Beta LLP (AAA-1234)` | AC-51: valid LLP, other text pointed out | "Not valid. This is not a CIN or an LLPIN." Same for `Beta LLP [AAA-1234]`, `Beta LLP LLPIN:AAA-1234`, `https://example.com/llp/AAA-1234`, `<td>AAA-1234</td>`. `AAA-1234/AAB-5678`, `AAA 1234 AAB 5678` and `AAA1234 AAB5678` give one row: "It has 14 characters. A CIN has 21." CINs in the same positions work. | inspect.js:96 (`isCode` accepts an LLPIN only as a bare word) |
| FUNC-04 | Blocker | /check | `L17110MH1973PLC01978#6` | R9: not valid, or a clear note | Plain "Valid". Any symbol inside a number is dropped silently (`L17110*MH1973PLC019786`, `AAA#1234`). `AAA,1234` and `AAA⇥1234` are joined across cells into a valid LLP. `AAA-12-34` is valid. `L17110MH1973PLC019786-6`, `…_old` and `…/2023` are valid with no word about the extra text. | cin.js:72 `compact`; inspect.js:116 (whole-line fallback); inspect.js:105-107 |
| FUNC-05 | Blocker | /check | `CIN L17110MH1973PLC019786 AAB-123` | AC-62, AC-63: two rows | One row. `AAB-123` vanishes without a word. Without the leading `CIN`, a second number can still be lost, under "Other text on this line was ignored": `L17110MH1973PLC019786 U72900 KA 2010 PTC 123456` (a **valid** CIN), `AAA-1234 AAB-123`, `AAA-1234 AAB1234`, `L17110MH1973PLC019786/U72900KA2010PTC12345`, `L17110MH1973PLC019786/L1711OMH1973PLC019787`. | inspect.js:104-110 (one compact number in a cell stops the search; line 107 mutes the note after `CIN`) |
| FUNC-06 | Major | /check | `L1711OMH1973PLC019786, L1711OMH1973PLC019786`, press the second fix | AC-66: the second changes | The first changes. `AAA-O1234, AAA-O123`: the fix for the second edits the first, giving `AAA-01234`. `Strauß, L1711OMH1973PLC019786, AAA-1234` becomes `Strauß, LL17110MH1973PLC019786 AAA-1234`. | check.js:90 (first match only; `toUpperCase` changes the length of ß) |
| FUNC-07 | Major | /check | Press any fix, then Ctrl+Z | AC-66: can be undone | Nothing is undone. With FUNC-01 the lost numbers cannot be recovered. Clear cannot be undone either. | check.js:92, 103 (setting `box.value` clears undo history) |
| FUNC-08 | Major | /check | `1⇥Acme⇥U72900KA2010PTC123456⇥31-Mar-2021` | AC-61: one row | An extra "Not valid" row: `31MAR2021`, "It has 9 characters. A CIN has 21." Also `Estd 1973`, `FY 2024`, `KA 2010`, `Unit 3456`, `Rs 1234`, `Tel 022-12345678`, `INV-00123`. Extra **valid LLP** rows from `INR 5000`, `USD 1000`, `Apr 2020`, `ISO 9001`, `INV-2024`. Wider than the known L57. | inspect.js:50-51, 112-113; cin.js:136 |
| FUNC-09 | Major | /check | `U729002010PTC123456` (no state) | AC-52: names the part | Only "It has 19 characters. A CIN has 21." Same when the year, type, number or industry code is missing. | inspect.js:81-82 |
| FUNC-10 | Major | /check | `X1711OXX2099ABC000000` | AC-52: all six faults | Two named (X, letter O). State XX, year 2099, type ABC and the zeros appear only after those are fixed. `U7290KAR2010PTC123456` blames only character 6 and never the 3-letter state. `U72900KA2010PTC12#456` says "20 characters" for 21 typed and never mentions `#`. | inspect.js:67-78 |
| FUNC-11 | Major | /check | Check a list, delete everything, paste a new list (or press Ctrl+Z) | AC-65: results follow edits | No results until Check is pressed again. | check.js:64-66 (`checked = false`) |
| FUNC-12 | Major | /check | 1,000 CINs checked, then type | AC-65, C06: smooth typing, 1 s | Each key blocks the page for 0.25 to 0.32 s here, and for about 3 s with the processor slowed 4 times (a cheap phone). | check.js:85 and 46-52 (the table is rebuilt on each edit) |
| FUNC-13 | Major | /check | 1,000 CINs, then one line holding 3 more | AC-64: "3 more were not checked" | "1 more was not checked." After the limit it counts lines, not numbers. | inspect.js:127 |
| FUNC-14 | Major | /check | `Company Name,CIN,State`; `Corporate Identification Number (CIN)`; `LLP Identification Number` as line 1 | AC-63: heading | Counted as not valid. Wider than the known L44. A second heading further down is also counted as not valid. | inspect.js:8, 128 |
| FUNC-15 | Minor | /check | `L72900KA2010FTC123456`, `…GAT…`, `…ULT…` | R10: note on a listed private company | No note. PTC, OPC and NPL have one, but for OPC it says "private or not-for-profit" and does not name one-person companies. | cin.js:211 |
| FUNC-16 | Minor | /check | One line of 100,000 characters (`A ` repeated) | True count | "This line has 4999 characters." 100,000 digits are shown as 5,000 digits in a row 2,300 px tall. | inspect.js:31-32 |
| FUNC-17 | Minor | /check | The same CIN three times | Total makes repeats clear | "3 numbers checked: 3 valid". Only the row notes mention repeats. `hello` is "1 number checked". A repeated PAN or name is not pointed out. | check.js:42; inspect.js:132 |
| FUNC-18 | Minor | /check | `L17110MH1973PLC019786 / U72900KA2010PTC123456` | No note | "Other text on this line was ignored" when there is only a slash (also ` & ` and ` - `). | inspect.js:107 |
| FUNC-19 | Minor | /check | `AAA-I234` | Names the letter I | "The second part should be 4 digits. Here it is I234." `AAA-1234567` is told "A CIN has 21", and `+91 98765 43210` "looks like an Aadhaar number". | inspect.js:54-56, 34; cin.js:142 |
| FUNC-20 | Minor | /check | 5 MB, 140,000 lines | L67: 2 s | About 2.8 s, page frozen meanwhile. 20,000 lines take 0.6 s. | inspect.js:125 |
| FUNC-21 | Minor | /company | Open `/company?q=100%` | A page | Raw text `{"error":"bad-request"}`. An address over 4,096 characters gives `{"error":"too-long"}`. | server.js:83, 85 |
| FUNC-22 | Minor | /company | Search `infosys`, then `wipro`, then Back | Infosys again | An empty search page. Box, address and result do agree. | company.js:238 (editing overwrites the history entry) |
| FUNC-23 | Minor | /company | `Abcdef Ghijkl Mnopqr Stuvwx Yzabcd Efghij Klmnop Qrstuv Limited` | AC-11: names the query | "That name is not in our data". Names over 60 characters are not repeated. | company.js:149 |
| FUNC-24 | Minor | /company | `L85110KA1981PLС013115` (Cyrillic С), `L85110KA1981PLC#013115` | AC-23: says so | Opens Infosys without saying that a character was changed. | cin.js:71-72 |
| FUNC-25 | Minor | data | `data/sample.json` | AC-30: every record has a source | One source line covers the file. No record says which site it came from. | data/sample.json |

**Known faults confirmed:** L38 (Cyrillic letters pass with no note, also `ААА-1234`), L44, L56 ("This is not a CIN or an LLPIN."), L57.

## Criteria

| AC | Answer | Evidence |
|---|---|---|
| 04 | Yes | The demo list gives the same three answers on `/check`. Reliance matches its record. |
| 05 | Yes | Mouse, keyboard, touch, reduced motion, and with the transition feature removed. The box has focus on desktop. |
| 11 | No | FUNC-23 |
| 12 | Yes | Letter, delete, cut, paste, undo and Clear each removed the card. |
| 13 | Yes | Never together in R01 and R02 (40 runs). |
| 14 | Yes | R01 20/20, R02 20/20 |
| 15 | Yes | Resting the mouse 20/20, arrow key 20/20, letter after arrow 20/20 |
| 16 | Yes | E06, E31, E58 |
| 17 | Yes, in part | Pasted and typed: 101 of 101 agree. Drop and autofill were not tested here. |
| 18 | Yes | R11 to R15: 11 bad replies, offline, stopped server and no answer. None read as "not found". |
| 19 | Yes | `U99999KA2024PTC999999` gets no tick and no such claim. |
| 20 | Yes, in part | Cards opened for 7 of the 16 records. MCA addresses are well formed; not opened, by rule. |
| 22 | No | E51 only (FUNC-24). `limited` gets "Add a more specific word" where the charter says a list; I accept that as better. |
| 23 | No | FUNC-24 |
| 24 | Yes | R05, R06 |
| 25 | Yes | Slowest message 8.6 s. Text kept and retry worked each time. |
| 26 | Yes | R09, R10, reload. See FUNC-22. |
| 30 | No | FUNC-25. Counts agree (16), no duplicates, CIN parts match the other fields. LLP, old-name and typo search work. |
| 49 | Yes | Starts with no packages and no `register.db`, obeys PORT, clear message if the port is taken, 190 tests pass. Node 22.13 itself not tested. |
| 51 | No | FUNC-03, FUNC-04, L38 |
| 52 | No | FUNC-09, FUNC-10, FUNC-19, L56 |
| 53 to 58 | Yes | Every state, registrar and type code, both listings, years 1850 to 2026. LLP cells say "Not shown in an LLPIN". |
| 60 | No | FUNC-02, FUNC-05 |
| 61 | No | FUNC-08, FUNC-14, L44 |
| 62 | No | FUNC-03, FUNC-05 |
| 63 | No | FUNC-02, FUNC-05, FUNC-14, FUNC-17 |
| 64 | No | FUNC-13. Speed is fine: 1,000 numbers in about 0.35 s. |
| 65 | No | FUNC-11, FUNC-12 |
| 66 | No | FUNC-01, FUNC-06, FUNC-07 |

## Sequences that passed

C01, C02, C07 (one table), C08 (both empty after reload and Back, so the list must be pasted again), C11, C14, real mouse drag into the box, the sample button, and the filter buttons (they survive edits and reset on Check). C03 passes except for FUNC-11. C12 and C13: the year limit uses the visitor's own device clock and time zone. At 00:30 on 1 January in India, a visitor in Los Angeles is still told that 2027 is in the future.
All internal links and anchors work. No page asked any outside host for anything.

## Not tested

Firefox, Safari, real phones and phone autocorrect. A real input-method editor (R17 used a made-up key event). Node 22.13. Two tabs on `/company` (R19). Dropped text and autofill on `/company`. The MCA links themselves. Whether the state and type code lists match the MCA's own; there is no official list in the project to compare with.

Scripts, logs and screenshots: `C:/Users/zerfe/AppData/Local/Temp/claude/s/213918120238/scratchpad/qa-func`. That is a temporary folder; only this report was written to the project.

# Round 4

31 December 2026, to 23:48. Port 4202, Chromium. The files changed while I tested (`check.js` at 23:36 and 23:45, `cin.js` at 23:44), so I restarted twice. Every finding below was reproduced on the 23:45 build.

**Result: not ready.** No blockers, 3 majors, 9 minors.

| ID | Severity | Steps | Expected | Actual | Likely line |
|---|---|---|---|---|---|
| FUNC-39 | Major | Search `Dr. Reddy's Laboratories`, `Dr Reddys Laboratories Ltd` or `Mrs. Bectors Food Specialities Limited` | The company opens: we hold all of them | "is not in our data", with no suggestion. Only the exact register spelling, with no space after the dot, works. Six names have this shape, for example `J.G.CHEMICALS` and `K.S.OILS`. | register.js:15 deletes dots, so `DR.REDDY'S` is indexed as `DRREDDYS` |
| FUNC-40 | Major | Open `L32100GJ1996PLC030976` (Vodafone Idea) and read the timeline | R25: the date belongs to the status, so 26 July 2024 is a cancellation | "26 July 2024. GST registration took effect. In Lakshadweep." The GST list on the same page shows that number as Cancelled since that day. Affects 18 cancelled, suspended or inactive numbers at 12 companies, Tata Steel and Eternal among them. | record.js:105-108 ignores `g.status` |
| FUNC-41 | Major | 1280x700, a list of 10, Reliance on line 9. Double-click its company link while the reply is slow | The company opens | The second click lands on the footer's "CIN Check" link and opens the landing page. Back shows the company, but the list is gone. Seen with clicks up to about 110 ms apart at 1280x700, and 90 ms at 1366x768 and 1536x730. With an instant reply it needs clicks under 60 ms apart. | check.js:32, 108: the page gets shorter, then scrolls smoothly, so the footer passes under the pointer |
| FUNC-42 | Minor | Open `L40100GJ1996PLC030533` (Adani Power) | Nothing dated after "the latest date our data covers" | "5 August 2026. This is the latest date our data covers." is followed by "7 September 2026. GST registration took effect." The GST section also says "as on 5 August 2026". Six companies. | record.js:110, 132 |
| FUNC-43 | Minor | Let the first `/names.json` request fail, then press Check again | Names appear | The second request succeeds, but the rows still say "Look up this company". After a 500 or 429 reply it is never asked for again. The look-up links do work. | list.js:16 (`loaded` does not change, so rows are not redrawn); check.js:63 |
| FUNC-44 | Minor | Open `U74210MH1974PLC017644` (Hindustan Dorr Oliver), question "Is it listed?" | An answer that fits its CIN | "Yes. The first letter of its CIN also shows this: L means listed." The CIN starts with U, and the page says so higher up. | record.js:142 |
| FUNC-45 | Minor | Search `Mar-2021` alone | R18: valid, with a note that it may be a date | "MAR-2021 is a valid LLPIN", with no note. In a list the note appears. | service.js:20 sends no notes for an LLPIN |
| FUNC-46 | Minor | Check `CIN` or `LLPIN` alone | "There is only a heading here" | "Enter at least 2 characters. One letter matches too many companies." | cin.js:112, after the label is removed |
| FUNC-47 | Minor | Search `L85110KA1981PLС013115` (Cyrillic С) | AC-23: the page says a letter was read as English | It opens Infosys and says nothing. The text exists but can never show. | check.js:99 cleans the box before line 114 looks at it |
| FUNC-48 | Minor | Search `M/s Infosys Limited` | Infosys: "M/s" is a common prefix on Indian invoices | "is not in our data" | register.js:15 |
| FUNC-49 | Minor | Search `Infosys`, check a list, press Back, then Forward | The list is there again | An empty start page. The list must be pasted again. The same happens after reloading an opened company and pressing Back (known from round 1, C08). | check.js:160, 163 |
| FUNC-50 | Minor | Slow `/names.json`: move by keyboard to a row's link before the names arrive | Focus stays on the link | Focus is lost to the page, because the row is redrawn. | list.js:16, 96 |

**Passed**
- About 65 inputs for one search or a list, including blank lines, tabs, two numbers on a line, wrong CINs, LLPINs with no hyphen, 20,000 characters, symbols and emoji. No list, wrong number or PAN was sent.
- Every valid row offers its company. Back, Forward, "Back to your list", editing with a company open, and a similar company all return to the right row. 1,000 real companies are checked and named in about 1 s, and Back returns to row 901.
- Failed, busy, broken and 8-second replies from a list: the right message, the list kept, and "Try again" works.
- 37 company pages against `data/sample.json`: names, status, dates, age, capital, former names, registrar, state, GST numbers, active counts and timeline order. No mismatch apart from the wording in FUNC-40, 42 and 44. All 2,171 companies open when searched by their exact name.
- Infosys, Tata, Zomato, Reliance, `&`, `Ltd`, typing mistakes, suggestions by mouse and keyboard, filters, corrections and Undo.

**Not tested:** Firefox, Safari, real phones, the MCA and GST sites behind the links, whether the source data itself is right, `npm test` and `qa/e2e.py`.
