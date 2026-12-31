# Issue log

QA seats send rows to the orchestrator in their report. Only the orchestrator and the lead developer edit this file, so that seats do not overwrite each other.

Full steps, expected results and evidence are in the `report-*.md` files. `report-UI-round-4.md` is the newest design report.

**1 January 2027:** "Fixed (awaiting retest)" means the lead developer fixed it and the automated checks pass. No separate tester has looked again since. Issues about the timeline and GST numbers no longer apply, because both are gone.

| ID | Severity | Seat | Where | Problem | Status |
|---|---|---|---|---|---|
| SEC-01 | Blocker | SEC | `/check` | numbers vanish from a long line | Duplicate of FUNC-02 |
| SEC-02 | Blocker | SEC | `/company` | private numbers are sent when written in some common ways | Fixed (awaiting retest) |
| SEC-03 | Blocker | SEC | `/company` | the plain form sends a PAN when the script has not run | Closed (retested in round 2) |
| SEC-04 | Major | SEC | `/company` | most of a PAN is sent while it is being typed | Closed (retested in round 2) |
| SEC-05 | Major | SEC | API | one visitor can stop the site for everyone | Fixed (awaiting retest) |
| SEC-06 | Major | SEC | server | connections that never read the answer are never closed | Closed (retested in round 2) |
| SEC-07 | Major | SEC | low real risk | some error replies have no security headers | Closed (retested in round 2) |
| SEC-08 | Major | SEC | `/check` | no message when the script is blocked | Closed (retested in round 2) |
| SEC-09 | Major | SEC | importer | damaged files replace good data and report success | Fixed (awaiting retest) |
| SEC-10 | Minor | SEC | importer | fails at the last step while the site is running (Windows) | Closed (retested in round 2) |
| SEC-11 | Minor | SEC | all pages | the data source text goes into pages as markup | Closed (retested in round 2) |
| SEC-12 | Minor | SEC | `/check` | some pastes freeze the page for about 3 seconds | Duplicate of FUNC-20 |
| SEC-13 | Minor | SEC | server | a badly encoded page address shows raw code | Duplicate of FUNC-21 |
| FUNC-01 | Blocker | FUNC | /check | `AAA-1234, L1711O MH 1973 PLC 019786, U72900KA2010PTC123456` (two spaces inside the CIN), then press the offered fix gave: The whole line becomes `L1… | Closed (retested in round 2) |
| FUNC-02 | Blocker | FUNC | /check | 700 LLPINs on one line with single spaces; 300 CINs the same way gave: 555 of 700 answered, no message at all. 227 of 300 answered; the only hint is… | Closed (retested in round 2) |
| FUNC-03 | Blocker | FUNC | /check | `Beta LLP (AAA-1234)` gave: "Not valid. This is not a CIN or an LLPIN." Same for `Beta LLP [AAA-1234]`, `Beta LLP LLPIN:AAA-1234`, `https://example.c… | Closed (retested in round 2) |
| FUNC-04 | Blocker | FUNC | /check | `L17110MH1973PLC01978#6` gave: Plain "Valid". Any symbol inside a number is dropped silently (`L17110*MH1973PLC019786`, `AAA#1234`). `AAA,1234` and `… | Closed (retested in round 2) |
| FUNC-05 | Blocker | FUNC | /check | `CIN L17110MH1973PLC019786 AAB-123` gave: One row. `AAB-123` vanishes without a word. Without the leading `CIN`, a second number can still be lost, u… | Closed (retested in round 2) |
| FUNC-06 | Major | FUNC | /check | `L1711OMH1973PLC019786, L1711OMH1973PLC019786`, press the second fix gave: The first changes. `AAA-O1234, AAA-O123`: the fix for the second edits the… | Closed (retested in round 2) |
| FUNC-07 | Major | FUNC | /check | Press any fix, then Ctrl+Z gave: Nothing is undone. With FUNC-01 the lost numbers cannot be recovered. Clear cannot be undone either. | Closed (retested in round 2) |
| FUNC-08 | Major | FUNC | /check | `1⇥Acme⇥U72900KA2010PTC123456⇥31-Mar-2021` gave: An extra "Not valid" row: `31MAR2021`, "It has 9 characters. A CIN has 21." Also `Estd 1973`, `FY 20… | Fixed (awaiting retest) |
| FUNC-09 | Major | FUNC | /check | `U729002010PTC123456` (no state) gave: Only "It has 19 characters. A CIN has 21." Same when the year, type, number or industry code is missing. | Closed (retested in round 2) |
| FUNC-10 | Major | FUNC | /check | `X1711OXX2099ABC000000` gave: Two named (X, letter O). State XX, year 2099, type ABC and the zeros appear only after those are fixed. `U7290KAR2010PT… | Closed (retested in round 2) |
| FUNC-11 | Major | FUNC | /check | Check a list, delete everything, paste a new list (or press Ctrl+Z) gave: No results until Check is pressed again. | Closed (retested in round 2) |
| FUNC-12 | Major | FUNC | /check | 1,000 CINs checked, then type gave: Each key blocks the page for 0.25 to 0.32 s here, and for about 3 s with the processor slowed 4 times (a cheap ph… | Closed (retested in round 2) |
| FUNC-13 | Major | FUNC | /check | 1,000 CINs, then one line holding 3 more gave: "1 more was not checked." After the limit it counts lines, not numbers. | Closed (retested in round 2) |
| FUNC-14 | Major | FUNC | /check | `Company Name,CIN,State`; `Corporate Identification Number (CIN)`; `LLP Identification Number` as line 1 gave: Counted as not valid. Wider than the k… | Closed (retested in round 2) |
| FUNC-15 | Minor | FUNC | /check | `L72900KA2010FTC123456`, `…GAT…`, `…ULT…` gave: No note. PTC, OPC and NPL have one, but for OPC it says "private or not-for-profit" and does not name… | Closed (retested in round 2) |
| FUNC-16 | Minor | FUNC | /check | One line of 100,000 characters (`A ` repeated) gave: "This line has 4999 characters." 100,000 digits are shown as 5,000 digits in a row 2,300 px tall. | Closed (retested in round 2) |
| FUNC-17 | Minor | FUNC | /check | The same CIN three times gave: "3 numbers checked: 3 valid". Only the row notes mention repeats. `hello` is "1 number checked". A repeated PAN or nam… | Closed (retested in round 2) |
| FUNC-18 | Minor | FUNC | /check | `L17110MH1973PLC019786 / U72900KA2010PTC123456` gave: "Other text on this line was ignored" when there is only a slash (also ` & ` and ` - `). | Closed (retested in round 2) |
| FUNC-19 | Minor | FUNC | /check | `AAA-I234` gave: "The second part should be 4 digits. Here it is I234." `AAA-1234567` is told "A CIN has 21", and `+91 98765 43210` "looks like an Aa… | Closed (retested in round 2) |
| FUNC-20 | Minor | FUNC | /check | 5 MB, 140,000 lines gave: About 2.8 s, page frozen meanwhile. 20,000 lines take 0.6 s. | Closed (retested in round 2) |
| FUNC-21 | Minor | FUNC | /company | Open `/company?q=100%` gave: Raw text `{"error":"bad-request"}`. An address over 4,096 characters gives `{"error":"too-long"}`. | Closed (retested in round 2) |
| FUNC-22 | Minor | FUNC | /company | Search `infosys`, then `wipro`, then Back gave: An empty search page. Box, address and result do agree. | Closed (retested in round 2) |
| FUNC-23 | Minor | FUNC | /company | `Abcdef Ghijkl Mnopqr Stuvwx Yzabcd Efghij Klmnop Qrstuv Limited` gave: "That name is not in our data". Names over 60 characters are not repeated. | Closed (retested in round 2) |
| FUNC-24 | Minor | FUNC | /company | `L85110KA1981PLС013115` (Cyrillic С), `L85110KA1981PLC#013115` gave: Opens Infosys without saying that a character was changed. | Closed (retested in round 2) |
| FUNC-25 | Minor | FUNC | data | `data/sample.json` gave: One source line covers the file. No record says which site it came from. | Won't fix for the preview: the source line names where and when the records were read. The real register will have one source. |
| UI-01 | Major | UI | `/check` results, all widths (seen at 390 and 1440) | After clicking All, Valid or Not valid, the chosen label is white on pale blue (`#fff` on `#D9E4FA`, about 1.3:1) and cannot be read until the pointe… | Duplicate of A11Y-01 |
| UI-02 | Major | UI | `/check`, Check pressed with an empty box: 320x640, 360x800, 720x450, 844x390, 1280x720, 1366x640 | The reply "Paste at least one number" appears below the screen, so nothing seems to happen. At 1366x640 it starts at 760 px. `S-emptymsg.png` | Closed (retested in round 2) |
| UI-03 | Major | UI | `/`, six parts, 1024 to about 1120 | "Registration number" is cut to "Registratio" whenever its panel is closed (11 px over at 1024). `S-fan-1024.png` | Closed (retested in round 2) |
| UI-04 | Major | UI | `/check` cards, 360 and 320 | A 21-character CIN breaks at a random place. At 360, "Not valid" rows lose the last digit to a new line (`L8511OKA1981PLC01311` / `5`). At 320 every… | Closed (retested in round 2) |
| UI-05 | Major | UI | `/`, 1366x640 (short laptop) | The main button is cut by the bottom edge (ends at 644 of 640) and the four step labels are out of view (they end at 695). `home-1366-first.png`. No… | Closed (retested in round 2) |
| UI-06 | Minor | UI | `/`, about 1920 to 1984 | The whole demo jumps 8 px up when step 4 starts and back when it ends, on every loop, because the bold label wraps. `S-jump.png` | Closed (retested in round 2) |
| UI-07 | Minor | UI | `/`, 320 to about 330 | In step 3, "Not valid" sticks out 10 px to the right of the demo card and the row 17 px below it. `S-demo-320.png` | Closed (retested in round 2) |
| UI-08 | Minor | UI | Not-found page, 1920, 1440, 920 | A white strip under the footer: 210 px at 1920, 30 px at 1440, 36 px at 920x800. `404-1920.png` | Closed (retested in round 2) |
| UI-09 | Minor | UI | Menu, about 430 to 919 | The open panel has up to 88 px of extra empty space at the bottom (122 px instead of 34 at 768). `menu-768-open.png` | Closed (retested in round 2) |
| UI-10 | Minor | UI | `/check`, every width | The verdict text sits 5 px below the text of its row. `zoom-row.png` | Closed (retested in round 2) |
| UI-11 | Minor | UI | `/company` compared with `/check` | The main button is blue, outlined, with 16 px corners and 68 px high on one page, and a white pill 56 px high on the other | Closed (retested in round 2) |
| UI-12 | Minor | UI | `/company`, `/check`, `/` | CINs appear in ordinary type where 0 and O look alike: the "U85110... is not in our data" heading, "Result for", the empty reply on `/check`. The LLP… | Fixed (awaiting retest) |
| UI-13 | Minor | UI | Menu on `/`, 390 | "How it works" goes to the top of the page. The demo starts 735 px lower, so the link seems to do nothing. `menu-how.png` | Closed (retested in round 2) |
| UI-14 | Minor | UI | Footer, all pages | It gives the data date but does not name the source (AC-10) | Closed (retested in round 2) |
| UI-15 | Minor | UI | `/data` and not-found page, 1440 | The text starts at 335 px. The logo, footer and every other page start at 125 px. These pages also lack the blue header band | Closed (retested in round 2) |
| UI-16 | Minor | UI | `/`, six parts, 1440 | The open panel's heading is about 11 px under the large code, against about 25 px at 1024. "019786" also sits 11 px from its panel's right edge, with… | Closed (retested in round 2) |
| UI-17 | Minor | UI | `/check` table, 1024 | "Not shown in an LLPIN" wraps to four lines in the Year column. At 1440 a long line of nonsense widens the Number column and squeezes the others. `S-… | Closed (retested in round 2) |
| UI-18 | Minor | UI | Bar on phone and tablet | Text shows on both sides of the floating bar while scrolling. Over the footer the bar is the same colour and looks like a hole in the text. `S-scroll… | Fixed (awaiting retest) |
| UI-19 | Minor | UI | Printing `/check` and `/company` | The bar prints over the content of every page, blue-band text prints pale grey, and 51 numbers take 15 pages. `S-print.png` | Fixed (awaiting retest) |
| UI-20 | Minor | UI | Text size alone at 200% (root size doubled) | The `/check` table is 242 px too wide at 1440. The Menu button is partly off the screen on `/` at 390. `S-t200.png` | Won't fix for now: browser zoom at 200% and 400% works. Text-only enlargement is rare. |
| UI-21 | Minor | UI | `/company`, 320, 360, 844x390 | The "About our data" link is 22 px high (AC-42 asks for 24) | Closed (retested in round 2) |
| UI-22 | Minor | UI | All pages | Two status colours differ from the brief: ochre `#7A4900` (brief `#8A5300`) and red `#A8231B` (brief `#B3261E`). `#B56B00` is also used | Fixed in the brief: the darker colours stay, because they are easier to read |
| A11Y-01 | Major | A11Y | `/check`, results, filter | The button just clicked shows white on #D9E4FA, **1.28:1**, for as long as the pointer stays on it. Same for all three. | Closed (retested in round 2) |
| A11Y-02 | Major | A11Y | Every page, phone menu | Focus skips all five links, lands in the page, and the menu closes. The links can only be reached with Shift+Tab. | Closed (retested in round 2) |
| A11Y-03 | Major | A11Y | `/`, six panels | Blue ring on the blue panel, **1.81:1**, at both widths. Closed panels are fine (5.14:1). | Closed (retested in round 2) |
| A11Y-04 | Major | A11Y | `/check`, Try a sample list | The button hides itself while focused. Focus drops to the page body. The next Tab lands on the All filter, past Clear and Check. | Closed (retested in round 2) |
| A11Y-05 | Major | A11Y | `/check`, fix button | Focus moves to the whole results area, which shows no ring. The next Tab goes to the All filter at the top (scroll 1608 to 307), so every fix loses t… | Closed (retested in round 2) |
| A11Y-06 | Major | A11Y | `/check`, emptying the box after a check | "6 numbers checked: 3 valid, 3 not valid" is announced for an empty box. If you wait longer, nothing is announced, and the old totals stay in the sta… | Closed (retested in round 2) |
| A11Y-07 | Major | A11Y | `/check`, more than 1,000 numbers | Announced: "1,000 numbers checked: 1,000 valid, 0 not valid". The "5 more were not checked" note is on screen only. The skipped-heading note is also… | Closed (retested in round 2) |
| A11Y-08 | Major | A11Y | `/company`, `/data`, `/`: PAN promise | `/api/suggest?q=ABCDE` is sent, which is the first five letters of the PAN, and the page then says "We did not send it anywhere." The full PAN was ne… | Closed (retested in round 2) |
| A11Y-09 | Major | A11Y | `/`, closing line | "Twenty-one characters can tell you who you are dealing with." They cannot. The card just above says that anyone can write 21 characters. | Closed (retested in round 2) |
| A11Y-10 | Major | A11Y | `/check`, a line with a company name | The row reads "Infosys Limited, Not valid", and the heading counts it as a number checked. | Closed (retested in round 2) |
| A11Y-11 | Major | A11Y | `/check`, code we do not know | "Not valid. XX is not a state code we recognise." The advice to ask the MCA first is only on `/data`. A genuine new code could be rejected. | Closed (retested in round 2) |
| A11Y-12 | Major | A11Y | `/check` and `/company`, wrong or very long input | Several replies stop at the fault, including the ones for text that is not a number and for very long lines. A CIN with four wrong characters gets 47… | Fixed (awaiting retest) |
| A11Y-13 | Major | A11Y | Windows high contrast (forced colours) | The highlighted suggestion looks the same as the others. The chosen filter looks the same as the others. The list box has no visible edge until focus… | Fixed (awaiting retest) |
| A11Y-14 | Major | A11Y | `/`, demo step 3 | The dimmed "Valid" badges measure **4.35:1** (15 px). | Closed (retested in round 2) |
| A11Y-15 | Major | A11Y | `/`, demo step 3, WCAG text spacing | The third row drops out of the panel and prints over the step buttons, at both widths (1440: row ends at 887 px, panel at 804, buttons start at 831). | Closed (retested in round 2) |
| A11Y-16 | Minor | A11Y | `/check` table | The reason cell spans five columns, so in table reading it falls under the "Company or LLP" heading. On phones it has no label. `public/js/check.js:3… | Closed (retested in round 2) |
| A11Y-17 | Minor | A11Y | `/company` | The number of suggestions is not announced. The announcement for a swapped character does not mention the correction on offer. The error is not linke… | Closed (retested in round 2) |
| A11Y-18 | Minor | A11Y | `/check` | The limit of 1,000 is not stated until someone passes it. Add it to the hint under the box. | Closed (retested in round 2) |
| A11Y-19 | Minor | A11Y | `/`, demo steps | The step buttons change only content that is hidden from screen readers, so pressing them appears to do nothing. `aria-current` is rewritten on every… | Fixed (awaiting retest) |
| A11Y-20 | Minor | A11Y | JavaScript off | Five of the six panel texts cannot be opened and the demo box is empty. At 390 px the open menu covers 336 px of the screen, over the heading and par… | Closed (retested in round 2) |
| A11Y-21 | Minor | A11Y | Text-only enlargement to 200% | Panel text overlaps and is cut off on `/`. `/check` scrolls sideways (1682 px in 1440). Browser zoom at 200% and 400% is fine, so WCAG 1.4.4 is met.… | Duplicate of UI-20 |
| A11Y-22 | Minor | A11Y | `/company`, copy fails | "Select the number to copy it", but after a search by name the card shows the CIN only in six separate boxes. `public/js/company.js:167` Show the ful… | Closed (retested in round 2) |
| A11Y-23 | Minor | A11Y | Several | Clumsy or inconsistent wording. See the table below. See below. | Closed (retested in round 2) |
| SEC-14 | Blocker | SEC | /company | A PAN with letters stuck to its end is sent | Fixed (awaiting retest) |
| SEC-15 | Major | SEC | /company | Names with a year, such as "India 2020 P Ltd", are refused as PANs | Fixed (awaiting retest) |
| SEC-16 | Blocker | SEC | /check | Codes and dates with spaces are joined into an invented CIN | Fixed (awaiting retest) |
| SEC-17 | Minor | SEC | /check | A fix right after an edit can land in the wrong place | Fixed (awaiting retest) |
| FUNC-26 | Blocker | FUNC | /check | A gap inside a part of a good CIN: not valid, with no reason | Fixed (awaiting retest) |
| FUNC-27 | Major | FUNC | /check | LLPINs that start with an everyday word are only quoted | Fixed (awaiting retest) |
| FUNC-28 | Blocker | FUNC | /check | "Acme Pvt Ltd 2010" and "Hotel Taj 2015" are called valid LLPINs | Fixed (awaiting retest) |
| FUNC-29 | Blocker | FUNC | /check | A serial number is read as part of the CIN, and a false fix is offered | Fixed (awaiting retest) |
| FUNC-30 | Major | FUNC | /check | Same as SEC-17 | Duplicate of SEC-17 |
| FUNC-31 | Major | FUNC | /check | Lines without a number use up the limit | Fixed (awaiting retest) |
| FUNC-32 | Major | FUNC | /check | Many spaced LLPINs on one line freeze the page | Fixed (awaiting retest) |
| FUNC-33 | Major | FUNC | /check | "Coca-Cola" is called not valid | Fixed (awaiting retest) |
| FUNC-34 | Major | FUNC | /check | Some GSTINs beside a CIN are called broken CINs | Fixed (awaiting retest) |
| FUNC-35 | Blocker | FUNC | /check | "AAA-1234-Acme LLP" is not recognised | Fixed (awaiting retest) |
| FUNC-36 | Major | FUNC | /check | A missing part is not named when the rest has spaces | Fixed (awaiting retest) |
| UI-23 | Major | UI | /check, 1024 to 1063 | "Maharashtra" breaks in the middle | Fixed (awaiting retest) |
| UI-24 | Minor | UI | /check, 1024 to 1279 | "No CIN found" label touches the next column | Fixed (awaiting retest) |
| UI-25 | Minor | UI | /check table | A CIN with many marks wraps | Fixed (awaiting retest) |
| UI-26 | Minor | UI | Menu, phone on its side | Extra empty space | Fixed (awaiting retest) |
| UI-27 | Minor | UI | Page change, 390 | Square corners behind the bar for a moment | Fixed (awaiting retest) |
| A11Y-24 | Major | A11Y | /check, high contrast | Focus on the chosen filter is invisible | Fixed (awaiting retest) |
| A11Y-25 | Minor | A11Y | /, high contrast | The active demo step looks like the rest | Fixed (awaiting retest) |
| A11Y-26 | Minor | A11Y | /check | Long messages repeat while editing | Fixed (awaiting retest) |
| A11Y-27 | Minor | A11Y | /check | Totals are read out twice | Fixed (awaiting retest) |
| A11Y-28 | Minor | A11Y | /company | "3 suggestions" stays after the list closes | Fixed (awaiting retest) |
| A11Y-29 | Minor | A11Y | /check | Same as FUNC-31 | Duplicate of FUNC-31 |
| A11Y-30 | Minor | A11Y | /check, over 300 rows | Rows fade while typing | Fixed (awaiting retest) |
| SEC-18 | Major | SEC | /check | Suggestions send a wrong CIN while it is typed or pasted after a name | Fixed (awaiting retest) |
| SEC-19 | Major | SEC | /check?q= | An address with a list or a wrong CIN is looked up, though the box would check it in the browser | Fixed (awaiting retest) |
| SEC-20 | Minor | SEC | /check | The first four digits of a private number after a name are sent for suggestions | Fixed (awaiting retest) |
| SEC-21 | Minor | SEC | Server | Odd gzip and ETag requests are answered wrongly | Fixed (awaiting retest) |
| SEC-22 | Minor | SEC | / | Placeholders inside a testimonial are filled in; a sample can show a name | Fixed (awaiting retest) |
| UI-28 | Major | Client | /check, company page, list, landing page | On hover, cards show dark boxes behind their text, or the text fades out | Fixed, original animation kept |
| UI-29 | Minor | Lead | /check | The Check button widens while searching and squeezes the box; a spinner flashes on quick searches | Fixed (awaiting retest) |
| FUNC-39 | Major | FUNC | Search | Names with a dot and no space, such as DR.REDDY'S, are not found | Fixed (awaiting retest) |
| FUNC-40 | Major | FUNC | Company page | A cancelled GST number is said to have taken effect | Fixed (awaiting retest) |
| FUNC-41 | Major | FUNC | List | The second click of a double-click lands on whatever appears under the pointer | Fixed (awaiting retest) |
| FUNC-42 | Minor | FUNC | Company page | GST dates later than "the latest date our data covers" | Fixed (awaiting retest) |
| FUNC-43 | Minor | FUNC | List | Company names are not asked for again after a failure | Fixed (awaiting retest) |
| FUNC-44 | Minor | FUNC | Company page | A listed company with a U number: the answer says its CIN starts with L | Fixed (awaiting retest) |
| FUNC-45 | Minor | FUNC | Search | "Mar-2021" alone has no note that it may be a date | Fixed (awaiting retest) |
| FUNC-46 | Minor | FUNC | Search | "CIN" alone gets the reply for one letter | Fixed (awaiting retest) |
| FUNC-47 | Minor | FUNC | Search | No note when a letter from another alphabet was read as English | Fixed (awaiting retest) |
| FUNC-48 | Minor | FUNC | Search | "M/s" before a name stops it from being found | Fixed (awaiting retest) |
| FUNC-49 | Minor | FUNC | List | Forward does not bring a list back. After a reload it still does not, by design: the list is never stored | Fixed (awaiting retest) |
| FUNC-50 | Minor | FUNC | List | Focus is lost when names arrive | Fixed (awaiting retest) |
| A11Y-31 | Major | A11Y | /check | Focus is lost when the pressed link is replaced by the result | Fixed (awaiting retest) |
| A11Y-32 | Minor | A11Y | Menu | The selected item's shape has too little contrast | Fixed (awaiting retest) |
| A11Y-33 | Minor | A11Y | Company page | Print leaves out dates, GST numbers and answers | Fixed (awaiting retest) |
| A11Y-34 | Minor | A11Y | Questions | Answers slide with reduced motion on | Fixed (awaiting retest) |
| A11Y-35 | Minor | A11Y | /check | Same as FUNC-46 | Duplicate of FUNC-46 |
| A11Y-36 | Minor | A11Y | /check, 360 px and less | The end of a CIN is cut off in the box | Fixed (awaiting retest) |
| A11Y-37 | Minor | A11Y | /check | One wrong number: the announcement does not say what is wrong | Fixed (awaiting retest) |
| A11Y-38 | Minor | A11Y | /check | A list typed by hand: its first line can be sent as a suggestion while the hint says otherwise | Fixed (awaiting retest) |
| A11Y-39 | Minor | A11Y | /, high contrast | Quote mark covers a letter, and the signs on questions vanish | Fixed (awaiting retest) |
| A11Y-40 | Minor | A11Y | List, phone | "See details" is too short to tap. The label stays, because there is no company page to view | Fixed (awaiting retest) |
| A11Y-41 | Minor | A11Y | Phone menu | Focus ring is cut off | Fixed (awaiting retest) |
| A11Y-42 | Minor | A11Y | /check | "Company" said of an LLP, and a stray "On the register." | Fixed (awaiting retest) |
| LEAD-01 | Minor | LEAD | List | Pressing Back twice quickly returns a few lines off | Fixed (awaiting retest) |
| UI-30 | Blocker | UI | Menu, 768 and 859 | In some runs the whole screen is plain light blue while a page changes | Fixed (awaiting retest) |
| UI-31 | Blocker | UI | Menu, all widths | A square block shows behind the round ends of the bar during page changes | Fixed (awaiting retest) |
| UI-32 | Major | UI | /check or /data to a section of / | The page arrives at the top and races down | Fixed (awaiting retest) |
| UI-33 | Major | UI | /, 960 to 1340 | Names in closed testimonials are cut or split | Fixed (awaiting retest) |
| UI-34 | Major | UI, client | /check | No space above the footer | Fixed (awaiting retest) |
| UI-35 | Major | UI | Company page, up to 1023 | With three facts, the fourth tile is a solid block | Fixed (awaiting retest) |
| UI-36 | Minor | UI | /check | Long text shows again beside "Clear" | Fixed (awaiting retest) |
| UI-37 | Minor | UI | /, 1000 and up | Panel labels and names jump between one and two lines | Fixed (awaiting retest) |
| UI-38 | Minor | UI | All pages, 768 and up | Lines longer than 80 characters | Fixed (awaiting retest) |
| UI-39 | Minor | UI | /, 390 | The demo card shrinks at step 4 | Fixed (awaiting retest) |
| UI-40 | Minor | UI | /, 390 | An opened testimonial snaps open | Fixed (awaiting retest) |
| UI-41 | Minor | UI | /check, 700 to 1099 | A list is one tall column of facts | Fixed (awaiting retest) |
| UI-42 | Minor | UI | /check | Company names are in capitals; the Reliance address is misspelt | Address fixed. Capitals: won't fix, because the register writes names that way and changing them would spoil names such as ITC |
| UI-43 | Minor | UI | Several widths | Odd line breaks in "Copy CIN", the main button and the demo steps | Fixed (awaiting retest) |
| LEAD-02 | Major | LEAD | Links to a section of / | The top of the page shows for a frame or two before the section | Fixed (awaiting retest) |
| LEAD-03 | Minor | LEAD | /check, 320 | A full CIN is cut off after Clear appears | Fixed (awaiting retest) |

## Severity

- **Blocker**: shows the wrong company; says or implies a company is unregistered because it is not in our data; sends or stores a sensitive number; runs injected script; exposes files; crashes the server; stops someone from completing a search; or, on `/check`, loses a number, changes text the visitor did not choose to change, or gives a wrong verdict.
- **Major**: an acceptance criterion fails, but there is a way round it, or it affects one width, browser state or input type. Includes any WCAG AA failure and any misleading message.
- **Minor**: cosmetic, or wording that is clumsy but not misleading.

If unsure between two levels, choose the higher one and say why.

## Status

Open, Fixed (awaiting retest), Closed (retested by the seat), Duplicate of ID, Won't fix (with reason).

## IDs

Seat name and number: SEC-01, FUNC-01, UI-01, A11Y-01. Never reuse an ID. Name the acceptance criterion in the Expected column, for example "AC-13: no card beside not found".
