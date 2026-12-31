# Stats

Every stat Flol holds, players and coaches, in one sortable list (spec/12, Stats). It is reached from **Stats** in the top bar, which FPL also has. A name opens the [player card](../player-card/) or the [coach card](../coach-card/).

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Stats redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 16 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The names and numbers are the reskin's one made-up season, not roster data: the LCK Cup 2027 with Week 3 final and Week 4's deadline next, Wed 7:45am (20 Jan), 9h 45m away; the LEC's Winter 2027 at the same moment, Fri 4:45pm (5 Feb). The LCK's twenty rows are the 16 Nov picture's, with Form halved and every price move ₩0.2m; the LEC's twenty are made up from its 2027 rosters.

**Changed by Craig, 31 Dec 2026** ("Yes, build them"): one look across Series, Stats and Schedule. Each player has his shirt on his row, as on Transfers, and no crest; Points stands before Owned and is headed in full; the role filter is Transfers' strip, its words alone on a desk. He was shown Players at 1440, told that the filter's icons go on a desk and that a phone's rows have no shirt; Coaches, Captains and the LEC follow the same rules and he has not been shown them. The pictures are now shot from the built page.

**Before:** Craig, 16 Nov 2026, "looks good", then "save": every line is a count, with a toggle that divides them by games ("we have a toggle for count/per game count"); no role icon on the Coaches tab's rows (the tab and column say Coach).

## Files

| File | Shows |
|---|---|
| `1440.png` | The LCK at 1440: Players, season totals, sorted by points |
| `1440-lec.png` | The same in the LEC |
| `390.png` | The LCK on a phone, the second row opened |
| `390-lec.png` | The same in the LEC |
| `1440-coaches.png` | The LCK at 1440: Coaches |
| `1440-captains.png` | The LCK at 1440: Captains |
| `1440-captains-lec.png` | The same in the LEC |
| `390-captains.png` | The LCK on a phone |
| `page.html` | The drawing of 24 Dec 2026, before the built page's pictures. `?r=lec` draws the LEC. It loads `../shared.js` |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Source | Shows |
|---|---|---|
| `1440-pergame.png` | `stats.html?v=pergame` | Players, per game |

## Borrowed

- **FPL's Statistics**: one list with filters for role, team and max price, a search, and price, form, owned and points on every row.
- **gol.gg's player table**: a role filter first, with every stat as its own column. Gold lead at 15, solo kills and first blood are things LoL fans already count.

## What binds

At 1440:

1. **Head**: `Stats` at the left. At the right, on the region's backdrop, `Deadline` over the day and time, then the countdown as the page's head figure. A rule under the head.
2. **Tabs**: `PLAYERS | COACHES | CAPTAINS`, in display capitals, the open one underlined. **Price changes ›** sits at the end of the same row.
3. **Filters**, one row: role (players only) as Transfers' filled strip, `All roles` then each role in words, with no Coach, as coaches are a tab; Team, Max price and Span as quiet keys, label then value; `Totals | Per game` as a filled strip; and a search box, `Find a player`. No filled key on the page.
4. **Players, the columns in order**: rank, role icon, player, price and its last move, Points, Owned (Craig, 31 Dec 2026: the site's one order) (the picture's Form column is gone, the columns closing up: Craig, 27 Dec 2026), then after an upright rule Games and the lines: K, D, A, Gold lead at 15, Solo kills, First blood, Deathless, Quadra+, Steals. Rank, role and the move have no head.
5. **A player**: his shirt on his team's colour, the row's full 44, then his team's bar, the code and his name in the display face, code and name at one size. No crest. A flag stands between the shirt and the bar.
6. **Rank** is a plain number.
7. **A price move**: a small chip after the price, an arrow and the figure alone (`▲ 0.2`). A rise is green, a fall is red, in both regions. No chip when the price did not move.
8. **The sorted column**: a quiet bar down the whole list, its head underlined in ink with ▼, its figures large in the display face.
9. **Your own players**: the row has a bar in ink at its left edge and a lifted ground. No dot.
10. **A zero** in a line is in quiet ink; every other figure is in full ink.
11. **The page holds 20 rows**, a rule between each. Under them `1–20 of 104` at the left and the pages at the right: ‹, a cell for each page, ›, the open page underlined, ‹ off on the first page. Academy players come after everyone with games.
12. **Coaches**: the same frame, then Games, Series (won–lost), First tower, Most drakes, Most barons, Most elders and Quick wins. No role icon on its rows.
13. **Per game**: every line, and Points, divided by games. The list re-sorts.

