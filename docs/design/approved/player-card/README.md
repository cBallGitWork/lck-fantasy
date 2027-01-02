# Player card

The full player card. It opens from **Full card ›** on a page's short card, or from a player's name anywhere (Pick Team, Transfers, Points, Stats, a league's team). At 1440 it is a sheet over the page that opened it; on a phone it is the whole screen. The short card it grows from is Pick Team's, in [pick-team/](../pick-team/).

**Contents:** [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": the player card redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 14 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures show one made-up season: LCK Cup 2027, Week 3 final and Week 4's deadline next, the Captain's card, T1 Faker (Season 58, 2nd of 10 mids); and LEC Winter 2027 at the same moment, G2 Caps (63, 1st). The page behind and the coming series are Pick Team's and `../shared.js`'s; the card's own figures are `page.html`'s. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Season, the split and Past seasons; strips on the weeks of History. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed 28 Dec 2026** (Craig, 28 Dec 2026, "using old style before we added colour/header rows"); not in the pictures yet: This week is the [coach card](../coach-card/README.md)'s rule 4, with Champion and K D A for Scored: the week on a band with EO, your Captain's working and the total, each series on a strip. `Last 3 series` and `Next 3 series` stand on strips, as do the heads of Fixtures and Champions. A Fixtures row reads the day, `v`, the opponent's crest and code, `Best of 3`.

**Changed 31 Dec 2026** (Craig, "its all white, w/l have colours? scores stand out more?", then "Build all four"); not in the pictures yet: a win is a solid green square with its W and a loss a solid red one with its L ([plate.md](../../plate.md), Rules 25), on each game and each finished series of This week, in History's Result and in Last 3 series. The week's total on This week's band is one size larger, 30. Points, scores and every other figure stay plain ink.

History: approved 14 Nov 2026 ("save"), after a first drawing Craig called "a sea of info": grouped by series, not by week, the price once a week, Season on every tab. Changed 16 Nov 2026: the page says each thing once.

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK at 1440: History, opened from Pick Team as a sheet over the dimmed page; your Captain's card |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's teams and figures |
| `390.png`, `page.html` at 390 | The LCK on a phone: the card as the whole screen |
| `390-lec.png`, `page.html?r=lec` at 390 | The same in the LEC |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built. Their words follow this picture too: Captain for Carry, no Vice-carry, Sell, ₩ for 억, no hangul.

| File | Shows |
|---|---|
| `1440-week.png`, `card.html?v=week` | This week, opened from Points (Week 3 Saturday, T1 v DK game 2 live) |
| `1440-fixtures.png`, `card.html?v=fixtures` | Fixtures, with a news line |
| `1440-champs.png`, `card.html?v=champs` | Champions |

`card.html` alone drew the old History picture, which `1440.png` replaced.

## Borrowed

- **UCL Fantasy's card**: the actions under the name. Its This season is a list of each line with count and points.
- **FPL companion app's card**: past form beside the next fixtures, and History as a table.
- **The LCK broadcast's lower-third**: the team and the role with the name.

## What binds

1. **The sheet (1440):** one sheet 1,184 wide, centred over the page that opened it, which shows dimmed behind. `Close ✕`, a quiet key, sits at the sheet's top right corner.
2. **Head, left:** Pick Team's short card's headline, larger. The shirt on a tile of his team's colour; the team's bar, code and name on one line (`T1 Faker`); under it the crest, his role and, past a thin rule, his legal name; under that the price and its last move on a chip (`▲ ₩0.2m`, green for a rise). The price has no label.
3. **Head, right:** the head figure is the season's points, bare (`58`), on the region's backdrop. At its left `Season`, his rank (`2nd`) and the group (`Among 10 mids`). It shows Season on every tab. A heavy rule closes the head.
4. **Act row**, under the head: what you can do from the page that opened it. From Pick Team, for your Captain: the C and `Captain` as a state, not a key; `Swap with bench` and `Sell` as quiet keys; `Compare ›` as a link at the row's right. No key is filled.
5. **Two columns** under the act row, a rule between them: the strip, tabs and tables at the left, a rail 364 wide at the right. A rail row is 48 high; no row stretches to level the columns.
6. **Series strip**, at the top of the left column on every tab: `Last 3 series`, a heavy upright rule, `Next 3 series`. A cell is three lines: the week and day (`W2 · FRI`); `v`, the opponent's crest and code; then his points (`10 pts`) for a series played, its W or L on its square before them once it is over (Craig, 31 Dec 2026), or its length (`Best of 3`) for one to come. Oldest at the left. The next series is in full, heavy ink; the two after it are quiet.
7. **Tabs:** This week, Fixtures, History, Champions, in the display face's capitals between two thin rules. The open one is heavy with an underline. On your Captain's card, This week ends with `Captains averaged` and its figure under his total (Craig, 26 Dec 2026; it moved here from [Points](../points/README.md), and is not in the pictures).
8. **History**, titled with the competition (`LCK Cup 2027`), under the heads Series, Result, Games, K D A, Pts.
   - A week is a band: `Week 1`, that week's price in quiet ink, and the week's total, his own points. Each shows once.
   - Under the band, a row a series: the day, `v`, the opponent's crest and code, the result (`W 2–0`), its W or L on its square and the score in plain ink, the games played in quiet ink, kills, deaths and assists as `7/9/10`, the series' points. A series' and a counted game's points stand on the lit tile; a dropped game's have none (Craig, 2 Jan 2027).
   - Weeks run oldest first, a week's series in the order played. Every series this season is listed, the strip's three among them.
   - A win's square is green and a loss's red; a series being played has none (Craig, 31 Dec 2026). The only other green or red on the card is the price's last move, in the head.
9. **Past seasons**, under History: its title with `LCK, scored by Flol` at the right (`LEC, scored by Flol` in the LEC); the heads Season, Games, K D A, Per game, Pts; a row a season, newest first. Games and Per game are quiet.
10. **Rail, top**, on every tab, two rows: `Owned` with its percentage and rank; `Transfers this week` with `In 1,204` and `Out 310`. The picture's `Form` row is gone, the rows closing up (Craig, 27 Dec 2026).
11. **Rail, Season**, on every tab: `Season` with the games played at its right (`15 games`); the heads Total, Per game, Pts; a row for each scoring line, in this order: Kills, Assists, Deaths, Gold lead at 15, Solo kills, First blood, Deathless, Quadra+, Steals. Per game is quiet; Pts carries its sign (`+22`, `−4`), and `0` has none.
12. **On a phone (390) the card is the whole screen**; the page behind does not show. A top row 52 high is pinned: the team's bar, code and name at the left, `Close ✕` at the right. The head under it has the tile, crest, role, legal name and price, and no second name.
13. **On a phone the order is one column:** the head; the Season figure at full width on the backdrop, `Season`, rank and group at its left; the rows Owned and Transfers this week, 44 high; `Last 3 series` as a row of three cells, then `Next 3 series` as another; the Season lines, rows 38 high; the tab row on a band across the screen; then the open tab's tables.
14. **On a phone the tables keep every column:** History's five heads and its week bands, Past seasons' five heads. Nothing is cut and nothing scrolls sideways.
15. **On a phone the act row is pinned at the foot**, 56 high, under a heavy rule: the Captain state, `Swap`, `Sell`, `Compare ›`. The keys are 44 high and 12 apart. `Swap with bench` shortens to `Swap`.
16. **In the LEC** every part is the same size and in the same place. The quiet figures are a navy that holds 4.5:1 at the gradient's bluest edge, so they read quiet mostly by their weight.

Changed by the reskin:

- Header: the portrait box is the shirt on his team's colour. The hangul beside the name is gone. The `Mid · T1` tag is the team's bar and code before the name, the crest and role under it. Season's rank sits beside the figure, not under it.
- Meta line: gone as a line. Price and its move are in the head, without 16 Nov 2026's `price` label; form, owned and the week's transfers are the rail's first three rows. `+1,204 / −310 this week` reads `In 1,204`, `Out 310`.
- Form: the old picture's 19.3 was points a gameweek; it is points a series, `11.0`.
- Prices: ₩18.5m and €11.6m, not 18.5억. A step is 0.2 (18.1, 18.3, 18.5; the old picture had 17.5, 18.0, 18.5). A rise is green, not red.
- Series strip: a cell has the opponent's crest and three lines. `Bo3` reads `Best of 3`, under the opponent. T1 v GEN is Sunday, not Saturday.
- Tabs: the display face's capitals with an underline.
- History: the Week column at each edge and the Price column became the week's band. Newest first became oldest first. The result has its own column. `K / D / A` reads `K D A`.
- Season panel: `First bloods` reads `First blood`; `Quadra kills` reads `Quadra+`.
- Controls: the actions left the name's side for their own row. `✓ Carry` is the C and `Captain`; Make Vice-carry is dropped (no vice-captain, [spec/04](../../../../spec/04-captain.md)); Transfer out reads `Sell`; ✕ is the key `Close ✕`.
- New: 12 to 15 (the phone), 16 (the LEC).

## Spec lines owed

The spec was changed to match this picture on 24 Dec 2026 on price colours, `Best of 3`, the `Sell` key, the season stats on a phone and the crest's size. Two lines are left:

| Spec | The line says | The picture shows |
|---|---|---|
| [spec/12](../../../../spec/12-pages.md), the player card | Form is the average of the last 2 gameweeks; the example is form 7.3 | `11.0`, made-up data; the spec stands |
| [spec/13](../../../../spec/13-korean-touches.md), the player card | Player photos go on the player card | His shirt on his team's colour; no photo. Open ([docs/to-grill.md](../../../to-grill.md)) |

## Controls

- **Close ✕**: back to the page that opened the card. From a link with no earlier Flol page it goes to Stats (spec/12).
- **Captain**: a state, not a key.
- **Swap with bench** (`Swap` on a phone): closes the card and opens Pick Team with him tapped, those he can swap with lit (spec/12).
- **Sell**: opens Transfers with him already sold (spec/12).
- **Compare ›**: Compare, with him as the first player.
- **Tabs**: switch what sits under the tab row. The head, act row, strip and rail stay.

## Not drawn

- This week, Fixtures and Champions in this look (drawn before the reskin, above). Fixture difficulty on Fixtures (spec/12, the player card) has never been drawn.
- A card with a news line: where the line and Close sit in this look.
- A card opened from Points, Transfers, Stats or a league's team, and its act row.
- A player who is not your Captain (Make Captain), a bench player, a player you don't own.
- His effective ownership for the week (spec/12, the player card): this picture has Owned alone.
- A series in play: the strip's `Live` tag.
- A week with one series or three; a week with none; a Best of 5; a price fall or no move; a player with no games, or with no past seasons.
- A card address with no such player.

## Placeholders

| What | Issue |
|---|---|
| Series, games, lines, form, ownership | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Prices | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Price moves | [#23](https://github.com/cBallGitWork/lck-fantasy/issues/23) |
| Transfers in and out | [#20](https://github.com/cBallGitWork/lck-fantasy/issues/20) |
| Captain | [#19](https://github.com/cBallGitWork/lck-fantasy/issues/19) |
| News line | no issue yet; written by an admin |
| Past seasons before LCK 2025 | no issue yet; as many years as the data allows |
| Player photo | no issue; the rights are unsettled. The picture draws his shirt |
| Compare | drawn in [compare/](../compare/) |
| The coach card | drawn in [coach-card/](../coach-card/) |
