# convex/squads

A manager's entry: picks, lineup, Captain, bench, auto-subs, transfers, buffs, prices.

- `squad.ts`: a squad's shape, `squadProblems` (spec/01).
- `budget.ts`: money, the budget check and the money bank after transfers (spec/02).
- `autoSubs.ts`: the lineup that scores, after auto-subs (spec/01).
- `carry.ts`: the Captain, and each slot's points with the multiplier (spec/04).
- `swapGains.ts`: what each swap gained in its week, for a manager's Transfers and the Following feed (spec/14).
- `transfers.ts`: free transfers, their bank, hits, each confirmed transfer counted, unlimited and locked windows, top-ups (spec/03).
- `squadAfterTransfers.ts`: any role for any role while the squad keeps one of each, and Flol arranging it by role after (spec/03).
- `splitBreak.ts`: a new split's bank, and Flol's fix of a squad over the cap when a knockout stage ends inside a split (spec/03), run at that deadline by `capFixStore.ts`.
- `splitBreakStore.ts`: Split 2 starting on an empty pitch, its new team saved by the signed-in manager in its first week or, missed, any after it (spec/03).
- `prices.ts`: first prices from the approved formula, and each deadline's move: transfers, then form, then low ownership, one move at most, ₩0.1m to ₩0.3m, above the floor (spec/02).
- `priceMoveStore.ts`: the move run at each deadline, from stored squads' transfers and owners and form from stored games on the split's stored line, its new prices stored from the next gameweek, each run kept in `priceMoves`, form read a week and managers a page at a time; on the real site a cron runs it straight after each deadline, and an admin alert says when it can't; the sim's presses run it at each deadline they pass (spec/02).
- `priceChanges.ts`: what Price changes reads: each weekly move stored at a deadline, the gameweek's new prices beside the ones before; a price set by hand or a split's first prices aren't moves (spec/12, Price changes).
- `storedWeek.ts`: an entry's week as stored: its squad and Captain carried over each deadline of the split, never into the next (a second Captain counts only in the week he was saved for), its stage's rules, its transfer window (locked for the season's `loadingMinutes` after each deadline while next week loads; spec/03, After a deadline), free transfers and hits, and its bank as it stood at a deadline (spec/08, Tables). A Limitless week has a squad of its own beside the saved one, which the market and the tie-break still read and which is back at the next deadline (spec/06, Limitless).
- `weekStore.ts`: a manager's week saved before the deadline: transfers confirmed and undone, the lineup and Captain, a buff played or cancelled; each refusal says why. The pages call `myWeek` (the signed-in manager's open week, or with `locked` the last one while its series finish), `confirmTransfers`, `undoTransfers` and `saveTeam` (Pick Team's Save: lineup, Captain and buff together). `weekStore.setup.ts` is its test world, sign-up's (`signIn/store.setup.ts`) with one manager signed up; its name's two dots keep it out of the deployment.
- `weekPicks.ts`: All managers' counts for a gameweek kept as the week goes: each save adds the Captains and transfers it changed to the gameweek's rows (`weekPicksTable.ts`), so Home reads a few rows, never every squad (spec/12, Home; #1019).
- `buffs.ts`: buffs as data, when one may be played, and the five effects (spec/06).
- `squads.fixture.ts`: test picks, `m` for millions of won, and the settings read from the season file, shared by every convex test and the guest squad's. Test-only files carry two dots in their name, so Convex never deploys them: `*.fixture.ts` for test data.
