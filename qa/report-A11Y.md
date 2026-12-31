# A11Y report: accessibility and clear wording

## Round 4

- **When:** 31 December 2026, 23:33 to 23:47 IST, on a copy at http://127.0.0.1:4204. The first pass ran on the files as they were at 23:32. Stylesheets, `check.js` and `cin.js` changed during the test, so every finding was tried again at 23:46 on the newer files. What passed was not tried again.
- **How:** Chromium through Playwright at 1366x800, 1366x640, 1024x768, 720x450 (200%), 320x256 (400%) and 390x844, plus reduced motion, forced colours (emulated) and print to PDF. Every change to the status element was logged. **No real screen reader, phone, Firefox or Safari was used.**
- **Result:** no blockers, 1 major, 11 minor. One minor (A11Y-34) was already fixed at the second try, so 1 major and 10 minor are open.

| ID | Severity | Page and state | Steps | Expected | Actual | Cause and suggestion |
|---|---|---|---|---|---|---|
| A11Y-31 | Major (WCAG 2.4.3) | `/check`, any link or button that replaces the result | Focus "Infosys Limited" under "Try one of these" and press Enter. The same happens with a company in the matches, "Similar companies", "Also found", "Did you mean" and "Try again". | Focus moves to the new result | Focus drops to the page body. At 1366x800, the next Tab after a sample link lands in the footer and skips the whole result. Opening from a list row is correct: focus goes to "Back to your list". | `public/js/check.js`, `look()`: the pressed link is removed or hidden and nothing takes focus. When focus was not in the box, focus `#co-name` or `#reply` (add `tabindex="-1"` to `#reply`). |
| A11Y-32 | Minor (WCAG 1.4.11) | Menu, current item | Open `/data`, or scroll `/` to a section. | The shape that marks the item has 3:1 against the bar | 1.65:1. The text colour hardly changes, so the shape is the only sign. | `public/css/site.css`, `.links a[aria-current]`. Use the solid sky fill with dark text that the Check button already uses. |
| A11Y-33 | Minor | Reliance page, print | Print or save as PDF without opening anything. | The full record, no dead controls | 7 timeline dates, 9 of 15 GST numbers and 8 of 9 answers are missing. "Show 7 more dates", "Show all 15", "Copy" and the jump links are printed. | Print rules in `public/css/site.css`: show `.line li[hidden]`, `.gst li[hidden]` and closed answers; hide `.gate`, `.copy`, `.jump`, `.back` and `.acts`. |
| A11Y-34 | Minor (AC-46), **fixed at 23:46** | Questions on `/` and on company pages, reduced motion | Turn on reduced motion and open a question. | Opens at once | Slides open for about 0.35 s (68 to 171 px over 9 samples). Panels and testimonials are instant. | `*` does not match `::details-content`. Add it to the reduced-motion rule in `public/css/site.css`. |
| A11Y-35 | Minor (AC-21) | `/check` | Enter `CIN`, `CIN:` or `CIN number`. | A reply that fits | "Enter at least 2 characters. One letter matches too many companies." | The label is removed before the length is counted. Say "Add the number after CIN, or enter a company name." |
| A11Y-36 | Minor | `/check`, phones 360 px wide or less, and 400% zoom | Enter one CIN. | All 21 characters can be read | The text needs 227 px. There is room for 222 px at 360 and 182 px at 320, so the last characters are cut off. Long names are cut at every phone width. | `white-space:pre` with `overflow:hidden` in `public/css/tool.css`. Let one line wrap (`pre-wrap`) and grow the box to fit. |
| A11Y-37 | Minor | `/check`, one wrong number | Enter `L17110MH1973PLC01978`. | The status says what is wrong and the box is marked invalid | Only "1 number checked: 0 valid, 1 not valid". `aria-invalid` is not set, although it is for a PAN or an empty box. | For a single number, add the first problem to the announcement and set `aria-invalid`. |
| A11Y-38 | Minor (honesty) | `/check`, a list typed by hand | Type `Wipro Limited`, then a second line. Or type `AAB-4821`, then a second line. | "A list is ... not sent" stays true | The first line is sent while it is typed: up to `suggest?q=Wipro%20Limited`, and `AAB-` (it was `AAB-48` in the first pass). A CIN sent only `L1` and `L17`. Pasted lists send nothing. | Do not suggest for text that starts like an LLPIN or CIN, and say in the hint that names are looked up as you type. `/data` already says so. |
| A11Y-39 | Minor | `/`, forced colours | Look at the open testimonial and the questions. | Whole text, and a sign for open or closed | The top of the first letter is cut off ("We" reads "vve"). The plus and minus signs disappear. | The quote mark's text backing covers the letter: hide it in forced colours. Draw the plus sign with a border or text. |
| A11Y-40 | Minor (AC-42) | `/check` list on a phone | Look at a valid number we do not hold. | About 44 px for the row's main link, and one name for one action | "See details" is 83x28 px. The same action is called "View company" in other rows. | `.open-co.plain` in `public/css/list.css`: add padding on touch screens. Use one label. |
| A11Y-41 | Minor | Phone menu | Open the menu and Tab through it. | A whole focus ring | The left side of the ring is cut off on every link. It can still be seen. | `.links` hides overflow. Use `outline-offset:-3px` there. |
| A11Y-42 | Minor (wording) | `/check` | Enter `AAA-9999`. Open "Is it active?" on the Reliance page. | Right word, whole sentences | "we have no record of the company" is said of an LLP. The answer reads "The register showed it as Active on 5 August 2026. On the register. This does not mean ...". | Say "no record of this LLP". Leave out "On the register." in the answer. |

