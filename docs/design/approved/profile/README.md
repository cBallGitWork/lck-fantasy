# Manager profile

Any manager's public page, with three tabs: Points, History, Transfers. Reached from a league table row, and a name in the Following feed or lists; your own from My profile, first in the menu under your team's name (Craig, 31 Dec 2026). Drawn on its Points tab, for a manager you don't follow yet.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Profile redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 14 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. Names, teams and numbers are a made-up LCK Cup 2027, Week 3, final, with Week 4's deadline next: the same Minji Park as Following's and Leagues' pictures, with Points' results and Points' figures for each player; the LEC's pictures are a matching LEC Winter 2027 Week 3, Following's Lena Brandt. Not roster data. The drawer's notes are in [docs/design/proposals/2026-12-23-reskin/](../../proposals/2026-12-23-reskin/) (`profile-notes.md`).

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Cheers and jeers and Leagues, and on a phone on Bench too; at 1440 the bench is one tinted row. The head and the rows name the team only, never the person (spec/08). A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. The pictures are from before it.

**Changed by Craig, 30 Dec 2026**, "Build it as pictured": one row of players on every page. The week's team is Points' own nine rows, on a desk and on a phone, each a link to the player's card (rules 6 to 8, 17 and 18). A rule or a picture that says otherwise gives way to it.

**Earlier:** approved 14 Nov 2026 (three tabs, private leagues shown, a History row opens that week), redrawn to plate.md on 15 Nov; on 16 Nov the series were turned to read from the player's side and the tier crest lost its division.

