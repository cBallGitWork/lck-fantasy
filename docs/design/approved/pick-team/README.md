# Pick Team

Where a manager sets their starters, bench order and Captain, and plays a buff, before the week's deadline. Reached from **Pick Team** in the top bar.

**Contents:** [Files](#files) · [Drawn before the reskin](#drawn-before-the-reskin) · [Borrowed](#borrowed) · [What binds](#what-binds) · [Spec lines owed](#spec-lines-owed) · [Controls](#controls) · [Not drawn](#not-drawn) · [Placeholders](#placeholders)

**Approved:** Craig, 24 Dec 2026, "All pages are right": Pick Team redrawn in the reskin's look ([plate.md](../../plate.md)): one design in two palettes, the LCK's and the LEC's, at 1440 and at 390. It replaces the picture of 19 Nov 2026 as the layout and the look; the facts are that picture's unless a rule below says otherwise. The pictures use the reskin's one made-up season (`../shared.js`): Week 4, 9h 45m before its deadline, the manager Baron Steal FC in the LCK and Baron Steal EU in the LEC, the Captain tapped (T1 Faker; G2 Caps), the Flex not starting (DK Siwoo; NAVI Larssen), no changes and no buff played.

**Changed by Craig, 25 Dec 2026** (approving the bands on every long page): each section's head stands on a band and each group inside a section on a strip ([plate.md](../../plate.md), Parts): bands on Bench, the week's series and, at 1440, Buffs; strips on the days. On a phone the week's series starts shut, and a tap on its band opens it; Buffs is a plain block with no head. Bench Boost is gone from the pictures. A rule below that says otherwise about a section's head gives way to this. The pictures are redrawn with it.

**Changed by Craig, 26 Dec 2026**, "the home one looks great", "lets make that consistent": the lineup and its bench are Home's on every page ([plate.md](../../plate.md), Parts, The lineup). A rule below that says otherwise about the row, the gap before Flex, a slot's crest, the bench or a phone's rows gives way to it. A tapped slot is framed and stays in line; the swap mark on a bench row is at its right end. The pictures are from before it.

**Changed by Craig, 28 Dec 2026**, "just match the row in general, same style": on a phone a bench player is drawn as a starter's own row, his order by his role (`1 · Mid`), in Rift view too ([plate.md](../../plate.md), Parts, The lineup). It stands over rules 23 and 24 and the phone pictures where they show the thin row.

**Rift view drawn and approved by Craig, 26 Dec 2026** ("Draw it", then "Yes, build it"): laid out as Points', what binds 21 to 24, with its own pictures below. On a phone it changes rule 19: with a change to save, the tapped player's row stands over the save row, in both views.

**Since the picture:** Craig kept the Rift view and its switch on 24 Dec 2026: Rift view first, this picture's slots second as List view (a list on a desk since 30 Dec 2026), the choice shared with Points and Perfect game.

**Changed by Craig, 30 Dec 2026**, "Build it as pictured": one row of players on every page. The second view is List view: at 1440 the nine are the shared row, as Transfers' and Points', the week, then price and points (rules 2, 3, 5 and 7). A phone keeps its rows. A rule or a picture that says otherwise gives way to it.

Earlier approvals: Arena, the pick of the look trial, 19 Nov 2026 ("f", then "so build this?"; [proposals/2026-11-19-trial/](../../proposals/2026-11-19-trial/panel-findings.md)); Card view and mid-swap redrawn 25 Nov 2026 ("Same cards", "Yes, save both"); four changes after the design panel, 30 Nov 2026 ("Yes to all").

## Files

| File | Shows |
|---|---|
| `1440.png`, `page.html` | The LCK at 1440, the whole page: Faker, the Captain, tapped; bench Mid Bdd the one player he can swap with; Siwoo `Not starting Wed`; both buffs Available; `No changes`, Save team and Reset off |
| `1440-lec.png`, `page.html?r=lec` | The same in the LEC: Caps tapped; two he can swap with, bench Mid Vladi and Larssen, a Mid in the Flex; Larssen `Not starting Sat` |
| `390.png`, `page.html` at 390 | The LCK on a phone, the whole page: the nine as rows, buffs, the week's series, the tapped player's row pinned at the foot |
| `390-lec.png`, `page.html?r=lec` at 390 | The same in the LEC |
| `1440-rift.png`, `1440-rift-lec.png`, `390-rift.png`, `390-rift-lec.png` | Rift view, shot from the built page: Faker, the Captain, tapped; bench Mid Bdd the one player he can swap with; Siwoo, a Top in the Flex, `Not starting Wed` |
| `1440-rift-swap.png`, `390-rift-swap.png` | Rift view with a change: Siwoo tapped, Zeus and both bench players framed; Double Captain on, so two Cs; `1 change`, and on a phone his row over the save row |
| `1440-list.png`, `1440-list-lec.png`, `390-list.png` | List view, 30 Dec 2026, shot from the built page: Faker, the Captain, tapped; Bdd framed with the swap mark; Siwoo `Not starting Wed` |
| `390-more.png`, `390-more-lec.png`, `page.html?more` | A phone with More open; every page has the same menu |

`page.html` draws from `../shared.js`; links to other pages are `../<folder>/page.html`.

## Drawn before the reskin

Their facts hold; their look and layout are this picture's when the state is built.

| File | Shows |
|---|---|
| `1440-cards.png`, `arena.html?v=cards` | Card view at 1440: Faker tapped, Bdd the one he can swap with, no changes |
| `1440-swap.png`, `arena.html?s=swap` | Mid-swap: Siwoo, a Top in the Flex, tapped; Zeus and both bench players can take his place; Bench Boost played and not yet saved, so `1 change` and a live Reset and Save |

Older sources that other pages' mock-ups still load, left as they are: `arena.html` (draws from `data.js` through `render.js`, `base.css` and `map.js`; shot with `proposals/2026-11-19-trial/shoot.mjs`), `look.css`, and `pick.html`, the first look's mock-up that other screens draw behind their overlays.

## Borrowed

- **FPL's Pick Team**: the deadline over the squad, a tap on a player for their card and a second tap to swap, chips with a Play key, Save team.
- **An LCK lineup reveal**: the starters as a row of role-headed columns, as [Home](../home/README.md)'s lineup.
- **The benchmark**: how eight fantasy games draw their team page ([research](../../../research/fantasy-team-pages-look.md)).

## What binds

1. **Head:** the page's name, the week beside it (`Week 4`); at the right `Deadline`, the day and time in the manager's own time, am/pm, and the countdown as the head's big figure. No KST anywhere (Craig, 19 Nov 2026). The view switch, `Rift view | List view`, stands beside the week; it came after the picture, which draws the slots alone.
2. **The starters**, in the picture (at 1440 rule 25 stands in its place), are one row of seven columns, a column a slot: Top, Jungle, Mid, Bot, Support, then Flex and Coach a little apart. No panel or band round them.
3. **A slot**, top to bottom: the role's icon and name (the Flex adds the player's role, `Flex · Top`); the shirt on a tile of the team's colour; the team's bar, crest and code; the name; a line for each of the week's series (day, `v`, crest, code); the price (the picture's Form beside it is gone: Craig, 27 Dec 2026). The Captain's gold C sits in the tile's top right corner.
4. **Not starting** is a dark strip across the tile's foot with a yellow triangle and yellow words, and carries its day (`Not starting Wed`). It never frames a slot, and it stays at full strength when the slot is lowered.
5. **A tap:** the tapped slot rises and takes a frame, and the player's card shows in the right column. Each player they can swap with takes the same frame and the swap mark, `⇄` in a small square on the frame's top right corner. Everyone else is lowered one step: the shirt and tile at about four fifths strength, the words quieter and still readable. A frame means tapped or can swap, nothing else.
6. **Who can swap:** two can swap when each fits the other's slot (spec/01). In the LCK Faker has one, the bench Mid; in the LEC Caps has two, the bench Mid and the Mid in the Flex.
7. **Bench:** under the starters, past a rule and its title: two thin rows side by side, 64 high. A row is the order as a big figure, the role's icon and name, the shirt on the team's colour, the team's bar, code and name, both series on one line with no crests (`Wed v T1 · Sat v DK`), and the price at the right (no Form: Craig, 27 Dec 2026). A bench row takes the frame, the swap mark and the lowering as a slot does.
8. **The week's series:** under the bench, titled with the week (`Week 4 series`): a column a day, a row a series, mirrored about the time: code, crest, time, crest, code, in the manager's own time. The LCK's week is five columns, the LEC's three.
9. **The card**, the right column, 380 wide past a vertical rule: the shirt on the team's colour; the team's bar, code and name (`T1 Faker`); the role's icon and role; the price and the amount of its last move on a flat chip, a rise green with ▲, a fall red with ▼. Then ruled rows: the group said once (`Among 10 mids`); Owned and Season, each with its rank (the picture's Form row is gone, Owned moving up: Craig, 27 Dec 2026); `Last 3 series`, each its opponent's crest and code and the points. Last, Captain as a state with the C on the Captain, and `Full card ›`.
10. **Make Captain** stands in the state's place on a starter who isn't the Captain; a bench player and the coach get no key (spec/12). Not drawn.
11. **Buffs:** under the card, every buff the season has, one that can't be played greyed with why, never missing (Craig, 28 Dec 2026: "unavailable chips should still show on the pick team page rather than disappear"). Remake and Limitless are played on Transfers (spec/06), so their key is `Transfers ›`, opening it, and they have no Play or Cancel here. The picture still shows Bench Boost, dropped after it (Craig, 24 Dec 2026). A row is the buff's icon, name, state (`Available`; `Not saved`, played here until Save team; `On this week`; `Unavailable, transfers already unlimited`; `Played Week 3`) and a key: `Play` when available, `Cancel` when on, none otherwise. What it does is its hover. Never a count. Play asks for a confirm first (spec/06).
12. **The save bar** is pinned to the foot of the window, 72 high: the count of changes (`No changes`, `1 change`), Save team, a rule, Reset. Save team is the page's one filled key; with no changes it and Reset are off, an outline with quiet words. On a 1440 by 900 window the starters and both bench rows sit clear above it.
13. **Order at 1440:** head; then at the left starters, Bench, the week's series, and at the right the card, then Buffs; the foot (Riot's notice, Help, Privacy, Terms); the save bar over the window's foot.

