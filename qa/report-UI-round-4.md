# UI seat report

## Round 4

Tested 31 December 2026, 23:33 to 23:58, on port 4203, with headless Chromium only. Project files changed during the test (`site.css` 23:36, other files up to 23:54). The `/check` findings were checked again after the last change. Pictures and scripts are in `C:/Users/zerfe/AppData/Local/Temp/claude/s/213918120238/scratchpad/r4-ui/`.

**Result:** not ready to show. 2 blockers, 4 major, 8 minor. Both blockers are the client's menu complaint, and one rule fixes both.

"Tried" means the rule was added to the page in the tester's own browser and the fault went away. No project file was changed.

### Blockers

| ID | Width | Steps | What is wrong | Fix |
|---|---|---|---|---|
| UI-30 | 859, 768 | From `/check` or `/data`: Menu, then "How it works", "Reading a CIN" or "Questions" | In some runs the whole screen, logo and menu included, is plain light blue for 0.6 to 0.9 s. At 859, `/check` to "Reading a CIN" went blank in 4 of 4, 0 of 4, 1 of 5, 1 of 8 and 5 of 8 runs. Not seen at 390 (11 runs) or 1440 (12 runs). `blank/`, `ab.txt` | Remove `backdrop-filter` from `.bar` and `.js body::before`. Tried: 0 of 28 runs blank. The fault is irregular, so film it again after the change |
| UI-31 | all | Any menu item that changes page | A square block shows behind the round ends of the bar, left of the logo and right of the button, for the whole page change. The logo and bar do not move. `corner_0.png`, `corner_2.png`, `corner_4.png` | `.bar{backdrop-filter:none;-webkit-backdrop-filter:none;background:#0F1A3A}`. Tried |

### Major

| ID | Width | Steps | What is wrong | Fix |
|---|---|---|---|---|
| UI-32 | all | From `/check` or `/data`, click "Reading a CIN" or "Questions" | The new page arrives at the top and races down through every section while the diagonal is still moving. "How it works" lights up on the way. `fix_before.png` | Smooth scrolling only after load: `html{scroll-behavior:auto}` and `html.ready{scroll-behavior:smooth}`, with `ready` added after `load`. Tried with `auto`: it arrives in place. `fix_after.png` |
| UI-33 | 960 to about 1100 | `/`, testimonials | Names in the closed panels are cut: "Complianc", "Manufacturin". `fan/q_1000.png` | `@media(min-width:960px) and (max-width:1179px){.quote button{padding-inline:14px}.quote button::before,.quote blockquote{left:14px}.quote strong{font-size:1rem}.quote button span{font-size:.9375rem}}`. Tried |
| UI-34 | all | `/check` empty, several matches, or a company; scroll to the end | No space above the footer. The last row, box or line of text touches it. `g8.png`, `g9.png` | `.answer,.start{padding-bottom:clamp(56px,8vw,112px)}` |
| UI-35 | up to 1023 | `/check?q=Bharti%20Airtel` | With three facts, the fourth tile is a solid blue-grey block. `chk/airtel_top_859.png` | In the 1023 px rule: `.key div:last-child:nth-child(odd){grid-column:1/-1}`. Tried |

### Minor

