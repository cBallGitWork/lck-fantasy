# SPEC

**Contents:** [What it is](#what-it-is) · [Features](#features) · [Later](#later) · [Out of scope](#out-of-scope) · [Glossary](#glossary)

Craig's answers and nothing else. They come from chat on 26–29 Oct and 11 Nov 2026
([docs/decisions.md](docs/decisions.md) keeps the history). A feature's detail is settled by its
own `/grill` before it is built, and lands in its `spec/NN-name.md` file. What is still open lives in
[docs/to-grill.md](docs/to-grill.md), never here.

## What it is

**Flol** (Craig, 11 Nov 2026: "the name is FLoL"; written Flol and said "flol", one syllable): a free, season-long fantasy game for the LCK (League of Legends Champions Korea) that copies
FPL's structure: a budget, a squad with a bench, weekly transfers, a captain, buffs, and global
and supporter leagues. It is not a draft game. The theme is Korean.

Players are worldwide and the game is in English first. Deadlines are stored in UTC and shown
in each user's local time. There are no cash prizes.

The road to launch (Craig, 18 Nov 2026): a simulated season on the LCK's 2026 data, then two
closed tests from mid-January, the LEC's Winter split and the LCK Cup, with test managers and
invited accounts, then a public launch in spring, the LEC's Spring split and the LCK's Split 1
together ([spec/10](spec/10-season-and-gameweeks.md#the-road-to-launch)). The main game splits into Split 1 and
Split 2, and buffs reset at the split, the way FPL's chips reset at GW19.

Live points "would be great" (Craig, 11 Nov 2026), and the beta has them, from the January tests' first day ([spec/11](spec/11-live-points.md)).

**The base assumption:** keep the rules as close to FPL's as possible. Where a rule is in doubt,
use FPL's rule, or at least its logic (Craig, 11 Nov 2026).

## Features

A feature's status lives only in this table. `to grill` means Craig has given the outline below
and the detail waits for its `/grill`; `not built` means it is grilled and waits to be built.

| # | Feature | What Craig has said | Status |
|---|---|---|---|
| 1 | [Squad and slots](spec/01-squad-and-slots.md) | A squad of 9: one player per role, a flex player of any role and the coach start; two on the bench. Auto-subs as in FPL, into the player's own role or the flex. The coach is the team: it scores the team's play, shown as its head coach. | partly built: rules; the squad stored at Save team; Pick Team shows a manager's own squad and saves its lineup each gameweek; a player moving team mid-split, on the server |
| 2 | [Prices and budget](spec/02-prices-and-budget.md) | Money as ₩ and m (`₩18.5m`), as FPL. First prices from a formula, adjusted by hand. Prices move weekly at the deadline, on transfers first, then recent points, down when few own a player, above a floor. A sale returns the buying price plus half of any rise; a fall is taken in full. | partly built: budget rules, and prices on Transfers, Stats and Price changes on made-up data; the prices and the budget stored from data/lck; the first-price formula and the weekly price move as rules, backtested on 2026; the sim's first prices for each split made by the formula; 2027's first prices made by the formula on Leaguepedia's 2027 rosters and written into data/lck's season file by `npm run prices:first`, for Craig to adjust there; the weekly move stored at a deadline, with form from stored games, run by the sim's Next day, End of week and Play to end at each deadline they pass, before that week's points are stored, and on the live site straight after each deadline; not yet shown |
| 3 | [Transfers](spec/03-transfers.md) | One free transfer a week, banking to 3, each extra −6. Unlimited before the season's and Split 2's first deadline, then 3 free in the next gameweek; knockout weeks use the ordinary rules. An admin can top banks up. Locked between the splits; Split 2's window opens 2 weeks before its first deadline, with fresh prices: the old team is wiped, everyone picks again from an empty pitch, and a week with no team scores zero. | partly built: rules; Transfers shows a manager's own squad and confirms and undoes their transfers, with their free transfers and hits, each waiting swap named until it is confirmed; transfers locked for the hour after each deadline while next week loads; Split 2 starting on an empty pitch, its new team picked on Pick your squad and saved at its prices, and a week with no team scoring zero; between the splits Pick Team, Transfers, Home and the front door say the split is over and when transfers open; an admin topping every manager's free transfers up to the cap for the next gameweek, on Admin's Top-ups tab; still to build: Flol's fix when the cap drops inside a split |
| 4 | [Captain](spec/04-captain.md) | A Captain from the six starting players, never the coach, and no vice-captain (Craig, 17 Nov 2026). The Captain's points are multiplied; if he plays no game, nobody's are. | partly built: rules; the first Captain stored at Save team, and changed on Pick Team, with Double Captain's second |
| 5 | [Scoring](spec/05-scoring.md) | Per game, low whole numbers, about even for quick and long games; a series scores the best 2 games. Players score kills, assists and deaths (each capped at 3), gold lead at 15, solo kills, first blood, deathless games, multikills and steals. The coach scores first tower, most drakes, barons and elders, a quick win, +3 for a series win and −1 for a series loss, forfeits too. The Captain scores ×1.5, rounded down. | partly built: rules, and settled stats loaded and stored; a forfeited series entered by an admin on Admin's Corrections tab scores its coaches; the screens' points are made up |
| 6 | [Buffs](spec/06-buffs.md) | Buffs are data: a name, an effect from the code's list, a count per split, the stages that allow it. One a gameweek. The buffs are Double Captain (a second Captain for a week, both ×2), Remake (FPL's Wildcard) and Limitless (a week with no budget or team cap): one each per split, in every stage, lost if unplayed. Limitless goes live once the sim has played it clean. | partly built: rules; Double Captain played and cancelled on Pick Team, stored, its limits held on the server; Remake played from Transfers, its hits dropped and its free transfers kept; Bench Boost, dropped 24 Dec 2026, out of the season's data and the pages; Limitless played from Transfers, in the sim's season alone; not yet: Limitless in a real season's buffs, and on Help |
| 8 | [Leagues](spec/08-leagues.md) | Every manager joins Overall, their country's league and their team's supporter league; the team is required at sign-up. Leagues rank on total points, with a season table and one per split. In Split 2, Overall splits into Legend (Split 1's top half) and Rise, points carried. Overall shows a LoL tier, Iron to Challenger, from percentile cut-offs. Private leagues by code or link, from any gameweek. | partly built: rules with Overall tiers, and the Leagues screen to its new picture, with its forms, states and tier crests, on made-up data; leagues stored (the three every manager joins, private leagues by code), Overall's Captains and buffs by tier counted and stored after each deadline, on the live site's timer and by the sim's presses, and each entry's gameweek points stored, with the tie chain's steps (regular transfers, Captain points, team value) and its season and split totals, stored again each time a series turns final, on the live site's timer and by the sim's presses, and a league's table read from them, a gameweek counted from its first final series, once every manager's points are in, with movement and the chase tag, and everyone Unranked until their first gameweek is final; each manager's final rank and tier kept when a season ends; Join paused after the season's limit of wrong codes; any league's table by its address; the Leagues screen reads the server on a deployment: your leagues, ranks and tables, and a private league's create, join, rename, remove, delete and leave; a league link's code kept through sign-up, so Join a league opens with it; Legend and Rise, kept once as Split 1 ends and read on Overall's Split 2 tab; your rank in the split being played beside Overall's from the season's second split; each manager's Captain in a table once the deadline has passed, and Overall's Captains and buffs by tier, on Stats' Captains tab; not yet: Past seasons on a real manager's profile |
| 9 | [Onboarding](spec/09-onboarding.md) | A landing page says what Flol is, then as UCL Fantasy a visitor picks a team with no account, with Auto-fill, and the squad is kept in the browser. Sign-up comes on Save: Google or Discord, then team name, favourite team, country. Late joiners as in FPL. | partly built: the landing page, with its between-splits state; rules, the guest's squad kept in the browser, the front door with its Auto-fill (the squad stays as it is when nothing fits), its team cap and its sign-up sheets on the server's players, prices, deadline, season points and Owned %, Save team saving the entry, picks and the three leagues, Log in, and Google and Discord sign-in, open once its keys are set; one fixed list of countries, first filled in from the browser's time zone; names cleaned as they are kept; a kept squad that can't be a squad dropped; a Discord account with no verified email turned away and told why; an admin resets an offensive team name to a stand-in |
| 10 | [Season and gameweeks](spec/10-season-and-gameweeks.md) | A simulated 2026 season, closed January tests on the LEC's Winter split (to its 14 Mar final) and the LCK Cup (its own split), both on the region switcher, then a fresh public launch in spring with the LCK's Split 1; Road to MSI and the LCK playoffs are the real test. Each stage's rules are settings, set when the 2027 fixtures are out. A gameweek is one LCK week, its deadline 15 minutes before its first series, knockouts included. In knockouts the team cap rises from 2 to 3, the budget to ₩110m, transfers stay ordinary and every series counts. | partly built: the LEC's January test signs up only accounts with an invite, each a personal link; the 2027 season's settings and Split 1's gameweeks and deadlines stored from data/lck, made up; the server's one clock, and the sim's Start, Next day, End of week, Play to end and Wipe on the admin's Sim page, End of week stopping before the next deadline, Play to end a deadline at a time and all three stopping as a later split's transfers open, greyed out until the last press is done and the day's replays are final; a gameweek live from its deadline and final once its last series is, its auto-subs made then, and an admin told of one still open a week on; the sim's 2026 season, its stages' settings and each split's first prices from the formula stored from data/lck, not yet read by the game rules |
| 11 | [Live points](spec/11-live-points.md) | The beta has live points from Riot's unofficial feed, shown as provisional. A series turns final 3 hours after it ends, from Oracle's Elixir and Leaguepedia. Ranks move when a series is final; prices only at the deadline. | partly built: settled-stats rules, a series final 3 hours after it ends, its season's setting, and league ranks moving then, on the sim as each series ends its replay, the season's stats file, saved on Admin's Stats file tab, an admin's pasted Leaguepedia key and stored, re-runnable loads of series, games, lineups and stats; the live feed read once a minute per game and stored as provisional stats, with a down alert to the admin, read on until it comes back; game ids read from lolesports.com's league page, each game read from its series' start on its own; settled stats fetched each hour; a season whose gold mark isn't final stats' 15 minutes refused at load; a manager's own week and every pick's points in it readable from the server, its live games' too, with a series' score from the league page, and Points moving with each reading; alerts emailed once a match day per region, with retries |
| 12 | [Pages](spec/12-pages.md) | Home (a status page), Pick Team, Transfers, Points, Leagues, Stats, an LCK hub for the LCK's fixtures, standings and rosters, a series page, player and coach pop-ups, public manager profiles, Price changes (the new prices each gameweek), Live (a stream picker: official broadcasts and co-streamers beside live points), Help and Settings. | partly built: rules for star and flop, Points' Stars, Flop and Killers, the tier gaps and the Series line's You and Average; a gameweek's Average, average Captain, Highest and every pick's effective ownership stored in one row from its deadline; every page built to its picture on made-up data (Pick Team, Transfers, Points, Home, Leagues and Series to their redraws in the new look, Pick Team with its Rift view and Slots view, the player card as one wide sheet and the coach card on the same one, with its Roster tab, Points with the same two views, an auto-sub standing in the slot he fills, the front door asking for your team first, Transfers as one view with no Rift, its squad a list on a desk, a sold slot left empty with `Put back`, each swap waiting named in the bar, its main key the next step, and a refusal said where it was pressed, Compare, Series with its Events and Player stats tabs, with the player's card Points shares with Transfers); Settings' look as Device or Dark, kept in the browser; Settings reads and saves a manager's team name, favourite team, country, time zone and emails on the server, all at once, one write towards the saves limit, says why a save is refused, and shows no banner; Delete account, Delete team and the download not on the server yet; a page for a wrong address; Schedule's, Stats' and Compare's views kept in the address; Stats' Captains tab, each tier's top Captain and buff, read from the server; Series' EO and who to root for, and Home's deadlines rolling into the next split, on made-up data; leaving unsaved work asks first; `‹ Back` on every page the menu doesn't hold; a signed-out visitor on a manager's page or Live gets `Got a team?` with Log in and Pick a team, and sees `Log in ›` in every page's top bar; Pick Team, Transfers, Points and Live send a manager with no team to pick one; Pick Team and Transfers save to the server, say why a save is refused and show a save made on another page, with each player's figures and the week's series, and no player news yet; Points scores a manager's own squad on the week's stored and live games, with the series to come and their league ranks, their rank in a later split under Overall's, the Average, the average Captain, the Highest and Your week, the Highest opening its manager's team that week; Live shows a manager's own week, with the Average and Highest, beside the series being played, its feed down or the next series, with the streams an admin stores; a series' page shows its games, rosters, records, your points beside the Average, effective ownership and who to root for off the server, with no VOD yet; a manager's page shows their team each week, History, Transfers and leagues off the server, to anyone, with a half for each region they play; Schedule shows the season's stages, series, results, standings and rosters off the server, giving nothing away on the sim, each LCK team's academy roster in its own column and your starters' series marked as on Home, with no news yet; Home shows a manager's own team, week, Overall tier with their rank in a later split, leagues, deadlines, lineup and series off the server, with the last final week's star and flop, the streams an admin stores, All managers' most captained, bought and sold, stored as each save is made, and no Following or player news yet; Stats lists the season's players and coaches off the server, their counts stored a week at a time with its points; any priced player's or coach's card shows their own figures off the server, with no news, K/D/A by series, points by line, results by champion or past seasons yet, and its Captain key not saved; Compare sets any two priced players or coaches side by side on those figures; times in UTC where the browser gives no zone; `Offline, reconnecting` on every page with Save and Confirm off while the connection is down; only the admin section at /admin, sign-in, the front door, Leagues, Pick Team, Transfers, Points, Live, Home, Schedule, Stats, Settings, a series' page, a manager's page, the player and coach cards and Compare read the backend, and a page error in a manager's browser reaches the admin as an alert |
| 13 | [Korean touches](spec/13-korean-touches.md) | No ads and no made-up sponsors but the word on each team's shirt (Craig, 23 Dec 2026); cheers and jeers after LCK fans' LED trucks, shown as plain rows ([spec/14](spec/14-following.md)); a birthday cake on a player's week; no hangul on any screen but the shirts' word and the sign-up cheer (Craig, 23 Dec 2026); fun team shirts and crests, and where each shows. No points. | partly built: crests and birthday week (Leaguepedia's birthdays), on made-up data; no LED panels, sponsor note or hangul banner, and no hangul on a screen but the shirts' word and the sign-up cheer; the rest not built |
| 14 | [Following, cheers and jeers](spec/14-following.md) | Follow other managers by request, one-way, in the beta. A feed of their series points, big Captains and transfers. Cheer or jeer anyone you follow once a gameweek, from a database of preset lines. | partly built: follows, the feed and cheers and jeers as rules, and the Following page on made-up data; follows, requests and blocks stored, in both regions, with the calls the pages make; the Following page reads them, and its feed from the season's games; cheers and jeers sent there and on Home, and received there, their lines added and approved on the Admin page; a real manager's page has the Follow key and the cheers and jeers they were sent; who you've blocked listed on Following, each with Unblock |
| 15 | [Beta testing](spec/15-beta-testing.md) | A busy game simulated on staging, once the site is basically complete: the LCK's 2026 replayed from a snapshot by Next day, End of week and Play to end, as spec/10's road to launch sets out, 1,000 test managers through the real rules, full leagues, feed trouble thrown in, and Craig playing along. The replayed season is kept as a test; a deadline-rush load test runs once before launch. | partly built: the LCK's 2026 loaded as the sim's season, with each split's first prices from the formula, and Next day replaying each game through the live reader from its settled stats, the buttons waiting until the last press is done and the day's replays are final, and moving prices at each deadline they pass and, once the day's replays have played, finishing each week whose series are all final, End of week and Play to end with no replays, Play to end one deadline at a time; test managers signed up with a first squad and making their week at each deadline through a manager's saves, by their weekly styles, Split 2's new team included, and making private leagues of 3 to 200 with a late joiner, a removed member and a tied pair in each big one, and the sim's check and end-of-season report, opening on the season being played with a season picker; a loaded run started with its test managers and wiped from the Sim page, the same wipe ready to clear January's test before launch; no saved timelines or feed trouble yet |
| 16 | [Regions](spec/16-regions.md) | One game per region, the LCK and the LEC, on one account: a team per region, with its own leagues and ranks. The LEC from Spring 2027, in euros, on the LCK's pages with its own culture; every series in a week counts. Each region at its own address; one profile shows both. | partly built: a region as a data folder; entries, favourite teams and leagues stored per season, so per region, the country changed in every region; the short sheet's Save team starting a second region on the account's manager, on the server; a manager's flag in league tables and on the profile, and Settings deleting one region's team or the whole account, on made-up data; the LEC's 2027 Winter data in data/lec (teams, rosters with nationality, schedule, gameweeks, first prices in euros) and its teams' approved crests, shirts and shirt colours, which the crest, shirt and team bar parts draw, its teams and players on no screen yet; each region at its own address (`/lck`, `/lec`) in its own colours, the LEC with no hangul and its own cheer, with a page for one the site hasn't opened; the regions a site opens and its season, as settings; a manager's page topped with a half for each region they play, its team, favourite team and Overall, the other half opening their page there, and from a region they don't play opened on the one they do; bare flol.gg's chooser, and a signed-in manager going on to the region they last played; no switcher or second-team sheet yet |

## Later

- A watchlist, as FPL's (Craig, 14 Nov 2026) ([spec/03](spec/03-transfers.md)).
- A `+` on each Stats row that opens Transfers with that player chosen (Craig, 17 Nov 2026)
  ([spec/12](spec/12-pages.md)).
- Following personalities (casters, streamers who play), teams and players; reactions other than
  cheers and jeers (Craig, 14 Nov 2026) ([spec/14](spec/14-following.md)).
- A second live source, researched if Riot's live feed breaks during the beta (Craig, 13 Nov 2026)
  ([spec/11](spec/11-live-points.md)).
- The values of each stage's settings, set when the 2027 fixture dates come out
  ([spec/10](spec/10-season-and-gameweeks.md)).
- Unkillable, a buff with no negative points for a gameweek ([spec/06](spec/06-buffs.md)).
- SOOP and CHZZK streams on the Live page, once their embedding is checked (Craig, 13 Nov 2026)
  ([spec/12](spec/12-pages.md)).
- Head-to-head leagues, and FPL's public leagues of strangers (Craig, 13 Nov 2026).
- A guided tour for newcomers; the beta has the Help page only (Craig, 13 Nov 2026)
  ([spec/09](spec/09-onboarding.md)).
- A line on Points when a manager's tier changes, such as "Promoted to Diamond IV" (Craig, 14 Nov 2026)
  ([spec/08](spec/08-leagues.md)).
- A line chart of the manager's Overall rank by week, on the profile above History (Craig, 17
  Nov 2026). FPL's Gameweek History has a table only, as Flol's profile does now.
- A difficulty rating for each series (Craig, 13 Nov 2026).
- A free sale of a knocked-out team's players in the knockouts, only if the LEC's test shows
  squads dying when teams go out (Craig, 21 Dec 2026) ([spec/10](spec/10-season-and-gameweeks.md#knockouts)).
- The LEC's buffs and stage values, once Craig has reviewed the 2027 Spring schedule and its
  roadtrips (Craig, 18 Nov 2026) ([spec/16](spec/16-regions.md)).

## Out of scope

- The achievement book and a trophy room of achievements (Craig, 17 Nov 2026; parked since 13
  Nov). The research stays in `docs/research/` as background.
- A draft game.
- Cash prizes.
- A gameweek per match day: "lots of transfers… more admin" (Craig, 11 Nov 2026).
- A coach scored as the average of his players' points, CBLOL's 2026 way (Craig, 11 Nov 2026).
- The coach as Captain (Craig, 12 Nov 2026).
- A vice-captain (Craig, 17 Nov 2026): substitutes are rare in the LCK.
- A point for a game won, for players or the coach; role quests; CS and vision lines (Craig, 12 Nov 2026).
- Points for playing (Craig, 13 Nov 2026).
- GRID as a data source: not asked (Craig, 13 Nov 2026).
- Riot's esports schedule API and its key, which is Riot's own (Craig, 13 Nov 2026).
- A cup: "Cup is just head to head. We stick to points for now" (Craig, 13 Nov 2026).
- A prizes page, and a price predictor (Craig, 13 Nov 2026).
- A watchlist, and projected points on the player card (Craig, 13 Nov 2026).
- From LiveFPL (Craig, 27 Nov 2026): a cost or gain number on Points' Killers and Stars; a worked
  difference on the Series page's You and Average line; the tier gaps on Home; the words Threat
  and Differential, which are Killer and Star.
- Renaming Killer or the other buffs: a hover explains them (Craig, 16 Nov 2026). Carry became
  Captain, and Dual Carry Double Captain (Craig, 17 Nov 2026).
- Unlimited transfers in knockout weeks, and a bigger bench there (Craig, 21 Dec 2026)
  ([spec/10](spec/10-season-and-gameweeks.md#knockouts)).
- Bench Boost (Craig, 24 Dec 2026), Coach Diff in 2027, and Elder Dragon, a team ×2
  buff: "a stack of a stack" (Craig, 21 Dec 2026)
  ([spec/06](spec/06-buffs.md#dropped)).
- Keys, legends or explainer lines for a word ([spec/12](spec/12-pages.md#words)).
- A sign-up per region; private leagues across regions; Legend and Rise in the LEC; the Korean
  theme in the LEC; players' flags in the LCK (Craig, 18 Nov 2026) ([spec/16](spec/16-regions.md)).

## Glossary

| Term | Meaning | Not |
|---|---|---|
| week | The window one squad and one captain score for, with one deadline: one LCK week, as LoL fans and Riot number it. Shown as Split 1 Week 3, or Week 3 where the split is clear (Craig, 18 Nov 2026). FPL calls it a gameweek; the spec's prose still may. | gameweek, matchweek, GW |
| series | One fixture between two teams, a Bo3 or Bo5. | match |
| game | One game within a series (Craig, 18 Nov 2026: game and series only). | map, set |
| stage | A part of a competition with its own settings: groups, Road to MSI, play-in, playoffs. | phase |
| round | One round of a knockout bracket. | |
| test manager | A computer-run manager, in the simulated season and the January tests; players never see the word (Craig, 18 Nov 2026). | bot (the bot laner) |
| staging | The Convex deployment of its own that test runs use, wiped each run (Craig, 18 Nov 2026). | test site |
| Captain | The player whose points are multiplied this gameweek, as in FPL. There is no vice-captain. | Carry |
| table | A league's ranking: one for the season and one per split. | leaderboard |
| Perfect score | The most a team could have scored in a gameweek, under the squad rules and no budget: a Captain and 7 starters. | team of the week |
| LCK hub | The LCK's own fixtures, standings and rosters. | fixtures page |
| coach | The slot that is a team, scoring the team's play, shown as its head coach. | team slot |
| tier | An Overall place as a LoL ranked tier, Iron to Challenger (Craig, 14 Nov 2026). | league, rank |
| division | A step within a tier, IV (lowest) to I. | |
| rank | A manager's place in a table. Example: 48,211th. | tier |
| cheer | A preset message a manager sends someone they follow, once a gameweek, to praise their week (Craig, 16 Nov 2026). | truck, coffee truck |
| jeer | The same, to mock their week. | truck, protest truck |
| hover | One short line that explains a word: on hover on desktop, on tap on the phone. | tooltip, key, legend |
| Price changes | The page of a gameweek's new prices (Craig, 16 Nov 2026). | Patch update |
| buff | A one-off a manager plays in a gameweek, such as Double Captain: FPL's chip (Craig, 14 Nov 2026). | chip, boost |
| Card view | The starters as the LCK broadcast's lineup (Craig, 16 Nov 2026). No page has it since Perfect game went. | List view |
| Slots view | The starters as one row of slots, with the bench under them: the second view on Pick Team and Points (Craig, 24 and 25 Dec 2026). | List view |
| Rift view | The starters on Summoner's Rift, each at his place: the first view on Pick Team and Points, beside Slots view (Craig, 24 and 25 Dec 2026). | Pitch view, map view |
| region | One of Flol's games, by its LoL league: the LCK or the LEC. Each has its own squads, prices and leagues (Craig, 18 Nov 2026). | game, competition, mode |
