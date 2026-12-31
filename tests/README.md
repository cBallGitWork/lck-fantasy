# tests

Tests that cross features, such as the signed-out pick to sign-up path and the price backtest, and the repo-wide checks: the Broadcast voice, the glossary and the design lint.

- `signUpPath.test.ts`: the signed-out pick to sign-up path: pick, Auto-fill, kept in the browser, then Save team makes the entry in its three leagues (spec/09).
- `pricesBacktest.test.ts`: the price formula over the LCK's 2026: first prices against Craig's squads, then the season replayed through each deadline's move (spec/02).
- `narrowWindows.test.ts`: the app in a browser (Playwright's, or the machine's Chrome) on the dev server: Pick Team's Rift view at 320 and 390 with no sideways scroll and every key 44 each way, Pick Team at 200% zoom on a 1440 desk with nothing overlapping, every page's top bar inside 320 and 720, and no route wider than the window at 390, 900 and 1024.
- `browser.test.ts`: what only a browser shows, on the dev server: a trailing slash opens the page, a first visit puts focus on its h1 with no `No such page` in the tab, and a page whose script fails keeps the top bar and Try again; Enter joins or creates a league; a deleted league's address goes to your leagues; Copy link and Copy code copy; My profile opens your own page and Back returns; a long team name is cut in the top bar with its ▾ showing; deleting a league and picking in Compare never lose focus; Settings' banner preview keeps its height.
- `transfersScroll.test.ts`: where Transfers' windows scroll to, on the dev server: a phone's list starts at its first player opened, filtered or searched; `×` on one of yours in it leads to his Put back; what a press leads to stands clear of the foot; a desk's page stays put; a deadline passing puts the list back on All roles; the made-up week's own confirm is the newest, and undone.
- `leaguesTable.test.ts`: a league's table, on the dev server: every column inside it at each desk width, a press anywhere on a row opens the manager's page, and Find me brings your row into view.
- `homeMore.test.ts`: Home's More, a series live, is the 14px its picture draws, on the dev server.
- `stylesOrder.test.ts`: the base styles load before every part's, on the dev server and in a production build, and a screen's own after the Rift's.
- `voice.test.ts`: no words file uses a word from the Broadcast voice's Never table (`.claude/agents/broadcast.md`), an em dash in a sentence, a `!` but 화이팅's, or a US spelling.
- `seasonJson.test.ts`: the season file's writer (`scripts/seasonJson.mjs`): one line a part where it fits.
- `matchDay.test.ts`: which series hold a release to the live site (`scripts/matchDay.mjs`): the region's own day, and one that ran past midnight.
- `designLint.test.ts`: the slop lint (`scripts/design/lint.mjs`): a passing and a failing page per rule, its levels and exit codes, and Flol's approved pictures clean under `.studio/design.json`.
- `glossary.test.ts`: no words file uses a word from SPEC.md's Glossary Not column.
- `pageHold.test.ts`: what stands on screen between two pages with a slow server, frame by frame: the page you are on until the next can draw, the next one's title over quiet bars past the hold, the second of two links, and a page that sends on never seen.
- `support/oe2025.ts`: the LCK's 2025 games from `data/lck/2025`, for the sim's first prices in its tests, kept out of `convex/`.
- `support/oe2026.ts`: the LCK's 2026 rows and games from `data/lck/2026`, for the sim's tests, kept out of `convex/`.
- `support/leaguepedia2026.ts`: Leaguepedia's 2026 LCK pages from `data/lck/2026`, by page key, for the sim's tests, kept out of `convex/`.
- `support/oeLec.ts`: the LEC's 2025 and 2026 rows from `data/lec`, which its first prices run on, kept out of `convex/`.
- `support/loadingPage.tsx`: a page that loads before it draws, in the app's own frame, where `browser.test.ts` sees where focus goes.
- `support/files.ts`: every file under a folder, for the checks that read the source.
- `support/browser.ts`: the app on its dev server and a browser to open it in, for the tests on the dev server.
- `support/slowConvex.ts`: a made-up Convex deployment answering a page's queries as late as a test says, and a manager signed in to it.
- `support/wordsFiles.ts`: every `words.ts` under `src/`, its shown strings read through the TypeScript AST, and a whole-word matcher.