### What passed

- **Keyboard:** every control on `/` is reached in order and none is hidden by the bar. Panels, testimonials, questions and demo steps work with Enter and Space. In the phone menu, Tab goes through all five links, and Escape closes it and returns to the button.
- **Search box:** suggestions follow the arrow keys, Escape closes them, and Enter with nothing chosen searches the text. Shift+Enter starts a list, and Enter then adds lines. "Back to your list" and the browser's Back return to the same row and scroll position.
- **Company page:** jump links focus their heading below the bar. "Show 7 more dates" focuses the first new date, and "Show all 15" focuses the first new Copy button.
- **Status:** "3 suggestions", "Looking" then the result, one message per list check, errors in full, "Copied", "Cleared".
- **Contrast:** lowest text 5.14:1 (links on pale blue), pills 5.68:1, placeholder 5.37:1, and no hover state below 5.14:1 once settled.
- **Target size:** nothing under 24 px except links inside a sentence.
- **Zoom and spacing:** no sideways scrolling at 200% or 400% on any page. With text spacing nothing is lost, but the first testimonial then touches the name below it at 1366 px.
- **Replies:** empty, too long (180, 300 and 6,000 characters), PAN, GSTIN, Aadhaar, email, symbols, other scripts, server error and offline are all short and say what to do.
- **Headings:** in order on `/` and on the company page. Testimonials are labelled "Sample quotes, not real customers".

## Round 2

- **When:** 31 December 2026, 17:46 to 18:00 IST, on a fresh copy at http://127.0.0.1:4184. The scripts and stylesheets on disk still matched the tested copy at the end.
- **How:** the round 1 steps again in Chromium at 1440x900 and 390x844, plus the new behaviour. **No real screen reader was used.** I read the accessibility tree and logged every change to the status element.
- **Result:** of 23 findings, 19 are fixed, 3 are partly fixed and 1 is accepted. There are 7 new findings: 1 major and 6 minor. No blockers.
- **Criteria still "no":** AC-21, AC-44 and AC-45, each for one narrow case.

### Round 1 findings

| ID | Status | Evidence |
|---|---|---|
| A11Y-01 | Fixed | A clicked filter stays white on blue, 10.65:1, under the pointer. |
| A11Y-02 | Fixed | Tab from Menu goes through all five links in order, then into the page. Escape from a link closes the menu and returns to the button. |
| A11Y-03 | Fixed | The open panel has a white ring. The tab walk flagged no panel at either width. |
| A11Y-04 | Fixed | Focus moves to the result title, with a visible ring. |
| A11Y-05 | Fixed | Focus goes to the next fix button, then to the title when none is left. The change and the new totals are announced. Undo works. |
| A11Y-06 | Fixed | Emptying the box cancels the waiting message and clears the status. |
| A11Y-07 | Fixed | "... 5 more were not checked. Paste the rest separately." is announced. |
| A11Y-08 | Fixed (wording) | The replies, `/data` and the hint are now accurate. Slow typing still sends the first five letters of a PAN (`/api/suggest?q=ABCDE`). SEC decides whether that is acceptable. |
| A11Y-09 | Fixed | "Check the number before you trust the name." is true and short. |
| A11Y-10 | Fixed | "No CIN found", not counted as a number, with a link to Find a company. |
| A11Y-11 | Fixed | "Check it with the MCA before you reject this number." is in the row. |
| A11Y-12 | **Partly fixed** | Four wrong characters now take 22 words, not 47. But two unknown codes take 36 words, because the MCA sentence is printed twice (`L85110XX1981XYZ013115`), and a number with four different faults takes 54 (`X8S11OKA2031XYZOOOOOO`). `public/js/cin.js:226-227` |
| A11Y-13 | **Partly fixed** | The highlighted suggestion and the chosen filter now show. **Not fixed:** the list box and the company box have no edge until focused, and Pause and the filter buttons have no border. The new rules in `public/css/site.css:115` are overridden by `border:0` in files that load later: `list.css:2,15`, `tool.css:6`, `home.css:58`. |
| A11Y-14 | Fixed | The dimming is gone. The badges measure 5.68:1. |
| A11Y-15 | Fixed | With text spacing, the third row ends inside the panel at both widths (605 of 634 px, and 668 of 686 px). |
| A11Y-16 | Fixed | The reason cell starts with "What is wrong:". |
| A11Y-17 | Fixed | "3 suggestions" is announced, the correction is part of the message, and the error is linked to the box. See A11Y-28. |
| A11Y-18 | Fixed | The limit is in the hint, which is tied to the box. |
| A11Y-19 | **Partly fixed** | `aria-current` changed twice in 8 s, down from 482 times. The step buttons still change only content that is hidden from screen readers. |
| A11Y-20 | Fixed | With JavaScript off, all six panels and the demo list show, the phone bar no longer covers the page, and Check is switched off with a message beside it. |
| A11Y-21 | Accepted | Text-only enlargement. Browser zoom at 200% and 400% passes. |
| A11Y-22 | Fixed | The full CIN is shown as one text on every company card. |
| A11Y-23 | Fixed | See the wording check below. |

