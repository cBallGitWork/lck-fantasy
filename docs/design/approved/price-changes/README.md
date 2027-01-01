# Price changes

The new prices for a gameweek, set once the deadline before it passes ([spec/12](../../../../spec/12-pages.md), Price changes). Reached from **Price changes ›** on [Stats](../stats/) and from [Transfers](../transfers/); each week has its own address (`/price-changes/4`).

**Approved:** Craig, 25 Dec 2026, "All three are right": Price changes redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 15 Nov 2026. The pictures show one made-up season: Week 4's prices, the latest, seen before Week 4's deadline. A price, owned or move that Stats, Transfers or a card also shows is that page's; the rest are made up. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 1 Jan 2027**, "Yes, build and open": your own players who moved stand first on a band of their own, and aren't listed again; the two lists stand on bands, one at a time under two tabs in a narrower window. The pictures are of the built page, on the made-up season's Week 4 in both palettes, so the LEC's shows the LCK's teams; `page.html` is the drawing of 25 Dec 2026, before it. The rules below are this picture's.

History: approved 15 Nov 2026 as Patch update ("just shows the new prices, thats it really"); renamed Price changes 16 Nov 2026; ▲ and ▼ back on the rows 30 Nov 2026.

| File | Shows |
|---|---|
| `1440.png`, `1440-lec.png` | Week 4's prices, two of yours risen |
| `390.png`, `390-lec.png` | The same on a phone, the rises open |
| `390-falls.png` | The falls open |

## Borrowed

- **fpl.page's price history**: each week split into rises and falls.
- **Stats' rows**: the shirt on its team's colour, and your own player's row marked.

## What binds

1. **Head, left:** `Price changes`; beside it two short lines, `Changed 13 Jan 7:45am` (your local time) over `How prices move ›`. The link speaks for both lists, so it is never on one of them.
2. **Head, right:** the week as the head figure on the region's backdrop, `Week 4` with `prices` smaller after it, between ‹ and › as two outlined 44px keys with no ground. › is off at the latest week.
3. **Your players:** a band across the page, then those of yours who moved, in two columns: rises at the left and falls at the right, over the lists of the same; where all went one way they fill both columns in turn. None moved: `No moves`. A visitor, or a manager with no squad, has no such band.
4. **Everyone else, two lists**, half the width each, on a band each with its ▲ or ▼: `Other rises` at the left, `Other falls` at the right; plain `Rises` and `Falls` where none of yours stand above. The biggest move first, then the most owned. Neither list stretches to level the other. A list with nobody says so: `No rises`, `No other falls`.
5. **Heads:** Player, Was, Now, Owned. The move between Was and Now has none.
6. **A row, 60 high**, yours the same as anyone's: the shirt on a tile of the team's colour; the team's bar, code and name; the role's icon and word under them; the old price in quiet ink; the move on a chip (`▲ 0.2`); the new price in bold; owned.
7. **Your own player's row** has the left bar and the lifted ground (plate rule 13). No dot. Coaches are listed by the same rules as players.
8. **On a phone (390), the head** is the name, then the date with `How prices move ›` at the right on a 44px target, then the week at full width on the backdrop with its keys at the edges. At every width, in a season with more than one split, the split stands small over the week: `Split 2` over `Week 1` (spec/10).
9. **Under 1240** there is one column: your players, rises before falls, then the two lists' names as two tabs on one band, `Other rises` open. **On a phone** there are no table heads, and a row is 64 high in two lines: the player and the new price; the role, `46% owned`, the old price and the move.
10. **In the LEC** every part is the same size and in the same place.

## Controls

- **‹ ›**: the week before or after.
- **Other rises, Other falls** (under 1240): open that list.
- **A row's name**: opens the [player card](../player-card/) or the [coach card](../coach-card/).
- **How prices move ›**: the part of Help on prices ([spec/02](../../../../spec/02-prices-and-budget.md)).

## Not drawn

- Before the first move: `No moves yet`, once, with no `Changed` line (spec/12). A week set with nobody moved reads `No moves`.
- An earlier week, with › on; a week with only rises or only falls.

## Placeholders

| What | Issue |
|---|---|
| Prices and their moves | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22), [#23](https://github.com/cBallGitWork/lck-fantasy/issues/23) |
| Owned | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