On a phone (390):

14. **Top**: Flol, the region switch and the account in one row; one row of four pages and **More** ([plate.md](../../plate.md), The phone) under it; Stats is under More.
15. **Head**: `Stats`, then a band the width of the screen on the backdrop: `Deadline` and the day and time at the left, the countdown at the right.
16. **Tabs** as at 1440, the row's width; **Price changes ›** stands beside the page's name, as three tabs fill the row (`390-captains.png`; `390.png` was drawn with two).
17. **Filters**, three rows: the role strip, six cells, `All roles` then each role's name under its icon; four keys across, Team, Max price, Span and Sort; then `Totals | Per game` beside the search box.
18. **Each player is a row**: rank, role icon, then two lines: his team's bar, code and name; under them price, the move chip and `33% owned` (no `Form 8.7`: Craig, 27 Dec 2026). At the row's end the sorted figure, large, in the sorted column's bar, then an arrow. No crest or shirt in a phone row.
19. **A row opens in place**, its arrow turned down: Games, `K / D / A` written `75/15/66`, then the six lines, as label and figure pairs two across. The picture has the second row open.
20. **Nothing is pinned** and there is no foot bar. The count and the pages sit under the list, the pages the width of the screen.

The Captains tab, moved here from under Overall's table on Leagues (Craig, 26 Dec 2026: "needs a new home", then "Yes, open and build"):

21. **The week**, then a row a tier, Challenger to Iron, all ten on one laptop screen. No filters.
22. **A row**, 44 high: the tier's crest and name, its most picked Captain with his shirt, his share as a display figure and a bar in the tier's colour, then its most played buff with its share beside the name. A dash where nobody played a buff, and for both in a tier nobody held.
23. **Your tier's row** has the bar at its left edge and the lifted ground.
24. **On a phone** a row is two lines, the Captain and his share over the buff and its own, with no bar.
25. **Before the first count**: `No captains yet`.

Changed by the reskin:

- The hangul beside the title is gone.
- The sponsor's slot in the top bar is gone.
- The white card and the grey page are gone: rules on the region's ground.
- The head gains the deadline and its countdown.
- Tabs are underlined capitals; Price changes › moves from the head to the tabs' row.
- A rise was red and a fall blue; now green and red. The move was ▲0.5; every step is 0.2.
- Prices were in 억; now ₩ in the LCK and € in the LEC, as `₩17.5m`.
- Your own players carried a dot after the team; now the left bar and lifted ground.
- GD@15 is Gold lead at 15; Obj. steals is Steals. Quadra+ keeps its name.
- Form was points ÷ 3; it is points a series over his last two gameweeks (spec/02), so each figure is about half.
- The phone is new.

## Spec lines owed

None. The spec was changed to match this picture on 24 Dec 2026 (spec/12). The deadline in the head is the picture's own; the spec says nothing of it.

## Controls

- **A column header**: sorts by that column, highest first. The active one is marked ▼. On a phone the **Sort** key does this, and the row's large figure follows it.
- **Role, Team, Max price, Span**: filter the list.
- **Totals | Per game**: switches the figures.
- **Find a player**: filters by name.
- **Players | Coaches | Captains**: switches the list.
- **A name**: opens the player or coach card.
- **A row on a phone**: opens in place to show its other figures; again to close.
- **A page's cell, ‹ and ›**: change the page.
- **Price changes ›**: opens Price changes.

## Not drawn

- Per game in this look, and Coaches on a phone.
- One gameweek as the Span.
- A list sorted by any column but Points.
- An open Team, Max price, Span or Sort list.
- The search in use, and a role, team or price filter on.
- `No players`, when the filters match no one.
- `—` for a player with no games in Per game.
- Academy players, who are on a later page.
- A page after the first.
- The Rift: this picture has none.

## Placeholders

| What | Issue |
|---|---|
| Stats, games, series | https://github.com/cBallGitWork/lck-fantasy/issues/36 |
| Prices, in ₩ and € | https://github.com/cBallGitWork/lck-fantasy/issues/22 |
| Price moves | https://github.com/cBallGitWork/lck-fantasy/issues/23 |
| Owned % and your squad | https://github.com/cBallGitWork/lck-fantasy/issues/36, https://github.com/cBallGitWork/lck-fantasy/issues/20 |
| The Stats page itself | no issue yet |