The phone (390):

14. **Order:** the top bar, its pages one row of four pages and **More** ([plate.md](../../plate.md), The phone); the head (name and week, the countdown over `Deadline` and its time); starters; Bench; Buffs; the week's series; the foot.
15. **The nine become rows.** A starter's row is the role's icon, the shirt tile with the C, then three lines (role; team code and name; both series on one line) and the price at the right (no Form: Craig, 27 Dec 2026). `Not starting` is the same dark strip at the row's top right. Bench sits under a heavier rule and its title, its rows labelled order then role (`1 · Mid`).
16. **A tap on the phone:** the tapped row is framed, a row they can swap with is framed with the swap mark at its right end, and the rest are lowered.
17. **Buffs** are cells side by side, one each: icon and name, state, then Play across the cell.
18. **The week's series** are rows by day, the day at the left of its first row: code, crest, time, crest, code.
19. **Pinned at the foot, one row:** while a player is tapped it is theirs: the team's bar, the code over the name, Captain as a state, `Swap`, `Full card ›`. There is no card on the phone. Once there are changes the save row stands under it (Craig, 26 Dec 2026; `390-rift-swap.png`).

Rift view:

21. **Laid out as Points':** the lineup's band (`Week 4 lineup`), the seven on the Rift at their places, and beside it the bench on its own band. The Rift takes the room between the band and the save bar, 620 at most and 480 at least, so the bar never covers it at 1440 by 900. The head, the card, the buffs, the series and the save bar are the page's own.
22. **A tile** is Points' tile, with the week's opponents (`v KT, GEN`) where the points stand; at 1440 by 900 his name is 18 and his opponents 17. Beside the Flex's icon stands that of the role he plays. The C is inside the shirt's corner. `Not starting` and its day are a dark strip over the shirt's foot, with the yellow triangle, at full strength when the tile is lowered. A lowered tile dims its shirt alone: its name, role and opponents stay as they are (Craig, 26 Dec 2026).
23. **The bench** is Points' row: shirt, his order by his role (`1 · Mid`), name, then a line a series, dated, with the opponent's crest and code (Craig, 2 Jan 2027). A tap frames, marks and lowers tiles and bench rows as rule 5 does; the swap mark is on a tile's top right corner and at a bench row's right end.
24. **On a phone** the Rift is edge to edge under the head, with no lineup band; only the Flex and the Coach are named, by icon; the bench is straight under it, a row a player. The tapped player's row is at the window's foot, with the save row under it once there is a change.

