# Home

The signed-in start page, at 1440 and at 390. A manager reaches it from **Home** in the top bar or the Flol wordmark, and lands on it after sign-in. It has two states: a series live, and nothing live. This picture is nothing live.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Home redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 27 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. Names, teams and numbers are made up ([../shared.js](../shared.js)): the evening before Week 4's deadline with Week 3 final, Baron Steal FC in the LCK (Pick Team's own squad) and Baron Steal EU in the LEC. Earlier approvals: 13 Nov 2026, the first picture; 27 Nov 2026, "Yes, save it", the redraw this one replaces.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): the lineup, the week's block, All managers, the week's series, Leagues and Following. On a phone the week's series starts shut, and a tap on its band opens it. Following names the team only. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 1 Jan 2027**, "Yes, open and build", after eight testers signed up and played a week: the last week's figures stand in the head, and the next deadlines under All managers. `1440-week.png` and `390-week.png` show it. Rules 1, 4, 5, 7, 16, 19 and 20 are changed with it. A rule or a picture that says otherwise gives way to it.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK, nothing live: the evening before Week 4's deadline, one starter who may not start |
| `1440-lec.png`, `page.html?r=lec` | The LEC, the same state |
| `390.png`, `page.html` at 390 wide | The LCK on a phone, the whole page; the bar at its foot is pinned to the screen |
| `390-lec.png`, `page.html?r=lec` at 390 wide | The LEC on a phone |
| `1440-week.png`, `390-week.png` | The last week in the head, 1 Jan 2027 |

