# Leagues

**Contents:** [Leagues every manager joins](#leagues-every-manager-joins) · [Tables](#tables) · [Legend and Rise](#legend-and-rise) · [Private leagues](#private-leagues) · [Overall tiers](#overall-tiers) · [The Leagues page](#the-leagues-page)

Craig's answers only, from chat on 11 Nov 2026 and the `/grill`s of 13 and 14 Nov 2026. Where this file
is silent the rule is FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open
questions are in [docs/to-grill.md](../docs/to-grill.md).

## Leagues every manager joins

- Every manager is entered into three leagues automatically: Overall, their country's league and
  their favourite team's supporter league, as FPL does.
- The favourite team is required at sign-up: one of the competition's teams. Example: pick T1
  and you join the T1 league.
- A manager can change their favourite team until their first gameweek starts (its deadline);
  after that it is fixed for the season ("you cant change fav team anyways during season",
  "once your first gameweek starts", Craig, 15 Nov 2026). Since no points have counted by then,
  a change only moves the manager to the new team's league; nothing carries over.
- The country is set at sign-up and fixed on the same rule ([spec/09](09-onboarding.md)).

## Tables

- Every league ranks on total points. There is no head-to-head scoring (see SPEC.md, Later).
- Every league has a table for the whole season and one for each split. Road to MSI counts in
  Split 1's table ([spec/10](10-season-and-gameweeks.md)). A split's table counts only that
  split's points.
- So Overall gives three global tables: the season, Split 1 and Split 2 ("And have a split 1 and
  2 league", Craig, 13 Nov 2026).
- Ties on points go to fewer transfers, as in FPL. Only regular transfers count (Craig, 14 Nov 2026):
  not those of an unlimited week, a Remake or a Limitless week (Craig, 21 Dec 2026).
  Still level: the most Captain points, then the lowest team value, then the lowest team id, so no
  two managers share a rank (Craig, 8 Dec 2026). The same in every league, Overall included.
  - Transfers and Captain points count over the tab's weeks, as points do: a Split 2 tab counts
    Split 2's, and a private league's tables count from its start.
  - Captain points are what the Captain brought in, the multiplier included; under Double Captain,
    both Captains'. Example: Faker scores 10 as Captain, so 15 counts; Double Captain on Chovy (8)
    and Faker (10) counts 36.
  - Team value is the squad's value plus the bank, as FPL shows it, at the deadline of the last week
    counted: that week's squad at that week's prices, plus the bank held then. Lower ranks higher.
    A week scored again after a correction keeps it (Craig, 23 Dec 2026). Example: a transfer made
    for week 5 never changes week 4's team value.
  - The team id is the order teams were made in, so the team made first ranks higher.

## Legend and Rise

In Split 2 the Overall league splits in two, as the LCK splits into its Legend and Rise groups
("Split the global league from split 1 into legend and rise", Craig, 13 Nov 2026).

- At the start of Split 2, the top half of Split 1's Overall table goes into Legend; the rest go
  into Rise. Example: with 10,000 managers, ranks 1 to 5,000 are Legend.
- On an odd count the middle manager goes into Legend: with 10,001 managers, ranks 1 to 5,001
  are Legend (Craig, 8 Dec 2026, #651).
- Points carry over: Legend and Rise rank by season points, Split 1 included ("Scores carry
  over").
- A manager who joins in Split 2 goes into Rise.
- On the Split 2 tab, Legend and Rise show season points as the total, with a Split 2 column
  beside it (Craig, 14 Nov 2026).
- Overall's Split 2 tab opens on the manager's own group, Legend or Rise (Craig, 9 Dec 2026).
- Only Overall splits. Country, team and private leagues stay whole, and the whole Overall table
  stays alongside Legend and Rise.

## Private leagues

- Any manager can make a private league and invite others with a code or a link, as in FPL.
- Two private leagues can share a name, each with its own code, as FPL (Craig, 9 Dec 2026).
- A link only fills in the code: it opens Join a league with the code in, and the manager presses
  Join. A visitor with no account lands on the front door, picks a squad and signs up first; then
  Join a league opens with the code in. Nobody joins a league without pressing Join (Craig,
  17 Nov 2026).
- The front door names the league a link is for while he picks: `Joining Office Rift · 8 managers`
  (Craig, 1 Jan 2027). The link carries the league's page address for it, never read from the code, so
  nobody can try codes there. An older link without it shows no name.
- A private league's scoring starts from the gameweek its maker picks. Example: a league made in
  gameweek 4 can count from gameweek 4. The choice is this gameweek or a later one, this one by
  default (Craig, 14 Nov 2026). This gameweek is the next one open for transfers, as FPL: a league
  made on Saturday after week 4's deadline offers week 5 first (Craig, 8 Dec 2026).
- A league's name is at most 30 letters, checked on the server too; the cap is data. An admin can
  rename an offensive league (Craig, 8 Dec 2026).
- Anyone with a league's address can read its table, member or not, as FPL; joining still needs
  the code (Craig, 8 Dec 2026).
- The maker can rename the league, remove a manager and delete it. Any member can leave. As in
  FPL.
- A member viewing a league as its maker deletes it is told the league was deleted and goes to
  their list of leagues (Craig, 8 Dec 2026).
- The maker can't leave without deleting the league (Craig, 14 Nov 2026).
- A manager the maker removes can't rejoin that league, as FPL bans them. The confirm reads
  "Remove Baron Steal FC? They can't rejoin." (Craig, 17 Nov 2026).
- A manager can be in up to 25 private leagues, and a private league has no size cap, as in FPL.
  Both numbers are data.
- A code no league has keeps the Join sheet open, with "No league with that code" under the box,
  as FPL (Craig, 17 Nov 2026).
- After 10 wrong codes in an hour, Join pauses for that manager until the hour is up; both numbers
  are data (Craig, 9 Dec 2026).
- A code for another region's league says which region it belongs to, such as the LEC, not "No
  league with that code" (Craig, 9 Dec 2026).
- A removed manager who tries the league's code again sees the same line, so the ban isn't
  announced (Craig, 28 Nov 2026).
- A code for a league the manager is already in opens that league's table, with no error (Craig,
  28 Nov 2026).
- At the cap, Create and Join stay off with "25 leagues already" as the reason, under the count
  line "Private leagues: 25 of 25" (Craig, 17 Nov 2026).

## Overall tiers

Overall shows each manager's place as a LoL ranked tier, Iron to Challenger (Craig, 14 Nov 2026).

- Iron to Diamond have divisions IV to I. Master and Grandmaster have none. Challenger shows the
  manager's rank instead, with a green arrow for its move. Example: Emerald I; Master; Challenger,
  4th ▲2.
- The tier comes from the manager's rank on the whole Overall season table, Split 2 included
  (not Legend or Rise), against percentile cut-offs. One tier for the season; split tables have
  none.
- The cut-offs are data, per competition. However few play, 1st is Challenger, 2nd and 3rd at
  least Grandmaster, 4th and 5th at least Master (Craig, 28 Dec 2026, after 1st of 50 on staging
  topped out at Diamond I; the sizes are Claude's pick and his to change). Example: of 50
  managers, 6th is Emerald III, by the shares below.
- The tier moves whenever the rank does, when a series turns final
  ([spec/11](11-live-points.md)). No protection: a manager drops a tier as soon as their rank
  does. Example: T1 v Gen.G turns final at 10pm KST; Emerald IV becomes Emerald III.
- Everyone is Unranked until gameweek 1 is final: the crest is a grey ring, the tier reads `Unranked`
  and no rank shows under it (Craig, 28 Nov 2026).
- A late joiner is Unranked the same way until their first gameweek is final (Craig, 8 Dec 2026).
  Example: join in week 5 and the grey ring shows until week 6 is final.
- League tables and ranks don't wait for that: they show from the first series of gameweek 1 to turn
  final and move after each one (Craig, 23 Dec 2026, over 28 Nov's no table until gameweek 1 is
  final). A late joiner is on the tables from their first gameweek's first final series. Example: BRO v
  HLE turns final on the first day; you're 31st in Overall, still Unranked until Sunday.
- Only Overall has tiers. Country, team and private leagues show plain ranks.
- Where it shows:
  - Home: one line under the team's name, the crest, the tier, the rank and its move, with no
    total of managers ([approved picture](../docs/design/approved/home/), 24 Dec 2026).
  - Points: the tier, the points to promote and the points clear of demotion, at every tier
    (Craig, 27 Nov 2026, over 18 Nov's Challenger only). Each is the gap to the manager at that
    cut-off now, shown with ≈ as others still score. Example: `≈6 pts to Diamond IV · ≈5 pts clear
    of Emerald II`. On the same points as that manager, the tier above reads `≈1 pt to Diamond IV` and the one
    below `Just clear of Emerald II`. Challenger has nothing above and Iron IV nothing below. Home doesn't show them.
  - The manager's profile, by the team name in its banner, as on Home: the crest, tier, rank and
    its move.
  - The Leagues page's list of leagues, beside Overall: the crest and the short name. Example:
    `Overall · Emerald I` (Craig, 27 Nov 2026, over 18 Nov's profile only).
  - The Leagues page's Overall table: a Tier column, the small crest and the short name, such as
    `Emerald I` (Craig, 18 Nov 2026).
    A Challenger's cell reads `Challenger` alone; the rank is in the Rank column (Craig,
    9 Dec 2026).
  - Help: a Ranks section with the cut-off table ([spec/09](09-onboarding.md)).
- At the season's end each manager's final tier and rank are kept, and the profile's History tab
  lists them per season in a Past seasons table under the weeks, as FPL's: Season, Tier, Rank.
  Example: LCK 2027, Diamond II, 2,104th. One row a season, no split rows; it is hidden until
  a season has ended (Craig, 18 Nov 2026).

Starting cut-offs (top % of Overall), from 2026 solo queue shares across all servers, split by
Gold's division ratios, checked 14 Nov 2026
([nerfplz](https://www.nerfplz.com/2026/08/league-of-legends-rank-distribution.html),
[dodge.gg](https://www.dodge.gg/en-US/lol/news/ranked-solo-duo-guide-2026)):

| Tier | I | II | III | IV |
|---|---|---|---|---|
| Challenger | 0.02 | | | |
| Grandmaster | 0.06 | | | |
| Master | 0.7 | | | |
| Diamond | 1.5 | 2.4 | 3.3 | 4.4 |
| Emerald | 6.9 | 9.6 | 13 | 16 |
| Platinum | 20 | 24 | 29 | 34 |
| Gold | 39 | 45 | 51 | 58 |
| Silver | 62 | 68 | 73 | 80 |
| Bronze | 83 | 87 | 91 | 96 |
| Iron | 97 | 98 | 99 | 100 |

## The Leagues page

As FPL's (Craig, 13 Nov 2026):

- It lists the manager's leagues: Overall, their country, their team, then their private leagues,
  each with their rank and how it moved. Example: Overall 12,408th ▲, United Kingdom 311th ▼, T1
  1,920th ▲, Pub League 3rd. Ranks are places, 3rd ([spec/12](12-pages.md)).
- A league's table shows rank, a movement arrow, team name, gameweek points and total,
  with the season and each split as tabs above it. A row opens that manager's team.
- Before a private league's first table, its page lists who is in it: each team and the team they
  support, yours first, then by name, under how many there are and when its first week starts (Craig,
  1 Jan 2027). Anyone with its address can read it, as the table. Example: `8 managers · Week 4 starts
  Wed 20 Jan 7:45am`, then `Faker and Friends · T1`.
- No page shows a manager's own name, only the team name, though the pictures draw one beside it
  (Craig, 24 Dec 2026). FPL shows both. Sign-in keeps no name or picture either.
- A Captain column shows each manager's Captain for the gameweek in the Week column, on every tab.
  It shows only once that gameweek's deadline has passed, as FPL hides picks until then (Craig,
  14 Nov 2026). The Week column shows from then too, not as a column of dashes before it (Craig,
  27 Nov 2026).
- Captains and buffs by tier (Craig, 27 Nov 2026) is the Captains tab on
  [Stats](12-pages.md), not a panel under Overall's table (Craig, 26 Dec 2026: "needs a new
  home"): a row for each of
  the ten tiers, Iron to Challenger, not each division, with the tier's most picked Captain and his
  share and its most played buff and its share. Example: `Challenger · GEN Chovy 61% · Double
  Captain 9%`. Both shares are of every manager in the tier (Craig, 27 Nov 2026), in whole per cent
  (Craig, 9 Dec 2026). A tier where nobody played a buff shows a dash. A manager counts in the tier
  they held at that gameweek's deadline. It shows the last gameweek counted, once
  that deadline has passed, as the Captain column. Craig, 28 Nov 2026:
  - Gameweek 1 has none, as everyone is Unranked at its deadline: the tab says `No captains yet`
    until gameweek 2's deadline.
  - Under Double Captain both Captains count once each for that manager. Example: Gold has 100
    managers, 10 play Double Captain on Chovy and Faker and 30 others captain Chovy: Chovy 40%,
    Faker 10%.
  - Captains tied on share: the most expensive shows, then the first by name.
  - From the season's second split, your rank in the split being played stands beside your Overall rank,
    with its own move: a second line under Overall's on Home and Points, and its own row under
    Overall's in the Leagues page's list, which opens Overall on that split's tab. It is the rank in
    the whole split's table, not Legend's or Rise's. It shows once the split's first series is final;
    in the first split the two ranks are the same, so only Overall's shows
    ([picture](../docs/design/approved/leagues/split-rank.png); Craig, 24 Dec 2026). Example:
    Overall, Emerald I, 48,211th; Split 2, 31,406th.
  - Buffs tied on share: the first by name (Craig, 9 Dec 2026). Example: Double Captain
    before Remake.
  - A tier nobody holds keeps its row, with a dash for its Captain and its buff.
- A chase tag on the manager's own row shows the points to the rank above (16 pts to 1st), their
  lead over 2nd when 1st (+16 clear), and nothing when level on points, ranked apart by
  the tie-break (Craig, 14 Nov 2026). Overall's table
  has none: Points shows the gap to the next tier (Craig, 27 Nov 2026).
- Leagues in the top bar opens Overall's table, the manager's leagues listed beside it (Craig,
  17 Nov 2026).
- A table opens on its Season tab, as FPL (Craig, 17 Nov 2026).
- A table shows 50 rows a page, as FPL, and Find me opens the page holding the manager's row. The
  page size is data (Craig, 17 Nov 2026).
- Page 1 is 1st to 50th with no gap, in every league and Overall, as FPL (Craig, 31 Dec 2026: "in
  fpl we can see all the standings if we want, we hide a lot"). It replaces the top rows, a gap and
  the rows around the manager's (28 Nov 2026). Example: Overall, the manager 48,211th: page 1 is 1st
  to 50th, and Find me opens page 965 at their row.
- The whole row opens that manager's page, on the latest gameweek; › stays as its sign (Craig, 31 Dec
  2026; it was the › alone). While the maker removes a manager, rows don't open.
- Under a league's name, the competition and season, with the split on a split tab: `LCK 2027`,
  `LCK 2027 · Split 1` (Craig, 17 Nov 2026). A private league adds the week it counts from:
  `LCK 2027 · from Week 3` (Craig, 9 Dec 2026).
