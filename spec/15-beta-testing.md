# Beta testing

Craig's answers only, from the `/grill`s of 18 and 19 Nov 2026. A busy game simulated on staging, so the
site is tested full before real managers arrive. It is step 1 of the road to launch
([spec/10](10-season-and-gameweeks.md#the-road-to-launch)), which holds the season replayed, the
test managers' number and styles, the clock and when the sim is done; where the two differ,
spec/10 wins. Built once the site is basically complete (Craig, 18 Nov 2026). FPL has nothing like
it, so all of this is Flol's own.

**Contents:** [Where](#where) · [The replay](#the-replay) · [The clock](#the-clock) · [Test managers](#test-managers) · [Leagues](#leagues) · [Feed trouble](#feed-trouble) · [Playing along](#playing-along) · [Checking the season](#checking-the-season) · [Tests](#tests)

## Where

- On staging, a Convex deployment of its own, wiped and seeded again for each run. Never on the
  live game.
- Test managers play the simulated season and the January closed tests, never the public game,
  so real ranks stay real.

## The replay

- The LCK's whole 2026 season, replayed under 2027's format, as
  [spec/10](10-season-and-gameweeks.md#the-road-to-launch) sets out.
- The LCK Cup is left out: the sim starts at Rounds 1-2, on 1 Apr 2026.
- 2026's real dates are kept.
- Knockout weeks (Road to MSI and the playoffs) loosen the rules: 3 per team and ₩110m. Every
  other week: 2 per team and ₩100m. Transfers are the ordinary ones in both (Craig, 21 Dec 2026).
  All are stage settings.
- Its data is a snapshot kept in the repo (Oracle's Elixir's rows for the season, and the
  Leaguepedia pages for it), read by the same loaders as live data. A run needs no internet and
  comes out the same each time.
- Prices from the price formula run on 2025's data, with no hand edits.
- The sim's prices (Craig, 30 Nov 2026):
  - 2025's data is the LCK's Oracle's Elixir rows for 2025, kept in the repo as 2026's are. 2025
    counts alone for Split 1, as the files hold nothing earlier.
  - Split 2's fresh prices take 2026's Split 1 as last season (75%) and 2025 as the one before
    (25%), on Split 2's rosters. Example: Peyz's Split 1 shapes his Split 2 price.
  - A rookie the formula leaves unpriced, with under 10 series, takes the first-team floor, ₩6m.
  - Everyone who plays a game in a split is priced at that split's start, on the team of his
    first game in it. A move mid-split keeps his price.
  - The sim has no academy players: everyone in the file is first-team, from ₩6m.

## The clock

- Time moves by an admin's **Next day**, **End of week** and **Play to end**
  ([spec/10](10-season-and-gameweeks.md#the-road-to-launch)); the same every run.
- Next day plays each series as a replay. End of week and Play to end skip the replays and make
  every series final at once.
- End of week plays the gameweek under way, or the next one, to the end of its last match day,
  before the next deadline (Craig, 23 Dec 2026). Example: pressed on Week 1's Thursday, it stops
  after Sunday's series, with Week 2's transfers still open.
- The buttons are greyed out until the day's replays are final. A replay whose feed goes down
  doesn't hold them: that game is scored from the settled file, so one bad game can't lock the sim
  (Craig, 8 Dec 2026).
- A press shows the sim's date, the series played and any deadline passed.
- The sim's deadlines are 15 minutes before each week's first scheduled series, as the real site's
  are, not before the game's actual start (Craig, 9 Dec 2026). Example: a series scheduled for
  17:00 KST gives 16:45.

## Test managers

- 1,000 test managers; the number is a setting.
- Made-up team names from word lists in the Broadcast voice, Korean and Western
  mixed, not unique, never a real player's or caster's name. E.g. `Faker's Chair`.
- Favourite teams and countries like real fans: teams weighted to the big ones (T1 and Gen.G
  most), and a loyal-to-one-team manager supports that team; mostly Korea, with a spread of
  others. The weights are data.
- In January's closed tests, how many play each region is a setting, starting at 400 both, 300
  LCK only, 300 LEC only.
- The LEC's test managers are European (Craig, 24 Dec 2026: "Yes, European"): European names,
  team names and countries, and LEC favourite teams. One who plays both regions is one person,
  with the LCK's name and country, and a favourite team in each region from its own teams. The
  LCK's own test managers are as before.
- Every test manager acts through the same server functions as a real manager, so no rule is
  skipped.
- Mixed styles, as in [spec/10](10-season-and-gameweeks.md#the-road-to-launch): chases form, loyal
  to one team, the cheap stars, close to random.
- Some also test the edges:
  - gone quiet: stops from week 3;
  - buff spammer: plays every buff at the first chance;
  - late panicker: makes its transfers in the last 15 minutes before the deadline;
  - rule-breaker: tries what the rules forbid (over budget, after the deadline), and each try
    must be refused;
  - social: follows, cheers, jeers and joins leagues.

## Leagues

- Every test manager in Overall.
- Private leagues of 3 to 200 managers.
- Supporter leagues weighted to the big teams, such as T1 and Gen.G.
- Set cases: tied ranks, late joiners, a removed member.

## Feed trouble

The replay throws each of these at the game, and points and ranks must end up right:

- stats that land late, and stats that land wrong and are then corrected;
- a game remade, and a series moved into the next week;
- a player changing teams mid-split;
- the live feed dropping mid-series and coming back.

## Playing along

- Craig signs in on staging and plays his own squad among the test managers.
- A basic admin section holds the Sim page (start and wipe a run, Next day, End of week, Play to
  end) and the
  alert list. Its pages are plain, with no approved picture: admin-only tools skip the picture
  rule. An admin is a signed-in account the site names as one, with no password (Craig, 1 Dec
  2026, #617).
- An admin has **Admin** last in the top bar, on every page; nobody else sees it (Craig, 24 Dec
  2026).
- Two presses of Next day at once play one day: the second is ignored, with a line saying so
  (Craig, 9 Dec 2026).

## Checking the season

- A checker re-derives every point. Any difference, exact to the point, is an alert: a manager's
  week total, a player's game points, or the Captain's or a buff's share. One alert each.
- Alerts are stored (kind, when, what it names, open or closed) and listed in the admin section.
- A season report counts the alerts and shows prices in full: per role, the dearest and cheapest
  at the start and the end; each week's rises and falls; the season's five biggest risers and
  fallers.
- The report has a season picker: it opens on the season being played and can switch to the
  simulated season or a past one (Craig, 10 Dec 2026).

## Tests

- The replayed season, with its fixed test managers, is kept as a test: its final points and
  ranks are saved, and a change that moves them fails until it is checked. It runs in memory, on
  every PR.
- A deadline-rush load test: about 2,000 connections all making transfers in the last 15 minutes,
  on staging, reporting errors, slow replies and the quota used. Run once, before launch.
