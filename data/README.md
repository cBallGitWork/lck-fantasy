# data

Seed data held per region, competition and season: teams, kit colours, stages. Data, never constants in code. Each region is one folder, `data/<region>/`, such as `data/lck/`; a new region is a new folder, not new code (#374).

- `invites.json`: how many personal invites to the closed tests Craig can make, across every region (spec/10, The road to launch). `convex/signIn/invites.ts` reads it.
- `cheer-lines.json`: the draft cheer and jeer lines (spec/14, Lines), each waiting for Craig's approval once an admin loads them (`convex/following/lineStore.ts`).
- `testManagers.json`: the test managers (spec/10, The road to launch): how many play each competition in the sim and in January, their favourite-team and country weights, the made-up names they show in tables, and how they play. `convex/admin/testManagerStore.ts` reads it.
- `countries.json`: the fixed list a manager picks a country from (spec/09, Signing up), each by its ISO code. `shared/countries.ts` reads it.
- `flags/<country>.svg`: each country's flag, for its country league and a manager's flag (spec/16, Flags), by the country's name in lower case with hyphens (`united-kingdom`), shared by every region. `src/parts/display/Flag.tsx` draws them; 22 countries are drawn so far, and a country with none shows a dashed box.
- `lck/2025/`: the LCK's 2025 from Oracle's Elixir, the season before 2026 for the sim's first prices (its own README). `tests/support/oe2025.ts` reads it.
- `lck/2026/`: the LCK's 2026 from Oracle's Elixir and Leaguepedia (CC BY-SA 3.0), the sim's plan and the season they make (its own README). `convex/world/simSeason.ts` reads it; `tests/support/leaguepedia2026.ts` reads Leaguepedia's pages.
- `lck/birthdays.json`: each rostered player's and coach's birthday, by handle, from Leaguepedia's Players table (CC BY-SA 3.0), for everyone in `rosters-2027.json`, fetched 25 Dec 2026 by `node scripts/fetch-birthdays.mjs data/lck/teams.json data/lck/rosters-2027.json data/lck/birthdays.json`; run it again when the rosters change. The coaches are from 1 Dec 2026's fetch, by hand from now on. Leaguepedia has none for Ssong, Edgar and KT's academy player Hwichan, so they get no cake. `shared/birthday.ts` reads it (spec/13, Birthday week).
- `lck/crests/<code>.svg`: each LCK team's crest, by team code (docs/design/approved/crests/). `src/parts/display/Crest.tsx` draws them.
- `lck/legal-names.json`: each rostered player's legal name, romanised, family name first, by handle, from Leaguepedia's Players table (CC BY-SA 3.0), for everyone in `rosters-2027.json`, fetched 31 Dec 2026 by `node scripts/fetch-legal-names.mjs data/lck/teams.json data/lck/rosters-2027.json data/lck/legal-names.json`; run it again when the rosters change. Leaguepedia has none for KT's academy player Hwichan, so his card shows none. The coaches aren't in it yet. `shared/legalNames.ts` reads it (spec/12, Header).
- `lck/photos/<year>/split-<n>/<handle>.<jpg|png|webp>`: each player's LCK media-day portrait for the split, saved from the LCK's Flickr and served by Flol, never hotlinked (spec/13). None yet: the 2027 media days aren't shot, so cards show the crest. `src/fixtures/photos.ts` reads them.
- `lck/players.json`: a player Oracle's Elixir gives a new id in a later year's file, with his earlier ids, so the sim's first prices read his 2025 under his 2026 id. `convex/world/simSeason.ts` reads it.
- `lck/rosters-2027.json`: each LCK team's 2027 roster, its first team and its academy (its LCK CL team), from Leaguepedia's Players table (CC BY-SA 3.0), fetched 10 Dec 2026 by `node scripts/fetch-rosters.mjs data/lck/teams.json data/lck/rosters-2027.json`; a rerun keeps each hand price (`won`). Craig checks it before first prices are written (spec/02, First prices).
- `lck/season-2027.json`: the 2027 season's settings, Split 1's gameweeks (made up until the 2027 fixtures are out, spec/10) and its first prices in won with their line, each academy player marked (`academy`), the formula's on `rosters-2027.json`, 2026 and 2025, written by `npm run prices:first`; Craig edits any price there and prices each rookie it names. `convex/world/season.ts` loads it; `shared/region.ts` reads the region's name and the season's year from it; the screens' fixtures read Week 4's deadline from it, and their made-up prices from `src/fixtures/prices.json`.
- `lck/shirts/<code>.svg`: each LCK team's shirt, by team code, viewBox 0 0 100 100, every id prefixed by team so all ten sit inline on one page. Inline them (or load IBM Plex Sans KR) so the hangul sponsor word keeps its font.
- `lck/teams.json`: each team's kit colours (primary body, secondary pattern, accent trim), by team code, and its Oracle's Elixir id, so a code finds its stored team, with its ids in earlier years' files where it had another. Their shirts are approved in docs/design/approved/shirts/ (Craig, 16 Nov 2026), with where shirts and crests show.
- `lec/`: the LEC. `crests/<code>.svg` and `shirts/<code>.svg`, each team's crest and shirt, lifted as drawn from `docs/design/approved/lec-crests/crests.html` and `lec-shirts/shirts.html` (`regions/lec-shirts.js` is cut short: its shirts have no collar or shading); the same parts draw them as the LCK's. `2025/` and `2026/`, its rows from Oracle's Elixir (its own README), which its first prices run on (`tests/support/oeLec.ts`). `teams.json`, each team's code, Oracle's Elixir id, Leaguepedia team and kit colours, read from its shirt, with `pastTeams` for 2026's guest teams; `convex/world/teams.ts` reads it. `rosters-2027.json`, each team's 2027 roster with each player's nationality, gathered 21 Dec 2026 from Leaguepedia and news reports (a signing not yet announced is `reported: true`). `schedule-2027.json`, the Winter regular season's 45 series with start, week and length. `season-2027.json`, the Winter split's gameweeks (deadline 15 minutes before each week's first series) and first prices in euros, written by `npm run prices:first -- lec`; its settings and stages are the LCK's until Craig sets the LEC's, but its Overall stays whole (spec/16). `convex/world/season.ts` loads it as `LEC_2027`; no screen shows it yet.

## Kit colour sources

Hex values are sampled from logo files, not published brand guides.

| Team | Colours | Source | Confidence |
|---|---|---|---|
| T1 | red #E2012D, black, white | Wikipedia logo SVG (docs/research/lck-team-logos-and-memes.md) | Medium |
| GEN | black, gold #AA8A00, pale gold #D2B984 | Gen.G brand guide gold, Liquipedia 2026 file | Medium |
| HLE | orange #F3741B, black, grey #BCBEC1 | Wikimedia logo SVG; black kit per thegamingwear.pages.dev | Medium |
| DK | white, black | Team site and Wikimedia logo, black only; Kia's Midnight Black and Polar White | Low: no kit source read |
| KT | red #EC1B23, black, white | Sampled from kt sports brand page | Medium |
| DNS | blue #1F4FD8, navy | SOOP's blue; no source gives the 2026 kit's colours | Low: guess, check en-freecs.shop |
| NS | red #ED1C24, black, gold #CF8F3A | Liquipedia logo; Shin Ramyun red and black (Nongshim launch, Dec 2020) | Medium |
| KRX | navy #1E2C5D, pink #E4007F | Official 2026 logo PNG; Kiwoom sponsor colours (Namu Wiki) | Medium |
| BRO | green #00563A (Liquipedia's #004B29, lifted to read on navy), orange #F37021 | Liquipedia file; orange kit accent since 2023 (Namu Wiki) | Medium |
| BFX | yellow #FFC20E, black | Crest shield yellow to orange on a black band (research note) | Low: no kit source read |
