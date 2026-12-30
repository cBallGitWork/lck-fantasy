# convex/leagues

Global, supporter and private leagues, and their tables.

- `tables.ts`: season and split tables, FPL's tie-break, rank movement, Legend and Rise (spec/08).
- `tiers.ts`: Overall tiers, Iron to Challenger from the Overall season rank and the competition's cut-offs, the points to promote and the points clear of demotion, and the season's final tiers.
- `membership.ts`: the three leagues every manager joins, the favourite-team lock, the private league cap, and who may rename, remove, delete or leave.
- `tierPicks.ts`: Overall's Captains and buffs by tier: each tier's most picked Captain and buff from the managers' picks at a deadline (spec/08).
- `tierPicksStore.ts`: `keepTierPicks`, that count stored once after a gameweek's deadline by the job that finishes gameweeks, a page of managers a run, with the tier each manager held then (`deadlineTiers`, `tierPicks`); and `tierPicksOf`, its ten rows and the reader's own tier, for the Leagues page.
- `seasonFinishes.ts`: each manager's final Overall rank and tier, kept as the last gameweek of a season's last split turns final (`seasonFinishes`), and a manager's past seasons read from them (spec/08).
- `overallGroups.ts`: Legend and Rise kept as Split 1's last gameweek turns final, the top half of its Overall table Legend, so a manager's group is fixed for Split 2; one who joins in Split 2 is Rise (spec/08; #884). Its table is `groupsTable.ts`.
- `leagueTables.ts`: the leagues' tables, held apart from schema.ts: leagues, their members and removals, and each tab's kept table and rows.
- `store.ts`: the three leagues every manager joins, stored, and a change of favourite team or country.
- `privateLeagues.ts`: private leagues stored: made, joined, renamed, left and deleted, each run by its `page.ts` call.
- `acting.ts`: who a league action is for, the write it counts, and why it is refused.
- `rows.ts`: a league's stored rows: its members, a manager's memberships and the leagues they're in.
- `store.setup.ts`: the leagues' test world. Its `onPage` makes the private league calls the page makes.
- `wrongCodes.ts`: codes that joined nothing, counted per account, and the pause on Join once the season's `wrongCodeLimit` is reached (spec/08); a wrong code uses no league write.
- `page.ts`: the Leagues page's public calls: the signed-in manager's leagues in a season, and the private league actions, each run through `privateLeagues.ts` for the account's own entry.
- `tabs.ts`: a league's tabs and each tab's table worked out from its members' stored gameweeks (`tabTable`).
- `tableStore.ts`: every league's tables kept as rows by the job that finishes gameweeks each time a week's points are stored, and one private league's again when someone joins, leaves or is removed (#762); a table swaps to its new rows once all are written.
- `tablePage.ts`: `leagueTablePage`, a page of a kept table, page 1 round the reader's row, with the reader's row and its size: what Leagues, Home and profiles read.
- `standings.ts`: a league's table on a tab read whole from its members' stored gameweeks, which only Points still reads and which fails past about 1,365 members; the rows as a page draws them; a private league's code for members only; and `weekCaptains`, a page of managers' Captains once the deadline has passed.
- `leagues.fixture.ts`: spec/08's starting tier cut-offs, for tests only. The live cut-offs are the season's settings (`tierCutoffs`), which `keepTierPicks` reads and the preview's `src/` reads from the season file.

Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data, and `store.setup.ts`, the leagues' test world, as `convex/test.setup.ts` lists every test's modules.
