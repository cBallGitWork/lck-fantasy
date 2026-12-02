# convex/outbound

Every call that leaves the server: email, the stats sources, the model API.

- `healthchecks.ts`: each scheduled job's ping to its Healthchecks check, ok or failed, once the deployment setting `HEALTHCHECKS_PING_URL` is set.
- `email.ts`: one email to the admin through Resend; its key and addresses are deployment settings.
- `liveFeed.ts`: one read of Riot's live feed for a game, handed to `convex/feeds/live.ts`.
- `schedulePage.ts`: each competition's league page on lolesports.com, every 15 minutes (`convex/crons.ts`), handed to `convex/feeds/schedule.ts`.
