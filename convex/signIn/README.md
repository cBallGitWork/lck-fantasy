# convex/signIn

Google and Discord sign-in (ARCHITECTURE.md), and turning a squad picked signed out into an entry.

- `providers.ts`: which sign-ins are open: Google or Discord once its two keys (`AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, say) and Convex Auth's own three are set on the deployment (`signInOpen`). Convex Auth itself is `convex/auth.ts`, its routes `convex/http.ts`.
- `autoFill.ts`: fills a guest's empty slots with a valid squad under budget (spec/09).
- `invites.ts`: the closed tests' personal invites (spec/10, The road to launch): Craig makes them up to data/invites.json's cap and sees which are used; while a season's `signUpOpen` is false, Save team signs up only an account holding one.
- `frontDoor.ts`: what the front door shows a visitor: the players and coaches at the prices Save team buys them at, the teams, the squad rules and the deadline the new team first scores from (spec/09).
- `signUp.ts`: what a Save needs to become an entry, and its first Captain.
- `writeLimits.ts`: how often one account may write (#617): squad saves, transfers, league writes and new teams, each a count over hours held in the season's `writeLimits`; a write over its limit is refused `tooManyWrites` with when to try again. Each write's last window is kept in `accountWrites`. `writeLimits.setup.ts` sets a limit in tests.
- `store.ts`: Save team stored (`saveNewTeam`): the manager, the entry and its picks at that moment's prices (written by `squads/storedWeek.ts`'s `writeWeek`), its first Captain, a favourite team from its own region's teams, and its three leagues, its store (`storeNewTeam`) shared with the test managers' sign-up; a second region signed up the same year keeps the account's country (spec/16); the short sheet's Save team (`saveSecondTeam`, spec/16) adds a second region's entry to the account's manager, who keeps their country and Terms; `hasTeam` for log-in. Save team, `hasTeam` and the league calls read the account from the sign-in (`signedInAccount`), as the weekly saves do, never from an argument. `store.setup.ts` is its test world, its squad and named picks shared with the weekly saves' tests; its name's two dots keep it out of the deployment.