### New findings

| ID | Severity | Page and state | Steps | Expected | Actual | Cause and suggestion |
|---|---|---|---|---|---|---|
| A11Y-24 | Major (WCAG 2.4.7) | `/check` filter, Windows high contrast | Check the sample list, then Tab to the filter already chosen. | AC-44: focus is visible | Nothing on screen changes (0 pixels). Other filters do show focus. | `public/css/site.css:115` onwards: the chosen style uses the same ring as focus and outranks it. Mark the chosen filter another way, such as an underline. |
| A11Y-25 | Minor | `/`, demo steps, Windows high contrast | Pause and choose a step. | The active step can be told apart | All four steps look the same. In normal colours it is fine. | `public/css/home.css:55` no longer makes the active step bold. Add an underline for forced colours. |
| A11Y-26 | Minor | `/check`, editing a mixed list | Check a list with a heading, names, repeats and too many numbers. Then edit it. | AC-70: short updates while editing | The full message is repeated after every pause: 37 words here, and 47 on the first check. A plain list takes 8. | `public/js/check.js:84,128`. While editing, announce only the totals. |
| A11Y-27 | Minor | `/check`, sample button and last fix | Press the button. | One clear message | The totals are given twice: focus lands on the title, which contains them, and the status says them again. | `public/js/check.js:144,149`. Leave the totals out of the status when focus moves to the title. |
| A11Y-28 | Minor | `/company` | Type `tata`, then `zz`. | The status matches the list | The list closes, but the status still says "3 suggestions" and nothing is announced. | `public/js/company.js:244` clears the status only when a result is showing. Clear it in `closeOptions`. |
| A11Y-29 | Minor, for FUNC | `/check`, over the limit | Check two company names and 1,000 numbers. | R13: the limit counts numbers | "998 numbers checked", beside "We check 1,000 numbers at a time. 2 more were not checked." Lines with no number use up places. | `public/js/inspect.js:259` |
| A11Y-30 | Minor (it lasts only while typing) | `/check`, more than 300 rows | Type in the box. | AC-45: 4.5:1 | The rows fade to 2.84:1 (grey text) and 4.03:1 (dark text) until 0.18 s after the last key. | `public/css/list.css:20`. Remove the fade. |

### New behaviour that passed

- **Rows updated in place:** after 60 random edits (added, removed, changed and shuffled lines), the title, notes, filters, rows, labels and roles were the same as a fresh render every time. The fix button's name follows its line when lines are added above it.
- **Table:** explicit roles, every row covers eight columns, and Chromium gives the same reading at both widths. The merged LLP cell reads "Not shown in an LLPIN", with the label "Listing, state, year" on phones.
- **Reply under the box:** 12 px below the box, in view, announced once, linked to the box, and removed on the next key. The box is marked as invalid while it shows.
- **Script does not load:** both tools show their message after about 2.5 s and keep the button switched off.
- **Suggestions:** announced as a count. The combobox still follows the pattern, with nothing highlighted until an arrow key is pressed.
- **Print:** results keep their labels, with no buttons or bar. Checked as an emulated page 794 px wide, not on paper.
- **Pause and steps:** Space and Enter work, the frame freezes, and it stays paused after choosing a step or scrolling away.
- **Reduced motion:** nothing moved, no animation ran, and the page change had no wipe.
- **Tab order, skip link, headings, titles, ids, target sizes:** as in round 1, with no new problems.

### Contrast of what is new

| Item | Ratio |
|---|---|
| Filters: chosen / not chosen | 10.65 / 9.31 |
| "No CIN found" / "Valid" / "Not valid" labels | 6.71 / 5.68 / 6.14 |
| Link to Find a company | 5.87 |
| Placeholder, both pages | 5.37 |
| Reply under the box, and the "has not loaded" message | 15.95 |
| Logo mark over the bar on white: white part / sky part | 13.79 / 7.60 |
| Demo steps: active / others | 15.71 / 6.15 |
| Menu links dimmed by hover, bar over white | 6.28 |

### Wording check, line by line

