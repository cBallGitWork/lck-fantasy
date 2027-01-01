# src/screens

One folder per screen in the site map (`docs/design/site-map.html`), named as it is there, each with the approved picture in `docs/design/approved/<name>/`. Each `index.tsx` is the screen's route (`src/app/router.tsx`).

A new screen, or a new thing on one, starts at [docs/design/ui-guide.md](../../docs/design/ui-guide.md).

So each screen's issue touches only its own folder:

- A screen imports from `src/parts`, `src/rift`, `src/theme`, `src/fixtures`, `src/paths` and `shared/` (and the `convex/` rules a screen shows, such as the guest squad's), never from another screen.
- Its page is a `PageFrame` with `screen` set to its folder's name; `src/app/router.test.tsx` checks only that.
- Every class in its CSS starts with its folder's name: `.points`, `.points__side`, `.points--live` (`screens.test.ts`).
- Its files are named one way: the screen's own CSS and tests after its folder (`points.css`, `points.test.tsx`), a component's CSS after the component (`TransferCard.css`). A unit with tests of its own may have its own test file beside the folder's, named after it (`PointsCard.test.tsx`, `double-captain.test.tsx`). What a folder's tests share is in `<folder>.setup.tsx` (`pick-team.setup.tsx`).
- Every word it shows lives in its `words.ts`.
- Its own tests and its own made-up data live in its folder; data two screens share goes in `src/fixtures/`.
- Links go through `GoLink`, `ArrowLink` or the parts' `go` props, typed by `src/paths.ts`.

- `chooser/`: the home page at bare flol.gg, on a site that opens both regions (`src/app/router.tsx`; picture `home-page/`): what Flol is and the two regions; a signed-in manager goes on to their region. In dev, with `FLOL_REGIONS=lck,lec`, `/?state=back`, `back-lec`, `spring`, `first`, `over` or `loading`.
- `landing/`: what a visitor sees at the region's address, where a manager has Home (`src/app/router.tsx`): what Flol is, four steps and the key to the front door; in dev, `/?state=visitor`.
- `home/`: Home, your team's name as its title.
- `pick-team/`: Pick Team.
- `transfers/`: Transfers.
- `points/`: Points, your team's name as its title.
- `leagues/`: Leagues and one league's table (`/leagues/$leagueId`), with the league forms as sheets over it.
- `stats/`: Stats.
- `live/`: Live.
- `series/`: one series (`/series/$seriesId`), with its Events and Player stats tabs.
- `compare/`: two players side by side.
- `price-changes/`: the week's new prices.
- `settings/`: Settings.
- `lck-hub/`: the LCK hub: fixtures, results, standings, teams.
- `player-card/`: the full player card (`/player/$playerId`).
- `coach-card/`: the full coach card (`/coach/$coachId`).
- `profile/`: a manager's profile (`/manager/$managerId`).
- `following/`: the managers you follow.
- `help/`: Help (`/help`): the guide a page at a time, and Rules from the game's own data; their words in `guide/words.ts` and `rules/words.ts`.
- `playoffs-popup/`: the playoffs pop-up, over whatever page a manager is on, once a split (`src/app/router.tsx`; spec/12); in dev, `/?state=playoffs`.
- `legal/`: Privacy (`/privacy`) and Terms (`/terms`), `docs/legal/`'s text as plain pages, with no picture (spec/12, Settings).
- `admin/`: the admin section (`/admin`), for a signed-in admin account (#617): Sim (the sim's date, Next day, End of week, Play to end), Alerts, Report (the end-of-season report), Cheer lines, Top-ups, Streams, Corrections and Stats file, a plain page with no picture (Craig, 19 Nov 2026).
- `not-found/`: any address no route takes, such as `/nope`: the normal frame, `No such page` and `Home ›`, with no picture (#536).
- `pick-team-signed-out/`: the front door (`/create-team`, picture `front-door/`): pick a squad as a guest, Auto-fill, kept in the browser (`guestSquad.ts`), and the two sign-up sheets on Save team (spec/09).
