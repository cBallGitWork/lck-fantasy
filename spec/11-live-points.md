# Live points

Craig's answers only, from chat on 11 Nov 2026 and the `/grill` of 13 Nov 2026. Where this file
is silent the rule is FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open
questions are in [docs/to-grill.md](../docs/to-grill.md).

## Live

- The beta has live points: "we really need live in some way" (Craig, 13 Nov 2026). They run
  from the first day of the January tests (Craig, 18 Nov 2026).
- They come from Riot's unofficial live stats feed and are shown as provisional. Riot has never
  allowed fan use of it and can switch it off ([research](../docs/research/live-data-sources.md)).
- Live points show only the lines the feed carries: kills, deaths, assists, gold lead at 15,
  multikills, first blood and the coach's team objectives. Solo kills and steals are added when
  the series is final ([spec/05](05-scoring.md)).
- First blood waits for the final stats when the feed can't tell it: two kills in one reading, or a
  reading that started mid-game (Craig, 8 Dec 2026).
- Deathless is added when the game ends, never while it is live, as a later death would take it
  back (Craig, 8 Dec 2026).
- Each game's id for the feed is read from lolesports.com's own schedule pages, which carry
  every game's id before it starts (Craig, 13 Nov 2026). Leaguepedia does not hold these ids.
  No second public source was found. Riot's schedule API is not used: its key is Riot's own
  site's, not ours.
- If the feed is switched off before a series starts, there are no live points for it; final
  points still arrive.
- Gold lead is read at 15:00, a scoring value held as data per competition. The multikill
  timers (10 seconds between kills, 30 for a penta) are LoL's own rule, fixed in code (Craig,
  18 Nov 2026).
- A game whose settled stats have no gold figures takes each player's gold lead from the live
  reading caught at 15:00; with no such reading the gold lead is 0. An admin alert names the game
  either way. Example: the file leaves game 2's gold blank, so Faker's +400 at 15:00 live is his
  gold lead (Craig, 30 Dec 2026: "Use the live reading").
- A player with no same-role opponent in the feed shows 0 for gold lead, and an admin alert names
  the game and the player, so it is fixed before the series turns final (Craig, 18 Nov 2026).
- Live points move within a minute: Flol reads the feed once a minute for each live game, a
  setting held as data per competition. Example: a kill at 12:04 shows by about 12:05 (Craig,
  18 Nov 2026).
- The feed counts as down after 3 minutes with no new reading while a game is live, also data
  per competition, so a pause doesn't set it off. Example: G2 v Fnatic game 2, no reading from
  18:00 to 21:00 (Craig, 18 Nov 2026).
- A game is read from its series' scheduled start, but counts as down only once its first
  reading has come and 3 minutes then pass with nothing new. A game that never starts raises
  nothing. Example: T1 v Gen.G at 17:00; game 2 starts at 18:00 and raises no alert before then
  (Craig, 30 Nov 2026).
- A feed that went down is still checked; when readings come back, live points carry on by
  themselves, with no admin step (Craig, 9 Dec 2026).
- A game that never starts stops being read once its series is over on the schedule page (won,
  or all its games done), or 6 hours after the series' scheduled start if it isn't over by then.
  The 6 hours is data. No alert either way. Example: T1 beat Gen.G 2-0, so game 3 is read no more
  (Craig, 2 Dec 2026).
- If the feed dies mid-series, points already shown stay at the last reading, under the Not
  final tag, until the final points land; nothing new is added. Example: Caps on 9 at 18:00
  stays on 9 (Craig, 18 Nov 2026).
- An admin alert is a stored row on an admin-only page, plus one email to the admin through Resend,
  at most one per region per match day (Craig, 9 Dec 2026): the first alert of the day sends it,
  later ones only add rows (Craig, 18 Nov 2026). An email that fails to send is retried a few
  times, and until one gets through, the day's later alerts still try to send (Craig, 9 Dec 2026).
- A game a load can't place in a series raises an admin alert naming its game id (Craig, 9 Dec
  2026).

## Final

- Final points come from settled data: Oracle's Elixir's daily file, plus Leaguepedia's match data
  for solo kills and steals.
- A series turns final 3 hours after it ends. If the settled data isn't in by then, the series
  stays provisional until it lands.
- A remade game replaces the one it remakes: only the remake counts, as the LCK's result does
  (Craig, 8 Dec 2026).
- A player is known by Oracle's Elixir's player id, not his name. Renamed between days, he keeps
  his picks, price and points, shown under the new name (Craig, 8 Dec 2026).
- Corrections aren't expected: the stats come from the game itself (Craig, 13 Nov 2026). One that
  lands still counts until the gameweek is final; after that the week's points and ranks never
  move, as FPL freezes a finished week (Craig, 8 Dec 2026). Example: a series' kills corrected in
  the next day's file rescore it while its week is open, and change nothing once the week is
  final.

## What moves when

- League ranks move once per series, when it turns final. Example: T1 v Gen.G ends at 7pm KST;
  the tables move at about 10pm. On the sim, whose series are final at once, they move as each series
  ends its replay (Craig, 23 Dec 2026: "should update after every series").
- Prices move only at the gameweek deadline, never daily ([spec/02](02-prices-and-budget.md)).
