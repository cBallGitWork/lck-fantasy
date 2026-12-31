# Season and gameweeks

Craig's answers only, from the `/grill` of 11 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md).

**Contents:** [The season](#the-season) · [The road to launch](#the-road-to-launch) · [Stages and their settings](#stages-and-their-settings) · [Gameweeks](#gameweeks) · [Knockouts](#knockouts)

## The season

- The LCK Cup 2027 is played as a closed test, beside the LEC's Winter split (Craig, 18 Nov
  2026: "a good test of 2 regions at same time"); it was dropped on 16 Nov 2026.
- The real test is the main season's knockouts: Road to MSI and the LCK playoffs.
- The main game splits into Split 1 and Split 2, and buffs reset at the split, the way FPL's chips
  reset at GW19.
- Road to MSI counts in Split 1's table.

## The road to launch

Craig, 18 Nov 2026.

1. **A simulated season** on staging, which can be wiped and rerun, never touching the real
   game's data ([spec/15](15-beta-testing.md)). No separate sim site: staging takes every merge
   and runs the sim; the testers' live site is the other (Craig, 21 Dec 2026).
   - It replays the LCK's whole 2026 season under 2027's format: Split 1 with Road to MSI, Split 2
     with Legend and Rise, the playoffs. Buffs reset at the split and prices refresh.
   - Prices come from the approved formula ([spec/02](02-prices-and-budget.md)) run on 2025's
     data, as if 2026 were starting.
   - Time moves like a Championship Manager save: an admin's **Next day** plays one match day
     and its deadline when it comes; a week runs over several presses, so points and tables are
     seen updating mid-week. **Play to end** runs the rest without stopping.
   - Each game replays its 2026 timeline through the live-points path at speed, about a minute a
     game, so points tick live, then turn final.
   - It is played by 1,000 test managers and Craig. Test managers have mixed styles (chases form,
     loyal to one team, the cheap stars, close to random); each makes transfers, takes the odd
     −6, picks a Captain and plays buffs.
   - It is done when it runs a whole season with no errors or alerts left open, every week's
     points match the backtest's own scorer re-derived for every test manager, and Craig says the
     weekly loop feels right.
2. **Two closed tests from mid-January 2027**, two regions at once: the LEC's Winter split (from
   15 Jan) and the LCK Cup. Live data and live points from day one. Up to 50 people Craig
   invites, each by a personal link, and 1,000 test managers play; sign-up is closed to everyone
   else. Some play both regions, some one each. The cap of 50 is a setting.
   - Both regions are on the site at once, at their own addresses with the region switcher
     ([spec/16](16-regions.md#one-account-two-regions)). If the switcher isn't ready by 15 Jan, the
     LEC opens alone on the testers' site and the LCK Cup joins once it is (Craig, 21 Dec 2026).
   - The LEC's test runs to its final on 14 Mar 2027. Its playoff gameweeks are added once Riot
     publishes their dates (Craig, 21 Dec 2026).
   - The LCK Cup is the LCK region's own split, with its own buffs and its own first prices from
     the formula on the 2027 rosters ([spec/02](02-prices-and-budget.md)) (Craig, 21 Dec 2026).
   - The Cup's play-in and playoffs are knockout weeks ([Knockouts](#knockouts)); its group weeks,
     Super Week's best-of-fives included, run on the normal rules (Craig, 21 Dec 2026). The Cup's
     format is data. Checked 21 Dec 2026: two groups of five, two weeks of best-of-threes, a Super
     Week of best-of-fives, a double-elimination play-in, then double-elimination best-of-five
     playoffs; its dates are not yet announced (2026's ran 14 Jan to 1 Mar).
3. **Public launch in spring**, if the tests go well: the LEC's Spring split and the LCK's Split
   1 open together, the site open 3 weeks before spring starts. January is too soon: opening 3
   weeks before 15 Jan would mean promoting over Christmas.
   - Everyone starts fresh: January's teams, leagues and ranks are wiped before launch (Craig, 21
     Dec 2026).

## Stages and their settings

- Each stage (groups, Road to MSI, play-in, playoffs) has its own rule settings, held as data per
  competition, never in code:
  - how a gameweek is grouped;
  - how a player's series in one gameweek count;
  - the budget, on or off;
  - the cap on players from one team;
  - transfers;
  - which buffs can be played.
- The values are set when the 2027 fixture dates come out, not before.
- A setting changes only before a gameweek's deadline. Each gameweek keeps the settings it ran
  under, so a closed gameweek's points never move.

## Gameweeks

- By default a gameweek is one LCK week.
- Each split starts at Week 1 again (Craig, 26 Dec 2026). A page that can show weeks of more than one
  split names the split too, `Split 2 Week 1`; one about the split being played says `Week 1`.
  Example: a manager's History runs `Split 1 Week 11`, then `Split 2 Week 1`.
- Its deadline is 15 minutes before its first series.
- Dates go by the competition's own clock, not UTC: a game at 00:30 KST on 1 January belongs to
  the new year's season (Craig, 9 Dec 2026).
- A gameweek is live from its deadline and final once its last series is final; then its auto-subs
  settle and its ranks lock (Craig, 9 Dec 2026).
- A series counts in the gameweek it is played, as FPL counts a moved fixture (Craig, 8 Dec
  2026). Example: HLE v KT is postponed from week 3 to week 4's Monday, so their players have no
  series in week 3 and two in week 4.
- In every week, regular or knockout, each series a player plays counts, each scoring its best 2
  games (Craig, 8 Dec 2026). Example: Wednesday and Saturday series both count.
- A series played before the season's first deadline counts for nobody: the season scores from
  gameweek 1's deadline (Craig, 8 Dec 2026).
- If the LCK moves a gameweek's first series, the deadline moves with it, still 15 minutes before,
  as FPL. Saves made before the new deadline stand (Craig, 8 Dec 2026). Example: week 4's first
  series moves 2 hours earlier, so its deadline does too.

## Knockouts

Knockouts run in the same game, on the same tables. Settled at the `/grill` of 13 Nov 2026, with
each value held as a stage setting:

- A knockout gameweek is one LCK week, as in the regular season, with its deadline 15 minutes
  before that week's first series. It is never one bracket round.
- The cap on players from one team (the coach counts) is 2 in the regular season and 3 in the
  knockouts. Three is the most, since three teams of three fill all 9 slots. Example: in the
  final week, 3 T1, 3 Gen.G and 3 HLE is a legal squad.
- The final week keeps the cap at 3, though only 2 teams play: 6 of the 7 starters can score, the
  same gap for everyone (Craig, 21 Dec 2026).
- The budget stays in the knockouts but is raised, so a squad from the few good teams left is
  affordable ("Final 3 means all good teams", Craig): ₩110m against the regular ₩100m, in every
  knockout stage of both regions (Craig, 21 Dec 2026).
- Transfers are the ordinary ones: 1 free a week, banked up to 3, each extra −6 (Craig, 21 Dec
  2026; they were unlimited) ([spec/03](03-transfers.md#knockouts)).
- When these limits rise, each manager is told once, in a pop-up
  ([spec/12](12-pages.md#the-playoffs-pop-up)) (Craig, 31 Dec 2026).
- No bigger bench in the knockouts, and no free sale of a knocked-out team's players: transfers
  and Remake cover them (Craig, 21 Dec 2026).
- Every series a player plays that week counts, each scoring its best 2 games
  ([spec/05](05-scoring.md)). Example: a team plays Bo5s on Wednesday and Saturday, so both
  count.
