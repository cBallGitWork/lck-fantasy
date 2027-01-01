# Onboarding

Craig's answers only, from chat on 11 Nov 2026 and the `/grill` of 13 Nov 2026. Where this file
is silent the rule is FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open
questions are in [docs/to-grill.md](../docs/to-grill.md).

Copies UCL Fantasy: a visitor can just pick a team, with no sign-up wall. "Its a great way to get
people in" (Craig, 11 Nov 2026). One landing page comes first and says what Flol is (Craig, 25 Dec
2026).

**Contents:** [Picking as a guest](#picking-as-a-guest) · [Signing up](#signing-up) ·
[Signing in again](#signing-in-again) · [Joining late](#joining-late) · [Later](#later)

## Picking as a guest

- The front door asks for the visitor's favourite team first, from a row of crests (Craig, 30 Nov
  2026, "Yes to all").
- A new visitor lands on the landing page: what Flol is, how it works in four steps, and one key,
  `Pick your squad`, into the pick-a-team page. With both regions open, bare flol.gg is the home page,
  whose keys go straight to picking ([spec/16](16-regions.md)). The picture is `docs/design/approved/landing/`
  (Craig, 25 Dec 2026, over 11 Nov's rule that a visitor lands straight on picking). A returning
  manager has a Log in link on both. A signed-in manager never sees it.
- Between the splits ([spec/03](03-transfers.md#between-the-splits)) nobody can pick a team, so no
  account can be made. A visitor stays on the landing page: in place of `Pick your squad` it says
  `Split 1 is over` and, once the date is known, when `Picking opens` and the next split's first
  deadline. Its crests are only the league's teams; the favourite team is chosen when picking opens.
  The picture is `docs/design/approved/landing/` (Craig, 25 Dec 2026, over the same day's page of
  empty slots, which only a signed-in manager with no team in the region still sees).
- In a split's last week, its last deadline passed and the next split's dates not out yet, a manager
  with no team that split sees the break's empty squad on Pick Team and Transfers, with nothing to
  press, until the next split has dates (Craig, 30 Dec 2026: "The empty squad").
- While sign-up is by invite only, in January's closed tests ([spec/10](10-season-and-gameweeks.md#the-road-to-launch)),
  a visitor with no invite sees `Opens in spring` in place of `Pick your squad`, so nobody builds a
  squad only to be turned away. Log in stays, and an invite link still opens picking (Craig, 30 Dec
  2026: "Opens in spring"). The pick-a-team page's own address, a league's link and `Pick a team` lead
  there too, and an account with no invite and no team sees `Opens in spring` in place of the players
  (fault fixed with Craig's go-ahead, 31 Dec 2026).
- An Auto-fill button fills the empty slots with a valid squad under budget, as UCL Fantasy and
  FPL have. It picks at random, different each press, but spends close to the budget, so it
  suggests a half-decent team (Craig, 17 Nov 2026). Of those it picks, the
  dearest start (fault fixed with Craig's go-ahead, 31 Dec 2026).
  - When no legal squad fits the money left, it does nothing and says nothing (Craig, 23 Dec 2026).
- Reset empties the squad, and `Undo` stands in its place until the next pick
  (fault fixed with Craig's go-ahead, 31 Dec 2026).
- A pick goes to his role's slot, else the Flex, else the bench. With those full, a bench player, else
  the Flex, moves up to his own role's empty slot and the pick takes his place; where nobody can,
  the page says what is left (Craig, 31 Dec 2026). Example: two Tops on the bench and no Top
  starting, a Support is picked: a Top moves up and the Support takes his bench place.
- The pick-a-team page lists the real players, prices and teams, and Save team saves for real.
  Until the server keeps a player's season points and Owned %, both show `–` and the list sorts
  by price (Craig, 10 Dec 2026).
- A player with no games yet shows a dash for points, not 0, there and on every page (Craig, 24 Dec
  2026).
- A guest's squad is kept in that browser if they leave before signing up. Example: close the
  tab, come back tomorrow, and the squad is still there. It is not entered or scored until
  sign-up.
- A kept squad that is impossible, such as 12 starters or a made-up player, is dropped and the
  pick starts fresh. A kept player who has left the roster comes back as an empty slot, the rest
  kept (Craig, 8 Dec 2026).

## Signing up

- Sign-up is asked on Save, once all 9 are picked and the squad is valid.
- The guest signs in with Google or Discord ("Continue with Google"). Flol stores no passwords
  (Craig, 13 Nov 2026: "Google only so we don't store passwords"; Discord added on his "Your
  call"). The email comes from that account.
- The windows show the nine just picked, and the favourite team's colour and crest across the top. The
  pictures are `docs/design/approved/sign-up/` (Craig, 31 Dec 2026).
- Sign-up then asks three things: team name, favourite team and country.
  The favourite team and country place the manager in their supporter and country leagues
  ([spec/08](08-leagues.md)).
- Country is picked from a fixed list, so one country is one league (Craig, 8 Dec 2026).
- Country is filled in from where the visitor is; the favourite team is the one picked at the front
  door, changeable (Craig, 9 Dec 2026). Both can
  change until the manager's first gameweek starts, then are fixed (Craig, 15 Nov 2026). The
  sheet says when: "Both lock when your first gameweek starts: Wed 20 Jan 7:45am."
- Where the visitor is comes from the browser's time zone, not its language (Craig, 9 Dec 2026).
  Example: a Korean speaker in London gets United Kingdom.
- One tick: "I'm 16 or over and accept the Terms and Privacy", unticked. Save team stays off
  until it is ticked, a team picked and a team name typed (spaces alone count as empty; Craig,
  17 Nov 2026), and the account is made on Save team, not at the Google
  or Discord step (Craig, 15 Nov 2026). The account keeps when they agreed and to which version.
- On Save team, one cheer: "Baron Steal FC is in. 화이팅!" (the team's own name; Craig, 17 Nov
  2026).
- On Save team the squad is bought at that moment's prices. If a deadline has moved prices since
  it was picked and it no longer fits, Save team stays off and the bar says by how much, such
  as ₩0.3m over, until a swap (Craig, 17 Nov 2026).
- A kept squad that a player's move has put over the team cap says `Max 2 from T1` in the bar, with
  places still empty or not (Craig, 23 Dec 2026).
- After Save team the new manager lands on Pick Team, their saved team, as FPL. Their Captain
  starts as the highest-priced starter, changeable there (Craig, 17 Nov 2026). A tie on price goes
  to the first in the lineup, top to flex (Craig, 9 Dec 2026). He is marked while they pick, the
  dearest starter so far (Craig, 1 Jan 2027).
- Team names are as in FPL: free text, need not be unique, with a length cap, and offensive names
  can be removed. Example: two managers can both be called Faker's Chair.
- In team and league names a line break becomes a space and invisible characters are removed, so
  a name that looks blank is empty (Craig, 9 Dec 2026).
- An admin removes an offensive name by resetting it to a plain stand-in, such as `Team 48213`,
  as FPL. The manager can rename it in Settings (Craig, 30 Nov 2026).

## Signing in again

- A returning manager uses the Log in link on the pick-a-team page, with the same Google or
  Discord account.
- Log in opens the sign-up sheet's first step, titled Log in: the Google and Discord keys and the
  privacy line, with no step count and no kept-squad line. Back from Google or Discord, an
  account with a team lands on Pick Team; one with no team stays on the pick-a-team page with its
  squad kept (Craig, 10 Dec 2026).
- A Discord account with no verified email can't sign up: the step says to verify the email on
  Discord or use Google (Craig, 8 Dec 2026).
- Back from Google or Discord without signing in, the sheet opens again and says so. Closing the sheet
  calls the sign-in off, however slow the connection (fault fixed with Craig's go-ahead, 31 Dec 2026).
- One email is one account, whichever way in: signed up with Google, a Discord login with the same
  email opens the same team (Craig, 8 Dec 2026).
- A guest with a saved squad who logs in to an account that already has a team gets the
  account's team; the guest squad is dropped, with no question (Craig, 17 Nov 2026).
- A manager stays signed in on that device until they sign out, as in FPL. Sign out is in
  Settings ([spec/12](12-pages.md)).
- One account may write only so often, each limit a season setting Craig can tune (Craig, 8 Dec
  2026): 30 squad saves an hour, 20 transfers an hour, 10 league writes an hour (make, join,
  rename, remove, delete, leave) and 3 new teams a day.

## Joining late

- As in FPL: a manager who joins mid-season starts on 0 points, scores from their first deadline,
  and can change their squad freely until then. Example: join in gameweek 5 and the squad first
  scores in gameweek 6 if gameweek 5's deadline has passed.
- After that first deadline they have 1 free transfer for the next gameweek, as FPL gives a late
  team, then gain 1 a week up to the cap (Craig, 8 Dec 2026). Example: join in week 5, and week 6
  has 1 free.

## Later

- A guided tour or rules walkthrough for newcomers. The beta has the Help page only.
