# Compare in the reskin's look: notes

`compare.html` is the approved Compare picture (`../../approved/compare/`) redrawn in [look.md](look.md)
with Home's, Pick Team's and the player card's parts. `?r=lec` picks the LEC. State: two players chosen
(Faker v Chovy; the LEC's Caps v Jojopyun). Nothing here is approved.

This is the page after its one fix round ([fixes-3.md](fixes-3.md), Compare and Every page;
[fixes-2.md](fixes-2.md), the season and the figures; look.md rules 13 to 21).

931 high at 1440 and 948 at 390, in both regions. Shots: `shots/compare-{lck,lec}-{1440,390}.png`.

## Contents

- [What the fix round changed](#what-the-fix-round-changed)
- [What it holds, and where](#what-it-holds-and-where)
- [Left out](#left-out)
- [Decided](#decided)
- [Could not square](#could-not-square)
- [Checked](#checked)
- [Three weakest things](#three-weakest-things)

## What the fix round changed

- **Stat rows are names alone, 44 high.** The nine small pictures are gone. All nine end at 889 at 1440; on a phone seven end at 838, inside the first 844.
- **Pts leads.** Total and Per game are smaller, in quiet ink, and so are their heads.
- **One weight.** Every figure is heavy; the lower of a pair (Season, Form, a line's points) is in quiet ink. No thin face.
- **Games under each Season figure** (2nd of 10 mids, then 15 games; one line on a phone).
- **Next 3 is the card's**: the next series heavy in full ink on both sides, the two after it quiet.
- **Phone**: a pinned top row (T1 Faker v GEN Chovy on two lines, Change, Close); each player's colour bar above his Last 3 with a gap at the centre; the head figure across the width on its backdrop (72px, was 42px between the tiles); Total, Per game and Pts all shown, so no row opens.
- **Figures**: Form is points per series (11.0 v 10.2; 11.5 v 9.2). T1 v GEN is Sunday. Caps's last three are v VIT 9, v KC 12, v SK 11 and his Week 5 is NAVI, as his card. Chovy's Week 3 adds to Points' 15. First blood and Quadras are the one name each.
- **The dimmed page** is the current `pick-team.html`.

## What it holds, and where

| Part | 1440 | 390 |
|---|---|---|
| The sheet | on the region's ground over the dimmed Pick Team, 1280 wide | the whole screen |
| Top row | Close, a quiet key at the corner (the card's) | pinned, 52 high: the two names with bar and code, Change, Close, keys 44 high and 12 apart |
| Each player | outer edge: shirt on a full tile of team colour; then team bar, crest and code, role icon and role, name, price and its move | tile at each edge; beside it crest, role, price, move. His name is in the pinned row |
| Head figure | each player's Season about a `v`, on the brush stroke or the bands, `Season` over it; under each his rank and his games | same, across the width |
| Change | outlined key under the second player's price | in the pinned row |
| Form, Owned | a row each, 44 high: label on the spine, a figure either side | same |
| Last 3 | three cells a side, oldest first: week and day, points, v crest code | label as a bar, the two colour bars, six cells, code without crest |
| Next 3 | three cells a side: week and day, v crest code; the next series marked | same, code without crest |
| The two team colours | the tiles, the bars, and one band over the scoring lines, half each | the tiles, the pinned row's bars, the bars over Last 3 |
| Scoring lines | nine rows, 44 high: Total, Per game, Pts, the name on the spine, Pts, Per game, Total | the same seven columns |
| The lower figure | quiet ink, same weight. On Season, Form and each line's points only | same |

## Left out

- **Portraits**: a placeholder in the approved picture (rights unsettled). The shirt on its tile stands there.
- **Hangul beside each name**: no hangul in the interface.
- **The old top bar, sponsor and Rift under the sheet**: what shows under it is `pick-team.html`.
- **A Price row**: price and its move sit in each player's head, as the task set.
- **Red rise** (the README's): the look's green and red, on the flat chip.
- **Prices in 억**: ₩ and €.
- **Riot's notice**: it is on the page beneath; the phone's sheet has none, as the card's.
- **A key to act on the result**: left for Craig in fixes-3. Looking only, as drawn.

## Decided

- **It is a sheet, as the spec says**, with the card's scrim, edge and Close key, 1280 wide where the card is 1184.
- **Quiet ink is thinned ink.** Total, Per game and the later series use the card's `--soft`. The lower figure is thinner still in the LCK. In the LEC the ground leaves little room, so the ink is thinned as far as 4.5:1 allows, a step further on the second player's side where the ground is paler.
- **A level pair has no mark**; Owned, price and Last 3's points never have one. A screen reader is told which figure is the higher.
- **No filled key.** Change is outlined; Close is quiet. Nothing pinned at the foot.
- **The colour band stays over the scoring lines at 1440**, where the spine already parts the Last 3. On a phone it moves above the Last 3 and the lines go without.
- **Phone head**: the tiles moved up out of the head figure's row so the figure can take the width. Rank and games share one line there.
- **Phone column heads**: Per game takes two lines so all three figures fit a side.
- **A Season in three figures steps the head figure down**; two long names step down together, in the head and in the pinned row. Tried with MKOI BrokenBlade and 163 v 155 at both widths; not shot.
- **Chovy's last two series** are 9 and 6, so his Week 3 is Points' 15. Week 5's series for Chovy and Jojopyun are made up: no page holds Week 5.

## Could not square

- **Stats still has other line totals for Faker** (66 kills, 16 deaths, 87 assists). Compare has the full card's (73, 26, 86), as fixes-3 says.
- **Chovy's Form, 10.2**, is Stats' figure. It does not fall out of the series drawn here; only Faker's does.
- **The spec lists Price as a row; the task puts it in the head.** I followed the task.
- **The card's Next 3 adds Best of 3 to each cell.** Compare leaves it out, as its approved picture does.

## Checked

By script, both regions, at 1440, 1280 and 390: nothing wider than the window, no overlap or spill, nothing under 12px, no hangul, fonts loaded. Lowest contrast 5.3:1 in the LCK (the quiet 58 on the brush stroke) and 4.6:1 in the LEC (a quiet figure), counted against the ground under each word, backdrop included. Role icons 20px or more, crests 22px or more; phone keys 44 high; the `v` and the spine on the centre line. Each player's line points add up to his Season. Rows are the same height in both regions. All four shots opened and read, with the phone's top and foot enlarged.

## Three weakest things

1. **In the LEC the lower figure is only a little paler than the higher.** The ground allows no more at 4.5:1, least of all on the first player's side. It reads on the head figure; on a line's points it is faint.
2. **The phone's seventh line ends 6px inside the first screen.** A browser's own bar would cover it. The head is as tight as it goes with the figure at full width.
3. **Change is still only for the second player**, and at 1440 Form and Owned use one column in three a side.
