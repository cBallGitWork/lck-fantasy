# Schedule in the reskin's look: notes

`schedule.html` is the LCK hub's approved picture ([../../approved/lck-hub/](../../approved/lck-hub/)) redrawn
in [look.md](look.md): the Fixtures tab, Week 4, after fix round two ([fixes-2.md](fixes-2.md)). 1,027 high at
1440 in both regions. On a phone 1,926 (LCK) and 1,758 (LEC). Shots: `shots/schedule-lck-1440.png`,
`schedule-lec-1440.png`, `schedule-lck-390.png`, `schedule-lec-390.png`, and a proof,
`schedule-lec-390-four-letter.png`.

## What the page holds and where

| Part | Where |
|---|---|
| Top bar, `Schedule` on | Home's, unchanged |
| Head: `Schedule`, the competition (`LCK Cup 2027`), Deadline `Wed 7:45am`, `9h 45m` on the backdrop | Pick Team's head. On a phone the deadline and countdown run the full width on the backdrop, at their 1440 size |
| Tabs: Fixtures (on), Results, Standings, Teams | Top of the left column: display capitals, an underline on the one you are on |
| Stage: Groups (on), Play-In, Playoffs | Right end of the tabs' row, a filled segment; its own row on a phone |
| Week: ‹ `Week 4` ›, `20–24 Jan · Best of 3` | Under the tabs. A pair of quiet outlined keys; ‹ is grey: Fixtures stops at the current week (spec/12) |
| The week's series by day: your marks, W–L, code, crest, time, crest, code, W–L, your marks, › | Left column. Home's mirrored row, crests 40px (30px on a phone). The whole row opens the Series page |
| News: Sheep Esports, five headlines each with a small picture and a date, linking out; `More on Sheep Esports` | Right column, 340 wide; under the series on a phone |
| Riot's notice; Help, Privacy, Terms (the lead's addition) | Foot |

There is no filled key: the approved picture has no main act. No foot bar on a phone.

## Fix round two: what changed

| Fix | What was done |
|---|---|
| One made-up season | Week 4's series, deadline and squad are read from `shared.js`, so this page and Home show the same week (LCK 20–24 Jan, T1 v GEN on Sunday; LEC 5–7 Feb). The preview headline now says Sunday |
| Yours (rule 13) | Home's row copied: the time filled, your starters' role icons at 22px on their team's outer side, the Captain's C, and the warning on the series a starter may miss. On a phone the filled time alone |
| Records | 15px in quieter ink, in a column beside the code, under a `W–L` head on each side |
| Week arrows (rule 17) | Both the same quiet outline; the bright frame is gone. The one with no week that way has a grey mark |
| One row height (rule 18) | A series is 56 high and a headline 119 in both regions (54 and 96 on a phone). The LCK's ten series end level with News at 898; the LEC's eight end at 784, short of it |
| News | Ruled rows: a small picture, the headline, the date (the picture is fix round four's, below). The big colour tiles are gone. The column is 340 wide, was 452, which gives the series the room for your marks |
| Best of 3 | In the week's line |
| Phone head (rule 20) | The deadline and the countdown at their 1440 size across the width, on the backdrop; 55px taller than the stub |
| Two four-letter codes | A phone row is sized for them and one is drawn in the proof shot (see below) |

## Fix round four: the headline's picture

spec/12 gives each headline a thumbnail, so each News row now starts with a 16:9 slot, 96 by 54. Sheep's own
picture goes there in the build. In the drawing it holds the team's colour with its crest at 24px on a pale
disc; a two-team story splits the slot, each crest 22px. It is under half the first drawing's tile (132 by 88).
The headline is 18px, was 19 (16 on a phone), so three lines fit beside it. Rows are still 119 high (96 on a
phone) and News still ends level with the LCK's list at 898. Nothing else changed.

## Left out, and why

- **`presented by Sponsor`** in the top bar: the look has no sponsors.
- **`LCK 컵`** beside the competition's name: no hangul.
- **The KST time** beside the deadline and each series: no time zone is shown.
- **The day on a headline's date** (`Mon 18 Jan` is now `18 Jan`): a dated line is a date, no day.
- **`v`** between the two teams: the time stands there, as on Home.
- **The old top bar's `● Live` dot**: Home's top bar has none.

## Decided

1. **The news column stays.** The README and spec/12 both have it, and it is a news feed, not an ad.
2. **The title is the page's name**, `Schedule`, with the competition beside it where Pick Team has `Week 4`.
3. **A day keeps its day and its date** (`WED`, `20 Jan`): it heads a group, as Home's list. On a phone it is
   a thin bar across the list.
4. **The record's column is fixed, not glued to each code.** Glued, the records would step in and out with
   each code's length and no head could sit over them. The column is as wide as a four-letter code needs, so a
   two-letter code (`T1`, `G2`) stands about 48px from its record.
5. **Your marks stand outside the record**: icons, record, code, crest. The record is the team's, so it is nearer.
6. **The warning is copied with the rest of Home's marks**, though the fix names only the time, the icons and the C.
7. **News rows are 119 high** so five of them end level with ten series. They are airy for a crest and two lines.
8. **The LEC's set**: `LEC Winter 2027`, records after Week 3 that add up (30 won, 30 lost), five headlines of
   the same shape. Its second headline is not a quote: no made-up words in a real player's mouth.

## Could not do, or could not square

- **MKOI v SHFT on the phone.** The made-up season's LEC week has no series between two four-letter codes, and
  the same fix round says the series are `shared.js`'s. The four shots keep the season's list. The row is drawn
  in `shots/schedule-lec-390-four-letter.png` through `?four=1`, a proof switch that swaps one series: it fits,
  with the record 5px from the code.
- **Columns end level** (rule 9) holds in the LCK only: one row height (rule 18) leaves 114px under the LEC's
  list, as the fix asks.
- **The top-bar link.** The README says `LCK`; spec/12 and spec/16 say `Schedule`. The spec wins.
- **Fixture difficulty.** spec/12 puts a grid of it on this tab and says its drawing waits for its own
  `/design` round. The approved picture has none, so none is drawn.
- **The LEC's stages** are not set in the data. I wrote `Regular season` and `Playoffs`: two cells to the LCK's three.
- **The LEC's news.** spec/12 names Sheep's LCK tag page only. I drew the LEC's headlines as Sheep's too.

## Three weakest things

1. **The headline pictures are stand-ins.** Five small tiles of team colour with a crest on a disc; Sheep's
   real photos will sit there, and nothing here shows how a photo reads in this look. The rows are 119 high to
   reach the foot of the LCK's list, so they are airy.
2. **The phone's top.** The head is 55px taller, then tabs, stages, the week line and the W–L head: the first
   series starts at 484, and five and a half series show in the first screen (it was six and a half).
3. **A two-letter code and its record** are still 48px apart at 1440, and the LEC's list stops 114px short of News.
