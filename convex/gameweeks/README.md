# convex/gameweeks

Gameweeks, deadlines and settling a gameweek.

- `weekPoints.ts`: a manager's gameweek points by the game's own scoring, with the Captain's and the buff's shares.
- `starAndFlop.ts`: effective ownership, and the gameweek's star and flop (spec/12, Home).
- `seriesLine.ts`: the Series page's `You · Average` line: a manager's points from one series beside the average manager's (spec/12, Series page).
- `weekAverage.ts`: Points' week Average and the average Captain's, over every manager whose team scores that week (spec/12, Points).
- `pointsStore.ts`: the Series line and Points' breakdown and averages, read from stored games and the season's scoring table (#503).
- `deadlineTables.ts`: the tables stored once at a deadline, held apart from schema.ts: each entry's tier then, and the price move run after it.
- `yourWeek.ts`: a manager's own week on Points: three Stars, the Flop, three Killers and both Overall tier gaps (spec/12, Points; spec/08).
