# Architecture

**Contents:** [Services (Craig's)](#services-craigs) · [Libraries (Claude's)](#libraries-claudes) · [Deploys](#deploys) · [Data](#data) · [Where code lives](#where-code-lives)

How the product in [SPEC.md](SPEC.md) is built.

**Who decides:** Craig picks the services, because they cost money and are hard to leave. Claude
picks the libraries inside them, because they are cheap to change. Both are written here with a
reason, and a change to either changes this file.

## Services (Craig's)

"Same as draft" (Craig, 11 Nov 2026): the services his Premier League draft product runs on.

| Job | Service | Why |
|---|---|---|
| Backend | [Convex](https://docs.convex.dev): database, live queries, timers, sign-in | live points reach browsers with no extra service; deadlines and price changes are timers saved with the data; one vendor, on the Pro plan since 2 Dec 2026 (usage past its allowance is billed); Craig and Claude already know its rough edges |
| Pages | Vercel, Pro plan | staging runs on Craig's Pro team; how it deploys is under [Deploys](#deploys) |
| Sign-in | Google and Discord, through Convex Auth (Craig, 13 Nov 2026) | no passwords to keep, and no sign-in email to break across devices |
| Email | Resend, for the opt-in deadline reminder and weekly recap | the free plan's 100 emails a day is the limit to watch at launch |
| LCK stats, live | Riot's unofficial live stats feed, shown as provisional; game ids read from lolesports.com's schedule pages (Craig, 13 Nov 2026; Leaguepedia lacks them) | free and works without a key; unsupported, and can be switched off. GRID, the official partner, is commercial and not asked ([research](docs/research/live-data-sources.md)) |
| LCK stats, settled | Oracle's Elixir's daily CSV, plus Leaguepedia's match data for solo kills and steals (Craig, 13 Nov 2026) | free for fans; Oracle's Elixir has the 15-minute stats, Leaguepedia the lines it lacks. Unchecked: whether Leaguepedia holds solo kills and steals, how fast it lands, and whether it needs a bot login ([research](docs/research/live-data-sources.md)) |

## Libraries (Claude's)

Chosen with the first code (13 Nov 2026), each with a reason. The starting point is the draft
product's set, because it is proven on these services.

| Library | Why |
|---|---|
| Vite with React | a fast dev server and a plain static build, which is all Vercel needs |
| TanStack Router | typed routes, so a link to a screen that doesn't exist fails the typecheck |
| Convex's React client | the live queries that carry live points to the browser |
| Convex Auth | Google and Discord sign-in inside Convex (#42); each provider opens once its keys are set on the deployment |
| Vitest with `convex-test` | game rules test as plain functions, and Convex functions run in memory, with no deployment |
| happy-dom | a browser page in a test, for the few that must mount a screen with its effects running, which a server render never runs (#1252); lighter than jsdom; dev only |
| TypeScript, ESLint | strict types and lint, both in `npm run verify` |
| Papa Parse | reads Oracle's Elixir's daily CSV, quoted fields included, with errors reported, not skipped (#36) |
| Playwright | drives Chrome for Forge's QA panel walk tool (`scripts/qa-walk.mjs`); dev only |
| `pretendard` | the look's text face (`docs/design/plate.md`, Type), served by the site in a variable weight, so no page waits on another host for its words; free (OFL) |
| `@fontsource-variable/unbounded` | the look's display face, served by the site the same way; free (OFL) |
| `@fontsource-variable/cinzel` | the region badges' Roman capitals at the chooser's size (`docs/design/approved/regions/`, The badges), served the same way and fetched only with the chooser's script; free (OFL) |

`convex/_generated/` is the output of `npx convex codegen`, run against the deployment, and is
committed; never edit it by hand (its headers still say `npx convex dev` until the next run). The
rules are pure functions; Convex functions run in memory under `convex-test`.

## Deploys

Staging is the Vercel project `flol-staging`, deploying `main` only with `npx convex deploy --cmd
'npm run build'`: the pages build against the deployment `perfect-otter-50`, then the Convex
functions go up to it. Settings, by name only: on Vercel `CONVEX_DEPLOY_KEY` (the deploy sets `VITE_CONVEX_URL`
for the build), `FLOL_REGIONS`, the regions the site opens (`lec`, or `lck,lec`; unset, the LCK), each with its own season's
year where they differ (`lck:2026,lec:2027`), and `FLOL_YEAR`, the season of any that names none (2026 is the LCK's simulated
one; unset, 2027), both read as the pages are built; on the Convex deployment `ADMIN_ACCOUNTS`, the admins' account ids (comma separated; /admin shows a signed-in
account its id), and sign-in's
`SITE_URL`, `JWT_PRIVATE_KEY`, `JWKS` and each provider's `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
`AUTH_DISCORD_ID` and `AUTH_DISCORD_SECRET`. `vercel.json` sends every address to the app, so a
refresh or a shared link opens its page.

The live site, the testers', is the Vercel project `flol-live` (https://flol-live.vercel.app) on the deployment
`beaming-bass-3`, with the same Convex settings. A merge never changes it: `release.yml` releases `main` by hand, with
`FLOL_REGIONS` set in that file ([docs/PIPELINE.md](docs/PIPELINE.md#releasing-to-the-live-site)).

The sim is the Vercel project `flol-sim`.

Spark, the bug hunt (`/spark`), calls its own database, never staging: `oceanic-gerbil-527`, the `dev/spark` deployment
in the `flol-staging` project (Craig, 22 Dec 2026). Its settings are `FLOL_SPARK`, which alone lets run accounts be made,
and `FLOL_SIM`, which stops every outside call; it pauses itself past 20,000 calls a day. Before a hunt, from the checkout:
`npx convex deployment select flol:flol-staging:dev/spark`, then `npx convex dev --once` to put that checkout's code on it.

## Data

[docs/data-model.md](docs/data-model.md) is the model, approved by Craig on 14 Nov 2026. Two rules are fixed:

- FPL's structure is the model for the game. The LCK's facts (teams, players, stages, formats,
  dates) are data held per competition and per season, never hardcoded, so the LCK Cup, the
  splits and later the LEC are rows, not code.
- Every stat a feed sends is kept as it arrived, so scoring can be re-run when a rule changes.

## Where code lives

Each folder has a README saying what goes in it.

| Folder | What lives there |
|---|---|
| `convex/` | The schema (`schema.ts`), Convex Auth (`auth.ts`, `auth.config.ts`) and its web routes (`http.ts`), the server's timed jobs (`crons.ts`), and helpers every folder shares (`helpers.ts`, and `refusal.ts`, a refused call's error). |
| `convex/world/` | The real world, for every region: competitions, seasons, stages, teams, players, contracts, series, games, lineups. Filled by feeds, corrected by an admin, never written by the game. A region is a data folder (`data/<region>/`), never code here. |
| `convex/feeds/` | One adapter per stats source (Oracle's Elixir, Leaguepedia, the live feed). Each maps what the source sends into `convex/world` and `convex/stats`, and keeps the raw payload. |
| `convex/stats/` | Per-player stats for each game, as the feed sent them, plus the latest live reading. |
| `convex/scoring/` | Scoring rules as data, the engine that turns stats into series points, and the re-score. |
| `convex/gameweeks/` | Gameweeks, deadlines and settling a gameweek, each entry's gameweek points stored. |
| `convex/squads/` | A manager's entry: picks, lineup, captain, bench, auto-subs, transfers, buffs, prices. |
| `convex/leagues/` | Global, supporter and private leagues, and their tables. |
| `convex/following/` | Follow requests, blocks, the feed of followed managers, and cheers and jeers. |
| `convex/profile/` | A manager's public page: head, leagues, History, Transfers and any past gameweek's team, and a half for each region they play. |
| `convex/settings/` | The Settings page, for the signed-in manager alone: what they have saved, and Save, every setting at once. |
| `convex/signIn/` | Google and Discord sign-in, and turning a squad picked signed out into an entry. |
| `convex/admin/` | Admin tools: the server's one clock, the sim's Start, Next day, End of week, Play to end and Wipe, alerts, test managers, the sim's check and end-of-season report; corrections, moving a series, re-running a job. |
| `convex/outbound/` | Every call that leaves the server: email, the stats sources, the model API. |
| `shared/` | What the server and the app both import, so `convex/` never imports `src/`: the region the page's address names, out of those the site opens, with its name, address and season label read from its data (`region.ts`), money, counts, `sum`, `addTo`, `seeded`, lengths of time (`time.ts`), a zone's calendar (`zone.ts`), an invite's link (`invite.ts`), birthday week (`birthday.ts`), how a typed team name or banner is kept and checked (`names.ts`), the countries a manager picks from and the one a time zone is in (`countries.ts`), a Google Drive file's id from its pasted link (`driveFile.ts`) and the Terms' version (`legal.ts`). |
| `src/` | Every screen's path (`paths.ts`) and the folders below. |
| `src/app/` | The app's entry (`main.tsx`), Convex and its sign-in around the app (`app.tsx`), Convex's client keeping a left page's answers for a while (`keepingClient.ts`), the page you are on held up until the next can draw (`hold.ts`), which is read out of sight to learn what it asks (`Rehearsal.tsx`), the layout a page loads on (`PageLoading.tsx`), page errors sent to the admin (`pageErrors.ts`), its routes (`router.tsx`), the page shown when one fails (`ErrorPage.tsx`) and the dev states page. |
| `src/theme/` | Every colour, font, size, gap and width, as tokens; nothing else holds a colour. |
| `src/fixtures/` | Made-up data the screens are built on until the backend wires real data. |
| `src/testing/` | Test helpers: a part or screen rendered to HTML or text inside the app's router. |
| `src/server/` | A manager's open week read from the backend, for the squad pages to draw (`MyWeek.tsx`), and the shapes they share (`week.ts`); the break between two splits, for every page that changes in it (`betweenSplits.ts`, `BreakWeek.tsx`); a manager's leagues with their season tables, for Leagues and Points (`leagues.ts`); a gameweek's games as they stand, its live ones laid over the stored (`liveWeek.ts`, `useShownWeek.ts`), and a manager's week scored on them, for Points and Live (`myPoints.ts`); a game's scoring lines and length in words (`games.ts`), the week's Average, Highest and effective ownership (`weekFigures.ts`); a player's or coach's card (`card.ts`, `useCard.ts`, `CardSeries.tsx`); the streams an admin keeps (`streams.ts`); a save made as the sign-in runs out, sent again after Log in (`logInToSave.tsx`); and the clock a page counts down by (`useClock.ts`). Builds on `src/rift` and `src/parts`. |
| `src/screens/` | One folder per screen in the site map (`docs/design/site-map.html`), named as it is there. |
| `src/rift/` | The Rift view: the map, the starters on it, the bench beside it, the role icons, the list a squad is picked from, and the squad pages between the splits. Builds on `src/parts`; parts never import it. |
| `src/parts/` | Parts shared by two or more screens: the top bar and page frame, tables, tabs, tags, keys, modal, menu, form fields, states, the full card, in `frame/`, `controls/`, `display/`, `card/`, `text/` and `util/` (`src/parts/README.md`). |
| `data/` | Seed data held per competition and season: teams, kit colours, stages. Data, never constants in code. |
| `tests/` | Tests that cross features: a replayed gameweek, the signed-out pick to sign-up path. |
| `qa/` | The QA tester's regression pack: its cases as a CSV, each citing the spec answer it checks, and the same as a spreadsheet; `scripts/regression-pack.mjs`, in verify, checks the CSV. |
| `docs/design/approved/` | One folder per screen with the picture Craig approved. An approved picture binds the layout. |
| `spec/` | One file per feature, Craig's answers only. |
| `docs/` | Decisions, research, design proposals, the data model. |
| `scripts/` | Checks and one-off tools run from the command line. |
| Forge's kit | The files `.studio/kit.json` lists: hook helpers and checks every studio project shares, copied from the private `cBallGitWork/forge` repository at the commit it names. Change them there and copy the kit in again (`node bin/copy-kit.mjs <this checkout>` in Forge); `scripts/studio-kit.mjs`, in verify, fails a copy edited here (11 Nov 2026). |

The rules:

- A feature's server code, its tests and its fixtures sit in its one `convex/` folder.
- `convex/world` and `convex/stats` never import from the game's folders (`squads`, `leagues`). The game reads the real world; it never writes it.
- `convex/feeds` shapes what a stats source sends; `convex/outbound` fetches it. Only `convex/outbound` leaves the server.
- A screen never imports from another screen (src/screens/README.md).
- Every word a player reads on a screen lives in that screen's `words.ts`, next to its code; words two screens share, such as the Captain's C, live in `src/parts` or `src/rift`. Moved one screen at a time, Pick Team first (Craig, 18 Nov 2026).
- A screen's CSS classes start with its folder's name (`.points__side`); a test fails on any other.
- Before adding a helper or a fixture, search for its home and reuse it.
