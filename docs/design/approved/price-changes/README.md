# Price changes

The new prices for a gameweek, set once the deadline before it passes ([spec/12](../../../../spec/12-pages.md), Price changes). Reached from **Price changes ›** on [Stats](../stats/) and from [Transfers](../transfers/); each week has its own address (`/price-changes/4`).

**Approved:** Craig, 25 Dec 2026, "All three are right": Price changes redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 15 Nov 2026. The pictures show one made-up season: Week 4's prices, the latest, seen before Week 4's deadline. A price, owned or move that Stats, Transfers or a card also shows is that page's; the rest are made up. This binds layout, content and order; plate.md how it is drawn.

History: approved 15 Nov 2026 as Patch update ("just shows the new prices, thats it really"); renamed Price changes 16 Nov 2026; ▲ and ▼ back on the rows 30 Nov 2026.

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK at 1440 |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC's palette, with the LEC's teams and prices |
| `390.png`, `page.html` at 390 | The LCK on a phone |
| `390-lec.png`, `page.html?r=lec` at 390 | The same in the LEC |

## Borrowed

- **fpl.page's price history**: each week split into rises and falls.
- **Stats' rows**: the shirt on its team's colour, and your own player's row marked.

## What binds

1. **Head, left:** `Price changes`; beside it two short lines, `Changed 13 Jan 7:45am` (your local time) over `How prices move ›`. The link speaks for both lists, so it is never on one of them.
2. **Head, right:** the week as the head figure on the region's backdrop, `Week 4` with `prices` smaller after it, between ‹ and › as two outlined 44px keys with no ground. › is off at the latest week.
3. **Two lists**, half the width each with a rule between: `Rises` at the left, `Falls` at the right, each under its ▲ or ▼. The biggest move first, then the most owned. Neither list stretches to level the other.
4. **Heads:** Player, Was, Now, Owned. The move between Was and Now has none.
5. **A row, 60 high:** the shirt on a tile of the team's colour; the team's bar, code and name; the role's icon and word under them; the old price in quiet ink; the move on a chip (`▲ 0.2`); the new price in bold; owned.
6. **Your own player's row** has the left bar and the lifted ground (plate rule 13). No dot. Coaches are listed by the same rules as players.
7. **On a phone (390), the head** is the name, then the date with `How prices move ›` at the right on a 44px target, then the week at full width on the backdrop with its keys at the edges. At every width, in a season with more than one split, the split stands small over the week: `Split 2` over `Week 1` (spec/10).
8. **On a phone Falls follows Rises** in one column, with no table heads. A row is 64 high in two lines: the player and the new price; the role, `46% owned`, the old price and the move.
9. **In the LEC** every part is the same size and in the same place.

## Controls

- **‹ ›**: the week before or after.
- **A row's name**: opens the [player card](../player-card/) or the [coach card](../coach-card/).
- **How prices move ›**: the part of Help on prices ([spec/02](../../../../spec/02-prices-and-budget.md)).

## Not drawn

- Before the first move: the lists read `No moves yet`, with no `Changed` line (spec/12).
- An earlier week, with › on; a week with only rises or only falls.

## Placeholders

| What | Issue |
|---|---|
| Prices and their moves | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22), [#23](https://github.com/cBallGitWork/lck-fantasy/issues/23) |
| Owned | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
