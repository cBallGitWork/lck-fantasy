# Transfers

Where a manager sells and buys players. Reached from **Transfers** in the top bar. The money and the buffs are at the top, the squad under them, the player list in the right column, then the player's card as one strip and the week's confirms shut on a band. A save bar is pinned to the foot of the window.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders) · [For the build](#for-the-build)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Transfers redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 26 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use the reskin's one made-up season (`../shared.js`): the evening before Week 4's deadline, the manager Baron Steal FC in the LCK and Baron Steal EU in the LEC, the Flex just sold (DK Siwoo for ₩11.5m; NAVI Larssen for €7.6m). Names, teams and numbers are made up, not roster data. This binds layout, content and order; plate.md how it is drawn.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Bench, `Replacing`, Confirmed and, on a phone, Your transfers. The buffs have no band. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 25 Dec 2026** (a calmer page: "Yes" to saving it, with "Buffs needs to prob stand out a bit more"): every player who read the old picture called it a wall of text, so at 1440 the card is one strip, a slot's two series are one line, Confirmed is shut, Your transfers is gone, and the buffs stand beside the money. The phone keeps its order, with the buffs moved up under the money. The pictures are redrawn with it.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. The pictures are from before it.

**Changed by Craig, 26 Dec 2026**, "Yes, build it": "the list of players on desktop really small, we barely use the page", and FPL's sell price for your players. The list is a table nearly half the page wide, the page fills a big screen, and one of yours says what he sells for, what you paid and his price now. The rules below are changed with it.

Earlier approvals: first drawn 13 to 16 Nov 2026; redrawn in Pick Team's look and approved 26 Nov 2026 ("Yes, save it"); Remake and Limitless added 23 Dec 2026 ("Yes to all, ship it", [#751](https://github.com/cBallGitWork/lck-fantasy/issues/751)).

## Files

The pictures are shot from the built page. `page.html` is the drawing before 26 Dec 2026's change.

| File | Shows |
|---|---|
| `1440.png` | The LCK at 1440: Siwoo just sold, his Flex slot empty and dashed, Bank ₩12.0m, the list on Tops, Remake beside the money, his card's strip with `Put back`, Confirmed shut, `1 player to buy` and Review and confirm off |
| `1440-yours.png` | Faker, one of yours, tapped: `Sells for`, `Paid` and `Price now` on his strip; the list on All roles |
| `1920.png` | The same on a big screen |
| `1440-confirmed.png` | Confirmed opened: the week's two confirms, the latest with Undo |
| `1440-lec.png` | `1440.png` in the LEC's colours, on the same made-up names |
| `390.png` | The LCK on a phone: the money, the buff, the squad as rows, the bench, the list, Your transfers, Confirmed, the save bar pinned |
| `390-lec.png` | The same in the LEC's colours |
| `390-yours.png` | Faker tapped on a phone: `Sells` and `Paid` in the foot |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built. `render.js` draws them from Pick Team's made-up week (`../pick-team/data.js`).

| File | Shows |
|---|---|
| `1440-sold.png`, `transfers.html?s=sold` | Siwoo just sold, PerfecT tapped in the list and his card with `+ Buy`, a refused buy said at the list's top |
| `1440-confirm.png`, `transfers.html?s=confirm` | The confirm sheet: out, in, cost, bank |
| `1440-list.png`, `transfers.html?v=list` | List view: the nine as a table |
| `1440-ask-remake.png`, `transfers.html?s=ask-remake` | The sheet Remake's Play opens |
| `1440-remake.png`, `transfers.html?s=remake` | Remake on: Free transfers Unlimited, Cost 0, the week's earlier −6 dropped |
| `1440-ask-limitless.png`, `transfers.html?s=ask-limitless` | The sheet Limitless's Play opens |
| `1440-limitless.png`, `transfers.html?s=limitless` | Limitless on: five from T1, Bank No limit |
| `1440-limitless-confirm.png`, `transfers.html?s=limitless-confirm` | The confirm sheet with Limitless on |
| `1440-boost.png`, `transfers.html?s=boost` | Bench Boost on from Pick Team: neither buff can be played |

Also drawn there, not shot: `transfers.html` (Siwoo sold and Kingen bought at −6, the old main picture), `?s=none` (before any sale) and `?s=over` (Viper bought over the budget).

## Borrowed

- **FPL's Transfers**: the squad beside a player list with role, search, sort and team filters; `×` and the price on each player; every row buyable and a refusal said in a short message; then a confirm step.
- **The front door** ([../front-door/](../front-door/README.md)): the layout (squad left, list right) and the list itself. The two pages draw one list part.
- **Pick Team** ([../pick-team/](../pick-team/README.md)): the slot, the bench row, the card's ruled rows, the buff row and the save bar.
- Research on other games: [docs/research/transfers-page-references.md](../../../research/transfers-page-references.md).

## What binds

1. **The squad** has no Rift in this picture. The seven starters stand in one row, a column a slot: Top, Jungle, Mid, Bot, Support, then Flex and Coach a little apart. The bench is under them past a rule: two thin rows side by side, each with its order, role, shirt, team and name, both series, price and `×`.
2. **A slot**: the role's icon and name; the shirt on its team's colour; the team's bar and code; the name; both of the week's opponents on one line (`v DK, NS`), with no crest and no day; then the price and `×` on a quiet key. No Captain's C and no warning. One bought and not yet confirmed is tinted, with an ink bar down his side. A name too long for a narrow slot breaks at its own capital or space (`Show` / `Maker`). On the bench the price stands under the name's line, so no name is cut.
3. **A sold player's slot** is dashed, the page's one dashed line (spec/12): the slot's icon on a quiet tile, `Any role` for the Flex, his team bar, code and name in lowered ink, then `↺` to put him back and `+`, both on quiet keys.
4. **The money** sits over the squad as three big figures, all ink: Bank, Free transfers, `Cost to confirm` (`Cost` on a phone): what the changes waiting will cost, never what the week has already cost, which stands on Confirmed. **The save bar** holds why the key is off, Review and confirm ›, a rule, Reset and, at 1440, the change waiting at its right end (`DK Siwoo → —`). Review and confirm is the page's one filled key; off, it is an outline with quiet words, as Pick Team's Save with no changes. Why it is off is said beside it: `No changes`, `1 player to buy`, `Over budget`. On a phone the changes waiting are **Your transfers**, a section under the list.
5. **Confirmed**, under the squad and the list, the page's full width: at 1440 shut on its band, which says the week's count and cost (`3 transfers · −6 pts`) and opens on a tap; on a phone open. Open, each confirm this week, newest first, one row: who went out for whom, when, and the cost with what it is for (`−6 pts · 1 extra transfer`, or `No cost`; spec/03). Only the latest has Undo (spec/03); an older row has no key.
6. **The player's card** is one strip under the bench, as wide as the squad: his shirt, team bar, code and name, Full card › and his one key; under them his figures. One of yours: `Sells for`, the largest, `Paid`, and `Price now` with its last move (half a rise is kept, spec/02); anyone else, one just bought too: `Price` with its last move. Then past a rule Points, Form, Owned and Next 3, the week's own opponents before a dot and the next after it (`KT, GEN · DK`). Next 3 goes where the strip has no room. His ranks, scoring figures and last 3 series are behind Full card. Before any tap it shows the player just sold, and his key is `Put back`.
7. **The save bar stays at the foot of the window** at both widths. Nothing else is pinned at 1440.
8. **The player list**, the right column, nearly half the page, and all that is past the squad's 960 on a big screen; its rows scroll beside the squad, down to the save bar, with Confirmed's band in sight under both. From the top of the body: its title, `Replacing DK Siwoo` once he is sold (team bar, code, name) or `Players`; the search (`Search a player`) and Team on one line, and no price picker; the role filter in words (All roles, the five roles, Coach), the chosen one underlined; then a table: Player, Price, Points, Form, Owned and the week (`Week 4`) on the strip, each figure's head a key that sorts by it, the sort's underlined; a ruled row a player: shirt, team bar, code at the name's size and name, his figures, and both of the week's opponents (`v KT, GEN`), with `+` on a quiet key at the row's end. Under All roles each role's icon and name heads its own rows and stays under the heads while they pass. The shirt goes on a narrower laptop. A name too long for its column goes under the code. No role icon on a row while one role is chosen, and no flag in the LEC. What the last `+` did is said at the list's top, where it was pressed (Craig, 26 Nov 2026: `Kingen added`, `Max 2 from GEN`, `Sell a player first`); none is pressed in this picture.
9. **The list opens on the sold player's role** once someone is sold, and on All roles before (the panel, all four, 26 Nov 2026). No row is greyed and every `+` is live; your own players are left out.
10. **No price ▲/▼ arrows** on a slot or a list row (Craig, 16 and 26 Nov 2026). The card alone shows his last move, with its amount (`▲ ₩0.2m`); a price that has not moved shows nothing (Larssen).
12. **Several transfers in one go**, as FPL: sell and buy several, then one confirm. Over the budget is allowed while choosing: the bank turns red and Review and confirm is off (spec/12).
13. **The confirm sheet**: one row a transfer, out → in with each price, then Free transfers used, Cost and Bank, the deadline, Back and Confirm. Not drawn in this look.
14. **Any role for any role** (spec/03): the squad keeps at least one of each role; a buy that would leave a role empty is refused with why.
15. **Colour**: `×`, `+` and `↺` are ink on quiet keys, and the bank is ink. Green and red are a rise and a fall only, in both regions: the page's one green is the card's price rise. A team's bar stands before every team code.
16. **Buffs** ([#751](https://github.com/cBallGitWork/lck-fantasy/issues/751)) stand at the top so they are always in sight: at 1440 at the right of the money's row, on a phone two side by side under it. Remake then Limitless, each one key on the band's colour: icon, name and `Play`. One a week: with any buff on, the rest are greyed with why (`Unavailable, Double Captain on`). Also greyed with no key: `Played Week 3`, and Remake in a week already unlimited (`Unavailable, already unlimited`). Neither has Cancel once on. Until Limitless goes live, Remake stands alone.
17. **Play asks first**: what the buff does, what happens to a −6 already confirmed, and `You can't undo this`; Back or Play. Limitless says when the old squad is back.
18. **With a buff on**: Free transfers `Unlimited`, Cost `0`; under Limitless the Bank is `No limit`, and the transfers confirmed before it have no Undo, as they are in the squad that comes back.
19. **The phone (390), in order**: the top bar and its row of pages; the head, its countdown keeping the width; the money as a strip of three; the two buffs; the seven starters as short rows; the bench as two rows; the list; Your transfers; Confirmed; the foot.
20. **A phone row**: a starter is the role's icon, the shirt, the slot's name, the code and name, both series on one line, the price, and `×` on a key 44 high. The sold slot is a dashed row: `+` on a quiet tile, `Flex`, `Any role`, his name, and `↺`. A confirm stacks its transfers, with when and the cost on a line under them and Undo at the right. The two buffs sit side by side under the money, each one key: icon, name and `Play`.
21. **The phone's list**: no table: a row is two lines, team bar, code, name and price over points, owned and both opponents, with `+` 44 high; Sort is a menu beside Team, with Form in it. The role filter is `All roles` in a wider first cell, then an icon with the role's name under it. The search and the role filter stay under the top of the window while the list scrolls. The card is not drawn on the phone: a tapped player has one row in the foot, and one of yours says there `Sells` and `Paid`.

Changed by the reskin:

- 1: the Rift view is gone from this picture, and the bench is drawn (the old picture stood all nine on the Rift).
- 2: a slot has its role icon, crest and a line a series; the old tile had none of the three and put `×` and the price over the shirt.
- 4: the Your transfers panel is split three ways: the figures over the squad, the draft rows under it (on 25 Dec 2026 moved to the save bar at 1440), Reset and Review and confirm in the pinned bar.
- 5: Confirmed moved from beside the Rift to under the squad; a cost says what it is for.
- 6: the card is Pick Team's ruled rows, not the blue band and strip; a sold player's card has `Put back`.
- 7: the old rule (the Rift, its panels and the card stay on screen while the list scrolls) is dropped.
- 8: the list has no flag and no wider LEC column; the search reads `Search a player`.
- 11: dropped. This picture has no Rift view | List view switch.
- 15: no green on `+` or the bank, no red on `×` or the cost, no blue title bands.
- 16: the buffs stand with the money, not in a row over the Rift.
- 19 to 21: new, the phone.
- The sponsor slot is gone, and its placeholder with it.

## Spec lines owed

None. The spec was changed to match this picture on 24, 25 and 26 Dec 2026 (spec/03, spec/12).

## Controls

- **A slot's ×, a bench row's ×**: sells him; his slot empties and the list opens on his role.
- **↺ on an empty slot, Put back on his card**: puts him back.
- **A row in the list**: shows his card under the squad. **Its +**: buys him; a refused buy says why at the list's top.
- **Full card ›**: opens the whole player card (spec/12).
- **Reset**: clears the unconfirmed changes. **Review and confirm ›**: opens the confirm sheet.
- **Confirmed's band**, at 1440: opens and shuts the week's confirms.
- **Undo**: undoes the latest confirm, until the deadline (spec/03); it also clears unconfirmed changes.
- **Play** on a buff: opens its sheet. **Back** closes it, **Play** there puts the buff on for the week.
- **All roles and the role names, Search a player, Team**: narrow the list. **A column's head**, or Sort on a phone, orders it, highest first.
- **Help, Privacy, Terms**: in the foot.

## Not drawn

- Before any sale: the list titled `Players` on All roles, grouped by role.
- A tapped slot or list row, its mark, and its card with `× Sell` or `+ Buy`.
- A player bought: the save bar with who comes in and the cost beside it, or several changes at once; the bought player's mark, Review and confirm filled.
- A refused buy's line at the list's top; over the budget (the bank red, `Over budget`).
- The confirm sheet; the buffs' sheets, a buff on, a buff greyed with why; Double Captain on from Pick Team.
- List view, and any Rift.
- The card on a phone.
- Every picture under [Drawn before the reskin](#drawn-before-the-reskin) counts as not drawn in this look.

## Placeholders

| What | Issue |
|---|---|
| Free transfers, bank, hits | [#20](https://github.com/cBallGitWork/lck-fantasy/issues/20) |
| Confirms and Undo | [#96](https://github.com/cBallGitWork/lck-fantasy/issues/96) |
| Prices and the budget | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Remake | [#750](https://github.com/cBallGitWork/lck-fantasy/issues/750), [#752](https://github.com/cBallGitWork/lck-fantasy/issues/752) |
| Limitless | [#753](https://github.com/cBallGitWork/lck-fantasy/issues/753), [#754](https://github.com/cBallGitWork/lck-fantasy/issues/754) |
| Squad shape, coach, team cap | [#13](https://github.com/cBallGitWork/lck-fantasy/issues/13) |
| Ownership, next series, the card's season lines | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |

## For the build

Two of the 26 Nov picture's words differ from the built screen's and replace them (the Broadcast voice, 26 Nov 2026): `1 player to buy` for `Fill every slot`, and `Sell a player first` for `Squad's full. Sell a player first`. This picture adds `Put back`, `Search a player`, `Cost to confirm` and `−6 pts · 1 extra transfer`.
