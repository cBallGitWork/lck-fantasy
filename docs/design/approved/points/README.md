# Points

Your gameweek: what each of your players scored. Reached from **Points** in the top bar; each week has its own address (`/points/2`). Two views of the lineup, Rift view and List view. Laid out as Pick Team: a one-row head; at the left the lineup, the week's series and Your week; at the right the tapped player's week, then Leagues.

**Contents:** [Drawn before the calmer page](#drawn-before-the-calmer-page) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 26 Dec 2026, "Yes, build it", after his "im not a huge fan of the points one, feels noisier": the page calmer and laid out as Pick Team. Two things left the page: the count of starters played, live and to play, and what Captains averaged, which is on the Captain's full card.

**Changed by Craig, 30 Dec 2026**, "Build it as pictured": one row of players on every page. List view at 1440 is a row a player, as Pick Team's and Transfers', his week with each series' score beside the points it gave (rules 3, 4, 6 and 25). On a phone the rows say each series' score too. A rule or a picture that says otherwise gives way to it.

**Changed by Craig, 1 Jan 2027**, "Yes, open and build", after eight testers signed up and played a week: a game's lines say what each was worth, and the Captain's sum its result (5). `1440-worth.png` and `390-worth.png` show it.

The pictures are of the built page, on one made-up season: Week 2, final, except `live` and `bench-none`, which are Week 3 in play. Week 2's made-up games have no champions, K/D/A or scoring lines; `live` shows a game in full. In the LEC they show the same made-up LCK teams in the LEC's palette. They bind layout, content and order; [plate.md](../../plate.md) how it is drawn.

Calls from before it that still hold:

- 24 Dec 2026, "All pages are right": one design in two palettes, at 1440 and at 390.
- 25 Dec 2026: Perfect score beside Average and Highest ("All three are right"). Rift view back as the first view, after "this could be our USP, a quality rift view"; on its tile, "I like the team name ahead of player, remove that little strip on rift tile".
- 26 Dec 2026: Rift view's other states, "Approve and build it"; one lineup and bench on every page, "the home one looks great", "lets make that consistent" ([plate.md](../../plate.md), Parts, The lineup).
- 28 Dec 2026, "just match the row in general, same style": on a phone a bench player is drawn as a starter's own row, his order by his role (`1 · Mid`), in Rift view too ([plate.md](../../plate.md), Parts, The lineup). It stands over rules 15, 20 and 22 and the picture where they show the thin row.
- 26 Dec 2026: the Rift's words bigger ("rift view text really hard to read", then "Yes, build it"): 18, 19 and 22.

| File | Shows |
|---|---|
| `1440.png`, `390.png` | Rift view, the LCK: a final week, opened on the Captain's week |
| `1440-lec.png`, `390-lec.png` | The same in the LEC's palette |
| `1440-list.png`, `1440-list-lec.png`, `390-list.png` | List view, 30 Dec 2026: a week in play, the Captain's week at the side; a phone's rows, all closed |
| `1440-slots.png`, `390-slots.png` | The slots before it, the LCK; on a phone with the Captain's row open |
| `1440-slots-lec.png`, `390-slots-lec.png` | The same in the LEC's palette |
| `1440-worth.png`, `390-worth.png` | A game's lines with what each was worth, 1 Jan 2027 |

Rift view's other states, each `1440-rift-<state>.png` and `390-rift-<state>.png`:

| State | Shows |
|---|---|
| `live` | A week in play: T1 v DK in game 2 |
| `bench` | A bench player tapped, his points not counting |
| `bench-none` | A bench player with no games tapped |
| `coach` | The coach tapped |
| `sub` | An auto-sub: Siwoo played no game, bench 1 neither, so bench 2 plays Flex |
| `double` | Double Captain |
| `hit` | A week with a points hit |
| `three` | A player with three series |

## Drawn before the calmer page

Kept because other pages' mock-ups open them; none is this page's layout now.

| File | Shows |
|---|---|
| `page.html` | The page as drawn on 24 and 25 Dec 2026 |
| `points.html`, `render.js`, `1440-coach.png`, `1440-bench.png` | The page before the reskin, its coach and a bench player tapped |

## Borrowed

- **FPL's Points page**: the total beside Average and Highest, name and points on a tile, a tap showing the player's week.
- **FPL's and UCL Fantasy's player cards**: a result beside each series, the series' points at its right.
- **The LCK's in-game scoreboard**: kills, deaths and assists under their own head.
- **FPL's and UEFA's phone pitches**: the head cut short so the pitch starts high, the pitch edge to edge, a tile no more than shirt, name and points.
- **LoL ranked tiers**: overall rank as "Emerald I" ([spec/08](../../../../spec/08-leagues.md#overall-tiers)).

## What binds

Rules 3, 4, 6, 13 and 14 are List view; 18 to 22 are Rift view; 23 to 30 a week's other states. The rest are both.

1. **Head, one row**, as Pick Team's: `Points`; the week between ‹ and ›, its competition small over it (`Split 1`, `Week 3`), each key off where there is no week that way; the view switch. At the right Average, Highest › and Perfect score, each word over its figure; then the week's total, bare (`94`), on the region's backdrop, with `Final` or `Not final` on a chip beside it. Perfect score is the most a team could have scored that week ([spec/12](../../../../spec/12-pages.md), Perfect score); it is not a link.
2. **Under a heavy rule, two columns.** Left: the lineup, the week's series, Your week. Right, past a thin rule: the tapped player's week, then Leagues. The lineup starts at Pick Team's height.
3. **A row**, at 1440, is the shared one ([../transfers/](../transfers/README.md), 2): the role; the shirt; the team's bar, code and name, the Captain's C or an auto-sub's mark beside it; the week's series, a line each with how it ended, `Wed v HLE W 2–1`, or its time to come; then the week's total in the display face. The Captain's sum stands small before his total, `17 × 1.5`, then `25`. The band has the live game, not column heads.
4. **The tapped row** is framed and stays in line. A tap only chooses whose week to read. Before any tap the page shows the Captain's.
5. **The player's week**, in both views at the right. A series' and a counted game's points stand on the lit tile; a dropped game's have none (Craig, 2 Jan 2027). Top to bottom:
   - Head: the shirt on the team's colour; the team's bar, code and name, the crest and role under them; his total at the right, all on a band (Craig, 28 Dec 2026). The games under it stand on the page's own ground, on a phone too.
   - The line under it: for the Captain the C, `Captain ›` (opens the Captain rule, which says the sum rounds down) and the working once, `17 × 1.5 = 25`; then Full card ›, for everyone.
   - Then a series a block. Its head is a strip: day, the opponent's crest, `v HLE ›`, the result (`W 2–1`), its W or L on a square (23) and the score in plain ink, its points at the right. A game is two lines: `G1`, `W` or `L` on a square, the champion, kills, deaths and assists as `6/1/9`, its points; then the lines that scored, each with its points (`Kills +2 · GD15 +1 · Solo +1`), the number bold. A dropped game is in quiet ink, all but its square.
   - The coach has no champion and no K/D/A; each of his series ends with `Series win +3` or `Series loss −1`.
   - What Captains averaged is on the Captain's [full card](../player-card/README.md), under This week, not here (Craig, 26 Dec 2026).
6. **Bench**, on its strip straight under the seven: the same rows, each with his order by his role (`1 · Mid`); his points in quiet ink because they don't count; with no games `Didn't play` where his week goes and a dash for the figure.
7. **Sections end where their lists end;** no row stretches to level the two columns.
8. **Your week**, last in the left column (Craig, 16 Nov 2026; Stars and Killers, 27 Nov 2026: "Approve as recommended"): Stars, the Flop and Killers side by side, each group's mark and word on a strip with `Pts` and `Owned`, over its rows. Spec/12's sums pick each three, and the three are listed by points, highest first (Craig, 27 Nov 2026: "looks cleaner"). Each player has his team's bar and code. No dot here: Stars and the Flop are always yours, Killers never.
9. **The week's series**, under the lineup, titled with its week: a column a day, as on Pick Team, all five on one line. Each series is mirrored about its result: code, crest, result, crest, code. The loser's code is quiet.
10. **Leagues**, under the player's week; All leagues › on its band. First Overall: the tier's crest, `Overall` and the tier over the rank (`48,211th`; Craig, 1 Jan 2027) and its move on a chip; both tier gaps under it, `≈6 pts to Diamond IV` and `≈5 pts clear of Emerald II`, the number alone in bold. From the season's second split, your rank in the split being played is a line of its own there (Craig, 24 Dec 2026). Then each league with your rank and its move, a row 58 high.
11. **Foot:** Riot's notice at the left; Help, Privacy, Terms at the right.
12. **On a phone (390) the head is short**, in both views, so the lineup starts high: `Points` with the total and its chip at the right; the week with its two keys, `Rift | List` at the right; Average, Highest and Perfect score in one row; the live game, if there is one.
13. **On a phone the lineup is rows**, as every page's: the shirt on its colour with the C, the role's icon, the role over the team's code and name, the week's total at the right, then a small arrow, › when closed and down when open. Under the name his series run on, each with how it ended; the Captain's sum and `Live` end the role's line.
14. **On a phone a player's week opens under his own row** in List view, the row and the week inside one frame. The page arrives with every row closed. Inside: `Captain` and `17 × 1.5` on one line; each series' head row is the tap to its Series page and ends in ›; a game is two lines; Full card is a row 44 high across the foot.
15. **On a phone the rest follows in one column:** Bench, Leagues, the week's series and Your week, both shut, a tap on the band opening each; then the foot. Nothing is pinned, and the page has no filled key at any width.
16. **In the LEC** the quiet figures inside the player's week keep the full navy and lean on weight alone: a paler navy on that tint falls under 4.5:1.
17. **The view switch**, `Rift view | List view`, stands beside the week; on a phone it is `Rift | List`. It is Pick Team's switch.
18. **The Rift** is Pick Team's own drawing (`../pick-team/map.js`), the same in both regions and never restyled or stretched, 620 square at 1440 with no stage behind it, under the lineup's band. The seven starters stand at Pick Team's places. No bench on it.
19. **A Rift tile at 1440**, a quarter of the Rift wide, top to bottom: the shirt on his team's colour, his role's icon on a dark plate on its left corner with no word, the Captain's C on its right; the team's code over his name, with no colour bar; the week's total on the pale foot, his week's opponents under it. His name is 20 and his opponents 15; every size on the tile is a share of the Rift, so they grow and shrink with it (Craig, 26 Dec 2026). With the week over and no game, `Didn't play` takes the foot. The tapped tile is lifted and framed; nobody is lowered.
20. **Beside the Rift at 1440:** Bench on its band, a row a player: shirt, his order by his role (`1 · Mid`) over his name, then a line a series: its date, the opponent's crest and code, and the score, or `Didn't play`; his points at the end of the role's line (Craig, 2 Jan 2027). Under the Rift, where it has the width, his series stand beside his name (Craig, 2 Jan 2027: every page's bench matches; the pictures show a bigger number of its own).
21. **Between 601 and 1240 wide** the page is one column: the lineup, the player's week beside Leagues, the week's series, Your week; the head's figures and total take a line of their own. At 1000 and under the bench stands under the Rift.
22. **On a phone the Rift runs edge to edge.** A tile is the shirt on a faint dark panel, the code and name, and the total; Flex and Coach add their icon. His name is 14 and his total 18; a name too long for one line stands under the code, and the shirt gives up the room. No opponents and no role names. Straight under the Rift: the tapped player's week, a row a series, shut, a tap opening its games; Full card; then Bench.
23. **A win is a solid green square and a loss a solid red one**, its W or L on it, for each game and each finished series of the player's week, in both views; a live or level series has none. A dropped game's square stays at full strength. The lineup's rows and the week's series keep their results in plain ink (Craig, 31 Dec 2026; the pictures show a won game solid and a lost one an outline, in ink).
24. **A week in play:** `Not final` by the total, and the live game on the lineup's band: the live mark, `T1 v DK, game 2`, Watch ›. On a phone it is the head's last line, the mark a chip.
25. **In List view a live series** has its score so far, then the live mark. **A live tile** has a dot and `Live` after his total: in line at 1440, at the foot's right end on a phone. One with a series to come reads `8, v GEN`; on a phone his total alone.
26. **A live series** has the live mark before its score (`1–0`); its live game has a dot and `Live` where `W` or `L` goes, and its clock after the champion. In the week's series a live one has the mark under its score, one to come its time in place of a result.
27. **Any player but the Captain** has Full card › alone on the line under his head.
28. **A bench player tapped** has his row framed. While his points don't count, every figure of his is in quiet ink. With no games his week is his head alone, `Didn't play` and a dash, and Full card ›.
29. **An auto-sub** stands in the slot he fills, as on FPL, and the starter he replaced takes his place on the bench. Both have the swap mark: beside the slot's name at 1440, on the shirt on a phone.
30. **Under Double Captain** both Captains wear the C and the working reads `22 × 2`. **A points hit** is two short lines under the chip: `−6 pts`, `1 extra transfer`. **A third series** is a third block, and Leagues moves down for it.

## Spec lines owed

None.

## Controls

- **Rift view, List view**: switch the lineup; the last choice is remembered (spec/12).
- **A Rift tile or a row**: shows his week at the right; on a phone under the Rift, or under his own row in List view.
- **`v HLE ›`** on a series (on a phone the series' whole head row): its Series page. **Full card ›**: the player card.
- **‹ ›**: the week before or after (`/points/2`).
- **Watch ›**: Live.
- **Highest ›**: the top team's week. **All leagues ›**: Leagues.
- **Help, Privacy, Terms** in the foot.

## Not drawn

- Week 1 (‹ off); a week before anyone has scored (Average as a dash); a week with no Flop row.
- List view in the states rules 24 to 30 draw: the same facts, in its own lineup.
- The widths between a phone and 1240 (rule 21).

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
