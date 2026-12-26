# Points

Your gameweek: what each of your players scored. Reached from **Points** in the top bar; each week has its own address (`/points/2`). Two views of the lineup, Rift view and Slots view. Under the head: the lineup, the tapped player's week and the bench, then Your week, the week's series and Leagues side by side.

**Contents:** [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Points redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 27 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures show one made-up season: LCK Cup 2027, Week 3, final (109, Average 79, Highest 136), and LEC Winter 2027, Week 3, final (96, 71, 128). The lineup, the totals and the leagues are `../shared.js`'s; the Captain's games, the week's results and Your week are `page.html`'s own. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 25 Dec 2026**, "All three are right": Perfect score joins Average and Highest in the head (142 in the LCK, 135 in the LEC), and on a phone the three sit in one row under the total.

**Changed by Craig, 25 Dec 2026**, after his "this could be our USP, a quality rift view": Rift view is back as the page's first view, Slots view is the second, and each section's head stands on a band and each group on a strip ([plate.md](../../plate.md), Parts). On the tile: "I like the team name ahead of player, remove that little strip on rift tile". Rules 17 to 23 are new.

**Approved:** Craig, 26 Dec 2026, "Approve and build it": Rift view's other states, eight pictures at 1440 and at 390, in the LCK. Rules 24 to 30 are new. The LEC's are the same in its palette.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. The tapped slot is framed and stays in line. It is Slots view's; Rift view is as it was. The pictures are from before it.

History: first drawn 14 to 17 Nov 2026; redrawn and approved 27 Nov 2026 ("Yes, save both": Points, and the player card it shares with Transfers), after the card round of that day.

| File | Shows |
|---|---|
| `1440.png`, `page.html` | Rift view, the LCK at 1440: Week 3, final, opened on the Captain's week |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's teams and figures |
| `390.png`, `page.html` at 390 | Rift view, the LCK on a phone: the Captain's week under the Rift, its series shut |
| `390-lec.png`, `page.html?r=lec` at 390 | The same in the LEC |
| `1440-slots.png`, `1440-slots-lec.png`, `page.html?v=slots` | Slots view at 1440, both regions |
| `390-slots.png`, `390-slots-lec.png` | Slots view on a phone: the Captain's row open, his week under it |

Rift view's other states, each `1440-rift-<state>.png` and `390-rift-<state>.png`, drawn by `page.html?s=<state>`:

| State | Shows |
|---|---|
| `live` | A week in play: T1 v DK in game 2, GEN v HLE still to come |
| `bench` | A bench player tapped, his points not counting |
| `bench-none` | A bench player with no games tapped |
| `coach` | The coach tapped |
| `sub` | An auto-sub: Siwoo played no game, bench 1 neither, so bench 2 plays Flex |
| `double` | Double Captain |
| `hit` | A week with a points hit |
| `three` | A player with three series |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-coach.png`, `points.html?p=kkoma` | The coach tapped: his lines, and each series' `Series win +3` row |
| `1440-bench.png`, `points.html?p=bdd` | A bench player with no games tapped |

`render.js` draws both; players and places are Pick Team's (`../pick-team/data.js`).

## Borrowed

- **FPL's Points page**: the total beside Average and Highest, name and points on a tile, a tap showing the player's week.
- **FPL's and UCL Fantasy's player cards**: a result beside each series, the series' points at its right.
- **The LCK's in-game scoreboard**: kills, deaths and assists under their own head.
- **FPL's and UEFA's phone pitches**: the head cut short so the pitch starts high, the pitch edge to edge, a tile no more than shirt, name and points.
- **LoL ranked tiers**: overall rank as "Emerald I" ([spec/08](../../../../spec/08-leagues.md#overall-tiers)).

## What binds

Rules 3 to 6 and 13 to 14 are Slots view; 17 to 23 are Rift view and the bands; 24 to 30 its other states. The rest are both.

1. **Head, left:** `Points` and the team's name beside it. Under them Overall on one line: the tier's crest, `Overall`, the tier, the rank as a plain number, its move on a chip. From the season's second split, your rank in the split being played stands on a second line under it ([picture](../leagues/split-rank.png); Craig, 24 Dec 2026). Under that both tier gaps, `≈6 pts to Diamond IV` and `≈5 pts clear of Emerald II`, the number alone in bold.
2. **Head, right:** the week's name between ‹ and › as two outlined 44px keys, off at Week 1 and at the latest week. Under it the week's total, bare (`109`), on the region's backdrop; `Final` on a filled chip under the figure, `Not final` until the week is; Average at its left, Highest › and then Perfect score at its right, the three words and the three figures each on one line (Perfect score: Craig, 25 Dec 2026). Perfect score is the most a team could have scored that week ([spec/12](../../../../spec/12-pages.md), Perfect score); it is not a link.
3. **A slot:** the role's icon and name; the shirt on a tile of the team's colour, the Captain's C on its corner; the team's bar, crest and code; the name; then the week's total alone in the display face, with no band and no box (Craig, 27 Nov 2026: no series row). Seven in one row in role order, a small gap before Flex and Coach. With a series still to come it is the total so far, then that opponent: `7, v GEN`. The Captain's slot shows his result, never the working. Under each total are all his week's opponents, played or to come (`v HLE, GEN`), or a dash with none (Craig, 24 Dec 2026, after the picture, which shows the total alone).
4. **The tapped slot** is lifted and framed. No other slot is lowered: a tap only chooses whose week to read. Before any tap the page shows the Captain's week.
5. **The player's week**, straight under the lineup (Craig, 26 Nov 2026, in place of the sheet over the page), on the quiet tint:
   - Head, one line: the shirt on the team's colour, the team's bar and code, the name, the crest and role under it. For the Captain: the C and `Captain`. Then Full card ›. At the right his total; the Captain's has `22 × 1.5` before it and, past a rule, `Captains averaged 36`, after the ×1.5 as his total is.
   - Body: a series a column. Its head: day, the opponent's crest, `v HLE ›`, the result in plain ink (`W 2–1`), its points at the right. Under the heads `Game`, `K D A`, `Scored`, `Pts`, a game is a 38px row: `G1`, `W` or `L` on a quiet square, the champion, kills, deaths and assists as `8/1/7`, the lines that scored (`Gold lead at 15 · Solo kills`), its points. A dropped game is in quiet ink. Nothing is boxed, and no result is green or red.
   - A row is one height: a series of two games ends a row short of one of three.
   - The coach has no champion and no K D A; each of his series ends with `Series win +3` or `Series loss −1`.
   - A third series in a week is a third column.
6. **Bench**, one thin tinted row under the player's week: `Bench`, then each player with his order, role, shirt, team and name; his points at the row's end in quiet ink because they don't count; with no games `Didn't play` under his name and a dash where the figure goes.
7. **Under the bench, three columns.** They end where their lists end; no row stretches to level them.
8. **Your week**, the left column (Craig, 16 Nov 2026; Stars and Killers, 27 Nov 2026: "Approve as recommended"): three Stars, the Flop and three Killers, each with points and effective ownership under `Pts` and `Owned`, spec/12's sums pick each three, and the three are listed by points, highest first (Craig, 27 Nov 2026: "looks cleaner"). Each group's mark and word stand on a strip over its rows, with no rule inside a group; `Pts` and `Owned` are said once, on the first strip. Each player has his team's bar and code. No dot here: Stars and the Flop are always yours, Killers never. The coach has no tag, as on Home.
9. **The week's series**, the middle column, titled with its week: each day a strip, under it each series mirrored about its result: code, crest, result, crest, code. The loser's code is quiet.
10. **Leagues**, the right column: each league with your rank as a plain number and its move on a chip, green up and red down, a row 58 high; All leagues › in the column's head. Overall is in the head, not here.
11. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right.
12. **On a phone (390), Slots view's head** runs in this order: `Points` with the view switch at its right; the week's name with its two keys at the edges; the total alone at full width on the backdrop; Average, Highest and Perfect score in a row of three under it, Highest's whole cell the tap (Craig, 25 Dec 2026); Overall on one line; both tier gaps on one line.
13. **On a phone the lineup is rows 56 high:** the role's icon, the shirt on its colour with the C, the role over the team's code and name, the week's total at the right, then a small arrow, › when closed and down when open. The gap before Flex and Coach stays.
14. **On a phone a player's week opens under his own row**, the row and the week inside one frame. The page arrives with every row closed; the picture keeps the Captain's open. Inside: `Captain`, `22 × 1.5` and `Captains averaged 36` on one line; each series' head row is the tap to its Series page and ends in ›; a game is two lines, the figures then the lines that scored; Full card is a row 44 high across the foot.
15. **On a phone the rest follows in one column:** Bench as its own block of rows 56 high, Your week, the week's series (shut; a tap on its band opens it), Leagues, then the foot with its links over the notice. Nothing is pinned, and the page has no filled key at any width.
16. **In the LEC** the quiet figures inside the player's week keep the full navy and lean on weight alone: a paler navy on that tint falls under 4.5:1.
17. **The view switch**, `Rift view | Slots view`, stands beside the team's name; on a phone it is `Rift | Slots`, at the right of the page's name. It is Pick Team's switch.
18. **The Rift** is Pick Team's own drawing (`../pick-team/map.js`), the same in both regions and never restyled or stretched, 620 square at 1440 with no stage behind it. The seven starters stand at Pick Team's places. No bench on it.
19. **A Rift tile at 1440**, top to bottom: the role's icon and name on the dark plate (`Flex` alone); the shirt on his team's colour, the Captain's C on its corner; the team's code over his name, with no colour bar; the week's total on the pale foot, his week's opponents under it. The tapped tile is lifted and framed; nobody is lowered.
20. **Beside the Rift at 1440:** the tapped player's week, a series a block rather than a column. A series' head is a strip; `Game`, `K D A`, `Scored`, `Pts` are said once, over the first. Under it Bench on its band, the two players side by side.
21. **On a phone, Rift view's head is short** so the Rift starts high: the total with Average at its left, Highest and Perfect score stacked at its right. Overall and both gaps move under the bench.
22. **On a phone the Rift runs edge to edge.** A tile is the shirt on a faint dark panel, the code and name, and the total; Flex and Coach add their icon. No opponents and no role names. Straight under the Rift: the tapped player's week, a row a series, shut, a tap opening its games; Full card; then Bench.
23. **A won game is a solid square, a lost one an outline**, in both views, in ink.
24. **A week in play:** `Not final` under the total, then `3 live · 4 to play`, then the live mark, `T1 v DK, game 2` and Watch ›. A starter with a series to come is to play, not played. The mark is a dark chip with a dot (plate.md). The head grows for these lines; Overall and its gaps stay at the top.
25. **A live tile** has a dot and `Live` after his total: in line at 1440, at the foot's right end on a phone. One with a series to come reads `8, v GEN`; on a phone his total alone.
26. **A live series** has the live mark before its score (`1–0`); its live game has a dot and `Live` where `W` or `L` goes, and its clock after the champion. In the week's series a live one has the mark under its score, one to come its time in place of a result.
27. **Any player but the Captain** has no Captain row: Full card › sits in his head, before his total. A coach's games have no champion and no `K D A`, and each series ends with `Series win +3` or `Series loss −1`.
28. **A bench player tapped** has his row framed. While his points don't count, every figure of his is in quiet ink. With no games his week is his head alone, `Didn't play` and a dash.
29. **An auto-sub** stands in the slot he fills, as on FPL, and the starter he replaced takes his place on the bench. Both have the swap mark: beside the slot's name at 1440, on the shirt on a phone.
30. **Under Double Captain** both Captains wear the C and the working reads `22 × 2`. **A points hit** is one line under `Final`: `−6 pts · 1 extra transfer`. **A third series** is a third block, and Bench moves down for it.

Changed by the reskin:

- Old 1: the hangul and the `Rift view | Card view` switch are gone; the picture of 24 Dec 2026 had no Rift and one view (Rift view came back on 25 Dec 2026). The page's name leads, and Overall and its gaps moved here from Leagues.
- Old 2: Pick Team's white plate and dark band are gone; the total sits bare under the name.
- Old 3: the Total panel is the head's figure on the backdrop.
- Old 4: the Bench panel on the Rift's green is a thin row under the player's week.
- Old 5: the blue band, the one ruled table with header rows, the outlined green and red `W` and `L`, the boxed points and the separate K, D, A columns are gone. A series is a column; the head has the crest and role under the name; `Full stats ›` reads Full card ›; `Captains averaged` sits after the total; the tapped slot is lifted and framed, not outlined.
- Old 6 (the Rift, its panels and the card stay on screen): dropped; there is no side column.
- Old 7: Overall left Leagues; All leagues › moved from the foot to the head.
- Old 8: crests in place of team bars, mirrored about the result.
- Old 9: Your week moved from under the series to the left column.
- Old 10 (the sponsor slot): dropped.
- New: 11 (the foot), 12 to 15 (the phone), 16 (the LEC).

## Spec lines owed

None. The spec has Rift view and Slots view on Points (Craig, 25 Dec 2026).

## Controls

- **Rift view, Slots view**: switch the lineup; the last choice is remembered (spec/12).
- **A Rift tile**: shows his week beside the Rift, under it on a phone.
- **A slot or a bench row**: shows his week under the lineup; on a phone it opens under his row.
- **`v HLE ›`** on a series (on a phone the series' whole head row): its Series page. **Full card ›**: the player card.
- **‹ ›**: the week before or after (`/points/2`).
- **Highest ›**: the top team's week. **All leagues ›**: Leagues.
- **Help, Privacy, Terms** in the foot.

## Not drawn

- Week 1 (‹ off); a week before anyone has scored (Average as a dash); a week with no Flop row.
- Slots view in the states rules 24 to 30 draw: the same facts, laid out as rules 3 to 6 and 13 to 14.
- A phone's Slots view with every row closed, as the page arrives.

## Placeholders

| What | Issue |
|---|---|
| Series, games, stats | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Live points | [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34) |
| Final points, ranks | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| Captain ×1.5 | [#19](https://github.com/cBallGitWork/lck-fantasy/issues/19) |
| Auto-subs | [#14](https://github.com/cBallGitWork/lck-fantasy/issues/14) |
| Leagues | [#38](https://github.com/cBallGitWork/lck-fantasy/issues/38) |
| Overall tiers | [#108](https://github.com/cBallGitWork/lck-fantasy/issues/108), [#109](https://github.com/cBallGitWork/lck-fantasy/issues/109) |