| Round 1 item | Now | Verdict |
|---|---|---|
| Closing line | Check the number before you trust the name. | Good |
| A name in the list | No CIN found. There is no CIN or LLPIN on this line. Look up a name with Find a company. | Good |
| Unknown code | We do not recognise the state code "XX". Check it with the MCA before you reject this number. | Good. Merge the two sentences when both codes are unknown. |
| Very long line | This line is too long to be a CIN or an LLPIN. Put one number on each line. | Good |
| Too short or long | Text unchanged. The line above the table now says to compare the marked part with your document. | Good |
| Many wrong characters | Characters 6, 16 and 21 are letters. They should be digits. | Good |
| Over the limit | Announced in full | Good |
| Hint under the box | Up to 1,000 numbers at a time. Your list is checked in this browser and is not sent to us. | Good |
| PAN and other private numbers | We did not search for it. | Good |
| `/data`, privacy | what you type is sent to our server as you type / A complete PAN, GSTIN, Aadhaar or DIN number is recognised in your browser and is not sent. | Good |
| `/`, PAN card | Paste a PAN, GSTIN or Aadhaar number in your list and we tell you what it is. | Good |
| Not found | It may still be registered. This preview holds only 16 records. | Good |
| Not found, announced | It may still be registered. You can confirm on the MCA website. | Good |
| Incomplete CIN | That CIN is too short. ... Check it against your document. | Good |
| One part wrong | Character 11 is the letter X. The year has only digits. | Good. It still names only the first fault. |
| Empty, `/company` | Enter a company name, CIN or LLPIN | Good |
| Several CINs | Search one at a time. Choose which to find first. | Good |
| LLPIN format | three letters and four digits, usually with a hyphen between them | Good |
| Struck off | Removed from the register. Confirm its current status with the MCA. | Good |
| Status date | As we read it on 31 December 2026 | Good |
| New: possible date or reference | This could also be a date, an amount or a reference. Make sure it is an LLPIN. | Good. This closes the round 1 note on `Mar-2021`. |
| New: symbol in a number | It contains "@". A CIN has only letters and digits. | Good |
| New: extra text | Not checked on this line: Reliance | Good |

### Criteria, answered again

| AC | Answer | Evidence |
|---|---|---|
| AC-21 | **No, narrowly** | Empty, wrong and very long input each get their own reply with a next step. Only numbers with two unknown codes (36 words) or four different faults (54) pass 30 words. AC-52 asks for every fault to be named, so the client may accept this. |
| AC-27 | Yes | The notice is on `/company`, in every "not found" reply I triggered, and on `/data`. |
| AC-29 | Yes | The two unsupported claims are gone. |
| AC-43 | Yes | Every control is reached in order, with no trap, and focus is no longer lost. |
| AC-44 | **No, narrowly** | Only in Windows high contrast (A11Y-24). In normal colours every control shows its focus. |
| AC-45 | **No, narrowly** | Only while typing in a list of more than 300 rows (A11Y-30). |
| AC-46 | Yes | Nothing moved, and the four step names stay as text. |
| AC-47 | Yes | Keyboard tested. Touch not tried separately. |
| AC-48 | Yes, by the accessibility tree | See A11Y-28 for a small gap. |
| AC-59 | Yes | The explanation sits above the table, and names are no longer called "Not valid". |
| AC-70 | Yes, by the accessibility tree | One message per check and one per pause. See A11Y-26 for long ones. |

### Not tested in round 2

- Real screen readers, Firefox, Safari, real phones, a real Windows contrast theme, and printing on paper.
- Whether a phone's keyboard flashes up after the sample or fix button. Focus passes through the list box on the way to its target.
- A successful copy, and the offline and slow replies on `/company`.

---

# Round 1

The findings, messages and criteria below describe the earlier build.

- **When:** 31 December 2026, 17:16 to 17:30 IST. Own copy on http://127.0.0.1:4184. The scripts and stylesheets on disk still matched the tested copy at the end.
- **How:** Python Playwright with Chromium, at 1440x900 and 390x844 unless stated.
- **No real screen reader was used.** Screen reader statements come from Chromium's accessibility tree and a log of every change to the status element. `axe-core` was not on this machine, so checks were done by hand.
- **Severity** follows `qa/ISSUES.md`: any WCAG AA failure or misleading message is major.
- **Totals:** 0 blockers, 15 major, 8 minor.

## Findings: major

