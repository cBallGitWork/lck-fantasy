# The player card in the reskin's look: notes

`player-card.html` is the approved full card (`../../approved/player-card/`, its main picture) redrawn in
[look.md](look.md), after its one fix round ([fixes-3.md](fixes-3.md), [fixes-2.md](fixes-2.md), rules 13
to 21). `?r=lec` picks the LEC. State: History, opened from Pick Team, Week 4 before the deadline, the
Captain's card (T1 Faker; the LEC's G2 Caps). Nothing here is approved.

At 1440 the card is a sheet 1,184 wide and 867 high, 12 from the top, over the current Pick Team dimmed;
it ends at 879, inside the first screen. At 390 it is the whole screen, 1,708 high. Shots:
`shots/player-card-{lck,lec}-{1440,390}.png` and `shots/player-card-lck-390-first-screen.png`.

## Contents

- [What it holds, and where](#what-it-holds-and-where)
- [The fix round](#the-fix-round)
- [Left out](#left-out)
- [Decided](#decided)
- [Could not square](#could-not-square)
- [Checked](#checked)
- [Three weakest things](#three-weakest-things)

## What it holds, and where

| Part | 1440 | 390 |
|---|---|---|
| The page behind | the current pick-team.html's styles and markup, copied whole, under a scrim | not drawn: the card is the screen |
| Close | a quiet key, the sheet's top corner | a pinned top row: T1 Faker at the left, Close at the right |
| Headline | Pick Team's short card, larger: shirt on a tile of team colour, bar, code, name, crest, role, legal name, price and its move | tile, crest, role, legal name, price and move (the name is in the top row) |
| Season, the head figure | head, right, on Home's backdrop: `58`, `2nd`, `Among 10 mids` | across the width on the backdrop, as Home's phone head |
| What he can do | one row under the head: Captain as a state, Swap with bench, Sell, Compare › at the far end | one row pinned to the foot: Captain, Swap, Sell, Compare ›, 12px apart |
| Form, Owned, Transfers this week | top of the right column, the short card's rows with rank | first rows under the head |
| Last 3 series, Next 3 series | top of the left column, six cells past a strong rule; a cell is week and day, opponent, then his points or `Best of 3` | two rows of three cells |
| Season's lines | right column, beside every tab: nine lines, Total, Per game, Pts; `15 games` | above the tab row, the same columns |
| Tabs | This week, Fixtures, History, Champions, as Schedule's: display capitals, History on an ink rule | four across, 46 high |
| History | a band a week (week, price, total), under it a row a series: day, opponent with crest, result, Games, K D A, Pts; oldest first | the same, every column kept |
| Past seasons | season, Games, K D A, Per game, Pts; `LCK, scored by Flol` | the same |

The two columns end level at 1440 (857 and 856). Every row in the right column is 48 high.

## The fix round

| Fix | Where |
|---|---|
| History is a band a week, oldest first | at both sizes; Series, Result, Games, K D A, Pts. The two columns both headed Week are gone |
| Pts leads; Games, Price, Per game quieter | Pts heavier and larger in all three tables; the others in quiet ink at weight 500 |
| The next series is the marked one | `W4 · Wed v KT` is heavy in full ink; the two after it are quiet ink at weight 500. Compare can copy this |
| Phone: pinned top row | his name and Close, 52 high |
| Phone: Season above the tab row | head, rows, series, Season, then tabs and the tab's tables |
| Phone: 12px between the foot keys | and the row sits on the ground's quiet tint, not white |
| Sell | never Transfer out |
| Form is points a series | 11.0 (44 over 4); the LEC's 11.5 |
| K D A | heads read `K D A`, figures `12/1/15` |
| One name a stat | First blood, Quadras |
| Tabs as Schedule's | display capitals with the ink underline |
| No row stretched to fill | the right column's rows are a fixed 48, not flexed |
| Phone head figure keeps the width | `58` at 84px on the full backdrop |
| Best of 3 | on each of the next three cells, on its own line |
| Nothing behind a tap on the phone | Games and K D A are back in the phone's rows, so no row opens and none needs the arrow |
| The page behind | rebuilt from the current pick-team.html, whose own figures for him now match; the override is gone |

## Left out

- **The hangul name** (이상혁): no hangul in the interface.
- **The portrait box**: the look draws a player as his shirt on his team's colour; the rights are unsettled anyway.
- **Make Vice-carry**: there is no vice-captain (spec/04).
- **The sponsor slot and old top bar** in the page behind: it is the reskin's Pick Team.
- **Red rise, blue fall, 억**: green and red on a flat chip; ₩ and €.
- **The news bar**: this state has none. Where there is one it would run across the sheet's top, Close inside it.
- **A foot (Riot's notice, Help, Privacy, Terms)** on the card itself: it is the page's, and shows behind the sheet at 1440.

## Decided

- **No filled key.** He is the Captain already, so Captain is a state (the gold C). For anyone else the filled key is Make Captain. Swap with bench and Sell are quiet keys; Compare is a link; Close is a quiet key.
- **Season is the head figure** on the backdrop, so the big number stays put on every tab.
- **`Among 10 mids` is said once**, in the head, as the short card; the ranks under it stand alone.
- **Transfers read `In 1,204  Out 310`**, in ink: plus and minus would read as a rise and a fall.
- **A strip cell is three lines**, the third his points (`10 pts`) or `Best of 3`: it gives a four-letter code its room and holds the longer words.
- **A week's price sits in its band under Per game's column**, with no head of its own: the ₩ says it.
- **The phone's foot row stays pinned** though nothing on it is filled: fixes-3 (a sheet's act row is pinned) is later than fixes-2 (a foot bar only for the filled key).
- **Past seasons stay newest first**, as the approved picture; only History was asked to turn.
- **The LEC's set**: Caps' history, past seasons and transfers are made up to add up (weeks 17, 23, 23; 15 games; 72/11/81).

## Could not square

- **Which tab.** The task says the main picture's state, "its first tab". The main picture is History, the third tab. History is drawn.
- **The `price` label** on the head's price (Craig, 16 Nov): the short card has none, and the task asks for its headline. Left off.
- **T1 v GEN** is Saturday in the approved picture; Sunday is drawn, as fixes-2's season.
- **Not drawn** (fixes-3, Left for Craig): the other three tabs, a card with a news line, a card for a player you don't own.

## Checked

Nothing overlaps or spills at either size (measured; the phone's head figure runs to both edges on purpose);
no text under 12px; Unbounded and Pretendard loaded; no hangul in the interface; every part in the same place
in both regions; crests 22px or more, DK and MKOI keylined; quiet ink 4.5:1 or better on both grounds; in the
LEC white is the move chip's alone.

## Three weakest things

1. **Quiet is faint in the LEC.** Its ground is too light at the left for a paler ink, so quiet there is weight 500 and a shade off navy: the next series and the leading Pts column stand out less than in the LCK.
2. **The phone's table heads are tight**: Result and Games sit 6px apart, K D A and Per game about 10.
3. **On the phone the tabs start at 1,036**, under the Season's nine lines, a screen and a quarter down; and the card still has no accent but the Compare link.
