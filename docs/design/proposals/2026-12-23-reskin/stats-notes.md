# Stats in the reskin's look: notes

`stats.html` is the approved Stats picture (`../../approved/stats/`) redrawn in [look.md](look.md) with
Home's, Pick Team's, Schedule's and Leagues' parts, after fix round two ([fixes-2.md](fixes-2.md)).
`?r=lec` picks the LEC. State: Players, counts, the season, sorted by points; on the phone one row
is drawn opened. Nothing here is approved.

1,476 high at 1440 in both regions; 2,049 at 390. Shots: `shots/stats-{lck,lec}-{1440,390}.png`.
It also holds at 1280 (not asked for, not shot).

## Contents

- [Fix round two: what changed](#fix-round-two-what-changed)
- [What the page holds, and where](#what-the-page-holds-and-where)
- [Left out](#left-out)
- [Decided](#decided)
- [Could not square](#could-not-square)
- [Checked](#checked)
- [Three weakest things](#three-weakest-things)

## Fix round two: what changed

Every item of fixes-2's four sections that touches Stats is in.

| Item | Done |
|---|---|
| One made-up season | The head is Week 4's deadline from `shared.js`: Wed 7:45am (LEC Fri 4:45pm), 9h 45m. |
| One set of player figures | Prices, moves, Owned and season totals match the set. The LEC's Caliste, Vladi and Larssen lose their made-up moves, as the set shows none. |
| Stats 1: head figure | The deadline and its countdown, as Schedule's head. The count is said once, in the foot line (1–20 of 104). |
| Stats 2, rule 13: yours | Leagues' left bar and lifted ground on the whole row. The dot is gone. |
| Stats 3, rule 8: rank | Plain numbers. |
| Stats 4, rule 15: names | Gold lead at 15, Solo kills, First blood, Deathless, Quadras, Steals; the first three on two lines. |
| Stats 5: zeros | Quiet ink (`--zero`), still 4.5:1 or better. |
| Stats 6: team code | At the name's size, as Home's team-then-name. |
| Stats 7: Form | The old figure halved on every row; Faker 11.0, Caps 11.5. |
| Stats 8: phone | A fourth picker, Sort (Pts), and the row's large figure follows it; the old `Pts ▼` key is gone. The role filter names each role under its icon. Owned is flush right against the band. Every row ends in Schedule's arrow. Row 4 is drawn opened: Games, K / D / A as 75/15/66, and the six lines as label and figure pairs. |
| Rule 17: tabs and filters | Players and Coaches are Schedule's tabs (display capitals, ink underline) in their own row, Price changes at its end. The filters are Schedule's filled segment. |
| Rule 20: phone head | The deadline and countdown run the page's width on the whole backdrop, under the title. |
| A foot bar only for a filled key | None: the page has no filled key. |

## What the page holds, and where

| Part | 1440 | 390 |
|---|---|---|
| Top bar, Stats on | Home's | Home's two nav rows |
| Title | head, left | head, first line |
| Deadline and countdown | head, right, on the brush stroke or the bands | across the page on the whole backdrop |
| Players \| Coaches, then Price changes › | a row of tabs, the link at its end | the same row |
| Role: All, Top, Jungle, Mid, Bot, Support | first in the filter row, icon and name | one row of six, the name under each icon |
| Team, Max price, Span | Pick Team's quiet key, label then value | with Sort, four across |
| Sort | the column heads | the fourth picker |
| Totals \| Per game | a filled segment, Totals underlined | half a row |
| Find a player | outlined field, last in the row | the other half |
| The list, 20 rows | every column of the approved picture, in its order | rows |
| A row | rank, role icon, team bar, crest, code, name, price, move chip, Form, Owned, **Pts**, then Games, K, D, A, Gold lead at 15, Solo kills, First blood, Deathless, Quadras, Steals | rank, role icon, bar, code, name; under it price, move, Form, Owned; the sorted figure large; the arrow |
| A row that is yours | left bar and lifted ground | the same |
| The sorted column | a quiet bar down the list, its head underlined in ink with ▼, its figures in the wide face | the same bar near the row's end |
| The opened row | not needed | row 4: eight label and figure pairs under it, the arrow turned down |
| 1–20 of 104 and the pages | under the list | under the list, eight cells 44 high |
| Riot's notice | foot | foot |

## Left out

- **The hangul beside the title** (통계): no hangul in the interface.
- **The sponsor slot** in the old top bar: no sponsors.
- **The old top bar** (LCK, the Live dot): Home's bar, with Schedule and the region switcher.
- **The red rise and blue fall** (Craig, 16 Nov): the look sets green and red on a flat chip in both regions.
- **Prices in 억**: ₩ and €, as the brief.
- **The white card under the table and the grey page**: no card; rules on the ground.
- **The dot on your own players**: rule 13's bar and lifted ground say it.
- **Crests on the phone's rows**: no room at 22px, so the code stands alone (rule 5).

## Decided

- **No filled key.** The page has no main act; every filter and picker is quiet.
- **The deadline is added to the head** on fixes-2's word; the approved picture has none.
- **The opened row is one that is not yours** (row 4 in both regions), so the two marks are not confused.
- **The opened row's arrow turns down**; closed rows keep Schedule's ›.
- **K, D and A stay three columns at 1440**, since any column sorts; in the phone's opened row they are one pair, 75/15/66.
- **Zeros**: pale sky at two-thirds strength on the LCK, the LEC's quiet navy; both checked on the lifted ground.
- **The move chip shows the figure alone** (▲ 0.5), as the approved picture; the price beside it carries the currency.
- **Phone, Form and Owned carry their word in each row** (`Form 11.0`, `46% owned`), since the column heads are gone.
- **LEC, off key**: the grey ‹ fell to 4.2:1 at the left edge, so there it is quiet by weight alone.
- **LEC data**: 20 players from the 2027 rosters, same shape; the nine in the set carry its figures. The count is 102, made up, so both regions have six pages.

## Could not square

- **Form's two rules.** The set's Faker (11.0) and Caps (11.5) are points a series; every other row is the old figure halved, as fixes-2 says. So Chovy, three points ahead on the season, shows 10.2 below Faker.
- **README v look**: the README binds red rise, blue fall "for every screen"; look.md says green and red. The look won.
- **README v spec**: none found. The spec's `No players`, `—` for no games, and academy players last are other states, not drawn.
- **The phone reviewer's third point** (role strip and Sort staying put while the list scrolls) is not in fixes-2 and is not done.

## Checked

By script, in both regions at 1440 and 390: nothing wider than the window, no text spilling its cell, no overlap, nothing under 12px, no hangul, fonts loaded; every text 4.5:1 or better (lowest: LCK 5.1, LEC 4.6); role icons 20px or more, crests 22px or more; phone keys 44 high. The opened row ends at 845 of the phone's first 844. The LCK's rows match the approved file's data line for line.

## Three weakest things

1. **The LEC's lifted rows are loud.** Eight of the twenty are yours, and Leagues' pale fill on the gradient makes the list look striped.
2. **The phone spends 470px before the first player** (two nav rows, head, tabs, three filter rows), and nothing stays put as the list scrolls.
3. **The phone's second line is tight** where a row has a move chip: Form and Owned sit about 6px apart.
