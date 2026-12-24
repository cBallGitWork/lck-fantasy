# Series

The Series page: one series, its games, its events and each player's lines in each game (spec/12, Series page). It has its own link and opens from every series row anywhere: Schedule's Fixtures and Results, Home's and Points' series, Live and the player card's series strip. **‹ Schedule** goes back to Schedule, the page lit in the top bar. It is part of the beta.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Series redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 27 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season, opened the evening before Week 4's deadline: in the LCK, LCK Cup 2027 Week 3, T1 2–0 DK on 16 Jan (You 22, Average 14); in the LEC, LEC Winter 2027 Week 3, G2 2–0 KC on 30 Jan (You 24, Average 12). Its points are Points' and Following's, its records Schedule's. This binds layout, content and order; plate.md binds how it is drawn.

Earlier approvals: 16 Nov 2026 ([proposals/2026-11-16-series/](../../proposals/2026-11-16-series/)); 27 Nov 2026, "Yes, save it", the redraw that brought the two tabs ("two tab system needed id imagine") and the two teams facing each other across a centre spine. Both stay.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | LCK, final, 2–0: T1 v DK, the Events tab |
| `1440-lec.png`, `page.html?r=lec` | LEC, final, 2–0: G2 v KC, the Events tab |
| `390.png`, `390-lec.png` | The same two on a phone |
| `1440-stats.png`, `page.html?t=players` | LCK, the same series, the Player stats tab |
| `1440-stats-lec.png`, `page.html?r=lec&t=players` | LEC, the Player stats tab |
| `390-stats.png`, `390-stats-lec.png` | Player stats on a phone, the Mid row opened |