| ID | Width | What is wrong | Fix |
|---|---|---|---|
| UI-36 | all | Long text in the search box shows again to the right of "Clear". `clear.png` | `.clear{right:0;padding-right:26px;border-radius:0 18px 18px 0}`, with `padding-right:18px` on phones. Tried |
| UI-37 | 1000 and up | In the six panels, "Industry code", "Company type" and "Registration number" jump between one and two lines while a panel moves. Testimonial names do the same | `@media(min-width:1000px){.fan .tag{width:min-content}}`. Tried for the six panels |
| UI-38 | 768 and up | Lines over 80 characters: `/check` note 122, `/data` 103, company answers 103, search hint 97, six-parts introduction 93 | `max-width:52ch` on `.read p`, `.parts .intro`, `.notice`, `.hint`, `.means`, `.lead-in` and `.qa details>:not(summary)`. Tried on `/data`: 78 |
| UI-39 | 390 | The demo card shrinks from 549 to 526 px at step 4, so everything below it jumps | `@media(max-width:560px){.d-body{min-height:286px}}`. Tried |
| UI-40 | 390 | An opened testimonial snaps open with no movement, and the row that was pressed jumps up by up to 167 px | Animate `grid-template-rows` as in `.fan .more`, in place of `display:none` |
| UI-41 | 1000, 1024 | A list is shown as stacked cards about 360 px tall for each company, not as a table | Two columns of facts in each card, or a lower table breakpoint than 1100 px |
| UI-42 | all | Company names are in capitals on `/check` and in normal case on the landing page. The Reliance address reads "3 rd Floormaker Chamber IV" | Format names for display, and correct that record |
| UI-43 | 320, 390, 859, 1200 to 1440 | Odd breaks: "Copy CIN" alone and indented by 6 px (390, 859), "now" alone in the main button (320), "Open the company" the only step on two lines (1200 to 1440) | `.copy{margin-left:-6px}`; `.steps{gap:10px}` with `font-size:1rem` |

### Works well

- **Menu:** the bar, logo and mark had the same position and size before and after every click at 320, 390, 859, 860, 1000, 1440 and 1920. The filled pill is a clear selection style. Clicks within `/` scroll smoothly.
- **Six panels:** all six open by click and by hover, slowly and quickly, at 1000 and 1440, and clicks also work at 1200 and 1920. One is open at a time, a click holds, the explanations do not re-wrap, and nothing overlaps. At 390 the pressed row does not move.
- **Testimonials and FAQ:** from 1180 px the active panel widens and the others shrink, as the sheet asks. The FAQ opens smoothly.
- **Hero:** all four demo steps are clean. The main button is in the first view at 1024x768, 1200x800, 1280x650, 1366x657, 1440x800 and 1920x950.

### Not checked

- Real phones and tablets, Safari and Firefox.
- Menu films at 768 beyond the blank-screen test, and at 999, 1024 and 1200. Some menu items were filmed only once at 859, 860, 1000 and 1920.
- The six panels at 320, 768, 859, 860 and 999, and still pictures at 999, 1024 and 1200 apart from the hero.

## Round 2

Tested 31 December 2026, 17:46 to 17:57, on a fresh server on port 4183, with Chromium only. The files in `public/` and `views/` were identical at the start and at the end. Screenshots are in `C:/Users/zerfe/AppData/Local/Temp/claude/s/213918120238/scratchpad/qa-ui`. Those from round 1 are now in `r1/` in that folder.

**Result:** no blockers. Of the 22 findings, 17 are fixed, 3 are partly fixed and 2 are accepted. There are 5 new findings: 1 major and 4 minor.

**Ready to show?** Yes, except on a screen 1024 to 1063 px wide. Fix UI-23 first if that size may be used, because it shows in the first row of the site's own sample list.

### Round 1 findings

| ID | Now | Evidence |
|---|---|---|
| UI-01 | Fixed | The chosen filter stays white on blue under the pointer and after a tap (1440, 390) |
| UI-02 | Fixed | The reply appears directly under the box and in view at all six sizes. At 320x640 only its bottom padding is below the screen |
| UI-03 | Fixed | No cut labels from 1024 to 1320. Panels stack below 1180 |
| UI-04 | Fixed | CINs stay whole in the cards from 320 to 1023. See UI-25 for the desktop table |
| UI-05 | Fixed | 1366x640: button ends at 568, step labels at 601 |
| UI-06 | Fixed | The demo does not move between steps at 1920 |
| UI-07 | Fixed | Every step stays inside the card at 320 |
| UI-08 | Fixed | The footer reaches the bottom at every size |
| UI-09 | Fixed | 34 px under the last link from 320 to 900. See UI-26 for a phone on its side |
| UI-10 | Fixed | Verdict and row text are within 1 px |
| UI-11 | Fixed | Both pages use the white pill |
| UI-12 | Partly fixed | Headings, "Result for", the empty reply, the PAN card and pasted names are right. An LLPIN in the `/company` box, and `AAA-1234` in the introduction to the six parts, are still not in mono |
| UI-13 | Fixed | "How it works" goes to the demo |
| UI-14 | Fixed | The footer names the source |
| UI-15 | Fixed | Same blue band and left edge on every page |
| UI-16 | Fixed | 24 px between code and heading |
| UI-17 | Fixed | One merged cell for LLPs, and long text no longer moves the columns. The fixed widths caused UI-23 and UI-24 |
| UI-18 | Partly fixed | The bar now has a visible edge over the footer. Text still shows on both sides of it while scrolling on phones |
| UI-19 | Partly fixed | The bar is gone and the text is dark. A4 portrait still prints cards: 54 lines take 14 pages. Landscape prints the table in 7. Notes print larger than the numbers. `list.css` `max-width:1023px` also applies to paper |
| UI-20 | Accepted | Not retested |
| UI-21 | Fixed | No control under 24 px at any size |
| UI-22 | Accepted | The brief will be updated |