| ID | Page and state | Steps | Expected | Actual | Cause |
|---|---|---|---|---|---|
| A11Y-01 | `/check`, results, filter | Check the sample list. Click All, Valid or Not valid with a mouse. | AC-45: text at least 4.5:1 | The button just clicked shows white on #D9E4FA, **1.28:1**, for as long as the pointer stays on it. Same for all three. | `public/css/list.css:15`. The hover rule outranks the pressed rule. Limit hover to `[aria-pressed=false]`. |
| A11Y-02 | Every page, phone menu | At 390 px, focus Menu, press Enter, then Tab. | AC-43: Tab goes to the first menu link | Focus skips all five links, lands in the page, and the menu closes. The links can only be reached with Shift+Tab. | `views/nav.html:5,13` (links come before the button) with `public/js/site.js:15` (closes on focus leaving). |
| A11Y-03 | `/`, six panels | Tab to the panel that is open. | AC-44: focus ring at least 3:1 | Blue ring on the blue panel, **1.81:1**, at both widths. Closed panels are fine (5.14:1). | `public/css/home.css:78`. Use a white ring for `.fan .open button`. |
| A11Y-04 | `/check`, Try a sample list | Focus the button, press Enter. | AC-43: focus stays or moves on purpose | The button hides itself while focused. Focus drops to the page body. The next Tab lands on the All filter, past Clear and Check. | `public/js/check.js:80,100` |
| A11Y-05 | `/check`, fix button | 20 lines, two with a letter O. Tab to the first fix, press Enter, then Tab. | A25, AC-44: place kept, focus visible, change and totals announced | Focus moves to the whole results area, which shows no ring. The next Tab goes to the All filter at the top (scroll 1608 to 307), so every fix loses the reader's place. "Line 13 is now ..." is announced; the new totals are not. | `public/js/check.js:94-95`, `public/css/tool.css:23`. Move focus to the next fix button, or to the corrected row. |
| A11Y-06 | `/check`, emptying the box after a check | Type a character, then select all and delete within 0.9 s. | AC-70, AC-65: never describe text that is gone | "6 numbers checked: 3 valid, 3 not valid" is announced for an empty box. If you wait longer, nothing is announced, and the old totals stay in the status element. | `public/js/check.js:62-66`. `blank()` neither cancels the waiting message nor clears the status. |
| A11Y-07 | `/check`, more than 1,000 numbers | Paste 1,005 numbers, press Check. | AC-70: the announcement covers what was not checked | Announced: "1,000 numbers checked: 1,000 valid, 0 not valid". The "5 more were not checked" note is on screen only. The skipped-heading note is also not announced. | `public/js/check.js:42-54` returns only the title. |
| A11Y-08 | `/company`, `/data`, `/`: PAN promise | Type `ABCDE1234F` at about 3 keys a second. | Privacy wording matches the code | `/api/suggest?q=ABCDE` is sent, which is the first five letters of the PAN, and the page then says "We did not send it anywhere." The full PAN was never sent. The page also does not say that names are sent while typing, before Find is pressed. **SEC should judge the leak itself.** | `public/js/cin.js:132,155`, `public/js/company.js:215-217`, `public/index.html:74`, `public/data.html:30-31` |
| A11Y-09 | `/`, closing line | Read it. | AC-29, AC-59 | "Twenty-one characters can tell you who you are dealing with." They cannot. The card just above says that anyone can write 21 characters. | `public/index.html:82` |
| A11Y-10 | `/check`, a line with a company name | Check `Infosys Limited`. | AC-59: "not valid" describes the number, never the company | The row reads "Infosys Limited, Not valid", and the heading counts it as a number checked. | `public/js/inspect.js:35`, `public/js/check.js:29,42` |
| A11Y-11 | `/check`, code we do not know | Check `L85110XX1981PLC013115`. | Risk K13: say we do not recognise the code, and point to the MCA | "Not valid. XX is not a state code we recognise." The advice to ask the MCA first is only on `/data`. A genuine new code could be rejected. | `public/js/cin.js:206,209` |
| A11Y-12 | `/check` and `/company`, wrong or very long input | See the message table. | AC-21: 30 words or fewer, and says what to do next | Several replies stop at the fault, including the ones for text that is not a number and for very long lines. A CIN with four wrong characters gets 47 words. | `public/js/inspect.js:32,35,74`, `public/js/cin.js:189,193,196` |
| A11Y-13 | Windows high contrast (forced colours) | `/company`: type `tata`, press Down. `/check`: pick a filter. | AC-44, A17: active item and state visible | The highlighted suggestion looks the same as the others. The chosen filter looks the same as the others. The list box has no visible edge until focused. | `public/css/tool.css:19`, `public/css/list.css:2,15`, `public/css/site.css:105`. These rely on background and shadow only. |
| A11Y-14 | `/`, demo step 3 | Pause, choose "See what is wrong". | AC-45: quiet demo text at least 4.5:1 | The dimmed "Valid" badges measure **4.35:1** (15 px). | `public/css/home.css:35`. Remove the dimming, or use .9 or more and measure again. |
| A11Y-15 | `/`, demo step 3, WCAG text spacing | Apply line 1.5, letter .12em, word .16em, paragraph 2em. | A16: no loss of content | The third row drops out of the panel and prints over the step buttons, at both widths (1440: row ends at 887 px, panel at 804, buttons start at 831). | `public/css/home.css:25`, fixed height of 236 px |

## Findings: minor