`page.html` loads `../shared.js` and the region badges (`../regions/badges.js`).

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-21.png`, `series.html?v=f21&t=players` | Final, 2–1: GEN v HLE. The dropped game is greyed; Zeka sat out game 3 and a sub took his place. Its made-up data plays a champion twice (Xin Zhao, K'Sante, Azir); it matches the old Points picture, so both change together |
| `1440-live.png`, `series.html?v=live&t=players` | Live: T1 1–0 DK, game 2 at 14:20 |
| `1440-next.png`, `series.html?v=next` | Before it starts: HLE v DK, Week 4 |

## Borrowed

- **FPL's finished match**: the score, then two tabs, Match details and Player stats; under Match details a block an event, each team's names either side with a count, `Anderson (1)`.
- **The broadcast's lineups strip** ([references/broadcast/](../../references/broadcast/)): five role rows, the two teams mirrored about a centre column.
- **Home, in this look**: the top bar, the head figure on the region's backdrop, the fill that marks what is yours, the foot.
- **Schedule, in this look**: the tabs in display capitals with an underline, and the small arrow that ends a phone row that opens.
- **Points' player panel**: the best 2 games counted, a dropped game greyed.

## What binds

1. **The head is the score.** In the centre, on the region's backdrop, each team's games won as the page's head figure (138), a dash between; the loser's figure and code drop to a light weight. Over it one line: the format (`Best of 3`), the competition, the week, then the date and time (yours), with no day. Under it the filled `Final` chip. At each outer edge the team's crest (120) on a 164px tile of its colour, then its code (60), its name where that is more than the code, and its record as of when the page is opened. The back link sits top left.
2. **The rule under the head** is 5px, each team's colour on its own half, edge to edge.
3. **A cell a game**, side by side in one 60px row: `Game 1`, a bar of the winner's colour, the winner's crest and `T1 won`, the length and `VOD ↗`. No Player of the Game.
4. **You and Average** end that row: `You` with its figure on the yours fill, then `Average` and its figure. You is your starters' and your coach's points from the series; no Captain's C and no ×1.5 on this page, so it adds up from the page.
5. **Tabs**, centred over the spine: `Events`, which opens first, and `Player stats`.
6. **The board** is one table for both teams about a centre spine, with no head band of its own. Rows are parted by thin rules; a 2px rule sits over the coach's lines on both tabs.
7. **Events**: a row an event somebody earned, 52 tall, in this order: First blood, Solo kills, Steals, Quadras, Pentas, Gold lead at 15, Deathless, then the coach's lines: First tower, Most drakes, Most barons, Most elders, Quick win. The spine, 180 wide, holds the event's mark on a 32px quiet tile with its name beside it. A name carries a count when over one, `Faker (2)`; a coach's line names him and its games, `kkOma Game 1 Game 2`. A side that didn't earn it shows a dash by the spine. A row with more names than fit runs to a second line.
8. **Where names stand.** The left team's names start at one line, the page's left edge; the right team's start by the spine. Only totals and dashes stand against the centre.
9. **A name** is the role's icon (20), the team's colour bar, the team's code, then the name. Yours stands on the yours fill (Home's fill for a series that holds your starter); there is no dot.
10. **Marks** are drawn for Flol, none of them Riot's, all in the one ink: a drop (first blood), two blades meeting (solo kill), a bolt (steal), a star outline (quadra and penta), a coin with a rising arrow (gold lead at 15), a skull struck through (deathless), a tower, a dragon's head, a crowned eye, a ringed dragon and a stopwatch (the coach's five lines). No mark is gold, green or red.
11. **Player stats**: a row a role, 56 tall, its icon over its word in the 84px spine; the coach last. A head row names each game (`Game 1`), the head `K D A`, and W or L on a quiet square. The left team reads: player, a cell a game, series total. The right team reads: series total, player, a cell a game.
12. **A game's cell** is one line: the champion, kills, deaths and assists written `5/1/9`, and the game's points on a quiet square. A minus is red; in the LEC it stands on the white chip, which nothing else on the board takes. A dropped game is greyed and bare.
13. **The series total** (28) stands by the spine; a minus is red on the chip (Craig, 27 Nov 2026: make it stand out more). The coach's total adds `W +3` or `L −1` under it once the series is final.
14. **The coach's cell** holds the marks of the lines he scored and his points; with no line it holds his points alone. A dash is only for a game his team did not play.
15. **Effective ownership**: each player's and coach's figure for the week, quiet (`46%`): at 1440 under his name, in line with his team's code; on a phone after the code.
16. **Phone, the head** (390): the back link on its own 44px row; the line of what and when; then the two tiles (88) either side of the score (76) on the backdrop; under each tile its code, name and record; `Final` under the score.
17. **Phone, under the head**: You and Average are one row, first; then a row a game; then the tabs as two halves, 48 tall.
18. **Phone, Events**: an event is a short bar (its mark and name), then the two teams either side of a centre rule, a player a line, the left team's 16 in. No role icons beside names. A count follows its name; a coach's games sit under his name. A name too long for its half breaks under its code; it is never shrunk or cut.
19. **Phone, Player stats**: a row a role: each side the player (code and effective ownership, name, then his games in order, `G1 4 · G2 6`) with his total by the role's icon. Every row ends in the small arrow and opens on a tap: its arrow turns down and a line a game follows under the heads `K D A`: champion, K/D/A and points for each team, either side of `G1`. The pictures show the Mid row opened; the page arrives with every row closed.
20. **Phone, the foot**: nothing is pinned. Help, Privacy, Terms, then Riot's notice.

Changed by the reskin:

- **Scorebug** (old): now the head figure on the backdrop, crests on tiles of team colour; the two turned-over score cells are gone.
- **The line under the scorebug**: split. What and when sit over the score, `Final` under it, You and Average at the end of the games' row.
- **A line a game**: the gold crown and Player of the Game are gone (spec/12, 8 Dec 2026: no data holds it).
- **The board's head band** (each team's crest, bar, code and name, a 4px rule): dropped; the head says it.
- **Events**: the mark and name sit side by side, not one under the other; marks lose their own colours; the left team's names moved from the spine to the left edge.
- **Player stats**: rows 56, not 72; K/D/A is written, not behind a sword, skull and hand; a cell is one line; the left team's name moved from beside its total to the left edge; effective ownership added.
- **Yours**: the filled name alone; the round dot, the filled half-row and the white bar are gone.
- **The 30 Nov 2026 title-band ruling** no longer applies: the page has no title band.

## Spec lines owed

- **spec/12, Series page, Events**: "Each event is centred, its name under its mark". The picture sets the name beside the mark, at 1440 and on a phone.
- **spec/12, Series page, Player stats**: "A player's name sits beside his series total, at the centre" (Craig, 27 Nov 2026). The right team's does; the left team's name is at the page's left edge, its game cells between it and the total. On a phone both sit beside the total.
- **spec/12, Series page, Player stats**: "Each cell shows the champion, K/D/A and points". On a phone a closed row shows each game's points alone; champion and K/D/A are in the opened row.

## Controls

- **‹ Schedule**: back to Schedule.
- **Events, Player stats**: the two tabs.
- **VOD ↗**: that game's VOD on lolesports.
- **A player or coach**: opens his card (the [player card](../player-card/), the [coach card](../coach-card/)).
- **A Player stats row, on a phone**: opens and closes its games.
- **LCK, LEC** in the top bar, and **Help, Privacy, Terms** in the foot: as on every page.

## Not drawn

- In this look: a 2–1 (a third game cell, a dropped game, a sub's row); a live series (the Not final tag, **Watch ›**, a live game's clock); before it starts (both rosters, **Watch ›**); a game a team did not play; `No such series`; signed out (`Average` alone). The three older pictures above hold their facts.
- Who to root for, before and during a series (spec/12, 9 Dec 2026): never drawn.
- Series POG, picks and bans, blue or red side and the last meeting: each was cut by Craig on 16 Nov 2026.
- Champion portraits: [plate.md](../../plate.md) allows none of Riot's artwork, so a champion is his name.
- A redraw of the role icons. The reviewers of 27 Nov 2026 found them close to Riot's own and Top and Bot hard to tell apart; they are left as they are, on every page.

## Placeholders

| What | Issue |
|---|---|
| Series, games, players, champions, K/D/A and every line | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Best 2 per series, coach lines, +3 and −1 | [#30](https://github.com/cBallGitWork/lck-fantasy/issues/30) |
| Live and provisional points | [#34](https://github.com/cBallGitWork/lck-fantasy/issues/34) |
| Final points, 3 hours after | [#33](https://github.com/cBallGitWork/lck-fantasy/issues/33) |
| VOD links | spec/12; no issue yet ([#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) may not fetch them) |
| Effective ownership a player a week | spec/12; no issue yet. The pictures' figures are owned, some made up |
