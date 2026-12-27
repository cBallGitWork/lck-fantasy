# Series

The Series page: one series, its games, its events and each player's lines in each game (spec/12, Series page). It has its own link and opens from every series row anywhere: Schedule's Fixtures and Results, Home's and Points' series, Live and the player card's series strip. **‹ Schedule** goes back to Schedule, the page lit in the top bar. It is part of the beta.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Series redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 27 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season, opened the evening before Week 4's deadline: in the LCK, LCK Cup 2027 Week 3, T1 2–0 DK on 16 Jan (You 22, Average 14); in the LEC, LEC Winter 2027 Week 3, G2 2–0 KC on 30 Jan (You 24, Average 12). Its points are Points' and Following's, its records Schedule's. This binds layout, content and order; plate.md binds how it is drawn.

**Changed by Craig, 25 Dec 2026** ("it's a sea of text"; "Yes, add it"): Player stats opens first and the tabs stand on the band ([plate.md](../../plate.md), Parts); on both tabs the two teams start at the centre and run outwards; each event has a count a side; the squares behind the crests are gone. The same day, after five players read it ("easy to read/not too much wall of text"; "Yes, drop the white and add it"): a closed row is points alone at every width, a dropped game is struck out, the total is headed `Best 2`, a 2–1 is drawn, and the phone has no You and Average row.

Earlier approvals: 16 Nov 2026 ([proposals/2026-11-16-series/](../../proposals/2026-11-16-series/)); 27 Nov 2026, "Yes, save it", the redraw that brought the two tabs ("two tab system needed id imagine") and the two teams facing each other across a centre spine. Both stay.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | LCK, final, 2–0: T1 v DK, the Player stats tab |
| `1440-lec.png`, `page.html?r=lec` | LEC, final, 2–0: G2 v KC, the Player stats tab |
| `390.png`, `390-lec.png` | The same two on a phone |
| `1440-three.png`, `page.html?g=3` | LCK, the same two teams at 2–1, each player's lowest game dropped; `1440-three-lec.png` is the LEC's |
| `390-three.png`, `390-three-lec.png` | A 2–1 on a phone |
| `1440-events.png`, `page.html?t=events` | LCK, the same series, the Events tab |
| `1440-events-lec.png`, `page.html?r=lec&t=events` | LEC, the Events tab |
| `390-events.png`, `390-events-lec.png` | Events on a phone |

Every Player stats picture shows the Mid row opened. `page.html` loads `../shared.js` and the region badges (`../regions/badges.js`).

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
- **Points' player panel**: the best 2 games counted.

## What binds