| ID | Page and state | Actual | Suggested change |
|---|---|---|---|
| A11Y-16 | `/check` table | The reason cell spans five columns, so in table reading it falls under the "Company or LLP" heading. On phones it has no label. `public/js/check.js:32` | Start the cell with hidden text: "What is wrong:" |
| A11Y-17 | `/company` | The number of suggestions is not announced. The announcement for a swapped character does not mention the correction on offer. The error is not linked to the box (`aria-describedby` still points only to the hint). `public/js/company.js:54,225` | Announce "3 suggestions". Add "Did you mean ...?" to the message. Link the error. |
| A11Y-18 | `/check` | The limit of 1,000 is not stated until someone passes it. | Add it to the hint under the box. |
| A11Y-19 | `/`, demo steps | The step buttons change only content that is hidden from screen readers, so pressing them appears to do nothing. `aria-current` is rewritten on every frame (482 times in 8 s). `public/js/home.js:33` | Set the attribute only when the step changes. |
| A11Y-20 | JavaScript off | Five of the six panel texts cannot be opened and the demo box is empty. At 390 px the open menu covers 336 px of the screen, over the heading and part of the list box. | Hide these only when the `js` class is present. Do not fix the bar in place without it. |
| A11Y-21 | Text-only enlargement to 200% | Panel text overlaps and is cut off on `/`. `/check` scrolls sideways (1682 px in 1440). Browser zoom at 200% and 400% is fine, so WCAG 1.4.4 is met. | Use minimum heights in place of fixed ones. |
| A11Y-22 | `/company`, copy fails | "Select the number to copy it", but after a search by name the card shows the CIN only in six separate boxes. `public/js/company.js:167` | Show the full CIN as one text on every card. |
| A11Y-23 | Several | Clumsy or inconsistent wording. See the table below. | See below. |

**For FUNC:** `Mar-2021` comes back as a valid LLPIN with no note (risk K18, case L57).

## Wording: replacements that matter most

| Where | Now | Replace with |
|---|---|---|
| `index.html:82` | Twenty-one characters can tell you who you are dealing with. | Twenty-one characters tell you what a company claims to be. Check them first. |
| `/check`, a name or other text | Not valid. This is not a CIN or an LLPIN. | No number found. This line has no CIN or LLPIN. To look up a name, use Find a company. (Do not count it as a number.) |
| `/check`, unknown code | XX is not a state code we recognise. | We do not recognise the state code XX. Check it with the MCA before you reject this number. |
| `/check`, very long line | This line has over 5,000 characters. A CIN has 21. | This line is too long to be a CIN or LLPIN. Put one number on each line. |
| `/check`, too short or long | It has 20 characters. A CIN has 21. The registration number has 5 digits. It should have 6. | One character is missing. The registration number has 5 digits and needs 6. Check it against your document. |
| `/check`, three or more wrong characters | One sentence pair for each (47 words for four) | Characters 6, 8, 16 and 21 are wrong. Check them against your document. |
| `/check`, over the limit (announced too) | 1,000 numbers checked: 1,000 valid, 0 not valid | 1,000 numbers checked: 1,000 valid, 0 not valid. 5 more were not checked. |
| `/check` hint | Your list is checked in this browser. It is not sent to us. | Up to 1,000 numbers at a time. Your list is checked in this browser and is not sent to us. |
| `/company`, PAN | Keep PANs private. We did not send it anywhere. | Keep PANs private. We did not search for it. (Or stop sending five-letter text for suggestions, and keep the sentence.) |
| `data.html:30` | what you search for is sent to our server to find a match. | what you type is sent to our server as you type, to suggest and find matches. |
| `data.html:31`, `index.html:74` | PAN, GSTIN, Aadhaar and DIN numbers are recognised in your browser and are not sent. | A complete PAN, GSTIN, Aadhaar or DIN number is recognised in your browser and is not sent. |
| `/company`, not found | That does not mean the CIN is not registered. | It may still be registered. |
| Not found, announced | ... is not in our data. That does not mean it is not registered. | ... is not in our data. It may still be registered. Confirm on the MCA website. |
| `/company`, incomplete CIN | You entered 20 characters. A CIN has 21, so 1 is missing. | Add: Check it against your document. |
| `/company`, one part wrong | Character 11 should be a number. It is in the year part. | Character 11 is the letter X. The year has only digits. (Matches `/check`.) |
| `/company`, empty | Enter a company name or CIN | Enter a company name, CIN or LLPIN |
| `/company`, several CINs | Check one at a time. Choose which to check first. | Search one at a time. Choose which to find first. (The button says Find.) |
| `data.html:15` | A valid LLPIN has three letters, a hyphen and four digits. | A valid LLPIN has three letters and four digits, usually with a hyphen between them. (`AAA1234` is accepted.) |
| `/company`, struck off | Removed from the register. It cannot trade under this registration. | Removed from the register. Confirm its current status with the MCA. (No source for the second sentence.) |
| `/company`, status date | When we read it on 31 December 2026 | As we read it on 31 December 2026 |

## Every message collected

Words are counted from the title and text together. "Next" means it says what to do next.

### `/check`

