# convex/outbound

Every call that leaves the server: email, the stats sources, the model API.

- `email.ts`: one email to the admin through Resend; its key and addresses are deployment settings.
- `liveFeed.ts`: one read of Riot's live feed for a game, handed to `convex/feeds/live.ts`.
- `settledStats.ts`: the hourly cron's run (`convex/crons.ts`): for each season due, Oracle's Elixir's file from Google Drive, its league's rows kept as it streams, new games loaded, then Leaguepedia's page for each game without one; every failure an admin alert.
