# Regions

**Contents:** [The LEC](#the-lec) · [Weeks in the LEC](#weeks-in-the-lec) · [Leagues in the LEC](#leagues-in-the-lec) · [One account, two regions](#one-account-two-regions) · [Badges and colours](#badges-and-colours) · [Profile and following](#profile-and-following) · [Flags](#flags)

Craig's answers only, from the `/grill` of 18 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md).

Flol runs one game per region: the LCK and the LEC. Each region has its own squads, prices,
leagues and tables, on the same rules and the same pages.

## The LEC

- The LEC region opens to the public with the LEC's Spring split of 2027. Its first split, Winter
  (2026's was Versus, from mid-January), is January's closed test, beside the LCK Cup (Craig, 10
  Dec 2026). 2027 has no one-game series in the LEC, so a series' best 2 games
  ([spec/05](05-scoring.md)) holds; the series lengths are data (the LEC's 2027 format, checked
  12 Dec 2026).
- Its season is Spring and Summer. The LEC's facts (teams, rosters, dates, series length) are data
  for that region, checked when the 2027 schedule is out. In 2026 each split was a single round
  robin of best-of-threes for 10 teams, then the top 6 in a double-elimination playoff of
  best-of-fives (checked 18 Nov 2026).
- Money is in euros, on the LCK's scale. Example: `€18.5m`.
- The same pages and the same look as the LCK's, with the LEC's own culture: its own crests,
  shirts and words. No hangul and no Korean touches ([spec/13](13-korean-touches.md)).
- The LEC's crests and shirts are the approved pictures in `docs/design/approved/lec-crests/` and
  `lec-shirts/` (Craig, 17 and 18 Nov 2026); its teams' kit colours are the shirts' (Craig, 21
  Dec 2026).
- The LEC's buffs and stage values are set once Craig has reviewed the 2027 Spring schedule and
  its roadtrips (see SPEC.md, Later).

## Weeks in the LEC

- A gameweek is one LEC week, its deadline 15 minutes before its first series, as in the LCK
  ([spec/10](10-season-and-gameweeks.md)).
- LEC weeks are uneven: a team can play one series in a week and another two. Every series a
  player plays that week counts, as FPL's double gameweeks. Example: in Spring 2026's first week,
  six teams played twice and four once.
- The playoffs use the LCK's knockout rules: the team cap rises from 2 to 3, the budget to ₩110m,
  transfers are the ordinary ones and every series counts
  ([spec/10](10-season-and-gameweeks.md#knockouts)) (Craig, 21 Dec 2026).
  The values are data for the region.
- A week with no series is no gameweek: the game waits, as the LCK's does over MSI.

## Leagues in the LEC

- The same three leagues every manager joins: Overall, their country's and their favourite LEC
  team's ([spec/08](08-leagues.md)).
- Overall stays whole all year: a season table and a Spring and a Summer table, with tiers from
  the season table. No Legend and Rise.
- Private leagues belong to one region. Example: Pub League, made in the LCK, takes only LCK
  teams; its code joins no LEC team. The cap of 25 private leagues counts per region.

## One account, two regions

- One Flol account plays both regions. Each region has its own team: its name, squad, favourite
  team, leagues and ranks. The country is the account's, set once ([spec/09](09-onboarding.md)).
- A manager starts their second region from the region switcher in the header: they pick a squad
  (with Auto-fill), press Save, and a short sheet asks only for a team name and a favourite team.
  Sign-in, country and the 16-or-over tick are already on the account. They join late as in FPL.
- The sheet is the first sign-up sheet's on the region's colours: team name, favourite team (no
  default) and `You can't change your favourite team after your first deadline, <deadline>.` A late joiner's favourite team can change until
  their first gameweek starts, as in FPL (Craig, 30 Nov 2026).
- On Save team, one cheer with no hangul: `Baron Steal EU is in. FIGHTING!` (the team's own name),
  then the region's Pick Team with the saved team (Craig, 30 Nov 2026). `FIGHTING!` stays,
  though the voice allows `!` only in 화이팅! (Craig, 30 Nov 2026): its build lets the voice check pass it.
- Each region has its own address: flol.gg/lck and flol.gg/lec. A shared link opens its own
  region. The region's address is its Home (Craig, 9 Dec 2026).
- Bare flol.gg is the home page: it says what Flol is and sets the two regions side by side, so a new
  visitor picks LCK or LEC. A signed-in manager skips it and lands on the region they last played.
- Each region shows Flol's badge for it, its deadline with its date (`Wed 3 Feb 7:45am`), its last
  finished week's top scorer in each role with his own points, the week's series, and one filled key,
  in the same orange: `Pick your LCK squad`, `Pick your LEC squad`. Below are three steps with an
  example week (Craig, 31 Dec 2026, over 29 Nov's chooser; one orange, 30 Dec 2026).
- Each key opens that region's pick-a-team page, not its landing page ([spec/09](09-onboarding.md)).
- A visitor back with a squad started in this browser sees it there, with the picks and the money
  left, and `Finish your LCK squad` (Craig, 31 Dec 2026).
- A region by invite only reads `Opens in spring`, and its key opens its Schedule (Craig, 31 Dec 2026).
- The region switcher is two keys, LCK and LEC, in the top bar on every page. A visitor sees it too
  (Craig, 29 Nov 2026). Each shows the time left to its league's next deadline, so a manager playing both
  sees both from any page (Craig, 1 Jan 2027).
- The league's own page reads as its league in the top bar: `LCK` in the LCK, `LEC` in the LEC
  (Craig, 24 Dec 2026; was `Schedule` in both, 29 Nov 2026).
- Signed in with no team in a region, a manager sees a short bar there, Stats and the league's page, with
  no name until the team is saved (Craig, 29 Nov 2026; no own name, 24 Dec 2026). A `Settings` key
  sits where the name would, opening Settings' Account part alone (Craig, 29 Dec 2026).
- Times read the same in every league, as the LCK's (`Sat 23 Jan 4:45pm`): one format, never one per
  region (Craig, 30 Nov 2026).
- The pictures are `docs/design/approved/home-page/` (Craig, 31 Dec 2026) and, for the switcher,
  `docs/design/approved/regions/` (Craig, 30 Nov 2026), and for the sheet, `docs/design/approved/sign-up/`
  (Craig, 31 Dec 2026).

## Badges and colours

- Each region has Flol's own badge, never Riot's logos, and no banner (Craig, 29 Nov 2026). Each
  calls back to its league's first mark: the LCK's to OGN's Champions Korea star, with a magpie;
  the LEC's to the EU LCS shield. The LEC's reads `Europe`, never EMEA.
- The badge shows on the home page and in the switcher's keys, not beside a page's title (Craig,
  30 Nov 2026).
- The LEC's colours are its own: a near-black indigo ground, orange where you act (the LCK's too since 30 Dec 2026) and teal title bands (Craig, 29 Nov 2026, from the LEC's broadcast).

## Profile and following

- One profile per manager. Its top shows each region they play, with its tier and Overall rank.
  Example: LCK Diamond II, 2,104th · LEC Gold I, 18,330th. A manager in one region shows only
  that one.
- The top's region halves are its tabs: the shown region's team, leagues and History sit below. The
  profile opens on the viewer's region if the manager plays it; switching a half switches the
  page's region, not the viewer's own (Craig, 30 Nov 2026). A manager who plays only another region
  opens on that region (Craig, 9 Dec 2026). Example: from the LCK, an LEC-only manager opens on
  their LEC team.
- Follows belong to the person: following a manager follows them in both regions. The feed, cheers
  and jeers are per region: the feed shows the region you're in ([spec/14](14-following.md)).

## Flags

- A manager's country flag shows by their team name in league tables and on their profile, in
  both regions.
- A player's nationality flag shows by his name in the player list and the player pop-up, in the
  LEC only. Each player's nationality is data. A player with none stored shows no flag, and the
  load raises an admin alert to fill it in (Craig, 9 Dec 2026).
- Where flags show and don't (Craig, 30 Nov 2026). A manager's: league tables and the profile, and
  not the Following feed or the top bar. An LEC player's: the Transfers list, the Stats table and
  the pop-up, and not the Rift's shirts, the short card, a league table's Captain column, Compare,
  Price changes or Series. An LCK player has no flag anywhere.
