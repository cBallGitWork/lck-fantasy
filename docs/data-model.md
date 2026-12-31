# Data model

How the LCK is held as data. Claude proposed it; Craig said yes on 14 Nov 2026, so #36 builds
these tables. The facts come from [the 2026 calendar](research/lck-2026-season-calendar.md).

**Contents:** [The shape](#the-shape) · [The real world](#the-real-world) ·
[Gameweeks](#gameweeks) · [Stats and points](#stats-and-points) · [The game](#the-game) ·
[What the LCK forces](#what-the-lck-forces)

## The shape

Two halves, kept apart:

- **The real world**: what happened in the LCK. It comes from a feed and is never edited by the
  game, only corrected by an admin.
- **The game**: what managers did. It reads the real world and never writes to it.

Every real-world row belongs to a competition and a season, so the LCK Cup, Split 1, Split 2
and later another league are rows, not code.

## The real world

| Table | One row is | Key fields |
|---|---|---|
| `competitions` | a league the game can run on | name (LCK), region, time zone (KST) |
| `seasons` | one year of it | competition, year, settings, stages, each split's price line (from its first prices), the stage with raised limits that is next or on (its split, name and first gameweek), kept as a gameweek turns final |
| `stages` | a block with one format | season, name (LCK Cup, Rounds 1–2, Road to MSI, Rounds 3–4, Play-In, Playoffs), format (round robin, double elimination), series length (Bo3, Bo5), Fearless Draft or not, start and end dates, which split of the game it counts in, its team cap and budget, and who is in it, best seed first, once known (the sim's are sent only once the stage is next) |
| `teams` | an LCK team | name, short code, crest |
| `players` | a person | handle (Faker, his first name, which picks name), his latest name once renamed, real name, country, the feed's ids |
| `contracts` | a player at a team for a spell | player, team, role, from, to, starter or substitute |
| `series` | one Bo3 or Bo5 | stage, the two teams, scheduled start (UTC), state (to come, live, final), score in games, winner; its start, a forfeit's as an admin entered it, with no game; how many times its stats have been stored |
| `games` | one game in a series | series, game number, sides (blue, red), length in seconds, winner, patch, its Leaguepedia page's key, a fingerprint of its stored rows |
| `gamePages` | a game's Leaguepedia match data, as it sent it | game, page; apart from its game, so a game's read stays small |
| `gameLineups` | who played a game | game, player, team, role, champion |
| `streams` | a stream of a competition's series, for Live's and Home's pickers | competition, its place in the pickers, name, language, platform (Twitch, YouTube), channel, official or a co-streamer |

Notes:

- **Role is on the contract and on the lineup, not on the player.** A player can change role
  between spells, and a stand-in can play out of role for one game. The lineup is what happened;
  the contract is what the game lists him as.
- **The coach** is a `contracts` row with the role `coach`. The coach slot picks the team, not
  the person: its pick holds a team, which scores the team's play and shows whoever holds the
  team's current coach contract, so a change of head coach changes no pick
  ([spec/01](../spec/01-squad-and-slots.md)). It scores the team's lines per game
  ([spec/05](../spec/05-scoring.md)).
- **Roles** are a fixed list for LoL: top, jungle, mid, bot, support, plus coach. This is a rule
  of the sport, like FPL's four positions, so it can be a constant.
- **Substitutes and call-ups.** LCK teams register more than five players and promote from the
  Challengers league mid-split. A new `contracts` row adds the player to the game's player list
  from its start date.

## Gameweeks

| Table | One row is | Key fields |
|---|---|---|
| `gameweeks` | one round of the fantasy game | season, number, split, deadline (UTC), the season file's deadline once the league has moved it, first and last series, state (to come, live, final), whether every entry's points are in, and which series, each at which storing, those points count; whether an admin topped up free transfers for it |
| `gameweekSettings` | the settings one gameweek runs under | season, gameweek, the settings and stages (kept from its deadline); apart from its row, so the deadline job reads small rows |

- A gameweek is a list of series, not a date range worked out in code. An admin can move a
  series between gameweeks, which covers postponements.
- **Proposal:** in the regular stages a gameweek is the LCK's own week, Wednesday to Sunday. Every
  team plays exactly two Bo3s in it, so there are no blanks or doubles there.
- One deadline per gameweek, 15 minutes before its first series
  ([spec/10](../spec/10-season-and-gameweeks.md)).
- Road to MSI, the Play-In and the playoffs are uneven: four teams sit out Road to MSI, and in the
  playoffs a team can play none, one or three Bo5s in a week. A knockout gameweek is still one
  LCK week, never one bracket round ([spec/10](../spec/10-season-and-gameweeks.md)).

## Stats and points

| Table | One row is | Key fields |
|---|---|---|
| `gameStats` | one player in one game, as the feed sent it | game, player, kills, deaths, assists, CS, gold, gold difference at 15, CS difference at 15, plus the raw payload |
| `liveFrames` | the latest live reading for a game in play | the feed's game id, season, state (polling, finished, down), read at, the reading so far for each player |
| `scheduledSeries` | a series from lolesports.com's league page, stored before it starts | season, its id there, its two teams' codes (none until settled), scheduled start, the games each side has won and how many it is the best of, its games' feed ids, state (to come, reading, stopped) |
| `scoringRules` | one toggle of the scoring | season, stat, role, the rule (per N, threshold, bonus), points, on or off |
| `seriesPoints` | one player's or coach's points for one final series, for his card | season, gameweek, pick, series, when it started, the other team, whether he started it, the champion he played in each game, points; kept with `weekStats` |

- **Raw stats are kept, points are worked out.** A rule change re-scores every series from
  `gameStats`, and the breakdown shows a manager where each point came from.
- **Points are per series**, as Craig said: a series scores a player's or coach's best 2 games
  ([spec/05](../spec/05-scoring.md)).
- **Live and final are separate.** Live points are provisional readings; a series turns final when
  the settled stats arrive, and only final points move prices and ranks.
- **Scoring rules are data per season**, with a weight per role, so the toggles and position
  weights Craig described need no code change to tune.

## The game

| Table | One row is | Key fields |
|---|---|---|
| `managers` | a signed-in person | account, country, when the Terms were agreed, the time zone and emails picked in Settings; a test manager's made-up name, a real manager's never kept |
| `entries` | a manager's team in one season | manager, season, team name, hangul banner, favourite team, first gameweek, bank, the last split whose raised limits its manager was told of |
| `picks` | an entry's squad for one gameweek | entry, gameweek, player (a team for the coach slot), slot (role, flex, coach, bench order), Captain (no vice-captain), buy price |
| `limitlessPicks` | an entry's squad for its Limitless week alone, beside its `picks`, which are back at the next deadline | as `picks` |
| `transfers` | one player out, one in | entry, gameweek, which confirm, out, in, prices, the out player's buy price, the squad and armband just before the confirm (its Undo puts them back), made in a Limitless squad or not; free or a hit (−6) is worked out from the gameweek's rows, never stored |
| `capFixes` | one player out, one in, by Flol's fix of a squad over the team cap at the deadline it drops inside a split (spec/03) | entry, gameweek, out, in, prices, the out player's buy price; never a transfer, so no hit, price move or tie-break counts it, and Transfers shows it |
| `buffPlays` | a buff used | entry, gameweek, buff |
| `prices` | a player's price over time | player, season, from gameweek, price in won, academy or not, set by a price move or an admin, and whether an admin moved his team on a weekly move's row |
| `markets` | a gameweek's market: the players on sale in it | season, gameweek, each pick's price and academy mark; written from `prices` in the step that changes them, so a page reads one row, not the season's price history |
| `entryGameweeks` | an entry's result for a gameweek | season, entry, gameweek, points after hits, the points hits took off, live or final when scored, the tie chain's regular transfers, Captain points and team value at its deadline, and once final its overall rank and its move, its rank in the week alone, and whether its score was among the week's highest or lowest; the auto-subs made come later |
| `leagues` | a mini-league | season, kind (overall, country, supporter, private); a private one's name, join code, maker and the gameweek it scores from |
| `leagueEntries` | an entry in a league | league, entry, joined from gameweek |
| `leagueTableBuilds` | a league's table on one tab as last worked out | season, league, tab (the season, a split, Legend or Rise), the build its rows carry, when its points were read, the latest gameweek it counts, how many it ranks and the league's members |
| `leagueRows` | one manager's row in a table's build | season, league, tab, build, entry, rank, places moved, the last counted week's points, the total, and on Legend and Rise the split's points |
| `overallGroups` | an entry's Overall group in Split 2 | season, entry, Legend or Rise; kept as Split 1's last gameweek turns final, and one with none is Rise |
| `follows` | a manager following another, or asking to | follower, followed (managers, so in both regions), accepted or waiting |
| `blocks` | a manager stopped from following another | blocker, blocked |
| `cheers` | a cheer or jeer sent | season, gameweek, from, to (managers), kind, line, its text as filled in when sent |
| `cheerLines` | a preset line | id, kind, text, trigger, weight, approved or waiting; shared by every region |
| `deadlineTiers` | an entry's Overall tier at a gameweek's deadline; none while Unranked | season, gameweek, entry, tier |
| `seasonFinishes` | an entry's final place in a season that has ended | season, entry, manager, final Overall rank, tier and division; kept as the season's last gameweek turns final |
| `weekFigures` | a gameweek's figures over every manager | season, gameweek, how many score in it, the Average, the average Captain, the Highest and whose and the Perfect score (none before anyone has scored), and each pick's points, managers counting and weight with multipliers; counted at the deadline, then with each storing of points |
| `weekStats` | a gameweek's counts for Stats | season, gameweek, how many managers, and each pick's owners, games, series, points and each line's count, its final series alone; stored with `weekFigures` |
| `weekPicks` | one pick's counts in a gameweek, for Home's All managers | season, gameweek, pick, managers with him as Captain (saved, under Limitless, as second Captain), bought and sold; added to as each save is made, a week with no rows yet stands as the latest earlier one of its split, its Captains alone carried |
| `tierPicks` | Overall's Captains and buffs by tier for a gameweek, read by Stats' Captains tab | season, gameweek, the ten rows |
| `priceMoves` | a gameweek's price move, run once after its deadline | season, gameweek, when, how many prices moved |
| `accountWrites` | one write an account made, inside its limit's window | account, kind (saves, transfers, leagues, new teams), when; older rows are deleted as it goes |
| `wrongCodes` | a league code an account tried that joined nothing, inside the season's window | account, when; older rows are deleted as it goes |

- **Accounts.** Convex Auth's own tables hold accounts and sessions; a manager's account is its
  `users` row.
- **A squad before sign-up.** The onboarding rule (pick first, sign up after) means a squad can
  exist with no manager. The draft squad lives in the browser, and becomes an `entries` row on
  sign-up.
- **A team always has a lineup.** `picks` rows are copied forward at each deadline, so an entry
  that does nothing still fields last week's team.
- **Buffs, slots and squad sizes are data per season**, so they can be tuned after the beta.

## What the LCK forces

Things FPL never has to handle, which the model above allows for:

1. **A series is several games.** Points per series, from the best 2 games
   ([spec/05](../spec/05-scoring.md)).
2. **Series length is unknown in advance.** A Bo3 lasts two or three games, so anything summed
   rewards the loser of a 2–1 less than the winner of a 2–0 only if the rules say so. The
   backtest measures this.
3. **Ten teams, five roles.** The player pool is about 50 starters, against FPL's 500 or more.
   Squads will overlap far more, so prices and the flex slot carry more of the game.
4. **Fearless Draft** in the post-season means a player's champions run out over a series. The
   lineup keeps the champion, so a later rule can read it.
5. **Roster moves mid-split** arrive as new contracts, and a benched starter is the LCK's
   version of an injury.
6. **Long breaks.** MSI leaves about six weeks with no series. Gameweeks simply stop and start.
7. **Patches.** Each game keeps its patch, so stats can be compared within one.