| Trigger | Message | Words | Verdict |
|---|---|---|---|
| Empty | Paste at least one number. Enter a CIN such as L17110MH1973PLC019786, or an LLPIN such as AAA-1234. | 17 | Good |
| Heading only | There is only a heading here. Add at least one CIN or LLPIN below it. | 15 | Good |
| Totals | 6 numbers checked: 3 valid, 3 not valid | 8 | Good |
| Beside every result | Valid means the number is correctly formed. It does not prove that the company exists. | 15 | Good |
| Over the limit | We check 1,000 numbers at a time. 5 more were not checked. Paste the rest separately. | 16 | Good on screen, not announced |
| Heading skipped | The first line looked like a heading, so we skipped it. | 11 | Good |
| Letter for a digit | Character 6 is the letter "O". The industry code has only digits. (with a correction) | 12 | Good. O and 0 are told apart in words. |
| Four wrong characters | (four pairs like the one above) | 47 | Too long |
| Too short or long | It has 20 characters. A CIN has 21. The registration number has 5 digits. It should have 6. | 18 | Clear, no next step |
| First letter missing | It has 20 characters. A CIN has 21. The first letter is missing. A CIN starts with L or U. | 20 | Good |
| Wrong first letter | It starts with X. A CIN starts with L (listed) or U (unlisted). | 13 | Good |
| Unknown state or type | XX is not a state code we recognise. | 8 | Needs the MCA step |
| Future year | The year 2031 is in the future. | 7 | Clear |
| Year before 1850 | The year 1700 is too early. India began registering companies in 1850. | 12 | Clear. No source for 1850 in the project beyond ruling R9. |
| All zeros | The registration number is all zeros. | 6 | Clear |
| LLPIN wrong length | The first part has 2 letters. An LLPIN has 3. | 10 | Good |
| LLPIN wrong characters | The second part should be 4 digits. Here it is "12B4". (with a correction) | 11 | Good |
| PAN, GSTIN, Aadhaar, email, Udyam, FCRN | This looks like a PAN, not a CIN or an LLPIN. | 11 to 14 | Clear, no next step |
| DIN | This looks like a DIN, which belongs to a director, not a company. | 13 | Clear |
| Registration number only | This looks like only the last part of a CIN. A full CIN has 21 characters. | 16 | Good |
| Digits only | This has only numbers. A CIN also has letters. | 9 | Clear |
| Any other text | This is not a CIN or an LLPIN. | 8 | Replace |
| Very long line | This line has over 5,000 characters. A CIN has 21. | 10 | Replace |
| Listed private company | A private or not-for-profit company is not normally listed on a stock exchange. | 13 | Good |
| Extra text, repeats | Other text on this line was ignored. / Same number as line 1. | 7, 5 | Good |
| LLP blanks | Does not apply to LLPs / Not shown in an LLPIN | 5, 5 | Good. Read as words. |
| After a fix, after Clear | Line 4 is now L85110KA1981PLC013115. / Cleared | 5, 1 | Good, but add the totals |

### `/company`

| Trigger | Message | Words | Verdict |
|---|---|---|---|
| Empty | Enter a company name or CIN. Type a name such as Infosys, or paste a 21-character CIN. | 17 | Add LLPIN |
| One letter | Enter at least 2 characters. One letter matches too many companies. Add more of the name. | 16 | Good |
| Very long | That is too long to search. You entered 300 characters. Enter just the company name or the CIN. | 18 | Good |
| Swapped characters | Some characters look swapped. Letters and numbers such as O and 0 are easy to mix up. Check this against your document. | 22 | Good on screen. The correction is not announced. |
| Wrong length | That is not a complete CIN. You entered 20 characters. A CIN has 21, so 1 is missing. | 18 | No next step. "Not a complete CIN" is wrong when there are too many. |
| Wrong first letter | A CIN starts with L or U. Yours starts with X. L means listed and U means unlisted. | 18 | Clear |
| One part wrong | One part of this CIN is wrong. Character 6 should be a number. It is in the industry code part. | 20 | Names only the first fault, even when there are four |
| PAN | That looks like a PAN. Keep PANs private. We did not send it anywhere. Enter the company name or its 21-character CIN instead. | 23 | Not true after slow typing (A11Y-08) |
| Aadhaar, GSTIN, DIN, TAN, email | (same pattern) | 21 to 29 | Good |
| Udyam, FCRN, registration number, digits only, symbols | (same pattern) | 14 to 22 | Good |
| Other scripts | Use English letters. The register lists company names in English letters, for example Infosys Limited. | 15 | Good |
| Common words only | Add a more specific word. Words such as Private, Limited and India appear in too many names. | 17 | Good |
| Several CINs | We found 2 CINs. Check one at a time. Choose which to check first. | 14 | Button names differ |
| Not found | ... is not in our data. That does not mean the company is not registered. This preview holds only 16 records. | about 20, plus 22 of advice for names | Honest. Double negative. |
| Server, busy, network | Something went wrong on our side. / Too many searches at once. / We could not reach our service. (each with Try again) | 13 to 18 | Good. None reads as "not found". |
| Offline, slow | (read in the code only, not triggered) | 17, 17 | Good |

**Unknown state code on both pages (K15).** `/check` says "Not valid" and "XX is not a state code we recognise". `/company` says "not in our data" and gives the same sentence under "Worth a second look". The words do not contradict each other.

## Claims and their sources

