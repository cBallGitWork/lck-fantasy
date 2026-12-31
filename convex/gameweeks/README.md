# convex/gameweeks

Gameweeks, deadlines and settling a gameweek.

- `gameweek.ts`: every read of a stored gameweek row, the next one, when one ends, the one open now, and whether a deadline has passed. `gameweek.setup.ts` changes one stored gameweek for a test.
- `movedDeadline.ts`: a week's deadline moved with its first series when the league page moves a series, or first lists one earlier on the day the week opens, unless it has passed (spec/10, Gameweeks; #760, #1017).
- `entryGameweeks.ts`: each entry's gameweek points stored (`entryGameweeks`), a page of entries at a time, and an entry's season and split totals, for league tables to rank on (spec/08, Tables; #622).
- `finishWeek.ts`: the job that finishes gameweeks, on the live site's timer and in a sim press: live at the deadline, points stored each time a series turns final or is corrected, final after the last (spec/10, Gameweeks; #758); league tables kept after each storing.
- `listedSeries.ts`: the series the league page lists in a gameweek, and those still to be played or stored, which `finishWeek.ts` waits for.
- `weekPoints.ts`: a manager's gameweek points by the game's own scoring, with the Captain's and the buff's shares.
- `homeFacts.ts`: what Home alone reads of the manager's own: the team name and the deadlines to come; and the playoffs pop-up's facts and its one write (`raisedStageFacts`, `raisedStageSeen`; spec/12, The playoffs pop-up).
- `allManagers.ts`: what Home shows of every manager, one read with no sign-in that they all share (#1204): All managers' counts and the last final gameweek's star and flop, named.
- `topScorers.ts`: the top scorer in each role in the last final gameweek, his own points, for the home page at bare flol.gg; public (spec/16).
- `starAndFlop.ts`: effective ownership, and the gameweek's star and flop (spec/12, Home).
- `seriesLine.ts`: the Series page's `You · Average` line: a manager's points from one series beside the average manager's (spec/12, Series page).
- `weekFigures.ts`: a gameweek's figures over every manager in one stored row (`weekFigures`), for a page anyone can open: the Average, the average Captain, the Highest and whose, the Perfect score, and each pick's points, effective ownership and managers counting (#758).
- `raisedStage.ts`: the stage that raises a split's budget or team cap, kept on its season while it is next or on, and whether a manager is still to be told of it (spec/10, Knockouts).
- `perfectScore.ts`: the Perfect score, the most a team could have scored in a gameweek under the team cap, whatever it cost (spec/12, Pages; #892).
- `weekStats.ts`: each pick's counts for a gameweek in one stored row (`weekStatsTable.ts`), kept with `weekFigures` beside each pick's points per series (`seriesPoints`, for his card), and the season Stats reads back from them, with price moves, form and owned.
- `weekAverage.ts`: Points' week Average and the average Captain's, over every manager whose team scores that week (spec/12, Points).
- `pointsStore.ts`: the Series line and Points' breakdown and averages, read from stored games and the season's scoring table, the managers a page at a time (#503). `pointsStore.fixture.ts` is its test world, BRION v DRX as gameweek 1; test-only files carry two dots in their name, so Convex never deploys them.
- `myPoints.ts`: what Points and Live read (#515): a gameweek's played series with every pick's points, one answer for every manager, and the manager's own squad, Captains, buff and hits.
- `liveWeek.ts`: a gameweek's live games scored for every pick, those in play apart from those over, and its series on the league page's schedule (#515).
- `seasonSchedule.ts`: what Schedule reads: the season's stages and series, played and to come, and each team's roster at the week's prices; and every gameweek's deadline, for Help.
- `seriesPage.ts`: which gameweek a series' link is in, by any id it has carried, and both teams' records in the split (#515).
- `betweenSplits.ts`: the break between two splits, as every page in it reads it: the split that ended, and when the next one's transfers open; public, for the front door (spec/03, Between the splits; #948).
- `deadlineTables.ts`: the tables stored once at a deadline, held apart from schema.ts: each entry's tier then, and the price move run after it.
- `yourWeek.ts`: a manager's own week on Points: three Stars, the Flop, three Killers and both Overall tier gaps (spec/12, Points; spec/08).