`page.html` draws both regions and both widths. Its data is `../shared.js`; the tier crest is `../tier-crests/crest.js` and the region badges `../regions/badges.js`.

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-idle.png`, `home.html?s=idle` | Nothing live: Tuesday evening before Week 4's deadline |
| `1440-boost.png`, `home.html?s=idle&b=bb` | Bench Boost played for Week 4, before the deadline; dropped since (What binds 9) |
| `1440-boost-live.png`, `home.html?b=bb` | Bench Boost on in the live week; dropped since |
| `home.html`, no picture | A series live: Saturday of Week 3, T1 v DK in game 2. Its picture was `1440.png` until this one replaced it |

`render.js` draws these; their styles are Pick Team's (`../pick-team/base.css`, `look.css`).

## Borrowed

- **FPL's Status page**: the deadline with Pick Team and Transfers by it, the next deadlines beside the countdown, your points between Average and Highest, and the game's own facts (most captained, most bought and sold).
- **UCL Fantasy's Overview**: a warning under the deadline when one of your players may not play, opening your team.
- **An LCK lineup reveal**: the starters as one row, each under his role, in his team's shirt.
- **LoL ranked**: Overall as a tier, Iron to Challenger; the crest is Flol's own drawing.

The reference shots were of Craig's signed-in pages, so they are not in the repo.

## What binds

1. **Head, left:** the region's badge and the team's name on one line; the name steps down in size to fit and is never cut. Under it Overall as one line: the tier's crest, `Overall`, the tier, the rank (`48,211th`; Craig, 1 Jan 2027), its move on a small flat chip. From the season's second split, your rank in the split being played stands on a second line under it ([picture](../leagues/split-rank.png); Craig, 24 Dec 2026). At its foot, past a thin rule, the last week (7). No points to the next tier here (spec/08 keeps that on Points).
2. **The object, a series live:** not drawn in this look. Its facts are the 27 Nov picture's: the `Live` tag, the score, the game and series length, **Live ›**; the stream, muted, 16:9; `Streams` with `More ▾` and the picker's rows; then `Your players`: each of your players in this series with his points so far. The Captain's figure is the series' own points, before ×1.5, as Points shows a series.
3. **The object, nothing live:** `Week N lineup` across the page under a heavy rule. The seven starters in one row, a thin rule between: Top, Jungle, Mid, Bot, Support, Flex, Coach. Each, top to bottom: his role's icon and the role (the Flex with his own, `Flex · Top`); his shirt on a tile of his team's colour, the gold C on the Captain's tile; his team's bar, the team's code over his name; one line for each of his series that week: day, `v`, the opponent's crest and code. `Not starting` and its day is a dark strip across the foot of his tile, its words and triangle yellow; no frame goes round him. Under the seven, one row: `Bench`, then the two bench players in their order, each with his role's icon, his number by his role (`1 · Mid`, as every page's bench; Craig, 2 Jan 2027), and, after his shirt tile, his team bar, code and name, then his two series as a starter's, dated with their crests. Each is three of the lineup's slots wide, so he stands in line with the starters over him (Craig, 2 Jan 2027).
4. **Under the lineup, three columns that end level**, a thin rule between: All managers over the next deadlines; the week's series; Leagues over Following.
5. **No side column.** The deadline is the head's right side; Leagues is in the three columns.
6. **Head, right, in order:** `Week N deadline` and its day and time; the countdown, the biggest thing on the page (168px at 1440), its units small, on the region's backdrop; **Pick Team**, the page's one filled key, and **Transfers**, outlined, side by side; `Free transfers` as a row with its figure; a row for each starter who may not play: a dark bar, a yellow triangle, his shirt tile, his team's bar, code and name, `Not starting` in yellow, the day and `›` at the right. A dark line parts the triangle's box from the shirt's.
7. **The last week, in the head:** its name, the total as its large figure, its tag beside it (`Final`), then Average and Highest, each word over its figure, and **Points ›**. **All managers** is the left column's first block, in two groups, each under a band naming its week: `Week 3` holds Star and Flop, each with points and effective ownership (`19 pts`, `9% owned`); `Week 4 so far` holds Most captained as a share, Most bought and Most sold as counts. Every row is the one size: the mark, the word over the player (team bar, code, name), the figure at the right. Everyone named on the page opens his card or profile, his whole slot or row the link, and Highest its manager's week (Craig, 2 Jan 2027).
   `Next deadlines` is the block under it, on its own band: three thin rows, the week at the left, the day, date and time at the right (`Week 5`, `Wed 27 Jan 7:45am`; Craig, 31 Dec 2026).
   Star, Flop, Most captained, Most bought and Most sold each carry their mark before the word (Craig, 27 Nov 2026: "Yes, keep them"): a gold star, a red falling line, the Captain's C, a plus in a ring, a minus in a ring.
8. **Leagues:** each league's rank (`2nd`) and its move on a chip; Overall left out since the head shows it; **All leagues ›** beside the title.
9. **A played buff:** not drawn in this look. Its facts are the older pictures': before the deadline a row with the deadline, carrying the buff's gold icon as on Pick Team (Craig, 27 Nov 2026), and a tag by the lineup's title. Bench Boost was dropped after this picture (Craig, 24 Dec 2026, spec/06): its states aren't built. In the week it is on, a tag by the week's total.
10. **The week's series:** titled with its week. By day, the day named once at the left of its first row, a thin rule between days. Each series is mirrored about its time: code, crest, time, crest, code. A series that holds one of your starters has its time filled. At 1440 his role's icon stands beside his team, on the outer side of the row; the Captain's small gold C and, on the series he may not start, the warning triangle stand beside his icon, never on it. Starters only, never the bench. No key or legend says what the marks mean.
11. **Following:** the title, its week, **Following ›**. Each row: the manager's name; under it the series, crest and code, `v`, crest and code, with the points they took in it on the same line (`GEN v KT 20 pts`); **Cheer / Jeer ›** at the right. No cheer or jeer you received is shown on Home. The card is always there, as nothing else opens the page (28 Dec 2026, https://github.com/cBallGitWork/lck-fantasy/issues/1053; not drawn): `You follow no one` or `No series yet` in place of rows, and `Requests 1 ›` on a strip above them while someone waits for your yes.
12. **Crests and shirts:** a crest is never under 22px. One that would sink into the region's ground sits on a pale disc: DK in the LCK, MKOI in the LEC (not KC: Craig, 31 Dec 2026). A shirt has a white line round it, dark on a near-white tile (DK) (Craig, 31 Dec 2026). Role icons are 20px or more, all in the text colour.
13. **The two palettes:** everything is in the same place at the same size in both regions. Besides colour, one thing differs: the backdrop behind the countdown, two brush strokes in the LCK and slanted bands of squares in the LEC. A move is green up and red down in both.
14. **Foot:** Riot's notice at the left; Help, Privacy and Terms at the right.

On a phone (390):

15. **Top:** the wordmark, the region switcher and the account on one row; then one row of four pages and **More** ([plate.md](../../plate.md), The phone). Nothing slides.
16. **Head, one column:** the badge and name; Overall on one row; `Week N deadline` and its time; the countdown; Free transfers; the warning, on two lines (the player, then `Not starting` and the day) with `›` at the right; then the last week, its total, tag and **Points ›** on one line, Average and Highest under them.
17. **Pick Team and Transfers are pinned** in a bar at the foot of the screen, and are not in the head.
18. **The lineup is seven rows:** the shirt tile, the role's icon, then three lines: the role, the team's code and the name, his series on one line with no crests (`20/01 v DK · 23/01 v NS`), at every phone's width. The C sits on the tile; `Not starting` and its day is a dark tag at the end of the role's line. Three starters show above the pinned bar on a screen 844 high. The bench is two rows under its own title, the starters' own row with their order by the role, `1 · Mid` (Craig, 28 Dec 2026).
19. **Next deadlines come after the bench:** three cells in a row, the week over its date and time.
20. **Then one column, in this order:** the week's series, with the filled time and no role marks; Leagues; Following; All managers; Help, Privacy and Terms; Riot's notice.

Changed by the reskin:

- Rule 1: no hangul and no sponsor's badge; the tier, rank and move are one line.
- Rule 2: no picture in this look; the blue band and the 296px column went with the old look.
- Rule 3: shirts on team-colour tiles replace Card view's cards; each series line carries its day.
- Rule 4: the columns were series, Following, All managers; All managers now sits under the week's block and Leagues over Following.
- Rule 5: the side column and the sponsor slot are gone.
- Rule 6: the countdown was 44 in a side panel; Next deadlines left the panel and lost their day; the warning is a dark bar with the shirt.
- Rule 7: Star and Flop moved out of the week's block into All managers; no blue band.
- Rule 9: no picture in this look; Coach Diff is no longer a buff (spec/06).
- Rule 11, once part of rule 4: the lit LED panel with the latest cheer or jeer is gone; the points sit on the series' line.
- The 30 Nov 2026 calls on the old picture (one blue title band, the line saying what Flol is, the hangul banner) no longer apply.
- New: rules 10 to 14, and the phone, rules 15 to 20.

## Spec lines owed

None. The spec was changed to match this picture on 24 Dec 2026 (spec/08, spec/12, spec/13). Where Perfect game is reached from, now Home has no link to it, is open ([docs/to-grill.md](../../../to-grill.md)).

## Controls

- **Pick Team**, **Transfers**: open those pages.
- With no team saved for the split, one key across both their places, `Pick your squad`, opens that page (Craig, 26 Dec 2026; not drawn). Nine picked there and not saved fill the lineup, `Not saved` a tag on its band.
- **A warning row**: opens Pick Team.
- **Points ›**: opens Points.
- **All leagues ›**, **Following ›**: open those pages.
- **Cheer / Jeer ›**: opens the picker (spec/14).
- **LCK**, **LEC**: switch region.
- **Help**, **Privacy**, **Terms**: open those pages.

## Not drawn

- A series live: the stream, its picker and your players (rule 2).
- A played buff: Double Captain, Limitless (rule 9).
- Two or more starters who may not play: one row each, stacked.
- The tier's other states: Unranked, a division tier, Master or Grandmaster, Challenger.
- Star and Flop before gameweek 1 is final (spec/12 hides them).
- Three starters from one team in the series list (knockout weeks).
- A manager with no team yet, who sees the front door.

## Placeholders

| What | Issue |
|---|---|
| Live points, in play and to play | [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34) |
| Final points, Average and Highest | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| Free transfers | [#20](https://github.com/cBallGitWork/lck-fantasy/issues/20) |
| Leagues, ranks and moves | [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Overall tier, its cut-offs and crest | [#108](https://github.com/cBallGitWork/lck-fantasy/issues/108), [#109](https://github.com/cBallGitWork/lck-fantasy/issues/109) |
| Series and player stats | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Streams list and picker | spec/12, the Live page; no issue yet |
| Who may not start, the next deadlines and All managers' counts | [#473](https://github.com/cBallGitWork/lck-fantasy/issues/473) |
