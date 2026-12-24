# Pick Team after the fix round: notes

`pick-team.html` is `pick-final.html` with the fixes [fixes.md](fixes.md) lists, then three more
from a look at the first shots (lowering, the lower part at 1440, the pinned bar). `?r=lec` picks
the LEC. State drawn: the Mid tapped (Faker, the LEC's Caps), no changes, no buff played.

At 1440 the page is 953 high above the pinned bar in the LCK and 965 in the LEC (1,025 and 1,037
with the bar). At 390 it is 1,565 and 1,471.

Shots: `shots/pick-team-{lck,lec}-{1440,390}.png`, `shots/pick-team-lck-1440-first-screen.png`
(1440 x 900) and `shots/pick-team-lck-390-first-screen.png` (390 x 844).

## Contents

- [Each fix and where it is](#each-fix-and-where-it-is)
- [The second round](#the-second-round)
- [Decided while drawing](#decided-while-drawing)
- [Not done, and why](#not-done-and-why)
- [Three weakest things](#three-weakest-things)

## Each fix and where it is

| Fix | Where |
|---|---|
| Starters are Home's drawing, plus Form and price | The row of seven: role icon and role on the ground, shirt on a full tile of team colour, bar, crest and code, name, a line a series, then Form and price. No plate anywhere |
| Names one size, 15px | Every slot and the bench row at 1440. BrokenBlade fits a slot with 9px to spare |
| The tapped Mid | Lifted 14px, framed, his tile in its own colour (T1 red, G2 black) |
| Everyone ruled out is lowered | One step down: see the second round |
| Swap targets framed, full strength, with the swap mark | Bench 1 in both regions; in the LEC also the Flex (Larssen is Flex, Mid) |
| A frame means tapped or can-swap only | The Flex's yellow frame is gone. In the LCK he is lowered with his strip at full strength; in the LEC he is framed because he can swap |
| The warning is dark with yellow words and triangle, with its day | `Not starting Wed` (LCK), `Not starting Sat` (LEC), on the tile's foot at 1440 and on the role line on the phone |
| Crests 22px or more, or not drawn | 22px beside each starter's code, in his series lines, on the card's last three and in the week's series at 1440; 26 on the card's head. None in the bench row or the phone's rows, where the code is bold |
| Crests that sink get a keyline | DK (pale line, LCK) and MKOI (dark line, LEC), wherever they are drawn |
| Role icons 20px or more in full ink | 22px in every slot, bench half and phone row |
| G2's shirt keeps its pale edge | The Mid's and Support's tiles, the card, the phone rows |
| Role words on team colours | None left: the role sits on the ground, in the page's ink |
| Buffs: Bench Boost and Double Captain only, tighter | Two rows under the card; Play sits about 80 and 105px after the name (it was about 340) |
| Save team off is grey | Quiet words, a thin quiet line, no accent, as Reset |
| The bar pinned to the foot of the window at 1440 | A band across the window's foot, 72 high |
| The card: team then name | `T1 Faker`, `G2 Caps`; the crest and role under it |
| Captain is a state | A gold C and the word, no box, on the card and in the phone's bar. Full card stays |
| Phone nav rows 44 high | Two rows of four, 44 each |
| Phone rows in the slot's order of facts | Role icon, shirt, role, team then name, series, Form and price |
| A clear break above Bench on the phone | A strong rule, 12px above and 9 below, then the label |
| Phone buff cells: name, status, Play | Two cells; Play is 44 high |
| Phone foot bar is one row | The tapped player's: `T1 Faker`, Captain, Swap, Full card. 54 high |
| Whole squad on the phone's first screen | The last bench row ends at 770; the bar starts at 790 |

## The second round

1. **Lowering is a step, not a switch-off.** A lowered tile keeps 78% of itself in both regions
   (it was 45%), so HLE stays orange and GEN gold. Lowered words are 9.4:1 in the LCK and 4.7:1
   or better everywhere in the LEC, phone included. The Not starting strip stays full.
2. **The lower part at 1440 is re-arranged.**
   - Left, under the starters: the bench as one row 64 high, each half Home's bench (order, role
     icon and role, small shirt on its tile, bar and code, name) plus his series days, Form and
     price. Bench 1's half is framed with the swap mark; bench 2's is lowered.
   - Under it: the week's series, a column a day (five in the LCK, three in the LEC), each series
     mirrored about its time with 22px crests.
   - Right: the card, then the two buffs stacked.
   - The columns end 23px apart in the LCK (810 and 833) and 11px in the LEC (844 and 833).
3. **The pinned bar clears the bench.** At 1440 x 900 the bar starts at 828; the bench row ends at
   656 and the LCK's series at 810.

The phone is as it was but for the lowering. Its parts are put back in the old order (starters,
bench, buffs, series) from the new arrangement.

## Decided while drawing

- **The gutter beside the card is 24 + 24, was 32 + 32.** It gives each slot 2px (132 wide). The
  card's own width is unchanged.
- **The team bar sits beside the crest and code, not beside the name as well.** Home's runs down
  both lines; here BrokenBlade needs the slot's full width at 15px.
- **The Bench label sits above its row, not in it as Home's.** In the row it would take 94px, and
  a half must still hold MKOI BrokenBlade as a Support (it does, with 15px to spare).
- **A bench half is the starter's slot laid on its side**: same markup and class names; the order
  number stands first and large at 1440, and reads `1 · Mid` on the phone.
- **The shirt tile is 120 high** (Home's is 164), the shirt 112.
- **The swap mark straddles the frame's top edge, inside the slot**, so it never covers the next
  slot's role.
- **On the phone the frame is drawn inside the row**, and Form and price line up with the name and
  series lines, which leaves the role line free for Not starting beside a swap mark.
- **Phone names stay 14px**, as reviewed.

## Not done, and why

- **Save team's row on the phone is not drawn.** The state drawn has no changes, so the bar is the
  tapped player's.
- **The phone first-screen shot places the bar where it is pinned.** Headless Chrome does not
  paint a pinned bar inside a scrolling frame (last round's first-screen shot shows the fault).
  The page itself pins it.
- **Only 1440 and 390 are drawn.** Under about 1,400 wide BrokenBlade would spill.

## Three weakest things

1. **The series columns are tight in a five-day week.** Each is 188 wide, which holds three-letter
   codes at 14px with a few px to spare. A five-day week with four-letter codes (MKOI, NAVI, SHFT)
   would not fit at this size; the LEC drawn has three days.
2. **Lowered is now a quiet step.** In the LEC the lowered words are close to full strength, so
   ruled out is told mostly by the missing frame and the slightly paler tile.
3. **The phone's Swap key cannot say which of the LEC's two targets it means**, and the bench row
   and the starters now draw a player two ways on one page (a slot, and a slot on its side).
