# src/screens

One folder per screen in the site map (`docs/design/site-map.html`), named as it is there, each with the approved picture in `docs/design/approved/<name>/`. Each `index.tsx` is the screen's route (`src/app/router.tsx`).

So each screen's issue touches only its own folder:

- A screen imports from `src/parts`, `src/rift`, `src/theme`, `src/fixtures` and `src/paths` (and `convex/squads` and `convex/signIn` for the guest squad's rules), never from another screen.
- Its page is a `PageFrame` with `screen` set to its folder's name; `src/app/router.test.tsx` checks only that.
- Every class in its CSS starts with its folder's name: `.points`, `.points__side`, `.points--live` (`screens.test.ts`).
- Its files are named one way: the screen's own CSS and tests after its folder (`points.css`, `points.test.tsx`), a component's CSS after the component (`TransferCard.css`). A unit with tests of its own may have its own test file beside the folder's, named after it (`PointsCard.test.tsx`, `double-captain.test.tsx`).
- Its page lives in `XPage.tsx`, X its screen's name (`PointsPage.tsx`; the front door's `FrontDoorPage.tsx`); where the page splits the state it holds from what it draws, the drawn half is `XView.tsx` (`HomeView.tsx`). `index.tsx` is the route only: it reads the address and the data, then draws the page.
- Every component file is PascalCase, named after what it exports (`TransferCard.tsx`, `Side.tsx`); a hook's file is named after the hook (`useLeagues.ts`).
- Its logic (the functions that work things out, with no drawing) lives in `rules.ts`, its types in `types.ts`, its made-up data in `fixtures.ts`.
- Every word it shows lives in its `words.ts`.
- Its own tests and its own made-up data live in its folder; data two screens share goes in `src/fixtures/`.
- Links go through `GoLink`, `ArrowLink` or the parts' `go` props, typed by `src/paths.ts`.

- `home/`: Home, your team's name as its title.
- `pick-team/`: Pick Team.
- `transfers/`: Transfers.
- `points/`: Points, your team's name as its title.
- `leagues/`: Leagues and one league's table (`/leagues/$leagueId`), with the league forms as sheets over it.
- `stats/`: Stats.
- `live/`: Live.
- `series/`: one series (`/series/$seriesId`).
- `compare/`: two players side by side.
- `perfect-game/`: the week's best team.
- `price-changes/`: the week's new prices.
- `settings/`: Settings.
- `lck-hub/`: the LCK hub: fixtures, results, standings, teams.
- `player-card/`: the full player card (`/player/$playerId`).
- `coach-card/`: the full coach card (`/coach/$coachId`).
- `profile/`: a manager's profile (`/manager/$managerId`).
- `following/`: the managers you follow.
- `help/`: Help (`/help`): the guide a page at a time, and Rules from the game's own data.
- `legal/`: Privacy (`/privacy`) and Terms (`/terms`), `docs/legal/`'s text as plain pages, with no picture (spec/12, Settings).
- `admin/`: the admin section (`/admin`), behind the admin password: Sim (the sim's date, Next day, Play to end), Alerts and Report (the end-of-season report), a plain page with no picture (Craig, 19 Nov 2026).
- `not-found/`: any address no route takes, such as `/nope`: the normal frame, `No such page` and `Home ›`, with no picture (#536).
- `pick-team-signed-out/`: the front door (`/create-team`, picture `front-door/`): pick a squad as a guest, Auto-fill, kept in the browser (`guestSquad.ts`), and the two sign-up sheets on Save team (spec/09).