| Claim | Source | Verdict |
|---|---|---|
| 16 real records, read on 31 December 2026 | `data/sample.json` holds 16; its date matches | Good |
| The sample CIN belongs to Reliance Industries Limited | Data record | Good |
| 21 characters, six parts, L and U | Plan and parser | Good |
| No check digit | Risk K14 | Good |
| State and type meanings | "Put together from published guides", as the page says | Honest. I did not check the lists. |
| Your list is not sent or saved; no cookies; nothing from other sites | On the pages I recorded: no cookies, no browser storage, no other hosts. SEC owns the full check. | Agrees |
| We do not record what you search | No logging of queries in `server.js` | Agrees |
| PAN numbers never sent | Partly untrue when typed slowly | A11Y-08 |
| Twenty-one characters tell you who you are dealing with | None | A11Y-09 |
| It cannot trade under this registration | None in the project | Replace |

No customers, awards, statistics or contact details are invented. Nothing says or implies that a missing company is unregistered or fake.

## What passed, with measurements

- **Structure:** one main heading per page, headings in order, landmarks present, `en-IN`, unique titles, no duplicate ids, no broken references. The title changes with a `/company` result.
- **Tab order:** every control on every page is reached forward and backward with no trap (phone menu aside). The skip link works on all five pages. On `/check` and `/company` at desktop size, focus starts in the box, so the skip link is reached with Shift+Tab.
- **Focus not hidden:** after scrolling settled, no focused control was fully hidden by the bar or the footer. The list box can sit partly under the bar when tabbing back to it.
- **Focus rings:** 5.14:1 or better on every other control, except that one side of the Valid filter's ring touches its dark neighbour.
- **Phone menu:** closed links cannot be focused. The button has a name and state. Escape closes it and returns focus.
- **Results table:** in Chromium the table, row, column heading and row heading roles are the same at 390 and 1440 px. On phones each value also carries its label, for example "State Maharashtra".
- **Combobox:** label, role, expanded state, controlled list, active option and selected option are all correct. Nothing is highlighted until an arrow key is pressed. Enter with no highlight searches the typed text. Escape closes the list. Down does not reopen it, which the pattern allows.
- **Announcements:** one message per check, and one message about 0.9 s after typing stops. `/company` says "Looking", then the result.
- **Contrast:** lowest passing values are 5.37:1 for placeholders, 5.68:1 for status labels, 5.98:1 for quiet features, and 5.19:1 for unlit closing words. The bar's links measure about 15:1 over white and 6.63:1 when dimmed by hover.
- **Reduced motion:** nothing moved in 2.5 s, no animation ran on panels, cards or the waiting mark, all text had its final colour, and the page change had no wipe. Turning it on mid-demo stopped the demo. The four step names stay as text; the picture shows step 4 until another step is pressed.
- **Pause:** works with Space and Enter, freezes the frame, and stays paused after scrolling away and after choosing a step. 92x44 px.
- **Target size:** nothing under 24 px except one link inside a sentence, which is exempt. Main controls are at least 44 px high. Footer links are 38 px.
- **Browser zoom at 200% and 400%:** nothing cut off, no overlap, no sideways scrolling.

## Criteria

| AC | Answer | Evidence |
|---|---|---|
| AC-21 | **No** | Several replies give no next step, and one reached 47 words (A11Y-12). |
| AC-27 | Yes | The preview notice is on `/company`, in every "not found" reply I triggered, and on `/data`. |
| AC-29 | **No** | The closing line and the PAN promise are not supported (A11Y-08, A11Y-09). |
| AC-43 | **No** | Phone menu order, and focus lost after the sample and fix buttons (A11Y-02, 04, 05). |
| AC-44 | **No** | 1.81:1 ring on the open panel, no ring on the results area, forced colours (A11Y-03, 05, 13). |
| AC-45 | **No** | 1.28:1 pressed filter, 4.35:1 demo badge (A11Y-01, 14). |
| AC-46 | Yes | Nothing moved, nothing was hidden, and the four steps are still text. |
| AC-47 | Yes | Space and Enter stop it, and it stays paused. Touch was not tried separately. |
| AC-48 | Yes, by the accessibility tree | Correct combobox, one result message, no live region in the demo. Not confirmed with a screen reader. |
| AC-59 | **No** | The explanation is in view, but a company name is labelled "Not valid" (A11Y-10). |
| AC-70 | **No** | Old totals announced for an empty box, and unchecked numbers not announced (A11Y-06, 07). |

## Not tested

- Any real screen reader (NVDA, JAWS, Narrator, VoiceOver, TalkBack).
- Firefox and Safari. The phone table relies on CSS that changes how table elements are displayed. Chromium keeps the table meaning; other browsers need their own check. Explicit table roles would remove the doubt.
- Real phones and touch, speech input, and a real Windows high-contrast theme (Chromium's emulation was used).
- A successful copy to the clipboard. The browser refused permission, so only the failure message was seen.
- The offline and slow-reply messages on `/company`, which were read in the code only.
- Whether the state and company type lists are correct against an official source.
