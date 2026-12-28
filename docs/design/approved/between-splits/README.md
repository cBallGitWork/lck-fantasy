# Between the splits

What [Pick Team](../pick-team/) and [Transfers](../transfers/) show from the end of a split's last series until transfers open for the next ([spec/03](../../../../spec/03-transfers.md#between-the-splits)). Both pages show the same body under their own name.

**Approved:** Craig, 25 Dec 2026, "Yes, save them", in the reskin's look ([plate.md](../../plate.md)), in both leagues, at 1440 and at 390. The dates and points are made up. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. The empty squad is the same row and strip. The pictures are from before it.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): on Pick Team and Transfers the season and the next split each stand on a band, as `Team` does ([plate.md](../../plate.md), Parts). The pictures are from before it.

| File | Shows |
|---|---|
| `1440.png`, `page.html` | Pick Team, the LCK, Split 1 over |
| `1440-lec.png`, `page.html?r=lec&p=transfers` | Transfers, the LEC, Spring over |
| `1440-no-dates.png`, `page.html?d=none` | The next split's dates not out yet |
| `390.png`, `page.html` at 390 | Pick Team on a phone, the LCK |
| `390-lec.png`, `page.html?r=lec&p=transfers` at 390 | Transfers on a phone, the LEC |
| `390-no-dates-lec.png`, `page.html?r=lec&d=none` at 390 | No dates yet, on a phone |

## What binds on Pick Team and Transfers

1. **Head, left:** the page's name, then `Split 1 is over` (`Spring is over`).
2. **Head, right**, on the backdrop: `Transfers open`, the date and your local time (`7 Jul 8:45am`), and the countdown to it. With no dates yet it is `Split 1 is over` alone, and the left has only the page's name.
3. **The squad is empty and nothing in it can be tapped:** seven slots in role order, then the bench's two. Each is the front door's empty slot with a thin solid edge, as a dashed one means a slot you can fill. No `+`, no player list, no save bar, no buffs.
4. **Pick Team has no Rift view and no switch** in this state.
5. **The side column:** the season (`LCK 2027`) with the tier's crest, `Overall ›`, the tier and your rank; `Points ›` and the season's points; then the next split's name and its first deadline. With no dates yet the last block is left out. The tier is the season's, so it never stands under a split's name ([spec/08](../../../../spec/08-leagues.md#overall-tiers)).
6. **On a phone** the side column comes first, then `Team` and `Bench`.

## Home

**Approved:** Craig, 25 Dec 2026, "Yes, open it". The approved [Home](../home/) in this state; what isn't named here is as it is there. The numbers and dates are made up.

| File | Shows |
|---|---|
| `home-1440.png`, `home.html` | The LCK, Split 1 over |
| `home-1440-lec.png`, `home.html?r=lec` | The LEC, Spring over |
| `home-1440-no-dates.png`, `home.html?d=none` | The next split's dates not out yet |
| `home-390.png`, `home-390-lec.png`, `home-390-no-dates-lec.png` | The same at 390 |

1. **Head, right:** `Split 1 is over`, `Transfers open` with its date and time, the countdown on the backdrop, then `Season points`. With no dates yet, `Split 1 is over` stands on the backdrop alone, over `Season points`.
2. **Head, left:** the name and Overall as on Home. After a later split, your rank in the split just ended stays on its second line under Overall. Then `Split 2 deadlines` (`Summer deadlines`), left out with no dates yet.
3. **Gone:** Pick Team and Transfers, on a phone too, so no pinned bar; Free transfers; the warning; the lineup and bench; the week's series; Most captained, bought and sold.
4. **Three equal columns:** the split's last week (`Week 11`, never `Road to MSI`) over All managers, with Star and Flop only; Leagues; Following. Leagues and Following end where their rows do, never stretched.
5. **Cheer / Jeer** stays, as it is open until the next week starts ([spec/14](../../../../spec/14-following.md#cheers-and-jeers)).
6. **On a phone:** the head, the split's deadlines, the last week, Leagues, Following, All managers.
7. **Who sees it:** a manager who played the split just ended ([spec/12](../../../../spec/12-pages.md#home)).

## Controls

- **Overall ›**: Leagues, on Overall. **Points ›**: Points, on the split's last week.

## Not drawn

- Home for a manager who signs up in the break: no rank or points to show.
- The two weeks when transfers are open: the empty squad to pick from.
- The front door's short bar: the pictures below still have a visitor's `Log in`.

## The front door

**Approved:** Craig, 25 Dec 2026, "Yes, open it". What a signed-in manager with no team in the region sees in the break, when nobody can pick a team; under the short bar with no `Log in` ([spec/16](../../../../spec/16-regions.md)). A visitor gets the [landing page](../landing/README.md#between-the-splits) instead (Craig, 25 Dec 2026, "Yes, save them both"). The approved [front door](../front-door/) in this state; what isn't named here is as it is there. The dates are made up.

| File | Shows |
|---|---|
| `front-door-1440.png`, `front-door.html` | The LCK, Split 1 over |
| `front-door-1440-lec.png`, `front-door.html?r=lec` | The LEC, Spring over |
| `front-door-1440-no-dates.png`, `front-door.html?d=none` | The next split's dates not out yet |
| `front-door-390.png`, `front-door-390-lec.png`, `front-door-390-no-dates-lec.png` | The same at 390 |

1. **Top bar:** Stats, `LCK` (`LEC`), Rules; the switcher; `Log in ›`.
2. **Head:** `Split 1 is over` is the page's name; there is no `Pick your squad`. At the right, on the backdrop, `Picking opens` (never `Transfers open`, as a visitor has nobody to transfer), its date and time, and the countdown. With no dates yet, `LCK 2027` stands there alone.
3. **Your team** comes first and can be chosen: the crest chosen has the ink line under it. The browser keeps the choice for sign-up.
4. **One row under it:** `LCK 2027 Split 2`, `First deadline` and its date. Only the first deadline. Left out with no dates yet.
5. **The squad** is the front door's list across the whole page on a desk (Craig, 28 Dec 2026; `front-door-1440-list.png` is the built page): seven rows, each with a solid-edged place, then the bench's two. On a phone it is Home's rows. Nothing in it can be tapped. No money row, Reset, Auto-fill, player list or save bar, so no side column.
6. **On a phone:** the head, Your team as two rows of five, the first deadline, `Squad`, `Bench`.