The five design suggestions are done and work well. The placeholder rows and the pale blue band help most.

### New findings

| ID | Severity | Page and width | What is wrong | What it should be | Where |
|---|---|---|---|---|---|
| UI-23 | Major | `/check` table, 1024 to 1063 | Words break in the middle. "Maharashtra" shows as "Maharashtr / a" up to about 1039, in the first sample row. "Lakshadweep" and "Not-for-profit" break up to about 1063. `sample-1024.png` | Whole words. Keeping the cards up to about 1100 would do it | `list.css`: `table-layout:fixed` leaves State and Type about 90 px each |
| UI-24 | Minor | `/check` table, 1024 to 1279 | The "No CIN found" label is 1 px from the text beside it. `S-mix-1024.png` | The same gap as at 1280 (15 px) | `list.css`: `thead th:nth-child(3){width:134px}` |
| UI-25 | Minor | `/check` table, 1024 to 1920 | A CIN with many marked parts puts its last character on a new line, for example `X1711AZZ2031QQQO1978` / `B`. `S-mix-1280.png` | The CIN stays whole | `list.css`: `.num i` padding adds width in a fixed 262 px column |
| UI-26 | Minor | Menu, 844x390 and 667x375, or opened again after turning the device | About 54 px of extra empty space under the last link. `menu-844l.png` | 34 px, as elsewhere | `site.js` `measure()`: `scrollHeight` cannot be less than the panel's current height (280 px, or the last value) |
| UI-27 | Minor | Page change, 390 | Square corners show behind the bar for a moment while the band passes. Seen only in slow motion. `vt-zoom.png` | Rounded corners throughout | `site.css`: `.bar` has both `view-transition-name` and `backdrop-filter` |

Two smaller remarks, not counted: the three grey notices above the table push the first result to about 700 px at 390, so one box would be better. On phones the fourth filter choice sits alone on a second line; it works, but two rows of two would look more deliberate.

### Criteria, round 2

| AC | Answer | Evidence |
|---|---|---|
| AC-01 | Yes | Button ends at 747 of 768, 803 of 900, 904 of 1080 |
| AC-02 | Yes | Button ends at 705 of 800, 687 of 844, 512 of 1024 |
| AC-03 | Yes | Four parts, labelled as a sample, no jump at any size |
| AC-06 | Yes | One open at a time, by hover from 1180 and by click or tap below. The panels are side by side only from 1180, so at 1024 they stack |
| AC-07 | Yes | All patterns present. The diagonal now reads clearly |
| AC-08 | Yes | The timings in the CSS are unchanged since round 1. Closing by button and by link seen again; Escape not retested |
| AC-09 | Yes | With the status colours accepted. UI-12 leaves two LLPINs outside mono |
| AC-10 | Yes | Source, date and non-affiliation line are in the footer |
| AC-28 | Yes | Unchanged. The new logo mark is two plain blocks |
| AC-40 | Yes | No sideways scrolling, clipped text or overlap found. UI-23 is a broken word, not a clipped one. The 160-character name was not retested |
| AC-41 | Yes | The empty reply is in view at 844x390, 720 and 320, and the footer can be reached everywhere |
| AC-42 | Yes | No control is under 24 px, and the main ones are 44 px or more |
| AC-50 | Yes | 123 KB, main paint 1.5 to 1.8 s, layout shift under 0.001 |
| AC-69 | Yes | Labels, totals first, whole CINs, no sideways scrolling |

