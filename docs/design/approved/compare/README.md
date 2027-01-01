# Compare

Compare: two players side by side (spec/12, The player card, Compare). It opens from **Compare ›** on the player card or the coach card, as a sheet over the card. It is part of the beta.

**Approved:** Craig, 24 Dec 2026, "All pages are right": Compare redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 16 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season: LCK Cup 2027 and LEC Winter 2027, Week 3 final, Week 4's deadline next. The names and numbers match the player card, Stats and Pick Team pictures. Earlier: 16 Nov 2026, "Save", after he answered the panel's calls ("As recommended") and asked to "get rid of the fluff lines" ([proposals/2026-11-16-compare/](../../proposals/2026-11-16-compare/)). This round's source is [proposals/2026-12-23-reskin/](../../proposals/2026-12-23-reskin/).

**Changed by Craig, 1 Jan 2027**, "Yes, build and open": the search drawn in this look, the two-colour line under the head, a band over the lines, the higher points on a lit block, a win or a loss beside each of the last 3, and short dates. The pictures are of the built page, on LCK Cup Week 3's made-up games in both palettes; `page.html` is the drawing of 24 Dec 2026 and `compare.html` of 16 Nov 2026, before it. The rules below are this picture's.

| File | Shows |
|---|---|
| `1440.png`, `1440-lec.png`, `390.png`, `390-lec.png` | Faker v Chovy; on a phone the sheet is the whole screen |
| `1440-pick.png`, `1440-pick-lec.png`, `390-pick.png`, `390-pick-lec.png` | The second player not picked yet: the search, mids first |
| `1440-coaches.png`, `390-coaches.png` | kkOma v Ryu, with the coach lines |

`page.html` loads `../shared.js` and draws Pick Team under the sheet from `../pick-team/page.html`.

## Borrowed

- **The broadcast's head-to-head**: the two players face each other, with each line's name in a centre column between their numbers.
- **The player card**: its sheet, its Close key, its series cells and its Season lines.
- **FPL community compare tools**: one table, a row per stat.

## What binds

1. **The sheet**: 1280 wide on the region's ground, over the page it was opened from, dimmed. Close, a quiet key, sits at its top right corner.
2. **Header**: the two players face each other across the head figure. At each outer edge the player's shirt on a full tile of his team's colour; then the team's bar, crest and code, the role's icon and name, his name, and his price with its move. Change sits under the second player's price, as an outlined key.
3. **Head figure**: each player's Season either side of a "v", on the region's backdrop, `Season` over it, his rank under his own figure ("2nd of 10 mids"). Nothing else under the rank.
4. **The spine**: the board is seven equal columns and the spine is the fourth. A row's label sits on the spine with a figure either side; the "v" and the spine share the sheet's centre line.
5. **Top rows**: Owned, a row 44 high; the picture's Form row is gone, the rows closing up (Craig, 27 Dec 2026). Then Last 3 (week and date, `W2 08/01`; a green `W` or a red `L` and his points; v crest and code) and Next 3 (week and date, v crest and code), three cells a side, oldest first on both sides. The next series is heavy in full ink on both sides; the two after it are quiet. A series where the two meet has no mark; one being played has no `W` or `L`.
6. **Lines**: each scoring line with total, per game and points on both sides, 44 high, its name alone on the spine. The two sides mirror each other, so each side's points sit next to the line's name. Points are the larger figure; Total and Per game are smaller and quiet. The nine lines, in order: Kills, Assists, Deaths, Gold lead at 15, Solo kills, First blood, Deathless, Quadra+, Steals.
7. **Marks**: every figure is one weight. The lower of Season and each line's points is in quiet ink, and a line's higher points stand on a lit block; a level pair has no mark. Price and Owned are never marked, and there is no overall verdict.
8. **Team colours**: each team's colour shows as its tile, its bar and the line under the head, half each, edge to edge of the sheet, the tiles standing on it. It is never the colour of words. Over the scoring lines is a band, `Scoring` on the spine and the columns' heads either side.
9. **No filled key**: nothing on the sheet is the act colour, and nothing is pinned at the foot.
10. **Phone, the top row**: pinned, 52 high. The two names on two lines, each with its team's bar and code, a "v" after the first; then Change and Close, both 44 high.
11. **Phone, the head**: a tile at each edge with the crest, role, price and move beside it; the names are not repeated. Under them the head figure across the width on its backdrop, the ranks beneath.
12. **Phone, the board**: Owned as at 1440. Last 3, Next 3 and Scoring each stand on a band across the window. Under the first two are six cells in a row with a gap at the centre, each its week over its date; the cells show the code without its crest. The lines keep all seven columns, their heads under the band, `Per game` on two lines.
13. **The LEC's quiet ink**: on the LEC's ground the lower figure is ink thinned, a step further on the second player's side where the ground is paler.
14. **The search**: the second player's place in the head holds the search, and his half of the line is a plain rule. Under it his role stands on a band across the sheet, `Other roles ›` at its right; then the player row, 44 high, in two columns read down: shirt, team and name, his next two series with their dates, price, points. Under 1240 it is one column. On a phone the search has a row of its own under the line, and the next series stand on one line under the name.

Changed by the reskin:

- Portraits and the hangul beside each name are gone: a shirt on its team's tile stands for the player (the shirts' printed words stay as artwork).
- Season is the head figure, no longer a row in 28 mono.
- Price left the table for each player's head.
- The mark is quiet ink on the lower figure, not bold on the higher.
- Change is an outlined key, not a link; ✕ is a Close key.
- Next 3's first cell is marked the player card's way.
- Prices are in ₩ and €, in steps of 0.2; a rise is green and a fall red.
- The lines once named First bloods and Quadra kills are First blood and Quadra+.
- The phone is drawn (rules 10 to 12).

## Spec lines owed

None. The spec was changed to match this picture on 24 Dec 2026 (spec/12: no Price row, Change as a key, price colours).

## Controls

- **Change**: reopens the search for the second player.
- **Close**: closes back to the card.
- **The search**: every player of his role, best season first; typing narrows it. `Other roles ›` opens the rest, then goes. A coach is listed only against a coach.

## Not drawn

- Two players of different roles.
- A level Season.
- A Season in three figures, or a name too long for its place.
- A player with fewer than three series played or to come.

## Placeholders

| What | Issue |
|---|---|
| Lines, form, ownership, series | https://github.com/cBallGitWork/lck-fantasy/issues/36 |
| Prices, price moves | https://github.com/cBallGitWork/lck-fantasy/issues/22, https://github.com/cBallGitWork/lck-fantasy/issues/23 |
