# Points in the reskin's look: notes

`points.html`: your gameweek, redrawn from `../../approved/points/` in [look.md](look.md). A proposal, not approved.
State: LCK Cup Week 3 (LEC Winter Week 3), final, opened on the Captain's week. After its one fix round
(`fixes-3.md`, `fixes-2.md`, rules 13 to 21) and `fixes-4.md`. 1,469 high at 1440 (LEC 1,405); on a phone 3,010 (LEC 2,857).
Shots: `shots/points-lck-1440.png`, `points-lec-1440.png`, `points-lck-390.png`, `points-lec-390.png`.

## What it holds, and where

| Part | Where at 1440 | On a phone |
|---|---|---|
| Top bar | Home's, Points lit | Home's two nav rows |
| Head, left | `Points`, the team's name; Overall as Home's one line (crest, Emerald I, 48,211, its move); both tier gaps | Same, after the total |
| Head, right | The week between a pair of quiet outlined keys; the total, bare (109), on the backdrop, Final under it, Average and Highest › either side | Same, before Overall; Highest is one whole cell to tap |
| Squad | Seven slots: role, shirt, team and name, then the week's total alone in the display face under the name (spec/12: no series row). The Captain's C on his shirt. The Captain lifted and framed, nobody lowered | Rows 56 high: role icon, shirt, role, team and name, the total at the right, the small arrow |
| The tapped player's week | Straight under the lineup, ends at 831: headline, Captain, Full card ›, `22 × 1.5`, his total, `Captains averaged 36` | Opens under his row, inside the one frame |
| A series | Day, opponent's crest, `v HLE ›`, `W 2–1` in plain ink, its points | The whole head row is the tap to Series, ending in the arrow |
| A game | G1, W or L on the quiet square, champion, K/D/A as `8/1/7`, what scored, points; a dropped game is quiet. No frame | Two lines: the figures, then what scored |
| Full card | A link beside Captain | A row 44 high across the panel's foot |
| Bench | After the panel: Home's thin row, his points quiet; `Didn't play` alone under the name, a dash where the figure goes | Two rows 56 high |
| Your week | Lower left: three Stars, the Flop, three Killers, Pts and Owned; marks in one ink on the quiet square | After the bench |
| Week 3 series | Lower middle: by day, mirrored about the result | After Your week |
| Leagues | Lower right: four rows 58 high, rank and move, All leagues › | Last |
| Foot | Riot's notice; Help, Privacy, Terms at the right | Links over the notice, 44 high |

## Left out, and why

- **The Rift, and the Rift view / Card view switch.** The look has no map; with one view there is nothing to switch.
- **Hangul**, **both sponsor slots**, and the old look's blue bands, panel boxes and white name plates.
- **The live parts** (`Not final`, the live game, Live chips): a finished week has none.
- **The coach's and a bench player's breakdowns**: not the state asked for.
- **A foot bar on the phone, and any filled key**: the page has no main act.

## Decided

1. **The page arrives with every row closed.** The picture keeps one row open, the Captain's, to show the panel.
2. **The Captain's C stays on the shirt's corner.** Nothing else sits there; the points left it for the line under the name.
3. **`Captains averaged` is after the ×1.5** (36; LEC 31), the same base as the 33 beside it.
4. **Rows are one height.** A series of two games ends a row short of one of three; the three lower columns end
   where their lists end (1,320, 1,346, 1,241 in the LCK).
5. **On a phone the closed rows end in ›, the open one in a down arrow.**
6. **No series lines on a slot, a phone row or a bench row** (`fixes-4.md`). His series are in the panel once
   he is tapped, and the week's are in the list below.
7. **Overall sits in the head, as on Home**; league ranks are plain numbers (rule 8).
8. **In the LEC the quiet figures inside the panel are full navy**: a paler navy on the tint drops under 4.5:1.

## The numbers

- Total, Average and Highest are `shared.js`'s Week 3: 109, 79, 136; the LEC's 96, 71, 128.
- Starters add up: 14 + 12 + 33 + 17 + 8 + 9 + 16 = 109; the LEC's 10 + 8 + 34 + 21 + 8 + 7 + 8 = 96. No LCK
  player's week changed in the fix round. In the LEC Caps rose 6 to match his card, and BrokenBlade (10),
  Razork (8), Mikyx (8) and GrabbZ (8) gave them back.
- Faker: v HLE 12 (three games, 18/3/20 in all, as the full card), v DK 10 (Series' T1 2–0 DK). 22 × 1.5 = 33.
- Caps: v KC 12, Series' own two games (Ahri 7/0/10 for 7, LeBlanc 6/2/8 for 5); v SK 11, the full card's
  (two games, 14/1/15 in all). 23 × 1.5 = 34, rounded down.
- Owned is the season's one figure (fixes-2's table; Stats' for the Killers). With those, spec/12's sums give
  Stars Faker, Ruler, kkOma and Caps, Caliste, BrokenBlade; the Flop Delight (19%) and Larssen (9%).
- Killers: Chovy 15 and Keria 12 are kept. Zeka (15% owned) and Hype (7%) could not be Killers on Stats' figures,
  so the third is Peyz 13 (33%), and the LEC's are Hans Sama 16, Canna 13, Carzzy 12. kkOma's 18% is made up:
  no page gives a coach's.

## Could not square

- **G2 v KC.** The full card has it on Friday, 2–1 over three games; Series and Following have Saturday, 2–0.
  Points keeps Series' (Saturday, 2–0, 12). G2's Sunday is now v SK, so TH has one series in the week's
  list and Live's Sunday G2 v TH no longer matches.
- **README against spec.** The README draws the breakdown as one table; spec/12 says a series a column. The spec wins.
- **`≈` on the tier gaps** in a final week: kept as spec/08 writes it.
- **spec/12 still says Rift view and Card view.** That waits on Craig's call about the Rift.

## Weakest three

1. **The lower columns end at three heights**, and Leagues' four rows leave the right column a third empty.
2. **A slot says little for its size**: a shirt, a name and one figure across 190px. The total carries it.
3. **Quiet barely differs from loud in the LEC.** A dropped game and a bench player's points lean on weight alone.
