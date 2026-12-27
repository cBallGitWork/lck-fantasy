# Prices and budget

**Contents:** [Money](#money) · [First prices](#first-prices) · [Price moves](#price-moves) · [Selling](#selling)

Craig's answers only, from the `/grill` of 12 Nov 2026 and chat on 13 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md).

## Money

- Money is shown as ₩ then m, to one decimal, as FPL shows £ and m: `₩18.5m` (Craig, 16 Nov 2026;
  it was 억). As a guide: a budget of ₩100m, stars at about ₩18–20m, first-team picks from ₩6m, academy players ₩5m (Craig, 17 Nov and 24 Dec 2026). The values are data per
  competition, set before each split. The approved pictures still show 억; read it as ₩ and m.
- The money a manager has left is labelled Budget, not Bank, on every page (Craig, 23 Dec 2026).
- The coach (the team) has a price, like a player ([spec/01](01-squad-and-slots.md)).
- Knockout stages can lift the budget through their stage settings
  ([spec/10](10-season-and-gameweeks.md)).

## First prices

- A formula proposes each player's and coach's first price from last season's data, then an admin
  adjusts them by hand before the competition opens.
- The season file is the truth for prices: reloaded before the season opens, a price row it no
  longer has is removed. A row for a week already played is kept, with an admin alert (Craig, 9 Dec
  2026).
- An admin's player move stands when the season file is loaded again (Craig, 23 Dec 2026). The file
  still sets his price; a later split's prices name his team afresh. Example: an admin moves Zeus to
  T1, and a file still listing him with Hanwha Life leaves him at T1.
- A rookie with no data is priced by hand. Until Craig does, he takes a stand-in price: the formula's
  on the record of whoever played his role for his team in the last two seasons (Craig, 24 Dec 2026).
  Example: Sharvel is priced as a Gen.G jungler, on Canyon's record there.
- One command writes the formula's prices into the competition's data file (such as
  `data/lck/season-2027.json`); Craig changes any price there, and prices each rookie, before the
  competition opens. There is no admin screen for it (Craig, 10 Dec 2026).
- The formula reads each team's roster for the season, who plays for whom and who is academy,
  fetched from Leaguepedia's team pages into the data the way the last season's were. Craig
  checks the rosters before the command runs (Craig, 10 Dec 2026).
- The LCK Cup opens on the formula's prices too, from the last two seasons (for 2027's Cup, 2026
  and 2025). Split 1 then starts on fresh prices, as each split does (Craig, 10 Dec 2026).
- A player signed mid-split is off sale until an admin prices him, then on sale from the next
  transfer window (Craig, 8 Dec 2026).
- A player with no LCK data from last season, because he played in another league, is priced by
  hand too, weighing his team's strength; how is set closer to the time (Craig, 8 Dec 2026).
  Example: Peyz, Kanavi, Scout and Effort for 2026.
- The formula is a mix of data and hand work (Craig, 14 Nov 2026): it sets a base, and Craig then
  sets each price by hand. Prices stay data he can edit, per competition.
- The base weighs the player's own record and his team's strength, and is not a straight line: the
  best team's top players cost more, as they get the Captain most weeks (Craig, 17 Nov 2026).
- The goal (Craig, 17 Nov 2026): a normal squad is 2 stars, 1 or 2 mid-priced and the rest cheap.
  Three stars force the rest to be the worst players. The
  [draft](../docs/research/prices-formula.md) is backtested against these squads.
- The top price is ₩20m, a round number (Craig, 24 Dec 2026), and Chovy is the dearest: he is the
  bigger name. Faker is ₩15m (Craig, 17 Nov 2026).