### Not checked in round 2

Real devices, Safari, Firefox, forced colours, reduced motion, `/company` with the service down, and the demo after leaving the tab.

---

## Round 1

Tested 31 December 2026, 17:14 to 17:35, on `http://127.0.0.1:4183` with Chromium (Python Playwright). My server loaded the files at 17:14. The files in `public/` and `views/` were still identical at 17:31.
Screenshots and scripts: `C:/Users/zerfe/AppData/Local/Temp/claude/s/213918120238/scratchpad/qa-ui`. File names below are in that folder.

**Result:** no blockers, 5 majors, 17 minors.

### Findings

### Major

| ID | Page and width | What is wrong | What it should be | Where |
|---|---|---|---|---|
| UI-01 | `/check` results, all widths (seen at 390 and 1440) | After clicking All, Valid or Not valid, the chosen label is white on pale blue (`#fff` on `#D9E4FA`, about 1.3:1) and cannot be read until the pointer leaves. On the emulated phone it stayed that way after the tap. `S-filter.png`, `st-390-filter.png` | The chosen button stays registry blue with white text, hovered or not | `list.css`: `.show button:hover` is more specific than `.show [aria-pressed=true]` |
| UI-02 | `/check`, Check pressed with an empty box: 320x640, 360x800, 720x450, 844x390, 1280x720, 1366x640 | The reply "Paste at least one number" appears below the screen, so nothing seems to happen. At 1366x640 it starts at 760 px. `S-emptymsg.png` | The reply is visible at once, for example directly under the box, or scrolled into view | `check.js`: `check()` scrolls to results but not to this message |
| UI-03 | `/`, six parts, 1024 to about 1120 | "Registration number" is cut to "Registratio" whenever its panel is closed (11 px over at 1024). `S-fan-1024.png` | The whole label shows | `home.css`: `.fan button` padding `24px 22px` in a panel with `.fan li{overflow:hidden}` |
| UI-04 | `/check` cards, 360 and 320 | A 21-character CIN breaks at a random place. At 360, "Not valid" rows lose the last digit to a new line (`L8511OKA1981PLC01311` / `5`). At 320 every CIN breaks. 390 is fine for an ordinary CIN but breaks when several characters are marked. `S-mix-360.png`, `S-mix-320.png`, `st-390-faults.png` | The CIN stays whole. Put the verdict on the "Line n" row so that the number has the full width | `list.css`, max-width 1023: `tr{grid-template-columns:minmax(0,1fr) auto}` and `.num{overflow-wrap:anywhere}` |
| UI-05 | `/`, 1366x640 (short laptop) | The main button is cut by the bottom edge (ends at 644 of 640) and the four step labels are out of view (they end at 695). `home-1366-first.png`. No criterion lists this size. I rate it major because the opening shot is the client's main request | Button and step labels fit in the first view | `home.css`: `@media(min-width:1024px) and (max-height:720px)`; `.d-body{height:236px}` keeps the demo tall |

### Minor