**Contents:** [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK at 1440: Minji Park's Week 3, final, Limitless played; her seven starters with their points and each series, the bench, the week's cheers and jeers, her leagues; Follow not yet sent |
| `1440-lec.png`, `page.html?r=lec` | The same page in the LEC's palette: Lena Brandt's Week 3 |
| `390.png`, `page.html` | The LCK on a phone: the starters and bench as rows, Follow pinned to the foot of the screen |
| `390-lec.png`, `page.html?r=lec` | The LEC on a phone |
| `1440-rows.png`, `1440-rows-lec.png`, `390-rows.png` | The shared row, 30 Dec 2026, shot from the built page: a week in play, Double Captain |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-history.png`, `history.html` | History: each week's points, total, ranks, transfers, hits, bank, value and buff; buffs left |
| `1440-transfers.png`, `transfers.html` | Transfers: each week's swaps by slot, with team, price, the week's hits and points gained |

`points.html` is the source of the Points picture this one replaced.

## Borrowed

- **FPL's entry pages**: the Points view, Entry History and Transfer History, here three tabs of one page, with the manager's leagues on it.
- **Points** ([../points/](../points/)): a played week is one drawing. The head's right side, a slot, the bench and the phone's row are Points'.
- **Home** ([../home/](../home/)): the top bar, the Overall line, the filled key, a league row, the phone's foot bar.
- **Following** ([../following/](../following/)): a manager named as team then person; a buff as its icon and name.
- **LoL ranked tiers**: overall rank as `Emerald I` ([spec/08](../../../../spec/08-leagues.md#overall-tiers)).

## What binds

At 1440:

1. **Top bar:** Home's. No page is marked: Profile is none of the eight. On your own, the team's name carries the rule, as on Settings, and My profile is bold in its menu (Craig, 31 Dec 2026).
2. **Head, left:** the region's badge and the team's name in the display face on one line (the name steps down in size to fit, never cut). Then Overall as one line: the tier crest with no division, `OVERALL`, `Emerald I`, the rank (`21,804th`; Craig, 1 Jan 2027), its move on a chip.
3. **Head, right** is Points' head. The week between two outlined keys, `‹ WEEK 3 ›`, the later key grey at the latest week; the buff played that week beside the week's name, as its icon and `Limitless`. Under it the week's total, bare, on the region's backdrop, with `Final` on a filled chip under it; Average at its left and Highest › at its right.
4. **Follow** is the page's one filled key, under the week's figures and as wide as them.
5. **Tabs:** `POINTS`, `HISTORY`, `TRANSFERS` in display capitals under the head's rule, the open one underlined.
6. **The week's team** is Points' rows ([../points/](../points/README.md), 3 and 6) on their band: the seven in role order (`FLEX · TOP` says the role the Flex plays), the shirt, the team's bar, code and name with the Captain's C beside it, a line a series read from the player's side, `Wed v KT W 2–0`, with `Live` after one in play, then the week's points in the display face. Nobody is tapped or lowered.
7. **The Captain's points** are after his ×1.5, with the sum once, small before them: `17 × 1.5`, then `25`. There is no vice-captain.
8. **Bench:** the same rows on their strip, numbered by the role (`1 · Mid`), the points quiet because they don't count. With no games: `Didn't play`, and a dash where the figure goes.
9. **Cheers and jeers**, under the bench, two thirds of the width: its head with the count beside it and the week at the far end. Each is a plain row: `JEER` or `CHEER` as its label, the line in bold, the sender under it as the team's name in bold. No panel, no truck, no credit.
10. **Leagues**, beside it: the manager's other leagues (country, supporters, private), each a row 58 high: name, rank (`3rd`), move on its chip. Private leagues show (Craig, 14 Nov 2026).
11. **Colour:** a series result is plain words in ink. Green and red are a rank's rise and fall and nothing else, in both regions.
12. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right.
13. This picture has no Rift.

At 390:

14. **Head, in this order:** the team's name; the week row with its two keys at the screen's edges, each 44 high; the total at the full width on its backdrop, Average and Highest either side, the whole Highest cell a tap; then the Overall line. A manager with a team in both leagues has a half for each in the Overall line's place, side by side, the league you are in first.
15. **Follow is pinned** in a bar at the foot of the screen, and leaves the head.
16. **Tabs:** one row 46 high.
17. **On a phone the rows are Points' phone rows:** the shirt on its colour with the C, the role's icon, the role over the team and name, the points at the right, then the arrow; his series on one line under the name, `Wed v KT W 2–0 · Sat v HLE W 2–1`. The Captain's sum and `Live` end the role's line.
18. **The bench** is its own block under a strong rule and `BENCH`: the same rows, numbered in the role's line (`1 · MID`).
19. **Cheers and jeers, then Leagues,** stack under the bench at the full width. A league row ends in the arrow.
20. **Foot:** Help, Privacy, Terms, each 44 high, over Riot's notice.

Changed by the reskin:

- The hangul banner under the team's name is dropped.
- The team was a table (Slot, Player, Pts, Series) on a navy band; it is Points' row of slots.
- The V is dropped: there is no vice-captain ([spec/04](../../../../spec/04-captain.md)).
- A series read `v KT 2–0 · Wed`; it reads `Wed v KT W 2–0`.
- The week was `Not final` on the Sunday before its last two series; the picture's Week 3 is final.
- The total sat in the week's row above the table, with Average and Highest on one line beside it; it is the head's figure on the backdrop, with them either side.
- Trucks, drawn as lit panels, are Cheers and jeers, drawn as plain rows. The kinds were Protest and Coffee; they are Jeer and Cheer.
- The leagues were a sidebar; they sit beside Cheers and jeers, and Overall is a line in the head.
- The key was in the banner and read Following ✓; it is under the week's figures and reads Follow.
- Pub League's rank was `3rd`; it is `3`.
- The sponsor in the top bar is dropped.
- The phone is drawn (rules 14 to 20); the old picture was 1440 only.

## Spec lines owed

The spec was changed to match this picture on 24 Dec 2026 (spec/13, spec/14: no hangul banner, plain cheer rows, no sponsor cheer). One line is left, and the spec stands:

| Spec | The line says | The picture shows |
|---|---|---|
| [spec/06](../../../../spec/06-buffs.md) | The January closed tests get Limitless only once it is live | Limitless played in a made-up January Week 3; made-up data |

## Controls

- **Follow**: sends the request; it then reads **Requested** until they accept, and a tap on Requested cancels it. Once accepted it reads **Following** and unfollows (spec/14). On your own profile it is absent.
- **‹ ›**: the week before or after. The later key is off at the latest week. A team shows only once its deadline has passed, as FPL.
- **Points, History, Transfers**: the three tabs.
- **A player**, starter or bench: opens the player card; the coach opens the coach card.
- **Highest ›**: the top team's week.
- **A league**: opens its table.
- **Help, Privacy, Terms**: those pages.

## Not drawn

- History and Transfers in this look (their older pictures are above), and what the head's figure shows on them. As built (28 Dec 2026), each week over its swaps is a strip, and on a phone nothing scrolls sideways: a swap is two lines, who came in under who went out; a History week keeps its points, total and overall rank, with its other figures named on a line under it.
- The page once Follow is sent (Requested) or accepted (Following), and whether the phone's pinned bar stays then.
- Your own profile, which has no Follow.
- A week that is not final, a week before the latest (both keys on) and Week 1.
- A week with no buff played; a week with no cheers or jeers (`No cheers or jeers this week`, spec/14).
- A player with one series or three in the week; a manager with more leagues than three.

## Placeholders

| What | Issue |
|---|---|
| Points, average, highest, ranks | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33), [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34), [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Team and Captain | [#13](https://github.com/cBallGitWork/lck-fantasy/issues/13) |
| Transfers, hits, bank, value | [#20](https://github.com/cBallGitWork/lck-fantasy/issues/20), [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Buffs | [#25](https://github.com/cBallGitWork/lck-fantasy/issues/25) |
| Follow state, cheers and jeers | [#89](https://github.com/cBallGitWork/lck-fantasy/issues/89), [#90](https://github.com/cBallGitWork/lck-fantasy/issues/90) |