- Coaches can't be Captain, so they can't cost as much as the top players (Craig, 17 Nov 2026).
- No gap under the stars: prices run on up to the top (Craig, 24 Dec 2026, over 17 Nov's gap).
- More of a straight line than a curve; the base weighs last season more than the one before
  (Craig, 17 Nov 2026).
- Each role's ten starters, and the ten coaches, have different prices, ₩0.5m apart at least,
  so the bottom teams are separated too (Craig, 17 Nov 2026).
- The budget is ₩100m. The first-team floor is ₩6m; academy players are ₩5m, cheaper than every
  first-teamer, and can fill the bench (Craig, 17 Nov 2026).
- Tier lists and bookmakers' odds near the season's start refine the list (Craig, 17 Nov 2026).
- The top coaches are priced a little higher than the others (Craig, 13 Nov 2026): in the 2026
  backtest Gen.G's coach scored 6.8 a series, among the top five picks, against 4.5–5.9 for the
  rest.

### The formula

Craig approved the second draft ([docs/research/prices-formula.md](../docs/research/prices-formula.md),
17 Nov 2026) on 18 Nov 2026, then a ₩20m top and no gap on 24 Dec 2026, after the sim's first
split. Every number below is a setting, data per competition; the LEC's
are set the same way for its Winter test.

1. **Own record:** points per series, 75% last season and 25% the one before, scaled 0 to 1 (the
   10th percentile and below is 0, the best is 1).
2. **Team strength:** his current team's share of series won, weighted the same way, scaled 0 to
   1. Tier lists or bookmakers' odds can replace it before the season.
3. **Blend:** 55% own record, 45% team strength.
4. **Line:** the blend against the best, to the power 1.1, mapped from ₩6m to ₩20m and rounded
   to ₩0.5m.
5. **The dearest:** no player the formula prices reaches one set by hand at the top: he is ₩0.5m
   under him at least.
6. **Different prices:** each team's most-played player in a role is its starter. The ten
   starters of a role, and the ten coaches, are at least ₩0.5m apart, from the cheapest up.
7. **Coaches:** a line of their own on their own points, the worst ₩6m to the best ₩16.5m.
8. **By hand:** Chovy ₩20m, Faker ₩15m, academy players ₩5m; a rookie with under 10 series.

## Price moves

- Each split starts from a fresh set of prices, set like the first ones; team value resets
  ([spec/03](03-transfers.md), Craig, 17 Nov 2026).

- Prices move once a week, at the deadline.
- A move follows big swings in transfers first, then recent points, and is down when relatively
  few managers own the player, since that means his price is too high.
- Moves are driven by demand, form and ownership (Craig, 14 Nov 2026), as in the
  [draft](../docs/research/prices-formula.md), one move a week at most, in the order below.
- A pick rises when net transfers in reach 5% of managers in a week, and falls at 5% net out. One
  owned by under 2% of managers, with form not above his price, falls. Both thresholds are data
  (Craig, 14 Nov 2026).
- Form is points per series over his last 2 gameweeks (Craig, 19 Nov 2026), put through the
  same line as first prices.
  A gap of ₩1m or more between form and price moves him that week (Craig, 24 Dec 2026).
- Weeks his team had no series are skipped: a bye in week 4 leaves form on weeks 1 and 3
  (Craig, 8 Dec 2026).
- Prices don't move at a split's last deadline, as the next split brings fresh prices
  (Craig, 8 Dec 2026).
- No price falls below a floor. An academy player's floor is the academy price, ₩5m
  (Craig, 8 Dec 2026). Example: an academy mid at ₩5.2m can fall back to ₩5m.
- The coach moves by the same rule, on its own score.
- A move is ₩0.1m to ₩0.3m, by how strong the signal is (Craig, 24 Dec 2026, over 19 Nov's flat
  ₩0.2m). The low-ownership move is ₩0.1m.

  | Move | Gap between form and price | Net transfers, of managers |
  |---|---|---|
  | ₩0.1m | ₩1m or more | 5% |
  | ₩0.2m | ₩3m or more | 10% |
  | ₩0.3m | ₩5m or more | 15% |

- The next sim starts on these prices and moves; one already running keeps those it started with
  (Craig, 24 Dec 2026).
- Each week the signals are read in order, and the first that moves him decides: net transfers
  of 5% in or out; then form; then low ownership. Demand beats form: Kiin's form
  says rise, but 6% of managers sold him for bad fixtures, so he falls ₩0.1m (Craig, 19 Nov
  2026).
- Form moves only a pick who played that gameweek; transfers and ownership count every week.
- A Limitless week is invisible to prices: its transfers count for no move, and ownership reads
  the squad saved before it (Craig, 21 Dec 2026) ([spec/06](06-buffs.md#limitless)).
- A player who hasn't played yet can't take the low-ownership move down (Craig, 8 Dec 2026).
  Example: a rookie owned by 1% before his first series stays at his price. Example: DRX have a
  bye, so DuDu's form doesn't move him that week.
- Form reaches back into an earlier split of the same season when he has played under 2 gameweeks
  this split, never into last season; a rookie's form uses only the gameweeks he has played.
  Example: after week 1 Peyz's form is week 1 and his last gameweek of last split (Craig, 19 Nov
  2026; not last season, 27 Dec 2026). Form is the rule's own word: no page names it (Craig,
  27 Dec 2026).
- "Managers" in the 5% and 2% thresholds means every manager with a saved squad in that
  competition at the deadline, as FPL counts every team (Craig, 19 Nov 2026).
- A new manager's first squad is not transfers in: only changes to a squad saved at the last
  deadline count. It counts towards ownership. Example: 400 managers join in week 3 and 120 pick
  Faker: no transfers in, 120 more owners (Craig, 30 Nov 2026).
- Transfers in an unlimited week (a split's opening week, a Remake week) count towards the 5%
  like any other (Craig, 30 Nov 2026).
- Prices don't move at a split's first deadline: the first move comes at its second, as FPL holds
  prices until gameweek 1 is played (Craig, 30 Nov 2026).
- A move lands straight after the deadline. Example: at week 4's deadline it reads the transfers
  made for week 4, the owners at that deadline and form up to week 3, and the new price shows at
  once, for week 5's transfers (Craig, 30 Nov 2026).
- Move sizes, what each takes, weights and the floor are data. Help explains a
  move in plain words with one example, not the formula ([spec/12](12-pages.md), Craig, 17 Nov 2026).

## Selling

- A player or coach sells as in FPL: his buying price plus half of any rise since, so a ₩0.2m
  rise gives ₩0.1m; a fall is taken in full, at his current price (Craig, 8 Dec 2026, over
  14 Nov's full current price). Example: bought at ₩15m, Faker rises to ₩15.4m and sells for
  ₩15.2m; had he fallen to ₩14.6m, he sells for ₩14.6m.
- Split 2's team is picked from scratch at its fresh prices, so nothing from Split 1 carries into a
  sale ([spec/03](03-transfers.md#between-the-splits), Craig, 24 Dec 2026).