| ID | Page and width | What is wrong | What it should be | Where |
|---|---|---|---|---|
| UI-06 | `/`, about 1920 to 1984 | The whole demo jumps 8 px up when step 4 starts and back when it ends, on every loop, because the bold label wraps. `S-jump.png` | No movement | `home.css`: `.steps [aria-current]{font-weight:600}`. Reserve two lines or keep one weight |
| UI-07 | `/`, 320 to about 330 | In step 3, "Not valid" sticks out 10 px to the right of the demo card and the row 17 px below it. `S-demo-320.png` | Everything stays inside the card | `home.css`: `.d-body{height:262px}`, `.d-list p` |
| UI-08 | Not-found page, 1920, 1440, 920 | A white strip under the footer: 210 px at 1920, 30 px at 1440, 36 px at 920x800. `404-1920.png` | The footer reaches the bottom of the window | `site.css`: `.read` has no minimum height. `main{min-height:100svh}` is only in `tool.css` |
| UI-09 | Menu, about 430 to 919 | The open panel has up to 88 px of extra empty space at the bottom (122 px instead of 34 at 768). `menu-768-open.png` | Even padding | `site.js` `setMenu()` measures the links while the bar is still 272 px wide and they wrap |
| UI-10 | `/check`, every width | The verdict text sits 5 px below the text of its row. `zoom-row.png` | Same baseline | `list.css`: `.verdict{padding:5px 12px}` with no offset |
| UI-11 | `/company` compared with `/check` | The main button is blue, outlined, with 16 px corners and 68 px high on one page, and a white pill 56 px high on the other | One main button style on the blue band | `tool.css`: `.box .btn` |
| UI-12 | `/company`, `/check`, `/` | CINs appear in ordinary type where 0 and O look alike: the "U85110... is not in our data" heading, "Result for", the empty reply on `/check`. The LLPIN in the search box is not mono either. Mono is used for a PAN on the landing page and for names pasted in a list | Mono for CINs and LLPINs, and only for them | `tool.css`: `.msg h2`, `.was`; `home.css`: `.mask`; `list.css`: `.num` |
| UI-13 | Menu on `/`, 390 | "How it works" goes to the top of the page. The demo starts 735 px lower, so the link seems to do nothing. `menu-how.png` | It goes to the demo | `index.html`: `id="how"` is on `.hero`, not `.stage` |
| UI-14 | Footer, all pages | It gives the data date but does not name the source (AC-10) | Name the source or link to it in that line | `server.js`: `dataline` |
| UI-15 | `/data` and not-found page, 1440 | The text starts at 335 px. The logo, footer and every other page start at 125 px. These pages also lack the blue header band | Same left edge and header | `site.css`: `.read .wrap{max-width:900px}` |
| UI-16 | `/`, six parts, 1440 | The open panel's heading is about 11 px under the large code, against about 25 px at 1024. "019786" also sits 11 px from its panel's right edge, with 22 px on the left | Even spacing | `home.css`: `.fan .more{top:84px}` is fixed while `.fan .open .code` grows |
| UI-17 | `/check` table, 1024 | "Not shown in an LLPIN" wraps to four lines in the Year column. At 1440 a long line of nonsense widens the Number column and squeezes the others. `S-check-sample.png`, `S-mix-1440.png` | One merged cell for LLPs, and a fixed width for Number | `check.js` `row()`; `list.css` `.num` |
| UI-18 | Bar on phone and tablet | Text shows on both sides of the floating bar while scrolling. Over the footer the bar is the same colour and looks like a hole in the text. `S-scroll-390.png`, `S-scroll-768.png` | A full-width bar once scrolled, or a visible edge over dark areas | `site.css`: `.bar`, max-width 919 |
| UI-19 | Printing `/check` and `/company` | The bar prints over the content of every page, blue-band text prints pale grey, and 51 numbers take 15 pages. `S-print.png` | A print style with no bar, dark text and a compact table | No `@media print` rule |
| UI-20 | Text size alone at 200% (root size doubled) | The `/check` table is 242 px too wide at 1440. The Menu button is partly off the screen on `/` at 390. `S-t200.png` | Content reflows | `site.css` `.bar`; `list.css` breakpoints are in px |
| UI-21 | `/company`, 320, 360, 844x390 | The "About our data" link is 22 px high (AC-42 asks for 24) | At least 24 px | `tool.css`: `.notice` |
| UI-22 | All pages | Two status colours differ from the brief: ochre `#7A4900` (brief `#8A5300`) and red `#A8231B` (brief `#B3261E`). `#B56B00` is also used | Match the brief, or update the brief | `site.css` `:root`; `tool.css` `.msg.warn` |

Also seen: in a narrow desktop window (720) the menu links do not fade on hover, because `.bar.open .links a` overrides the fade rule in `site.css`.

