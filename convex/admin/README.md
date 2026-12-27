# convex/admin

Admin tools: the server's one clock, the sim's Start, Next day, End of week, Play to end and Wipe, alerts, test managers, the sim's check and end-of-season report; corrections, moving a series, re-running a job.

- `access.ts`: who may use the admin section: a signed-in account named in `ADMIN_ACCOUNTS` on the deployment, its Convex Auth ids comma separated (#617). `access.setup.ts` signs a test in as the admin.
- Next day, End of week, Play to end and setting the sim's clock are refused (`notSim`) on any deployment not marked as the sim (`clock.ts`'s `requireSim`, #617).
- `alerts.ts`: admin alerts, each a stored row on the admin's list with its kind (`alertKinds.ts`), what it names, its season where it has one, and open until an admin closes it; the first of a region's match day also emails the admin, tried again when it fails (spec/11, Live; #401, #708). Its table is `alertTables.ts`, held apart from schema.ts.
- `forfeits.ts`: `enterForfeit`, an admin entering a forfeited series: its coaches score the win and loss with no games played (spec/05; #661).
- `pageErrors.ts`: `reportPageError`, a page error in a manager's browser stored as a `pageError` alert naming its page, cut short, each stored once an hour and the hour's total capped (#620).
- `backtestScorer.ts`: the backtest's scorer, a manager's week re-derived by code apart from the game's, for the check (#401).
- `seasonCheck.ts`: the sim's check: the game's week against the backtest's, each difference a points mismatch alert (#401).
- `playerMoves.ts`: `movePlayer`, an admin moving a player to another team mid-split: from the gameweek being picked for, his price rows show the new team at his price; a squad holding him keeps him over the cap until its next confirm (spec/01; #663).
- `priceSpread.ts` and `seasonReport.ts`: the end-of-season report on the Report tab: the season's open alerts and the site's own, its mismatches, the price spread and moves (#401, #768).
- `clock.ts`: the one clock every server read and write takes its "now" from: real time on the real site, the stored moment on the sim (`FLOL_SIM=true`), which Next day, End of week and Play to end move (#398).
- `sim.ts`: the admin's Sim page: the sim's date, and Next day, End of week and Play to end, each saying the series it plays and the deadlines it passes (#398). A press books its jobs one after another, the day's points waiting for its replays, and Play to end moves a deadline at a time, so test managers make every week; neither key works until the last press is done (#768).
- Start, on the same page, begins a loaded run: the clock at its season's start and up to 1,000 test managers signed up. Wipe clears the run, which is then loaded again before the next Start (#768).
- `wipe.ts`: `wipeSeason`, one wipe in batches: a season's teams, squads, leagues, points and test managers go; its prices and gameweeks, and real managers' accounts, stay. On a sim site the games, prices, gameweeks, the season's alerts and the clock go too. No key runs it on the live site: before the public launch it is run by hand for each region, `npx convex run admin/wipe:wipeSeason '{"competition": "LCK", "year": 2027}'` against the live deployment (#742).
- `simLoad.ts`: the steps that load the 2026 sim's snapshot into a deployment, run by `scripts/load-sim.mjs` on staging and by `sim.test.ts` in memory (#624), and those that load a real season (`seasonLoadSteps`, #893), run by `scripts/load-season.mjs`.
- `spark.ts`: a Spark hunt's throwaway accounts, each a manager with a team, made and cleared by `scripts/cortana.mjs`; refused on any deployment without `FLOL_SPARK=true`.
- `teamNames.ts`: `resetTeamName`, an admin resetting an offensive team name to a plain stand-in, such as `Team 48213`, as FPL (spec/09; #42), and `clearBanner`, an admin emptying an offensive banner and keeping the team name (spec/12, spec/13; #584). `renameLeague`, an admin renaming an offensive private league (spec/08; #652).
- `testManagers.ts`: a test manager's week, in one of four styles: his squad, transfers, Captain and buff, by the rules a manager's are (#400).
- `testManagerRoll.ts`: who each test manager is, the same every run: his style, a made-up manager and team name, his country, his favourite team in each region, and which competitions a run gives him (#400).
- `testManagerStore.ts`: `addTestManagers` signs up a run's test managers, from data/testManagers.json's `sim` or `january` plan, through Save team's own store, a batch at a time (#400). `testManagerStore.setup.ts` is its test world.
- `testManagerDeadline.ts`: each test manager making his week at each deadline through a manager's own saves, by his style; a save the rules refuse raises an admin alert (#645).
- `testManagerLeagues.ts`: the private leagues test managers make, 3 to 200 each, and spec/15's set cases in each big one: a late joiner, a removed member and a tied pair (#388).
- `testManagerLeagueStore.ts`: those leagues made through the Leagues page's own saves once the last test manager signs up, and each gameweek's late joins and removals (#388).
- `testManagerTables.ts`: the test managers' tables.
