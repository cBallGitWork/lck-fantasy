# src/fixtures

Made-up data the screens are built on until the backend wires real data.

Only data two or more screens share lives here. A screen's own made-up data goes in its folder (`src/screens/<name>/fixtures.ts`), so screens built side by side never edit the same file.

- `ahead.ts`: the two weeks past Week 4 and how hard each team is, for `Fixtures` on Transfers and Pick your squad.
- `week3.ts`: the Split 1 Week 3 the approved pictures share. It re-exports the files below, so a screen imports the week from one place. The preview is one moment (`NOW` in `weeks.ts`: Week 3's Saturday, T1 v DK game 2 live); every page tells it, and `src/screens/story.test.ts` checks that pages naming the same figure agree.
- `sampleManager.ts`: the sample manager alone, Baron Steal FC, which the app names on every page with no server; `competition.ts` hands it on.
- `competition.ts`: the teams, the season, the split the pictures show and its title (`SEASON`, `COMPETITION`, `COMPETITION_TITLE`), the competition's values (the Captain's multiplier, counted games, series length, team cap, hit, buffs), how a series and the Captain score (`seriesPoints`, `captained`), the sample manager Baron Steal FC, and a card's id (`playerId`).
- `weeks.ts`: Weeks 1 and 2 final, Week 3's series final and at the preview's moment (worked from the final ones), Week 4's fixtures, both deadlines, Week 4's free transfers, a day's two series times, and the preview's moment (`NOW`), from which every countdown is worked (`countdown`).
- `played.ts`: Baron Steal FC's nine's games in Weeks 1 to 3 (`POINTS_SQUAD`, `WEEK1_PLAYED`, `WEEK2_PLAYED`, `squadPlayedOf`): every figure for them is worked from these.
- `squads.ts`: Baron Steal FC's squads at the preview's moment and once Week 3 is final (a squad member's series in it, `playedIn`), whose totals Points and Leagues share (`MY_EARLIER_WEEKS`, `MY_WEEK3`, `rawWeekOf`); each week's Average and Highest (`figuresOf`); and each week's Perfect score, from everyone's week by the server's own sum (`perfectScoreIn`).
- `players.ts`: the Stats picture's players and coaches, Bdd and Cuzz, and the made-up rest of the LCK (`OFF_PAGE_PLAYERS`, all of them `EVERYONE`): one row each, every page's price (from `prices.json`, the made-up first prices the convex tests share through `convex/world/season.fixture.ts`), owned % and season points (`statsOf`); each one's points in every series, the one figure every page shows (`seriesPointsIn`, `weekPointsOf`, `seriesPlayedBy`, `last3PlayedBy`); and his place among his role (`rankAmong`, `roleCount`).
- `workedGames.ts`: a made-up pick's points worked from his games' K/D/A and lines (`workedOf`), for Points and Live.
- `games.ts`: each game's winner (`winnerOf`) and a game from a team's side at Points' moment (`gameAt`), and Baron Steal FC's Week 3 games, champion, K/D/A and the lines that scored, at Points' moment or once final (`weekGamesOf`): Points' sheet, Series, Live, Home and the cards all show these.
- `standings.ts`: the two groups' standings at the preview's moment, worked from the series played, as the LCK hub, Series and Stats share them (`standingOf`, `recordOf`, `recordAfter`, `gamesOf`).
- `t1Season.ts`: T1's series played and to come, and Faker's and kkOma's season figures, as their cards and Compare share them.
- `myLeagues.ts`: Baron Steal FC's Overall rank and tier, his four other leagues, and his season total, as Home, Points and Leagues list them.
- `break.ts`: the made-up break between Split 1 and Split 2, as Home, Pick Team and Transfers show it (`docs/design/approved/between-splits/`).
- `streams.ts`: Split 1's streams list, as Home's and Live's pickers both show it, the one they open on, and a stream's label (`STREAMS`, `DEFAULT_STREAM`, `streamLabel`).
- `series.ts`: a series by its id, a team's series, its week (`weekOfSeries`), its opponent, and a series read from one team's side (`playedFromSide` for one played).
- `photos.ts`: a player's saved portrait for the pictures' split, by handle (`photoOf`), from `data/lck/photos/`; none yet.
- `rosters.ts`: the LCK teams' rosters in role order (`ROSTERS`), a rostered name's team (`teamOf`), and T1's prices.
- `managers.ts`: the made-up managers Minji, Jae and Dan, as Following, Profile, Leagues and Home show them, five more Following and the Pub League share, Minji's Weeks 1 to 3 (her Week 3 team, `MINJI_WEEK3`), the three's Week 3 so far (`WEEK3_SO_FAR`), Week 3's top manager, whom every Highest › opens (`TOP_MANAGER`), and one Week 3 series each of the three, as Following's and Home's feeds show it (`FOLLOWED_WEEK3`).