1. **The head is the score.** In the centre, on the region's backdrop, each team's games won as the page's head figure (138), a dash between; the loser's figure and code drop to a light weight. Over it one line: the format (`Best of 3`), the competition, the week, then the date and time (yours), with no day. Under it the filled `Final` chip. At each outer edge the team's crest (150), with no square behind it, then its code (60), its name where that is more than the code, and its record as of when the page is opened. The back link sits top left.
2. **The rule under the head** is 5px, each team's colour on its own half, edge to edge.
3. **A cell a game**, side by side in one 64px row, at the left: `Game 1`, the winner's crest (36, no square, no `T1 won`), the length (20) and `VOD ↗`. No Player of the Game.
4. **You and Average** end that row, at 1440 only: `You` with its figure on the yours fill, then `Average` and its figure. You is your starters' and your coach's points from the series; no Captain's C and no ×1.5 on this page, so it adds up from the page. The phone has neither (Craig, 25 Dec 2026).
5. **Tabs** stand on the band, 48 high, centred: `Player stats`, which opens first, and `Events`.
6. **The board** is one table for both teams about a centre spine. On both tabs a side starts at the centre and runs outwards, so the left team is right-aligned. Rows are parted by thin rules; the coach stands apart on the quiet tint.
7. **Events**: a row an event somebody earned, 60 tall, in this order: First blood, Solo kills, Steals, Quadras, Pentas, Gold lead at 15, Deathless, then the coach's lines: First tower, Most drakes, Most barons, Most elders, Quick win. The spine, 196 wide, holds the event's mark on a 36px square of the band's colour with its name beside it. Either side of it stands that team's count (24, on the strip, in the text face so it isn't read as points): how many times its players earned it, or in how many games its coach did; the higher is heavy, none is a light `0`.
8. **Where names stand.** Outside the count, from the centre outwards, the player with most first. A name carries its own count when over one, `Faker ×2`. A side that didn't earn it is left empty. A row with more names than fit runs to a second line. The two coaches are named once, on a strip headed `Coaches`; under it a line holds only its games, `Game 1` `Game 2`, each on a quiet square.
9. **A name** is the team's colour bar, the team's code, then the name, with no role icon. Yours stands on the yours fill (Home's fill for a series that holds your starter); there is no dot.
10. **Marks** are drawn for Flol, none of them Riot's, all in the one ink: a drop (first blood), two blades meeting (solo kill), a bolt (steal), a star outline (quadra and penta), a coin with a rising arrow (gold lead at 15), a skull struck through (deathless), a tower, a dragon's head, a crowned eye, a ringed dragon and a stopwatch (the coach's five lines). No mark is gold, green or red.
11. **Player stats**: a row a role, 64 tall, its icon over its word in the 84px spine; the coach last. From the centre outwards on both sides: the series total, his shirt on a 64px tile of his team's colour, his name, then his points in each game. The games run Game 1, 2, 3 from left to right on both sides. A head row on the strip names each game (`Game 1`) and the total (`Best 2`). Every row ends in the small arrow.
12. **A game's points** stand on a quiet square, 48 by 36. A minus is red; in the LEC it stands on the white chip, which nothing else on the board takes. A dropped game has no square and is struck through, in quiet ink: the strike means dropped and nothing else, never lost.
13. **The series total** (34) stands by the spine on the strip, with no tile of its own, the board's biggest figure; a minus is red on the chip (Craig, 27 Nov 2026: make it stand out more; 25 Dec 2026: no white tile). The coach's total adds `W +3` or `L −1` under it once the series is final.
14. **An opened row**, at every width: a line a game under the heads `K D A`, with each team's champion, kills, deaths and assists (`5/1/9`) and points either side of `G1`. A dropped game's line is greyed, its points struck through. The coach's line holds the marks of the lines he scored and his points. The pictures show the Mid row opened; the page arrives with every row closed. A dash is only for a game his team did not play.
15. **Effective ownership**: each player's and coach's figure for the week, quiet (`46%`): at 1440 under his name; on a phone after the code.
16. **Phone, the head** (390): the back link on its own 44px row; the line of what and when; then the two crests (84, no squares) either side of the score (76) on the backdrop; under each crest its code, name and record; `Final` under the score.
17. **Phone, under the head**: the games side by side in one row; then the tabs as two halves of the band, 48 tall, edge to edge. Two games: `G1`, crest, length, `VOD ↗` on one line, 52 high. Three: two lines a game, 72 high, the VOD's `↗` alone (its spoken name says VOD).
18. **Phone, Events**: an event is a strip, edge to edge: its mark and name in the centre, each side's count at its edge. Under it the two teams either side of a centre rule, a player a line, both starting at the rule. The coaches are named on a band, their games side by side under each line. A name is never shrunk or cut.
19. **Phone, Player stats**: a row a role: each side the player (code and effective ownership, name, then his games in order as small squares, a dropped one struck through, a minus in ink), his bar and lines against the centre, with his total (22) on the strip by the role's icon, headed `Best 2`. No shirts. A row opens as at 1440 (rule 14).
20. **Phone, the foot**: nothing is pinned. Help, Privacy, Terms, then Riot's notice.

Changed by the reskin, 24 Dec 2026 (the rules above hold where 25 Dec differs):

- **Scorebug** (old): now the head figure on the backdrop, crests on tiles of team colour; the two turned-over score cells are gone.
- **The line under the scorebug**: split. What and when sit over the score, `Final` under it, You and Average at the end of the games' row.
- **A line a game**: the gold crown and Player of the Game are gone (spec/12, 8 Dec 2026: no data holds it).
- **The board's head band** (each team's crest, bar, code and name, a 4px rule): dropped; the head says it.
- **Events**: the mark and name sit side by side, not one under the other; marks lose their own colours; the left team's names moved from the spine to the left edge.
- **Player stats**: rows 56, not 72; K/D/A is written, not behind a sword, skull and hand; a cell is one line; the left team's name moved from beside its total to the left edge; effective ownership added.
- **Yours**: the filled name alone; the round dot, the filled half-row and the white bar are gone.
- **The 30 Nov 2026 title-band ruling** no longer applies: the page has no title band.

## Spec lines owed

None. The spec was changed to match this picture on 25 Dec 2026 (spec/12, Series page).

## Controls

- **‹ Back**, where the picture has `‹ Schedule`: to the page that opened it (Craig, 26 Dec 2026).
- **Player stats, Events**: the two tabs.
- **VOD ↗**: that game's VOD on lolesports.
- **A player or coach**: opens his card (the [player card](../player-card/), the [coach card](../coach-card/)).
- **A Player stats row**: opens and closes its games; its name still opens the card.
- **LCK, LEC** in the top bar, and **Help, Privacy, Terms** in the foot: as on every page.

## Not drawn

- In this look: a best of five (five games a side don't fit this board at 1440, so it needs its own drawing); a sub's row; a coach's row opened; a live series (the Not final tag, **Watch ›**, a live game's clock); before it starts (both rosters, **Watch ›**); a game a team did not play; `No such series`; signed out (`Average` alone). The three older pictures above hold their facts.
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
