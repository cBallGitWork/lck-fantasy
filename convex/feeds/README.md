# convex/feeds

One adapter per stats source (Oracle's Elixir, Leaguepedia, the live feed). Each maps what the source sends into `convex/world` and `convex/stats`, and keeps the raw payload.

- `oraclesElixir.ts`: the daily CSV into one record per game, each row kept (spec/11, Final).
- `leaguepedia.ts`: solo kills and steals from a game's match-v5 data, by participant id.
- `load.ts`: stores both, grouped into series; a load run again replaces what the same game held.
- `liveWindow.ts`: Riot's live feed windows folded into a running reading per game, provisional (spec/11, Live).
- `live.ts`: a live game watched by its feed id, each read stored in `liveFrames`, the next booked at the season's pace, the league pages read again once it ends for who won, and an admin alert when the feed goes down.
- `schedulePage.ts`: lolesports.com's league page read into each series' two teams, scheduled start and games' feed ids.
- `schedule.ts`: those series stored, each game read from its series' scheduled start on its own (its new date if postponed), and a game that never started read no more once its series is over or `stopAfterHours` pass.
- `gameTables.ts`: the stored games, held apart from schema.ts: `games`, and each game's Leaguepedia page in `gamePages`, so reading a game stays small (#785).
- `movePages.ts`: `movePages`, run once on each deployment by name, moves the pages games stored before #785 still hold into `gamePages`, a batch at a time.
- `liveTables.ts`: the live tables, `liveFrames` and `scheduledSeries`.
- `settled.ts`: settled stats on a schedule: an admin's `setOeFile` (the season's file by its Drive link or id, on Admin's Stats file tab, which `oeFile` reads; #1016), which seasons in play are due a fetch by their `settled.fetchEveryHours`, and the alerts a fetch raises (#618).
- `replay.ts`: the sim's replay: a stored game's settled stats stepped through as live feed windows, read on the sim in place of the feed, and Next day's games started one after another (spec/15, The replay).
- `fixtures/`: BRION v DRX's rows cut from the 2025 file and that series' three Leaguepedia pages (`v5-LOLTMNT03-*.json`, saved 17 Nov 2026, read by `leaguepedia.ts`), the match JSON as the page holds it: flat, with `participants` at the top, not under `info`; five live feed windows of LYON v Gen.G (Worlds 2026); and lolesports.com's LCK page (saved 2 Dec 2026, cut to four Worlds series), all for tests.

Fetching any source is `convex/outbound/`'s job; the live feed's, lolesports.com's league pages and the settled stats are built.
