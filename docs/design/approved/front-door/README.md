# Front door

The signed-out pick-a-team page. Reached from `Pick your squad` on the [landing page](../landing/) (Craig, 25 Dec 2026), with no sign-up wall (spec/09, Picking as a guest). The squad is at the left with its bench under it, the player list at the right (Craig, 16 Nov 2026: FPL's squad selection is its Transfers page).

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": the front door redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 17 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use one made-up season: Week 4 of the LCK Cup 2027, deadline Wed 7:45am, and Week 4 of the LEC Winter 2027, deadline Fri 4:45pm, each 9h 45m away, with the week's series, prices and figures of `../shared.js` and Stats. Not roster data.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. The pictures are from before it.

**Changed by Craig, 26 Dec 2026**, "Yes, build it", to the same bigger player list as Transfers: the list is Transfers' table, one part on both pages, and the page fills a big screen. Rules 1, 10, 11, 16 and 17 are changed with it; `1440-list.png`, `1280-list.png` and `390-list.png` are the built page.

**Changed by Craig, 28 Dec 2026**, "Yes", to building the squad as a list after seeing it drawn beside the row: on a desk the squad is Transfers' list, one part on both pages, and so is the empty squad between the splits. A phone keeps its rows. Four reviewers, an FPL player and an LCK fan among them, all chose the list. Rules 1, 6, 7, 8 and 9 are changed with it.

**Changed by Craig, 30 Dec 2026**, "Build it as pictured": one row of players on every page. The squad and the list are Transfers' two sides, changed with it: the week before the price, who a player faces by day, `Not starting` by his name, and `Fixtures` with the next three weeks ([../transfers/](../transfers/README.md), 25 and 26). Rules 6, 7, 10 and 11 are changed with it. A rule or a picture that says otherwise gives way to it.

**Changed by Craig, 31 Dec 2026**, of Transfers' list, "in fpl on player transfers list, it still shows owned players but its blanked out (and an x there to remove the player) we should do the same": the list is one part on both pages, so the picked stand in it here too, greyed, with `×`. Rule 11 is changed with it. The pictures are from before it.

**Changed by Craig, 31 Dec 2026**, "that player list can be bigger we cut off very early", and of `Squad's full` shown with eight of nine picked, "spot bug": on a desk the list is as tall as the window; a pick with no place of his own takes the place of a bench player, else the Flex, who can move up to his role's empty slot; and where nobody can, the reason names what is left (`Only Top is left`). Rules 1 and 11 are changed with it. The pictures are from before it.

**Changed by Craig, 1 Jan 2027**, "Yes, open and build", after eight testers signed up and played a week: a league's link opened with no team yet names the league under the head (20), and the Captain shows while you pick (21).

History: first approved 17 Nov 2026 ("Yes, save") after a panel of four reviewers and Craig's five calls of 16 Nov; on 30 Nov 2026 he had the favourite team asked first, which this picture draws.

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | LCK, part-way: four of nine picked (Zeus, Faker, Ruler, kkOma), `₩44.5m` left, `T1 2 / 2`, the Jungle slot in play and the list on Jungle |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC: BrokenBlade, Vladi, Caliste, GrabbZ, `€69.4m` left, `FNC 2 / 2` |
| `390.png`, `390-lec.png` | The same state on a phone |
| `1440-first.png`, `1440-first-lec.png`, `page.html?s=first` | The first visit: Your team asked, `0 / 9`, the whole budget, every slot empty, the list on All roles, `9 to pick` |
| `390-first.png`, `390-first-lec.png` | The first visit on a phone |
| `1440-list.png`, `1440-list-first.png`, `1280-list.png`, `390-list.png` | The built page, squad and players both as lists: part-way at 1440 with the Jungle in play, the first visit, all nine picked on a laptop, and the player list on a phone |
| `1440-rows.png`, `390-rows.png` | The shared row, 30 Dec 2026, part-way |
| `1440-joining.png`, `390-joining.png` | Opened from a league's link, 1 Jan 2027 |
| `1440-captain.png`, `390-captain.png` | The Captain while picking, 1 Jan 2027 |
| `1440-ahead.png` | `Fixtures` on the next three weeks, both sides |

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `front.html` | Source of the 17 Nov picture of the empty squad, which `1440.png` replaced |
| `1440-part.png`, `front-part.html` | Four picked: Reset appears, the team cap reads `T1 2 / 2` |
| `1440-full.png`, `front-full.html` | Full after Auto-fill: ₩3.5m left, Auto-fill off, Save team on |

## Borrowed

- **FPL's squad selection** (its Transfers page): the squad beside a player list with role, search, sort and team filters; Auto-fill and Reset above the squad.
- **Flol's Pick Team** for the squad's shape: Top, Jungle, Mid, Bot, Support, Flex and Coach, then Bench 1 and 2.
- **UCL Fantasy's Auto-fill** (spec/09).

## What binds

1. **Two columns at 1440**: the money, the seven starters and the bench at the left; the player list at the right, from the top of the body: nearly half the page, and all that is past the squad's 960 on a big screen, as on Transfers. The list is as tall as the window, or as the squad where that is taller, and its rows scroll in it. In a window with one column the players stand under the squad. This picture has no Rift.
2. **The guest's top bar** (Craig, 16 Nov 2026): `Flol`, Stats, Schedule; at the right the LCK / LEC switcher and `Log in ›`. No page is marked.
3. **The head**: `Pick your squad` and the competition's week; at the right, on the region's backdrop, the deadline's day and time and the countdown.
4. **The money**, a row of big figures: Picked (`4 / 9`), Bank, and Team cap (Craig, 16 Nov 2026): the most from one team against the cap, with that team's bar, crest and code; `0 / 2` with no team before the first pick. The coach counts (spec/01).
5. **Reset sits beside Auto-fill** at the end of that row, both outlined, Reset from the first pick (Craig, 16 Nov 2026). Once it is pressed, `Undo` stands in its place, the same key, until the next pick (fixed with Craig's go-ahead, 31 Dec 2026; not in the picture).
6. **The squad is a list** on its band (`Week 4 lineup`), a row 44 high each: the seven in role order, then the bench's two under a `Bench` strip. The band has the columns' heads, the week, Price and Points, in the player list's order (Craig, 28 Dec 2026). On a phone it is Home's rows. The bench is places `1` and `2` (Craig, 16 Nov 2026: Flex plus a Bench of 1 and 2, as Pick Team).
7. **A picked row** is Transfers' ([../transfers/](../transfers/), 2): the role icon and role (`Flex · Mid`; the bench `1 · Top`); the shirt on his team's colour; the team's bar and code; his name and his news; the week's series, a line each, `Wed v DK`; price; season points; and `×` on a quiet key. A tap on the row does nothing.
8. **An empty row** is one key: the role icon and role (`Bench 1` with no icon), `+` on the dashed place the shirt goes, then `Any role` for the Flex and the bench. A row is one height, picked or empty.
9. **The row in play** is framed, the frame inside its own width, and the list shows its role; in a window with one column the page goes down to the list. Nothing else on the page is framed.
10. **The player list** is Transfers' ([../transfers/](../transfers/), 9 to 11): `Players` on a band; the search, `Fixtures` and Team; the roles in words (All roles, the five roles, Coach), the chosen one underlined; then a table whose heads, Price, Season and Owned, each sort it (no Form: Craig, 27 Dec 2026; `Season`, his points since it began: Craig, 2 Jan 2027).
11. **A row**: his shirt where the list is wide enough, the team's bar and code, the name and his news, then a column each for the week's opponents by day, price, points and owned; `+` on a quiet key. On All roles the rows stand by role, its icon and name over them. A player already picked stays in his place, greyed, with `×`, which empties his place as `×` in the squad does. `+` puts him in his role's slot, else the Flex, else the bench, else the place of one who can move up; `Squad's full` shows only with all nine in. No other row is greyed, a full team's players included.
12. **Save team**, the page's one filled key, stands beside Auto-fill at the end of the money row, off until all nine are picked; over the budget or the cap, the reason stands before it. The pictures have it in a bar at the foot of the window, which Craig couldn't find on a big one (26 Dec 2026: "way out of view"); only a phone keeps that bar, with how many are left (`5 to pick`).
13. **The first visit**: `Your team` first in the left column, one filled strip of the region's ten crests with their codes, none chosen. `0 / 9`, the whole budget, `0 / 2`; every slot dashed; Auto-fill alone; the list on All roles, ten rows.
14. **The foot**: Riot's notice at the left; Help, Privacy, Terms at the right.
15. **Phone, the top**: `Flol`, the switcher and `Log in ›` on one row; Stats and Schedule as a row of two keys 44 high; the head with the deadline and countdown across the width on the backdrop.
16. **Phone, the order**: Your team as two rows of five (first visit); the money as one strip of three; Reset and Auto-fill side by side, 44 high (Auto-fill across the width alone); the starters; the bench past a strong rule; then the list, straight after the bench; the foot's links over the notice.
17. **Phone, the rows**: a starter is a row 57 high: role icon, shirt tile, role, team code and name, both series on one line, price, `×` on a 44 key. An empty row is its role icon, `+` on a dashed tile and its line. The role chips are an icon with its name under it. A list row is two lines, its `+` on a 44 key, with Sort and Team side by side over them; the title, the search and the roles stay under the window's top while the rows scroll. No crests in rows.
18. **Phone, pinned**: the save bar only, one row 54 high: the count and Save team.
19. **In the LEC** Save team's words, while off, are quiet by their weight, not a paler ink.
20. **From a league's link**, a strip the page's width under the head: `Joining`, the league's name in the display face, `8 managers`; on a phone the count is on a line of its own. Nothing else says it, and he still presses Join.
21. **The Captain**, the dearest starter picked so far, has the C and `Captain` after his name; on a phone the C is on his shirt and his role reads `Mid · Captain`. It can't be pressed: he is changed on Pick Team.

Changed by the reskin:

- No Rift and no Rift view / List view switch.
- The top bar's `LCK` link reads Schedule, the switcher sits at the right, and `presented by [Sponsor]` and the foot's sponsor line are gone. Hangul is gone.
- Picked, Bank and Team cap are big figures, not boxes; the deadline moved to the head's right.
- A slot shows both series with their days, not the next opponent; the price is under them, not over the shirt, and `×` is beside it. Every slot's role is in its head, the Flex's and Coach's too.
- A row names both opponents; Coach joined the role chips.
- The bottom bar is pinned to the window, not set under the squad.
- The favourite team asked first is drawn (Craig, 30 Nov 2026). The phone is drawn for the first time.

## Spec lines owed

None: on this one the spec stands, and the build follows it, not the picture.

- **spec/16, Flags**: an LEC player's flag shows by his name in the player list (the Transfers list, the Stats table and the pop-up are named). The LEC picture's list has no flag; the built list, Transfers' own, shows it (#510).

## Controls

- **Top bar**: `Flol`, Stats, Schedule; the switcher's `LCK` and `LEC` show this page in that region; `Log in ›` for a returning manager (spec/09).
- **A crest in Your team**: chooses the favourite team (spec/09).
- **An empty row**: puts it in play and filters the list to its role.
- **A picked slot's ×**: removes him.
- **Search, the role chips, Team, a column's head (Sort on a phone)**: filter and order the list.
- **A row's +**: picks that player; a refused pick says why in yellow on his row, as Transfers (`Max 2 from T1`; Craig, 26 Dec 2026: "update other parts of site so its using shared looks").
- **Reset**: shown from the first pick, beside Auto-fill; empties the squad.
- **Auto-fill**: fills the empty slots with a valid squad under budget (spec/09); off once all 9 are picked.
- **Save team**: with all nine in and the squad over the budget or a team's cap it is off, and why is said in yellow under the money, in the bar on a phone; else it opens the sign-up windows ([sign-up](../sign-up/README.md)).
- **Help, Privacy, Terms**: the foot's links.

## Not drawn

- A chosen favourite team, and what the page shows once it is chosen.
- The Flex or a bench place in play; a picked slot tapped.
- All nine picked: Save team filled, Auto-fill off (`1440-full.png` has it in the old look).
- A refused pick's message; the search in use; Sort's and Team's lists open; the list on Coach.
- Points and Owned as `–` (spec/09).
- The sign-up windows ([sign-up](../sign-up/README.md)); a returning guest's kept squad.
- Widths between 390 and 1440.

## Placeholders

| What | Issue |
|---|---|
| Guest squad, Auto-fill, sign-up | [#42](https://github.com/cBallGitWork/lck-fantasy/issues/42) |
| Squad shape, flex, coach, bench, team cap | [#13](https://github.com/cBallGitWork/lck-fantasy/issues/13) |
| Prices in 억 and the budget | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Players, ownership, next series | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Season, week and deadline | [#252](https://github.com/cBallGitWork/lck-fantasy/issues/252) |
