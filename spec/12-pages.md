# Pages

**Contents:** [The pages](#the-pages) · [Home](#home) · [Pick Team and Transfers](#pick-team-and-transfers) · [The player card](#the-player-card) · [Settings](#settings) · [The coach card](#the-coach-card) · [Buffs](#buffs) · [The playoffs pop-up](#the-playoffs-pop-up) · [Words](#words)

Craig's answers only, from the `/grill` of 13 Nov 2026. Where this file is silent the rule is
FPL's, or FPL's logic ([SPEC.md](../SPEC.md), the base assumption). Open questions are in
[docs/to-grill.md](../docs/to-grill.md). Each page's layout is set by its approved picture
(`docs/design/approved/`), not here. The survey behind this list is
[docs/research/fantasy-site-pages-survey.md](../docs/research/fantasy-site-pages-survey.md).

## The pages

- Each page has one address. A typed address with a trailing slash, capitals or a leading zero
  goes to it: `/Points/02/` opens `/points/2` (Craig, 9 Dec 2026).
- When the connection drops, a small `Offline, reconnecting` line shows and Save and Confirm are
  off until it is back; nothing queues to land later (Craig, 9 Dec 2026).
- A page the menu doesn't hold has `‹ Back` at its top left, to the page that opened it: a manager's
  page, one league, a series, Price changes, Following, Settings, Help, Privacy and Terms (Craig,
  26 Dec 2026). Weeks stepped through on the page are passed over. Example: Points, Highest, two
  weeks back on his page, then `‹ Back` is Points again. Opened from a link, it goes to Home; Price
  changes to Stats, a league to Leagues, a series to Schedule.
- No other site can show Flol inside a frame (Craig, 9 Dec 2026).
- A day always shows with its date (Craig, 31 Dec 2026). Example: `Wed 27 Jan 7:45am`; a player's
  row, for space, has the date alone in figures, `27/01` (Craig, 31 Dec 2026).
- A series' length is written out, `Best of 3`, never `Bo3` ([plate.md](../docs/design/plate.md)).
- **Home**: a status page, not the Points page: the deadline, the last gameweek's points, free
  transfers and league ranks. See [Home](#home).
- **Pick Team** and **Transfers**, as FPL's. See [Pick Team and
  Transfers](#pick-team-and-transfers).
- **Points**: the current or last gameweek. Each player opens their series, with each game's
  points. Ranks show how far they moved, overall and in each league.
  - In a week with a points hit, a small line beside the total says what it cost and for how many
    transfers: `−6 pts`, `1 extra transfer` (Craig, 24 Dec 2026). A week with no hit has no line.
  - Rift view and List view, with Pick Team's switch between them (Craig, 25 Dec 2026): the first visit
    opens on Rift view, then each manager's last choice is remembered.
  - On a phone the week's series starts shut, as on Home and Pick Team; a tap opens it (Craig, 25 Dec 2026).
    So does Your week (Craig, 26 Dec 2026).
  - Your own week (Craig, 14 Nov 2026; Stars and Killers, 27 Nov 2026): three Stars, your Flop and
    three Killers, each with points and effective ownership ([Home](#home) has its sum). Home
    keeps the global star and flop.
    - Stars: your starters, by points × (1 − effective ownership), the Captain's after ×1.5.
      Example: your Kiin, 15 points at 8%, ranks above your Chovy, 18 at 45%.
    - Flop: your lowest starter who played. Until one has, there is no Flop row (Craig, 9 Dec 2026).
    - Killers: the players you don't own, by points × effective ownership. Example: Chovy, 15
      points at 41%, ranks above a 20-point player at 5%.
    - The sum only picks each three: no cost or gain number is shown, and the three are listed by
      points, highest first (Craig, 27 Nov 2026: "looks cleaner"). Example: Killers Chovy 15, Zeka
      14, Kiin 12, though Kiin's sum beats Zeka's.
    - The coach is in the running for both. A Star tie goes to the lower effective ownership, a
      Killer tie to the higher.
    - They show while series are in play, under the Not final tag, as the rest of Points.
  - The week's Average and the average Captain's (Craig, 30 Nov 2026):
    - The Average is over every team that scores that week, as the Series line's: a manager whose
      first scoring week is later is left out, and one whose players all sat out counts as 0.
    - It is taken after hits. Example: a manager scores 60 and takes a −4 hit, so 56 goes in.
    - It rounds down, as the Series line's: 61.7 shows as 61.
    - Before anyone has scored it shows a dash, not 0 (Craig, 9 Dec 2026).
    - The average Captain's is after the ×1.5, over every scoring manager's Captain, one with no
      game counted as 0, rounded down. Example: Captains on 25, 19 and 0 average 14. Under Double
      Captain only the first Captain counts, at Double Captain's ×2 (Craig, 8 Dec 2026).
      Example: Faker 10 and Chovy 8 under Double Captain put 20 into the average.
  - A player's breakdown shows his total alone. The average Captain's is on your Captain's full card
    ([This week](#the-player-card)), not on the page (Craig, 26 Dec 2026).
  - On a desk the breakdown sits at the right of the lineup in both views, never over the page (Craig,
    26 Dec 2026); on a phone it is straight under the Rift, or under his row (Craig, 25 Dec 2026). Before any
    tap it shows the Captain's week. The Captain's breakdown shows his ×1.5 once, under his total
    (`25`, `17 × 1.5 = 25`); his tile shows the result alone (Craig, 26 Nov 2026).
  - Each scoring line of a game shows what it was worth: `Kills +2 · Assists +1 · Deaths −1` (Craig,
    1 Jan 2027).
  - A tile shows the week's total alone, not each series' points. With a series still to come it
    shows the total so far and that opponent: `7, v GEN` (Craig, 27 Nov 2026). Under the total are all
    his week's opponents, played or to come: `v HLE, GEN`, or a dash with none (Craig, 24 Dec 2026).
    A phone's Rift tile leaves them out (the picture, 25 Dec 2026).
  - The coach's breakdown ends each series with its own row under its games: `Series win +3` or
    `Series loss −1` (Craig, 17 Nov 2026).
  - A bench player opens his breakdown too, as FPL: his points in grey when they don't count (no
    auto-sub), `Didn't play` when he has no games (Craig, 17 Nov 2026).
  - An auto-sub stands in the slot he fills and the starter he replaced takes his place on the bench,
    both with a swap mark, as FPL (Craig, 26 Dec 2026). Example: Siwoo, your Flex, sits out and Cuzz
    comes on, so Cuzz stands at Flex and Siwoo on the bench.
  - A player whose series is live has `Live` by his total (Craig, 26 Dec 2026).
  - Your Overall tier, with ≈ points to promote and ≈ points clear of demotion
    ([spec/08](08-leagues.md#overall-tiers)), at the top of Leagues (Craig, 26 Dec 2026).
  - A manager with no team has no Points page, as they have no points (Craig, 28 Nov 2026).
    Opening it sends them to pick a team, as Home does (Craig, 23 Dec 2026).
  - An address for a week that doesn't exist says so, with a link to the latest week (Craig,
    9 Dec 2026).
  - Its layout is the approved picture (`docs/design/approved/points/`).
- **Leagues** ([spec/08](08-leagues.md)).
- **Stats**: every stat Flol holds, the scoring lines first ("Whatever stats we have with scoring
  a priority", Craig, 13 Nov 2026).
  - A Players | Coaches | Captains switch (Captains: Craig, 26 Dec 2026). Captains is each tier's
    most picked Captain and most played buff ([spec/08](08-leagues.md)), with no filters. Each line shows its count (14 kills, not +5); the points from
    each line are on the player card. Season totals, with a Totals | Per game toggle that divides
    every line by games; the season by default, one gameweek as an option. Filters: role, team,
    max price and a name search (Craig, 16 Nov 2026).
  - Each row also shows price and its last move, owned and points, as FPL's list does, with no form
    (Craig, 27 Dec 2026: "i say we remove form its crap"). Any column sorts. Your own players carry a bar at the row's left edge, on a lifted row, with no
    dot (the picture, 24 Dec 2026, over 16 Nov's dot). Academy players are listed, after everyone
    with games (Craig, 16 Nov 2026).
  - A column sorts highest first only, as FPL. Max price lists each price the players hold,
    highest first, as FPL's Max cost. Per game shows `—` for a player with no games, not 0.0.
    Filters that match no one show `No players` in place of the table (Craig, 17 Nov 2026).
  - It links to Price changes. The picture is `docs/design/approved/stats/`.
- **Fixture difficulty**, as FPL's (Craig, 9 Dec 2026): each team's series is rated 1 (easy) to 5
  (hard) by its opponent's strength, a rating an admin sets per split, held as data. Series length
  doesn't change it: a Bo5 still scores its best 2 games. It shows on the player card's Fixtures,
  beside each player's next 3 weeks on Transfers and Pick your squad, in the squad and the list alike, and as a grid
  on the LCK hub's Fixtures tab. A `Fixtures` choice there swaps this week for the next 3; a split's last weeks show
  only the weeks left. A rating is its number, the hard ones on the brightest fill (Craig, 30 Dec 2026;
  `docs/design/approved/transfers/`, 25 and 26). The card and the hub's grid wait for their own pictures.
- **LCK hub**: the LCK's own fixtures, standings and team rosters. There is no separate Fixtures
  page.
  - Its link in the top bar reads as its league: `LCK` in the LCK, `LEC` in the LEC (Craig,
    24 Dec 2026; was `Schedule` in both, 29 Nov 2026; [spec/16](16-regions.md)).
  - Tabs: Fixtures, Results, Standings and Teams, each its own (Craig, 15 Nov 2026). Standings
    show W, L, sets won and lost, +/−, Win % and the last 5.
  - Teams shows each team's LCK roster beside its academy (LCK CL) roster.
  - No news source is picked, so the News column beside the tabs stays hidden until Craig picks
    one. Sheep Esports' headlines are not shown (Craig, 28 Dec 2026; was Sheep's LCK tag page,
    15 Nov 2026).
  - The picture is `docs/design/approved/lck-hub/`.
  - Fixtures' ‹ stops at the current week; past weeks are on Results (Craig, 17 Nov 2026).
  - A team's record on Fixtures covers the whole split, the playoffs included, as on its Series
    page: "The whole split". Standings stay stage by stage (Craig, 30 Dec 2026).
  - A stage not yet started says when it starts, from the competition's data. Example: "Starts
    12 Mar" (Craig, 17 Nov 2026). Its Fixtures list its matches by round, each with its day and
    time once they are out, `TBC` until then. Example: "WB Round 1" (Craig, 31 Dec 2026).
  - Every LCK team has an academy roster in the LCK CL, so Teams has no empty academy column
    (Craig, 17 Nov 2026).
- **Series page**: one series, its games and each player's lines in each game.
  - Each player shows his effective ownership for the week, as does his card (Craig, 9 Dec 2026).
  - Who to root for, before and during the series: beside each player, your stake in him minus
    his effective ownership, your stake counted as effective ownership counts it (1 starting, 1.5
    Captain, 2 under Double Captain, 0 if you don't have him). A signed figure, green for and red
    against, explained once by a hover (Craig, 9 Dec 2026). Example: you start Chovy at 40%
    effective ownership, so `+0.6`; you don't have Faker at 40%, so `−0.4`.
  - A page with its own link, opened from every series row anywhere (Craig, 16 Nov 2026).
  - Two tabs, as FPL's Match details and Player stats: Player stats, which opens first (Craig,
    25 Dec 2026, over 27 Nov's Events first), and Events. On both, the two teams start at the
    centre and run outwards (Craig, 25 Dec 2026).
  - Player stats: a row a role, the games as columns on each side. A closed row shows each game's
    points alone, and the opened row the champion and K/D/A too. A dropped game is greyed, never
    struck through (Craig, 31 Dec 2026, over 25 Dec), and the total is headed `Best 2` (Craig,
    25 Dec 2026, over 24 Dec's champion and K/D/A in every cell). Each name sits beside his series
    total, at the centre, his games outside it (Craig, 25 Dec 2026, over 24 Dec's left team at the
    page's edge).
    A game sits in the row of the role he played in it, not his listed role (Craig, 8 Dec 2026).
  - Each game shows its winner, length and a VOD link to lolesports. No POG badge, as no data
    holds it (Craig, 8 Dec 2026). No series POG, picks, bans or sides: "i dont think we need
    draft info overload" (Craig, 16 Nov 2026).
  - Events lists the series' events as FPL lists a finished match's: first blood, solo kills,
    steals, quadras and pentas, gold leads at 15, deathless games and the coach lines. Each event
    is centred, its name beside its mark (the picture, 24 Dec 2026), with each team's names either
    side and a count when over one, `Faker ×2`. By the event stands how many times each team earned
    it, `9` against `2`. Each coach is named once, over the coach lines; a line then shows only its
    games, `Game 1 Game 2` (Craig, 25 Dec 2026). Only an event somebody earned shows. The page is cut by team throughout, not by game (Craig, 27 Nov
    2026).
  - The scorebug shows each team's record as of now. The coach row shows the coach lines that
    scored and the series +3 or −1. Your own players carry a mark (Craig, 16 Nov 2026).
  - One line sets your points from the series beside the average manager's: `You 31 · Average 24`.
    A phone leaves it out (Craig, 25 Dec 2026).
    No worked difference. Yours are your starters' and your coach's points from the series, with
    no Captain ×1.5, so You adds up from the page; the page shows no Captain's C either (Craig,
    27 Nov 2026). The average is over every manager, 0 for one with nobody in the series, and rounds down:
    14.6 shows as 14 (Craig, 27 Nov 2026). It shows while
    the series is live, under the Not final tag (Craig, 27 Nov 2026, over 16 Nov's cut of your
    players' total alone). Craig, 28 Nov 2026:
    - No multiplier counts in You: not a second Captain's under Double Captain.
    - An auto-sub's points from the series count once the sub is made at the week's end, as on
      Points, so You can rise when the week settles.
    - The average leaves out a manager whose first scoring week comes after the series.
    - Signed out, or with no team, the line reads `Average 24` alone.
  - A coach's cell for a game his team didn't play shows `—`. A link to a series that doesn't
    exist shows `No such series` and `LCK hub ›` (Craig, 17 Nov 2026). The VOD link leaves Flol,
    so it ends with `↗` (plate.md).
  - While live: provisional points, a Not final tag, solo kills and steals at final, their
    Events rows with them
    ([spec/11](11-live-points.md)).
  - A player who sat out a game shows a dash there; a sub has his own row, under the player he
    replaced, and the player facing them stands as tall as both.
  - Before it starts: the time (yours only, Craig, 19 Nov 2026), the format, both rosters and Watch ›.
  - The picture is `docs/design/approved/series/`.
- **Player pop-up**: see [The player card](#the-player-card).
- **Coach pop-up**: the coach has its own, since it scores different lines ("he's essentially the
  6th role", Craig, 13 Nov 2026). See [The coach card](#the-coach-card).
- **Manager profile**: public, as in FPL. Any manager's points, history and transfers open from a
  league table. Its tier shows by the team name, and History keeps each season's final tier and rank
  ([spec/08](08-leagues.md#overall-tiers)). Its private leagues show too, as in FPL; a History row
  opens that week's team (Craig, 14 Nov 2026). Its layout is the approved picture
  (`docs/design/approved/profile/`).
  - Your own opens from `My profile`, first in the menu under your team's name at the top right, above
    Settings and Help, on a desk and on a phone ("i dont see any easy way to find my own profile page",
    Craig, 31 Dec 2026). It is the page of the region you are in; with no team there, there is none.
  - History's Cost column shows the points a week's transfers took, such as −6 for one extra
    ([spec/03](03-transfers.md)), and — for none (Craig, 17 Nov 2026).
  - League ranks are places everywhere: 1st, 12th, 1,234th (Craig, 1 Jan 2027, "league rankings need
    1st/4th etc not 1 4", over 17 Nov's plain numbers).
  A transfer's points gained count only points that reached their score, as Following's do
  ([spec/14](14-following.md); Craig, 2 Jan 2027).
- **Perfect score**: one number beside Average and Highest on Points, the most a team could have
  scored that week. It has no page of its own (Craig, 24 Dec 2026, over 16 and 17 Nov's Perfect game
  page). Example: `Perfect score 142`.
  - It is a Captain and 7 starters picked under the squad rules. The Captain's ×1.5 counts and the
    team cap applies; the budget does not (Craig, 16 Nov 2026).
  - It moves with the week's points, under Points' Not final tag, until the week is final.
- **Price changes** (Craig, 16 Nov 2026: back from Patch update, which all five QA testers read as
  LoL patch notes): the new prices for a
  gameweek, set once the deadline before it passes ("just shows the new prices, thats it really").
  Past moves only, no prediction.
  - Reached from links on Stats and Transfers. ‹ Week › arrows go back through past weeks
    (Craig, 16 Nov 2026).
  - Your own players who moved stand first, in a band of their own, then everyone else's rises and falls
    side by side, one at a time on a phone (the picture, Craig, 1 Jan 2027). A rise is green, a fall red, on every screen that shows a
    price move, in both regions (Craig, 23 Dec 2026: "keep arrows the same, green and red", over
    16 Nov's Korean red and blue).
  - Each row: player, team and role, the price before and after, and owned. Your own players'
    rows have a bar at the left and a lifted ground, as on Stats (the picture, Craig, 25 Dec 2026).
    Titled by the gameweek the prices are for ("Gameweek 4 prices"), with when they
    were set; no next move, no filters, no explainer lines (Craig, 15 Nov 2026). The picture is
    `docs/design/approved/price-changes/`.
  - Before the first move: "No moves yet", and no Set line (Craig, 17 Nov 2026).
  - Once the site opens to everyone, the closed test's moves don't show: until Spring's first move
    it says No moves yet, and the arrows don't go back into Winter. Testers still see the moves
    while the test is on, and a later split still opens on the last split's moves, as Split 2 on
    Split 1's (Craig, 30 Dec 2026: "Yes", to Claude's pick).
  - In Rises and in Falls, the biggest move first, then the most owned (Craig, 17 Nov 2026).
  - Each week has its own address, as Points: `/price-changes/4` is Gameweek 4's prices, and
    bare `/price-changes` opens the latest (Craig, 17 Nov 2026).
- **Live**: in the beta. It embeds a stream beside the manager's live points. Its points panel
  waits on the live points spec ([spec/11](11-live-points.md)).
  - A picker chooses the stream. The list is admin data (name, language, platform, channel): the
    region's official broadcasts in each language, and co-streamers Craig approves. The LEC's
    co-streamers are Caedrel and Jankos (Craig, 24 Dec 2026).
  - The beta embeds Twitch and YouTube only. SOOP and CHZZK are later, once their embedding is
    checked.
  - It opens on the official English stream, then remembers each manager's last pick. Streams
    not live show greyed out.
  - Flol asks neither Twitch nor YouTube whether a stream is on, and needs no account or key with
    them. While a series of the region is live, every stream in its list counts as live; with no
    series live, none is. A co-streamer who is off shows Twitch's or YouTube's own offline screen
    once picked (Craig, 27 Dec 2026).
  - The LEC's list is its official broadcast in each language, with Caedrel and Jankos as
    co-streamers. The LEC's site never offers the LCK's streams (Craig, 27 Dec 2026).
  - A greyed stream can't be picked; only a live one can (Craig, 17 Nov 2026).
  - If the remembered pick isn't live when a series starts, the official English stream plays,
    and the pick is kept for next time (Craig, 17 Nov 2026).
  - Home's picker shows 5 streams, then More ▾ (Craig, 17 Nov 2026).
  - The points panel shows the week's total with Average and Highest, as Points (Craig, 14 Nov
    2026). Highest opens that manager's team for the week, as FPL, here and on Points (Craig,
    8 Dec 2026).
  - With nothing live, it shows the next series and a countdown.
  - If the live feed is down, the points panel says so; final points follow
    ([spec/11](11-live-points.md)).
  - Home embeds the stream while a series is live ([Home](#home)); it never redirects.
- **Following**: the feed, follows, requests and cheers and jeers received
  ([spec/14](14-following.md)).
- **Help**, as FPL's Help (Craig, 17 Nov 2026; its picture is `docs/design/approved/help/`): two
  tabs, **Rules** and **How to play** (the picture, 1 Jan 2027). **How to play** is a beginner's
  guide (Flol in 60 seconds, how a week works, seven steps saying where to click, a weekly
  checklist, a glossary) with a Help menu beside it. **Rules** is every rule, open, in eight
  sections: Your squad, Captain and bench, Transfers, Buffs, Playoffs and splits, Scoring,
  Deadlines, Leagues and ranks (the picture, 1 Jan 2027, over 24 Dec's seven groups that opened and
  closed). Each section opens with its rule shown. A list beside them follows the section in view;
  on a phone it is one picker. A link such as `/help#prices` lands on its rule, and each rule has a
  mark that copies its link. No questions-and-answers section in the beta. (The first answer that
  day was one page of rules; Craig's look at the picture made it two tabs, as FPL's.)
  - Scoring shows the full points table, every line for players and the coach with its points,
    read from the same data the scoring uses ([spec/05](05-scoring.md)).
  - Prices explains a price move in plain words with one example, not the formula
    ([spec/02](02-prices-and-budget.md)).
  - Ranks holds the tier cut-offs ([spec/08](08-leagues.md#overall-tiers)).
  - Reached from a Help link in every page's foot, beside Privacy and Terms, and in the team-name
    ▾ menu; links such as Price changes' How prices move › land on its rule. `Rules` in the top bar,
    after Live, opens the Rules tab, for visitors too (Craig, 24 Dec 2026; was not in the top bar).
- **Settings** ([below](#settings)).
- A page's tab, filters and picks live in its web address, so a reload, Back or a pasted link
  opens the same view (Craig, 10 Dec 2026). Example: Schedule on Results, Week 2; Stats on Mid,
  T1, Per game; Compare on Faker v Zeus.

## Home

Craig's yes in the Home design round, grilled 14 Nov 2026. Its layout is the approved picture
(`docs/design/approved/home/`).

- A signed-in manager with no team yet sees the pick-a-team start on Home, as a visitor does
  (Craig, 8 Dec 2026).
- **Between the splits** ([spec/03](03-transfers.md#between-the-splits)), a manager who played the
  split just ended sees how they finished, though their team is wiped: Overall, season points, the
  last week, leagues and Following, with `Split 1 is over`, when transfers open and the next split's
  deadlines, once the dates are known. No lineup, Pick Team or Transfers buttons. The picture is
  `docs/design/approved/between-splits/` (Craig, 25 Dec 2026).
- Once transfers reopen, a manager with no team saved for the split has one key by the deadline,
  `Pick your squad`, in place of Pick Team and Transfers, until a team is saved (Craig, 26 Dec 2026).
  Nine already picked in this browser and not saved fill Home's lineup, tagged `Not saved`, in place
  of empty slots; they score nothing until Save team is pressed (Craig, 26 Dec 2026).
- Any signed-out action, such as Follow or opening Points or Leagues, opens one small window with
  two ways on: Log in, for a returning manager, and Pick a team, for someone new. After Log in they
  land where they clicked (Craig, 9 Dec 2026). Live opens it too (Craig, 23 Dec
  2026), and sends a manager with no team yet to pick one, as Home and Points do (Craig, 23 Dec
  2026); Series, Stats and Schedule stay open to all. A league's own table opened by its address still
  shows ([spec/08](08-leagues.md)).
- **What Flol is:** no line says it: a signed-in manager knows (Craig, 23 Dec 2026, over 30 Nov's
  one line). His no-explainer-lines rule holds on every page.
- **Everyone named on Home opens:** a player or coach his card, a manager their profile, Highest that
  manager's week (Craig, 2 Jan 2027).
- **The last week** is in the head: its total, `Final` or `Not final`, Average, Highest and a link to
  Points (Craig, 1 Jan 2027).
- **A series live:** the stream, muted, with the Live page's picker and the manager's remembered
  pick. **Live ›** opens the Live page.
- **Nothing live:** the manager's 7 starters for the week as a broadcast lineup, with C, and the
  bench in its order in a row under them (Craig, 27 Nov 2026). The next series is the first row of
  the week's series panel, and Pick Team is the deadline panel's key, so neither is said twice
  (Craig, 27 Nov 2026).
- **A series live, your players:** the manager's players in the live series, with their points so
  far, under the picker (Craig, 27 Nov 2026). Only that series' players, not all seven.
- **The deadline panel**, the head's right side with no side column (the picture, 24 Dec 2026):
  the countdown, Pick Team and Transfers, free
  transfers, then (Craig, 27 Nov 2026, after FPL's Status and UCL Fantasy's Overview):
  - a warning for each starter who may not play, opening Pick Team. Starters only, never the bench;
    the coach is a starter (Craig, 28 Dec 2026). Example: `Siwoo · Not starting Wed`.
  - the next three deadlines, under All managers at desktop width (Craig, 1 Jan 2027). Example: `Week 5 · 14 Apr
    7:45am`. Near a split's end they roll
    on into the next split's first deadline once its date is known (Craig, 9 Dec 2026).
  - the buff played for the coming week, when there is one. Example: `Buff · Double Captain`.
- **A played buff** shows on Home (Craig, 27 Nov 2026). Double Captain is played on
  Pick Team, Remake and Limitless on Transfers ([spec/06](06-buffs.md)) (Craig, 21 Dec 2026). In
  the week it is on, its name is a tag by the week's total in the head. Before the deadline the lineup shows
  what it changes: Double Captain both Captains' C, Limitless the week's squad.
- **The week's series** with each one's result, live state or time, as Points' panel
  (Craig, 27 Nov 2026). On Home a series holding your starters is marked: its time filled and, at
  desktop width, their role icons, the Captain's C and the warning (the picture, 24 Dec 2026).
- **All managers** (Craig, 27 Nov 2026): the week's most captained as a share of managers, and the
  most bought and most sold for the coming week as counts. Example: `Most captained Chovy 38%`,
  `Most bought Kiin 36,750`.
- **Star and flop** of the last gameweek, the same pair for every manager, each shown with its
  points and effective ownership.
  - It is hidden until gameweek 1 is final (Craig, 8 Dec 2026).
  - Effective ownership: the share of managers starting a player, a Captain counting 1.5. Example:
    40% of managers start Faker and 20% of all managers make him Captain, so 50%.
  - It counts the team as it scored, as FPL sites do: an auto-sub counts as
    starting, and anyone taking the ×1.5 counts 1.5, both Captains under Double Captain
    count 2 (Craig, 15 Nov 2026; ×2 from 17 Nov 2026).
  - Star: the most points × (1 − effective ownership). Example: Kiin, 15 points at 8%, beats
    Chovy, 18 at 45% (13.8 against 9.9).
  - Flop: the fewest points among the 10 highest by effective ownership. Example: Faker, 2 points
    at 62%.
  - The coach is in the running for both, as the 6th role (Craig, 15 Nov 2026). Example: Gen.G's
    coach, 12 points at 30%, scores 8.4 and beats a player's 8.0 for star.
  - Ties: a star tie goes to the lower effective ownership, a flop tie to the higher; everyone
    tied at 10th joins the flop's pool. Still tied, both are shown (Craig, 15 Nov 2026).

## Pick Team and Transfers

Grilled 14 Nov 2026.

- Pick Team has Rift view and List view, with a switch between them (Craig, 24 Dec 2026). The first
  visit opens on Rift view; after that each manager's last choice is remembered (Craig, 16 Nov 2026,
  the view `/grill`), kept in the browser, so per device. Its Rift view is laid out as Points', each
  starter with the week's opponents where the points will be (Craig, 26 Dec 2026).
- On a phone the tapped player's row stays at the foot over Save once there is a change, so he can be
  made Captain before saving (Craig, 26 Dec 2026).
- Transfers has one view, the squad with the player list beside it: no Rift and no switch (Craig,
  24 Dec 2026). At desktop width the squad is a list, a row a player: role, shirt, team and name,
  each of the week's series by day, price and season points (Craig, 26 and 30 Dec 2026). Pick your squad's is the same
  list (Craig, 28 Dec 2026). So is List view on Pick Team and
  Points, and the team on a manager's page; Home keeps the row of slots, and a phone its rows (Craig, 30 Dec 2026).
- **One row of players**, the same on every one of those lists (Craig, 30 Dec 2026): role, shirt, team and name, the
  week, then the page's figures, price before points. Points since the season began are headed `Season`, so they are
  never read as the week's (Craig, 2 Jan 2027). The week is a line a series, `Wed v DK`, and once played
  how it ended, `Wed v DK W 2–0`. `Not starting` stands by his name on Pick Team, Transfers and Pick your squad.
- On Pick Team, swaps, the Captain and buffs take effect only when the manager
  presses Save (Craig, 13 Nov 2026). Reset clears what isn't saved.
- Pick Team's bar counts the changes not yet saved: each swap is one, a new Captain one, a buff
  one; anything put back as it was saved counts none. Example: swap Zeus to the bench, make Chovy
  Captain and play Double Captain: 3 changes (Craig, 18 Nov 2026).
- Make Captain shows only on a starter, never on the bench or the coach, as FPL
  ([spec/04](04-captain.md)). Any starter can be made Captain, one not starting this week
  included, as FPL; his card says Not starting (Craig, 17 Nov 2026).
- On Transfers no row but your own players' is greyed: a buy or a `Put back` Flol refuses says why where it was pressed, on the
  player's row or slot, and a player over the team cap says so on his row while a slot is open (Craig, 26 Dec 2026;
  it was the top of the list, 26 Nov 2026). Over the budget is allowed while choosing; the budget turns red, the
  page says by how much and the confirm is off, as FPL. So a full team is the only refusal a buy shows for money
  or cap (Craig, 16 and 18 Nov 2026).
  Pick your squad says a refused pick and a squad over the budget the same way (Craig, 26 Dec 2026).
- Transfers always shows every swap not confirmed yet, who goes and who comes, and its one filled key says the
  next thing to do: choose a player, or review the transfers. With no free transfers left it says what the next
  buy costs before it is made. A confirm says so on the page, with each swap, the cost and Undo (Craig, 26 Dec 2026).
  Each waiting swap stands out at the foot with its own undo, and so does the bought player in the lineup
  (Craig, 30 Dec 2026).
- The confirm window shows each transfer on the two teams' colours with both players' roles and prices,
  whose C goes to whom, the cost, the free transfers and budget before and after, the region, the week
  and the deadline (Craig, 1 Jan 2027).
- On a phone, selling a player on Transfers opens the list over the page, on the same role (Craig, 26 Dec 2026).
- On Transfers at desktop width the tapped player's card opens under his row, in the squad or the list,
  not over the page: his price and its last move, owned and next 3 series, Full card › for the rest, and
  the one key to sell or buy him. No card is open before a tap (Craig, 26 Dec 2026; no form, 27 Dec 2026).
- One of yours, tapped on Transfers, says what he sells for, what you paid and his price now, as FPL
  ([spec/02](02-prices-and-budget.md#selling)); on a phone the row at the foot says the first two
  (Craig, 26 Dec 2026). Example: Faker, paid ₩18.2m, now ₩18.8m, sells for ₩18.5m.
- Transfers' list at desktop width is a table nearly half the page wide: price, points, owned
  and the week's opponents. A column's name sorts by it. Transfers fills a big screen, and the top
  bar is as wide on every page (Craig, 26 Dec 2026; no form, 27 Dec 2026). Pick your squad has the
  same list and fills a big screen too (Craig, 26 Dec 2026).
- On Transfers the buffs stand at the top with the money, always in sight (Craig, 25 Dec 2026). Each says what
  it does in one line, `Unlimited transfers` for Remake, with a colour Play key and an info key that says more
  and links to Rules (Craig, 1 Jan 2027).
- A sold player's place is a dashed empty one with his role and `+`, as the front door's, his name, and
  `Put back` (Craig, 17 Nov 2026; kept over a faded tile, 18 Nov 2026; its key a word, 26 Dec 2026).
- Before anyone is sold, the list shows every player under All roles, and a + says to sell a
  player first, as FPL (Craig, 18 Nov 2026). Once a player is sold the list opens on his role, or on the role
  the squad would be left without if that is another, and the sold player stands over it, not in it (Craig, 26 Nov 2026, approving the picture).
  The Flex takes any role, so selling him opens it on All roles (Craig, 1 Jan 2027). Your own
  players stay in the list, greyed, with `×` to sell, as FPL; Pick your squad's list keeps the picked the same way (Craig, 31 Dec 2026).
- The list's role chips are All roles, the five roles, then Coach, so coaches can be browsed
  without selling yours first (Craig, 18 Nov 2026). The first team's list has the same (Craig, 23 Dec 2026).
- Each player in a list shows ▲ or ▼ for his last price move (prices move weekly at the
  deadline, [spec/02](02-prices-and-budget.md)); his card shows the amount. Example: Faker
  ▲ ₩0.2m ([spec/02](02-prices-and-budget.md): a move is ₩0.1m to ₩0.3m, Craig, 24 Dec 2026). Before a player's price first moves, nothing shows. Transfers' lists show no arrows
  (Craig, 16 and 26 Nov 2026).
- Leaving Pick Team or Transfers with changes not saved or confirmed asks "Leave without saving?"
  first, as FPL (Craig, 8 Dec 2026).
- When a deadline passes on an open page, it moves on without a reload: the countdown turns to the
  next gameweek's and Save goes off for the locked week (Craig, 8 Dec 2026).
- With the same account open in two places, the latest save wins and every open page shows it
  straight away (Craig, 8 Dec 2026). Example: tab A saves Faker as Captain, tab B then saves Zeus;
  tab A shows Zeus.
- A save made as the sign-in runs out asks to log in again, then finishes the save if the deadline
  hasn't passed (Craig, 9 Dec 2026).
- Transfers planned but not confirmed clear when the deadline passes (Craig, 8 Dec 2026).
- Transfers lists each of the gameweek's confirms under the squad, each with one Undo
  ([spec/03](03-transfers.md#undoing-a-transfer)). At desktop width the list is shut to one line
  with the week's count and cost, and a tap opens it (the picture, 25 Dec 2026).

## The player card

What opens when a manager taps a player (the `/grill` of 13 Nov 2026, after a look at FPL,
F1 Fantasy, Sleeper and gol.gg).

- Close on a card opened from a link, with no earlier Flol page, goes to the Stats list
  (Craig, 8 Dec 2026).
- A card address with no such player shows that no player has it, never another card (Craig,
  8 Dec 2026).
- **Header**, as FPL's: team, role, price and season total. Beside every tab: owned by % and, once
  the game is live, the gameweek's transfers in and out (the picture, 24 Dec 2026), with no form
  (Craig, 27 Dec 2026). The stats show their rank.
  - Transfers in and out count the transfers confirmed for the week whose deadline is next, as
    FPL (Craig, 28 Dec 2026). An undone one isn't counted; a Limitless one is. Both reset to 0 at
    each deadline, and nothing shows before the season's first deadline. Example: on Tuesday a
    manager sells Faker for Chovy, undoes it, then does it again on Wednesday: In 1 for Chovy,
    Out 1 for Faker.
  - His legal name is Leaguepedia's romanised one, family name first (`Lee Sang-hyeok`), for every
    rostered player and each team's head coach; anyone it has no name for shows none (Craig,
    28 Dec 2026).
- **News**: a short line and a flag an admin writes by hand, as FPL's staff do. Example: Benched
  for the Wednesday series.
  - The flag is one, `Not starting`, set against one of his team's series; its day comes from that
    series (Craig, 28 Dec 2026). Example: Siwoo, `Not starting` for DK v HLE on Wednesday, so Home says
    `Siwoo · Not starting Wed` and marks only Wednesday's series.
  - The flag ends by itself once its series is played. The news line stays on his card until an admin
    changes or clears it (Craig, 28 Dec 2026).
  - A coach's news is a player's: a flagged coach is warned for on Home the same way (Craig, 28 Dec
    2026). Example: `kkOma · Not starting Wed`.
- **Front**, before any tab: his points in the last 3 series and the next 3 series, by series,
  not by gameweek (Craig, 14 Nov 2026). Example: 10 · 12 · 5, next T1 v KT, Wednesday, Best of 3.
- **Tabs**:
  - This week: each series and each game, with the champion, the scoring lines, the points, and
    which 2 games counted. The Captain's line shows the sum, rounding done: `Captain 17 ×1.5 = 25`
    (Craig, 8 Dec 2026). Under it, what Captains averaged that week (Craig, 26 Dec 2026).
  - Fixtures: his team's next series, Best of 3 or Best of 5.
  - History: each series' points, with each gameweek's price and total shown once, then past
    seasons: past LCK seasons scored by Flol's lines, as many years as the data allows (Craig,
    14 Nov 2026). Craig, 28 Dec 2026:
    - Every past season is scored on all nine lines: Leaguepedia's games are fetched for LCK 2025
      and LEC 2025 and 2026, as for LCK 2026, since Oracle's Elixir has no solo kills or steals.
    - A series scores as Flol scores one now: its best 2 games count, at this season's line values,
      with no Captain. Per game is points ÷ games played. Example: a Best of 3 at 14, 3 and 11 is
      25, and 8.3 a game.
    - One row a year, covering every game in the file's league rows (Cup, splits and playoffs),
      but not MSI or Worlds.
  - Champions: each champion he has played this season, with games and average points. The
    average is over every game he played on it, dropped games included (Craig, 28 Dec 2026).
    Example: Azir in all three games of a Best of 3 at 12, 8 and 2 (the 2 dropped) averages 7.3.
- **Season stats**: the scoring lines only ([spec/05](05-scoring.md)), as per-game averages and
  totals, beside every tab (Craig, 14 Nov 2026); on a phone above the tab row (the picture,
  24 Dec 2026).
- **Buttons**, as FPL's, by where it opened: transfer in or out, Make Captain,
  substitute.
  - Swap with bench closes the card and opens Pick Team with him already tapped, those he can
    swap with lit, as FPL's Substitute; Sell opens Transfers with him already sold (Craig,
    17 and 18 Nov 2026; the key read Transfer out until the picture of 24 Dec 2026).
- This week before any of his games lists the week's series with opponent and time, points as
  —, filling in game by game (Craig, 17 Nov 2026).
- History's week totals are his own points, never your Captain's ×1.5, as FPL (Craig, 17 Nov 2026).
- **Compare**, in the beta: two players side by side, with header stats, scoring lines and
  next series, and no form (Craig, 27 Dec 2026).
  - A sheet over the card. The second player comes from a search, his role listed first. Any role
    with any role; a coach only with a coach (Craig, 16 Nov 2026).
  - The better number in each row stands in full ink, a scoring line's on a lit block, the lower in quiet
    ink (the picture, 1 Jan 2027); there is no overall verdict. The next 3 series show, as on the player card.
  - Rows: Season with its rank, Owned, the last 3 and next 3 series, then each scoring
    line's total, per game and points. Price and its last move sit in each player's head, not in
    a row (the picture, 24 Dec 2026). Only Season and line points are marked. No buttons but
    Change, an outlined key on the second player (the picture, over 16 Nov's link), and no mark on
    a series where the two meet (Craig, 16 Nov 2026). No transfers row: "get rid of the fluff
    lines".
  - The search lists every player of his role first, with no cap; typing narrows it, and Other
    roles › opens the rest. Each row shows his next two series, price and points (the picture, 1 Jan
    2027). A bare /compare, with no player, goes to Stats (Craig, 17 Nov 2026).
  - The picture is `docs/design/approved/compare/`.

## Settings

Grilled 13 Nov 2026.

- Team name, changeable any time, as in FPL.
- The email address, from the Google or Discord account.
- No hangul banner text: no hangul shows on any screen (Craig, 23 Dec 2026, over 13 Nov's banner
  field; [spec/13](13-korean-touches.md#hangul)).
- Favourite team and country: changeable until the manager's first gameweek starts, then each its name and a
  padlock, with no words saying why (Craig, 23 Dec 2026; the padlock in place of grey, 2 Jan 2027)
  ([spec/08](08-leagues.md)). Until then each shows when it locks. The country is the account's, so it
  can lock first. Example: in the LCK since Week 1, a manager making an LEC team picks its favourite
  team, while the country has a padlock.
- The team's Overall points, once its first week has any (Craig, 2 Jan 2027).
- Time zone: the browser's, or one the manager picks. Every time shows in it alone, with no zone
  and in am/pm (Craig, 19 Nov 2026). Example: a deadline at 4:45pm in Seoul shows as `7:45am` in
  London. With no zone from the browser and none picked, or a picked zone that no longer exists,
  times show in UTC, as Flol serves more than one region (Craig, 9 Dec 2026).
- Light, dark, or follow the device: not on the page until Light has its colours (Craig, 2 Jan 2027).
- Sign out, and delete the account and its data. A private league the manager made passes to
  its next member (Craig, 16 Nov 2026): the one who joined earliest; a league with no other
  member is deleted (Craig, 15 Nov 2026).
- A manager with a team in more than one region can delete one region's team or the whole account
  (Craig, 8 Dec 2026). Example: delete the LEC team and keep the LCK one, or delete both and the
  account.
- Reached from the team name at the right of the top bar. One page with no tabs (Craig, 2 Jan 2027, over
  15 Nov 2026's four): your team, then the time zone beside the account, then the delete keys, with
  one Save for all of it. The picture is `docs/design/approved/settings/`.
  The team name is capped at 20 characters, as FPL's name is. A character
  is what the eye sees: an emoji or a flag is 1 (Craig, 8 Dec 2026). A name of only spaces is
  empty, so Save goes off, as at sign-up (Craig, 8 Dec 2026).
- Signed in with no team, a `Settings` key sits where the team name would, and opens Settings
  as its Account part alone, with no save bar: the email and provider, Sign out, Delete account and
  the foot links. Its Delete sheet lists only `Your sign-in and email`, with the line about backups
  clearing within 30 days (Craig, 29 Dec 2026).
- Emails, both opt-in and off by default: a deadline reminder 24 hours before, and a weekly recap
  once the gameweek is final (points, rank moves in each league, best player, any jeer). No
  marketing. Off by default because Resend's free plan sends 100 emails a day. While Flol sends
  managers no email (January's closed tests), the page says nothing of them, and keeps the stored
  choices (Craig, 29 Dec 2026, on #761; 2 Jan 2027).
- Your data, as GDPR asks ("settings need to include gdrp concersn etc", Craig, 15 Nov 2026,
  taking every recommendation):
  - Download my data: a JSON file at once, of the team, squads, transfers, leagues, follows and
    settings.
  - What is public is the team's name, favourite team, country and points: `Public profile ›` opens the
    page other people see (Craig, 2 Jan 2027, in place of a line listing them).
  - Delete erases at once; backups clear within 30 days, and the sheet says so. The sheet lists
    what goes and who each private league passes to.
  - Privacy and Terms links and a privacy contact email at the foot. Their text is
    [docs/legal/](../docs/legal/), plain pages with no picture (Craig, 15 Nov 2026).
  - No cookie banner: Flol keeps only essential cookies and browser storage (sign-in, the guest
    squad, remembered views and theme), with no analytics or ads.
- The save bar counts and names every unsaved change. Example: "2 changes: team name, time zone"
  (Craig, 17 Nov 2026). Sign out with changes unsaved asks "Leave without saving?" first (Craig, 9 Dec 2026).
- Privacy and Terms are their own pages, `/privacy` and `/terms`, linked from Settings' foot and
  the sign-up tick (Craig, 17 Nov 2026).

## The coach card

The same as the player card, with the coach's lines in place of a player's. A Roster tab, the
team's players and prices, replaces Champions.

- This week before his team's first series lists the week's series with opponent and time,
  points as —, filling in as played, as the player card (Craig, 17 Nov 2026).
- History shows a series being played, tagged Live, with its points so far (Craig, 17 Nov 2026).

## Buffs

Double Captain confirms as FPL's Bench Boost does: it can be cancelled until the deadline.
Remake and Limitless, as FPL's Wildcard and Free Hit, can't be cancelled once confirmed
([spec/06](06-buffs.md)) (Craig, 21 Dec 2026). Each has a Play key, which turns to Cancel while it is on this week (Craig, 19 Nov 2026).

## The playoffs pop-up

- When the last regular series of a split is final and a stage with a raised budget or team cap
  comes next, a manager is told once, over whatever page they are on (Craig, 31 Dec 2026). It is
  titled with that stage's name: `Playoffs`, `Road to MSI`, and `Play-In` in the LCK Cup, whose
  playoffs keep the same limits and so get none.
- It shows who is left in, the new budget and team cap beside the old, and the manager's own free
  transfers, Remake and deadline. Until a stage's teams are known, it leaves them out.
- Once a manager, a region and a split: closed on one device, it is closed on all.
- Only for a manager with a team in that region before the stage began. Never for a visitor, and
  never when limits fall.
- It waits while another sheet is open or a change isn't saved.

## Words

From the words `/grill` of 16 Nov 2026, after the first QA panel
([#214](https://github.com/cBallGitWork/lck-fantasy/issues/214)) and a second panel asked for
suggestions.

- A word is explained by a hover: one short line, under about 8 words, shown on hover on desktop
  and on tap on the phone, the same look everywhere. Never a key, a legend or an explainer line
  (Craig, 16 Nov 2026).
- The hovers:

| Word | Where | Hover |
|---|---|---|
| Killer | Points, Your week | Top scorer you don't own |
| Flex | Pick Team and Points, the slot's label | Any role |
| Emerald I (any tier) | Leagues | Overall rank as a LoL tier |
| C | the Captain's badge, everywhere | Scores ×1.5 this week, rounded down (×2 under Double Captain) |

- A word with its own rule links to it (Craig, 1 Jan 2027, "link rules better"): `Captain ›` on Points
  opens the Captain rule, a tier on Home, Points and a profile opens Ranks, and a private league with a
  tie has `How ties are split ›`. A page never says a sum was rounded; the Captain rule does.
- Killer and the buff names stay; the hover explains them (Craig, 16 Nov 2026). Captain replaced
  Carry, and Double Captain Dual Carry (Craig, 17 Nov 2026).

### The Broadcast voice

From the words grill of 18 Nov 2026.

- Every word a player reads is written in the Broadcast voice, by the `broadcast` writer
  (`.claude/agents/broadcast.md`), so Flol reads as if LCK fans wrote it.
- The only Korean word in English text is 화이팅 (fighting), for a cheer.
- The week is shown as Split 1 Week 3, or Week 3 where the split is clear; never Gameweek,
  Matchweek or GW.
- Game and series only: never set, map or match.
- Each screen's words move into its `words.ts` and are rewritten in the voice, one pull request a
  screen, in this order: Pick Team, Home, Transfers, Points, Leagues, then the rest. Four reader
  personas score each rewrite; it merges on green, and Craig reads a before and after page once a
  round of screens is done.
- Cheer and jeer lines and the buffs' descriptions are data Craig approves line by line: the
  writer drafts rewrites of them for Craig, never changes them itself.
