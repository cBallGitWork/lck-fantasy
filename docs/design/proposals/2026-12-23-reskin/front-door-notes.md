# Front door in the reskin's look: notes

`front-door.html` redraws `approved/front-door/` in [look.md](look.md). `?r=lec` picks the LEC,
`?s=first` the first visit. A proposal: nothing here is approved. This is the page after its fix
round ([fixes-3.md](fixes-3.md), [fixes-2.md](fixes-2.md), look.md rules 13 to 28) and the spec check.

Two states, each at 1440 and 390 in both regions:

| State | Shots | High |
|---|---|---|
| Part-way: four of nine picked, Jungle in play (`1440-part.png`) | `shots/front-door-{lck,lec}-{1440,390}.png` | 975, 1,807 |
| First visit: nothing picked, Your team asked (spec/09) | `shots/front-door-first-{lck,lec}-{1440,390}.png` | 1,083, 2,062 |

The LCK's first screens of the part-way state: `front-door-lck-1440-first-screen.png` (1440 by 900)
and `front-door-lck-390-first-screen.png` (390 by 844).

## What the page holds, and where

| Part | Where | Holds |
|---|---|---|
| Top bar | Top | `Flol`, Stats, Schedule, the LCK / LEC switcher, `Log in ›`. No page is marked |
| Head | Under it, Schedule's | `Pick your squad`, `LCK Cup Week 4` (LEC `LEC Winter Week 4`); right, on the backdrop, Deadline `Wed 7:45am` and `9h 45m` |
| Your team | First visit only, top of the left column | The label, then one filled strip of the region's ten crests with their codes; none chosen |
| The money | Left column | Picked `4 / 9`, Bank `₩44.5m`, Team cap `T1 2 / 2`, big figures; at the row's end Reset beside Auto-fill, both outlined. First visit: `0 / 9`, `₩100.0m`, `0 / 2`, Auto-fill alone |
| Starters | Under the money | Pick Team's row of seven. Picked: role, shirt on its team's tile, bar, crest, code, name, both series with their days, price, `×` on a quiet key under the shirt. Empty: role, the role icon large on a dashed tile, the line of what it takes (`Jungle`, `Any role`), `+` on the quiet key |
| The slot in play | Part-way, second slot | Jungle, the whole slot framed and lifted as Pick Team's tapped slot. The frame is drawn inside the slot's own width, 9px or more clear of a neighbour's bar, words and keys |
| Bench | Under the starters | Pick Team's thin row: `1`, `+` on a dashed tile, `Any role`; the same for `2` |
| Players | Right column, 380, from the top of the body | `Players`, `Search a player`; the filter in words (All roles, Top, Jungle, Mid, Bot, Support, Coach), a filled strip; Sort `Points` and Team `All` sharing a line; ruled rows, 54 high |
| A row | In the list | Team bar, code at the name's size, name, price; under them `50 pts`, `29% owned`, `v BRO, T1`; the ink `+` on the quiet key. No row is greyed. A role icon leads the row only on All roles |
| Save bar | Window's foot | `5 to pick` (`9 to pick`), Save team, off (grey) |
| Foot | Under the columns | Riot's notice; Help, Privacy, Terms at the right |

Both columns end level by their sums (782 part-way with eight rows, 890 on the first visit with ten);
no row stretches, and a slot is 334 high picked or empty.

**Phone.** Top bar with one nav row of two (44 high); Schedule's head across the width. Your team as
two rows of five. The money as a strip of three; Reset and Auto-fill side by side, 44 high. The squad
as Pick Team's short rows, each remove a 44 key; the bench; then the list, its filter an icon with the
name under it. The pinned row is the count and Save team.

## Changed by the fix round and the spec check

1. The week reads `LCK Cup Week 4` / `LEC Winter Week 4`; Split 1 is gone.
2. The list is the one part Transfers copies: filter in words with Coach, code at the name's size,
   both series, the ink `+` on the quiet key, fixed 54 rows. Filters are role, search, sort and team.
3. No row is greyed (spec/12, the README): T1 Oner and FNC Yike, their teams at the cap, are at full
   strength with a live `+`. The refusal message belongs to a later moment and is not drawn.
4. Slots show both series with their days; Remove is `×` on a quiet key under the shirt.
5. Every empty slot and bench place is dashed (the README) and carries one line, the role it takes.
6. Reset sits beside Auto-fill from the first pick (the README); it left the save bar.
7. The first chip reads `All roles` (spec/12).
8. Foot links; Schedule's phone head; on a phone the list follows the bench.
9. Lyncas reads `€6.9m`, 28, 6%, Transfers' figures; the other rows already matched Stats.

## Decided while drawing

1. **`Log in ›`, not Sign up / Sign in** (the README and spec/09). The switcher stays at the right.
2. **The dashed line goes round the place the shirt goes**, as the approved picture, not the whole
   slot: slots share edges. The slot in play keeps its dashed place inside the tapped frame.
3. **Your team is first in the left column, above the money**, since it is asked first. It is a
   filled strip, the look's filter; a chosen team would take the ink underline.
4. **The first visit's list is on All roles**, as `1440.png`: no slot is in play. Its ten rows are
   Stats' ten highest scorers, each led by its role icon. Team cap reads `0 / 2`, as `1440.png`.
5. **Reset is an outlined key the size of Auto-fill**, at its left.
6. **The filter's words are 13px**, to seat `All roles` in the 380 column; on a phone it is two lines.
7. **An empty slot's line is its role**, so `Any role` is kept and every empty slot has a line.
8. **The LEC's set:** BrokenBlade, Vladi, Caliste and GrabbZ at the canon's prices, so `€69.4m` left
   and `FNC 2 / 2`. Opponents come from `shared.js`'s week; VIT, GX, SK and SHFT play once in it.

## Left out, and why

- **Rift view / List view and the Rift**, **hangul**, the **sponsor** lines: the look's Never list.
- **The list's column heads.** Each row labels its own figures.

## Could not square

- **Points and Owned.** spec/09 (10 Dec): until the server keeps them both show `–`. Drawn with
  figures, as the approved picture.
- **Flags.** spec/16 gives an LEC player a flag in the Transfers list. `stats.html` drew none, so
  none here.
- **Yike on `transfers.html`** (as at 23:56) reads €7.4m, 31, 9%; here and on Stats €7.2m, 32, 10%.
- **What choosing a team does to this page** (a mark, the list's order) is not in the spec; only the
  unchosen row is drawn.

## Three weakest things

1. **On a phone the list is a screen below the slot in play** (Jungle at 409, the first player at
   1149). On the first visit Your team pushes it a further 159 down.
2. **An empty slot is mostly blank at 1440**: 150px of ground between its line and its `+`, seven
   times over on the first visit, and the line repeats the head (`JUNGLE`, `Jungle`).
3. **No accent on the page but Log in's underline.** Save team is off in both states, and nothing
   on the list says T1 and FNC are full but the Team cap figure.
