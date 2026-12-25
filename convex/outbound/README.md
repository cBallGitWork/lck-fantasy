# convex/outbound

Every call that leaves the server: email, the stats sources, the model API.

- `fetchOk.ts`: a fetch with a time limit that throws when the answer isn't OK, naming who answered and the status.
- `healthchecks.ts`: each scheduled job's ping to its Healthchecks check, ok or failed, once the deployment setting `HEALTHCHECKS_PING_URL` is set.
- `email.ts`: one email to the admin through Resend; its key and addresses are deployment settings. `email.setup.ts` sets them in tests.
- `liveFeed.ts`: one read of Riot's live feed for a game, every 10-second window since its last, handed to `convex/feeds/live.ts`.
- `schedulePage.ts`: each competition's league page on lolesports.com, every 15 minutes (`convex/crons.ts`), handed to `convex/feeds/schedule.ts`.
- `settledStats.ts`: the hourly cron's run (`convex/crons.ts`): for each season due, Oracle's Elixir's file from Google Drive, its league's rows kept as it streams, new games loaded, then Leaguepedia's page for each game without one; every failure an admin alert.
