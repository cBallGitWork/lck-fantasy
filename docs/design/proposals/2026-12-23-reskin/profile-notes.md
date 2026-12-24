# Profile in the reskin's look: notes

`profile.html` redraws `../../approved/profile/1440.png` (another manager's page on its first tab)
in [look.md](look.md), in the state where you don't follow him yet. `?r=lec` picks the LEC. A
proposal, not approved. Fix round three is in (`fixes-3.md`, `fixes-2.md`, rules 13 to 21). At 1440
it is 1,225 high in both regions and the Bench ends at 833, inside the first screen. At 390 it is
1,820. Shots: `shots/profile-{lck,lec}-{1440,390}.png`.

## What the page holds, and where

| Part | 1440 | 390 |
|---|---|---|
| Top bar | Home's, no page on (Profile is none of the eight) | Home's two nav rows |
| Head, left | The team's name with the region badge, the person's name quiet under it, the Overall line (tier crest, `Emerald I`, rank, move) | The same, Overall under the total |
| Head, right | Points' head: `‹ WEEK 3 ›` between two quiet outlined keys with the buff played (`Limitless`); the bare total (`104`) on the backdrop with `Final` under it, Average and Highest either side; then **Follow**, the one filled key | The total keeps the full width and the backdrop; Highest is a whole cell; Follow is the bar at the foot of the screen |
| Tabs | POINTS (on), HISTORY, TRANSFERS: display capitals, underlined (Schedule's) | One row 46 high |
| The week's team | Points' seven slots: role, shirt on its tile, the Captain's C, team then name, his points in the display face, a line a series (`Wed v KT W 2–0`). A Captain's sum sits by his total (`25` `17 × 1.5`) | Rows 56 high: role icon in the gutter, shirt, role, team then name, his series on one line, points at the right, the arrow |
| Bench | One thin row: order, role, shirt, team then name, his series or `Didn't play`, his points quiet or a dash | Two rows as the starters', numbered `1 · MID` |
| Cheers and jeers | Head with the count beside it, `Week 3` at its far end; each line led by `JEER` or `CHEER`, the sender under it as team then person | The same |
| Leagues | Beside Cheers and jeers, on Points' third column: three rows 58 high, name, rank, move | Under Cheers and jeers, each row ending in the arrow |
| Foot | Riot's notice left; Help, Privacy, Terms right | Links over the notice, 44 high |

## Left out, and why

- The hangul team name and its banner: no hangul. spec/12 has Profile show just the team name.
- The V on Chovy: there is no vice-captain (spec/04). The picture predates that.
- The lit panels under Trucks: no lit panel or truck. The two lines and their senders stay.
- The sponsor in the top bar and `All sponsors are made up`: no sponsors.
- The table (Slot, Player, Pts, Series) and the navy banner: the team is a row of slots.
- `Not final`: the one made-up season has Week 3 final (rule 21), so the chip is Home's Final.
- On the phone only: the crests in a series line and the team bar (the tile is the team's colour).

## Decided

1. **A played week is Points' drawing**: its head, slot, bench and sizes, copied from `points.html`
   as it stood after its own fix round. The week reads `WEEK 3`, not the competition's name.
2. **The buff sits by the week's name**, between the two keys, as Following draws a buff (icon on
   the bar's ground, then the name). `Double Captain`, the longest, still fits at 390.
3. **Follow stays under the week's figures** at Home's key size; Leagues left the head to make room.
4. **The phone row differs from Points' in one thing**: the points sit by the name and the series
   line runs on under them to the arrow. Points centres the figure, which leaves 207px for the
   line; two four-letter opponents need about 225.
5. **A Captain's sum on a phone ends the role's line**, beside his total, so it takes nothing from
   his name or his series.
6. **A sender is named as any manager** (rule 16), so each line gains the sender's team name, taken
   from Leagues and Following. The approved picture has the person's name alone.
7. **Cheers and jeers spans two of Points' three columns** and its two rows are 87 high, so both
   columns end level at 1,102.
8. **Results are Points' Week 3 list**, read from each player's side. In the LEC that moved G2's
   Sunday to SK and Caliste's week to G2 and MKOI.
9. **Points**: Canyon 12, Chovy 15, Ruler 17 (25 as Captain), Keria 12, kkOma 16, Cuzz 9 are
   Points'; Kiin 19 is Home's Star. LEC: BrokenBlade 10, Elyoya 8, Caps 23 (34 as Captain),
   Caliste 21, Mikyx 8, GrabbZ 8 are Points'; Jojopyun 2 is Home's Flop. Kingen 5 and Yike 13 are
   on no other page. A Captain's × 1.5 rounds down (spec/05). The total is the seven added up.
10. **Trucks is Cheers and jeers** (spec/14); **Pub League is `3`**, a plain number (spec/12).
11. **A laptop step** (1280) is in the file, checked for overlap but not shot for the set.

## Could not square

- **His week on Leagues.** With Points' figures his week is 104 (LEC 91). `leagues.html` still has
  93 and 88 on his row, and its season totals rest on them. One number each to change there.
- **The two-four-letter row is not in the picture.** In Points' Week 3 results no LEC side meets
  two of NAVI, MKOI and SHFT, so drawing it would break the one season. I tested it in a scratch
  copy at 390 (a Captain, BrokenBlade, v SHFT and v MKOI, 28): the series line ends 28px short of
  the arrow and nothing meets. The longest real row drawn is Caliste's, v G2 and v MKOI, on 21.
- **Following's series.** It has GEN 2–1 KT and G2 v KC worth Caps 12 uncaptained; Points has GEN
  2–0 KT. I followed Points.
- **The total and the tabs.** The week is the Points tab's own; what the head shows on History and
  Transfers is not settled.
- **Left for Craig** (fixes-3): your own week beside Average and Highest; the page once followed.

## Weakest things

1. **The head's left half is thin at 1440**: a name, a person and one line in 728px, with a gap
   between them, now the leagues have gone.
2. **The phone row is not quite Points'** (decision 4). One of the two should move.
3. **Cheers and jeers is still words only**: a label, a line, a sender. It has no mark of its own,
   and I did not invent one.
