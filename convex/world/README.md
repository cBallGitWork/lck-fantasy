# convex/world

The real world, for every region: competitions, seasons, stages, teams, players, contracts, series, games, lineups. Filled by feeds, corrected by an admin, never written by the game. A region's facts are its data folder, `data/<region>/`, never code here (#374).

- `season.ts`: a competition's season from its `data/<region>/` file (its settings, splits, stages, gameweeks and prices), loaded again in place (a deadline the league has moved kept), and read back (`loadSeason`, `seasonOf`).
- `seasonSettings.ts`: the validators for a season's settings and its stages'.
- `gameweekSettings.ts`: the settings each gameweek runs under, kept apart from its row (#888), joined on as `runsUnder` (`settledGameweeksOf`, `withSettings`).
- `markets.ts`: each gameweek's market, the picks on sale at their prices as one row, written with the price rows (`storeMarkets`) and read by `marketAt` (#1205). `storeAllMarkets`, run once on each deployment by name (`npx convex run world/markets:storeAllMarkets`), writes the markets of seasons stored before; until it has, a week with none is read from the price rows and logs an error.
- `simSeason.ts`: the sim's season, the LCK's 2026 laid out as 2027's from `data/lck/2026/sim-plan.json` into `season-2026.json` (`loadSimSeason`, refused off the sim), and the rows it plays (`simRows`).
- `simPrices.ts`: a sim split's first prices and line from the formula, on the split before and 2025 (spec/15, The replay).
- `rosterPrices.ts`: a real season's first prices and line from the formula, on a rosters file and the two seasons before (spec/02, First prices); `scripts/first-prices.mjs` (`npm run prices:first`, or `-- lec` for the LEC) writes them into the region's season file.
- `season.fixture.ts`: test-only: the 2027 season file on the made-up prices the screens and tests share (`src/fixtures/prices.json`), and `LCK`, how a call names it.
- `stageTeams.ts`: a season file's list of a stage's teams checked before it is stored: the season's own, none twice.
- `teams.ts`: a team code's stored row, and each stored team's code, through data/<region>/teams.json's Oracle's Elixir ids; `storeTeams`, a season's teams stored before any game; and a player's nationality, from the region's rosters.
- `series.ts`: games grouped into series, and whether a series is final (spec/11, Final).
- `streams.ts`: a competition's streams, admin data: the region's official broadcasts in each language and the approved co-streamers, on Twitch or YouTube, each live while a series of the region is (spec/12, Live; #1030). Its table is `streamTables.ts`.
- `world.fixture.ts`: test times: an hour, and spec/11's 3 hours to final. Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data.
- `teams.fixture.ts`: test-only: a made-up LEC's teams beside the LCK's, swapped in for `teams.ts`'s codes until the LEC's teams are data (#376), and `storeTeam`, a team stored by its code.

`convex/feeds/load.ts` stores teams, players, series, games and lineups (`convex/schema.ts`).