**For the FUNC seat (not counted above):** `X1711AZZ2031QQQO1978B` lists four faults but does not mention the unknown state ZZ, the future year 2031 or the unknown type QQQ. See AC-52. `st-1440-faults.png`

### Criteria

| AC | Answer | Evidence |
|---|---|---|
| AC-01 | Yes | Button ends at 747 of 768, 803 of 900, 904 of 1080. Features left, demo right |
| AC-02 | Yes | Button ends at 705 of 800, 687 of 844, 512 of 1024. Features come first |
| AC-03 | Yes | Plays by itself, four parts, labelled "Sample list" |
| AC-06 | Yes | Opened one at a time by hover (1024, 1440), tap (390) and Enter (1440). See UI-03 for the cut label |
| AC-07 | Yes | All seven patterns are present and run. Weak points are UI-09 and the diagonal, below |
| AC-08 | Yes | Measured at 390: width about .5 to .65 s, height starts about .1 s later, links about .06 s apart. Closes by button, Escape and link |
| AC-09 | **No** | UI-11, UI-12, UI-22. No emoji, jokes, mascots, exclamation marks or bounce seen |
| AC-10 | **No** | UI-14. Internal links and their anchors work, and there are no testimonials. Outside links were read, not opened |
| AC-28 | Yes | The non-affiliation line is in the shared footer. No emblem or look-alike branding |
| AC-40 | **No** | UI-03 at 1024. No sideways scrolling from 320 to 1920 in 20 px steps on `/`, `/check` with results, `/company` with a card, and `/data`. A 162-character name wraps |
| AC-41 | **No** | UI-02 at 844x390, 720 and 320; UI-07 at 320. The whole footer can be reached at every size |
| AC-42 | **No** | UI-21 only. The main controls measured are at least 44 px |
| AC-50 | Yes | Throttled as specified: 120 KB, main paint 1.8 to 2.1 s, layout shift under 0.001 (three runs at 390, two at 1440) |
| AC-69 | Yes | Every answer has its label, totals come first, no sideways scrolling. UI-04 still needs fixing |

### Pattern check

- **Navigation:** present. Phone links are 31 px at 390 and 40 px at 768; the sheet suggests 44. Corners are 32 px and the button is a full pill, as on the sheet. At 93% opacity the glass effect is barely visible.
- **Spotlight steps, six panels, colour sweep, revealing footer:** present and worth keeping.
- **Bento grid:** present. Its effects need a mouse, so phone visitors never see the missing digit fill in or the O turn into 0.
- **Diagonal reveal:** runs and ends on the right page, including after Back, Forward and a double click. Both pages are the same blue, so the edge disappears and two lines of text seem to collide. `S-vt-1440_.png`, `S-vt-390_.png`

### Corporate check

Yes on all pages for calm palette, plain headings, and no jokes, mascots, emoji or bounce. The pages mostly feel like one product. `/data` and the not-found page look like a different template (UI-15), and `/company` has its own button (UI-11).

It looks trustworthy and clear, and the `/check` table is the strongest part. The weakest part is the opening shot: for about the first five seconds more than half of the demo card is blank.

### Five changes that would most improve the impression

1. **Never show an empty demo card.** Open on the finished result, or show a faint table outline, and shorten steps 1 and 2.
2. **Keep all four features at full strength.** Three of the four always look switched off. Mark the active one with the line alone.
3. **Give the diagonal a visible edge,** such as a sky or white band, so that it reads as a deliberate sweep.
4. **Make `/check` results feel like a report:** larger valid and not valid totals, one merged cell for LLPs, a compact table on tablets, and a print style.
5. **Add a simple logo mark** and use the same blue header band and left edge on every page. The name is plain text today.

### Not checked

- Real phones and tablets, Safari, Firefox, and a browser without page transitions.
- The diagonal on a slow network.
- The demo after leaving the tab for a minute, or after scrolling away and back (U12).
- Missing-field records (U07), the 300-character and 80-letter names (U06), and the busy state on `/company`.
- `/company` in every state at every width: states were viewed at 390 and 1440, some at 768.
- Whether the MCA links open.
- Contrast by measurement, apart from UI-01. That belongs to the A11Y seat.
