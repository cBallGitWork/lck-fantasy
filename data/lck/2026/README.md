# The LCK's 2026, for the simulated season

`oe-2026-lck.csv` is the LCK's rows (league `LCK`, 14 Jan to 13 Sep 2026: the Cup and Rounds 1 to 4) from
Oracle's Elixir's 2026 match data file, downloaded 12 Nov 2026, header kept and nothing else changed. Data by
[Oracle's Elixir](https://oracleselixir.com/tools/downloads).

The simulated season ([spec/10](../../../spec/10-season-and-gameweeks.md#the-road-to-launch),
[spec/15](../../../spec/15-beta-testing.md)) replays it, read by the same loaders as live data
(https://github.com/cBallGitWork/lck-fantasy/issues/399).

`leaguepedia-2026-lck.json.gz` is Leaguepedia's "V5 data:" page for every game in `oe-2026-lck.csv` (502, the Cup
included), by page key (`LOLTMNT03 337058`, the game id with a space for the `_`): each page's match JSON as the page
holds it, whitespace dropped, read by `convex/feeds/leaguepedia.ts` for solo kills and steals. Fetched 1 Dec 2026
through Leaguepedia's public API (https://lol.fandom.com/api.php), gzipped as the JSON is 62 MB, by
`node scripts/fetch-leaguepedia.mjs data/lck/2026/oe-2026-lck.csv data/lck/2026/leaguepedia-2026-lck.json.gz`. Data by
[Leaguepedia](https://lol.fandom.com), CC BY-SA 3.0; the match data is Riot's.

`rounds-2026.json` is the knockout stages' matches by round, from the same series, which Schedule lists before a stage starts.
`schedule-2026.json` is every series of Leaguepedia's `LCK/2026 Season` (188, the Cup included, showmatches left out) with
its scheduled start in UTC, from Leaguepedia's MatchSchedule table, fetched 27 Dec 2026 by
`node scripts/fetch-schedule.mjs "LCK/2026 Season" data/lck/2026/schedule-2026.json`. Each sim week's deadline is 15 minutes
before its first scheduled series, not its first game's actual start (spec/15, The clock; Craig, 27 Dec 2026, #698). Data by
[Leaguepedia](https://lol.fandom.com), CC BY-SA 3.0.

Both files load into a deployment with one command, its deploy key set (#624):

```bash
CONVEX_DEPLOY_KEY='prod:perfect-otter-50|...' npm run sim:load -- perfect-otter-50
```

`scripts/load-sim.mjs` runs the steps `convex/admin/simLoad.ts` lists: the season, the rows a match day at a time
through `convex/feeds/load.ts`'s `loadOracleElixir`, every page through `loadLeaguepedia`, and the clock set just
before gameweek 1's deadline. The deployment needs `FLOL_SIM=true`; load it after a Wipe on the
admin's Sim page, then press Start there. `convex/admin/sim2026.test.ts` runs
the same steps in memory, and after Play to end every series is final (#577); its test managers' final points
and ranks are saved in `tests/support/sim2026-final.json` (#388).

- `sim-plan.json`: the sim's stages (Rounds 1-2 and Road to MSI in Split 1, Legend and Rise and the playoffs in
  Split 2; the Cup left out), each with its settings, its teams best seed first for the two knockouts (from the results
  in `oe-2026-lck.csv`; the playoffs' are the Play-In's too, as the stage holds both) and the file's split and playoffs columns it reads from, the
  deadline's 15 minutes, the replay's pace, and 0 hours from a series' end to final, so a press's day counts once its replays have played.
- `season-2026.json`: the season the plan and the rows make, one gameweek per LCK week, and each split's first
  prices from the formula: Split 1's on 2025's rows (`data/lck/2025/`), Split 2's on 2026's Split 1 and 2025. Made by
  `convex/world/simSeason.ts`, checked by its test: change the plan, then `npx vitest run convex/world/simSeason.test.ts -u`.