List view at 1440 (30 Dec 2026):

25. **The nine are a row each** on the lineup's band, 44 high, the bench's two under a `Bench` strip: role icon and role (`Flex · Top`; the bench `1 · Mid`); the shirt on its team's colour; the team's bar, code and name, the Captain's C and `Not starting Wed` beside it; the week's series, a line each, `Wed v KT`; price; season points, a dash with none. The band has the heads: the week, Price, Season (Craig, 2 Jan 2027). A phone's row says `Season 45` over his price, or across from his series where his news has that line.
26. **A tap** frames the row, frames those he can swap with and puts the swap mark at their right end, and lowers the rest: the role, name and figures go quiet, the shirt, the news and the week stay.

Both regions:

20. **Same places and sizes in the LCK and the LEC.** The page's own differences: the LEC's frame is white with a dark edge so it shows on the light ground, and a lowered tile there sits on a pale wash so no shirt turns muddy.

Changed by the reskin (the old README's Controls, by name):

- Title line: the hangul is gone; the rest holds (1).
- Rift view | Card view, and The Rift: now `Rift view | List view`, Rift view first (Craig, 24 Dec 2026). This picture draws the slots List view had until 30 Dec 2026 (2, 3). The C sits inside the tile's corner, and the warning triangle is the `Not starting` strip with its day (4).
- A player, and Mid-swap: the solid and dashed outlines are one frame, the swap mark saying which can swap; dimmed is lowered one step (5).
- Buffs: moved from beside the Rift to under the card; the gold icon is ink; two buffs, not three, since Coach Diff was dropped on 21 Dec 2026 (spec/06) (11).
- Bench: no dark green ground; thin rows, not tiles; `1. Mid` reads as the order and the role apart (7).
- Card view: List view takes its place. Its row of seven was the slots'; the portrait slot is the shirt; the bench is rows, and Buffs are not beside it.
- Save: from under the bench to a bar pinned to the window's foot, in the order count, Save team, Reset (12).
- The card: the shirt, not the crest, leads; a rise is green and a fall red; `✓ Captain` is the C and the word (9).
- This week's series: from under the card to under the bench, a column a day (8).
- On a phone: List view has no Rift; buffs are two cells under the bench, not three tiles over the Rift; the card under the bench is the pinned foot row (14 to 19).
- From 30 Nov 2026: the blue title band is gone. The sponsor slot is gone.
- New: 13, 20.

## Spec lines owed

The spec was changed to match this picture on 24 Dec 2026 on price colours and ads. The Rift is settled and written into spec/12; these two are open ([docs/to-grill.md](../../../to-grill.md)):

| Spec | The line says | The picture shows |
|---|---|---|
| [spec/13](../../../../spec/13-korean-touches.md), Shirts and crests | Player photos go in Card view; the Rift keeps shirts | List view draws shirts and has no portrait |
| [spec/01](../../../../spec/01-squad-and-slots.md) | A swap is tap one, then the other; there is no swap key | The phone's foot row has a `Swap` key; 1440 has none |

## Controls

- **A slot or a bench row**: a tap shows the player's card, frames those they can swap with and lowers the rest; a tap on a framed one swaps them; a tap on the tapped player lets go. A swap can start from any of the nine, and the two bench players swap their order the same way (spec/01).
- **Captain**: a state on the Captain, not a key. **Make Captain**, on any other starter, moves the C and lets go of him, so the next tap opens a player; `Make 2nd Captain` does the same (Craig, 2 Jan 2027).
- **Full card ›**: opens the whole player card ([../player-card/](../player-card/README.md)).
- **Play** on a buff: asks for a confirm, then the buff is on for the week and the key reads **Cancel**. Its window says `Counts once you save your team.`, and the buff says `Not saved` until Save team.
- **Save team**: saves the swaps, the Captain and the buff; nothing takes effect before it (spec/12). A save the server refuses says why in yellow over the bar until the team changes, as Transfers' warnings (Craig, 26 Dec 2026: "update other parts of site so its using shared looks"). **Reset**: clears what isn't saved. Both are off with no changes.
- **Swap** (phone, the foot row): drawn; the picture does not show what it does past the tap-to-swap above.
- **Help, Privacy, Terms**: in the foot.

## Not drawn

- Nothing tapped: no frame, nothing lowered, and what the right column and the phone's foot row hold then.
- Make Captain on another starter; a bench player's or the coach's card; a fall or an unmoved price on the card.
- A buff's confirm, a buff on (`Cancel`, Double Captain's second C), `Unavailable` and `Played Week n`.
- Two or more starters not starting; a bench player not starting; any other news.
- A Top in the Flex tapped in List view, with a starter and both bench players lit.
- The week locked after its deadline; `Leave without saving?` (spec/12).
- Every picture under [Drawn before the reskin](#drawn-before-the-reskin) counts as not drawn in this look.

## Placeholders

| What | Issue |
|---|---|
| Squad shape, flex, coach, bench | [#13](https://github.com/cBallGitWork/lck-fantasy/issues/13) |
| Prices | [#22](https://github.com/cBallGitWork/lck-fantasy/issues/22) |
| Price moves | [#23](https://github.com/cBallGitWork/lck-fantasy/issues/23) |
| Captain | [#19](https://github.com/cBallGitWork/lck-fantasy/issues/19) |
| Buffs | [#25](https://github.com/cBallGitWork/lck-fantasy/issues/25) |
| Auto-subs and bench order | [#14](https://github.com/cBallGitWork/lck-fantasy/issues/14) |
| Series, form, ownership | [#36](https://github.com/cBallGitWork/lck-fantasy/issues/36) |
| Local time in am/pm in the app | [#445](https://github.com/cBallGitWork/lck-fantasy/issues/445) |
