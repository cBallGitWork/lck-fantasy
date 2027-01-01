// Leagues on the shared Week 3 of Split 1, at Points' moment (Saturday, T1 v DK game 2 live): after
// the deadline, so Captain shows. The pictures (docs/design/approved/leagues/) draw a made-up Split 2
// Week 14; they bind the layout, tabs and groups, and this file holds Week 3's figures. Names and numbers are
// examples. The sample manager and the Pub League's managers in MANAGERS are the shared ones. The backend feeds each of
// these once it is wired (#38).

import { SEASON_DATA } from "../../../shared/region";
import { inLegend } from "../../../convex/leagues/tables";
import { countryOf, fillerAt, managerIdOf, MANAGERS, MINJI_WEEK3, TOP_MANAGER, WEEK3_SO_FAR, type MadeUpManager } from "../../fixtures/managers";
import { MY_LEAGUES, MY_OVERALL, MY_SEASON_TOTAL, overallTierOf, type MyLeague } from "../../fixtures/myLeagues";
import { teamOf } from "../../fixtures/rosters";
import { seriesById } from "../../fixtures/series";
import { SAMPLE_MANAGER, MY_WEEK3, POINTS_WEEK, SEASON, WEEK3_DEADLINE, WEEK4_SERIES } from "../../fixtures/week3";
import type { MyLeagues } from "./forms";
import { WORDS } from "./words";
import { PAGE_SIZE, pagesOf } from "./server";
import { FIRST_PAGE, type CompetitionTabs, type LeagueMark, type LeagueMember, type LeagueSummary, type LeagueView, type NewTable, type PrivateEntry, type ScoringWeeks, type Standings, type StandingRow } from "./types";

const WEEK = POINTS_WEEK.week;

/** The season's tabs and Overall's groups, as the competition's data will hold them (spec/08). */
export const COMPETITION: CompetitionTabs = {
  season: SEASON,
  tabs: ["Season", "Split 1", "Split 2"],
  seasonTab: "Season",
  groupedTab: "Split 2",
  groups: Object.values(WORDS.groups),
};

/** The split being played at Week 3. */
const THIS_SPLIT = "Split 1";

/**
 * A league's tables at Week 3: the season and Split 1 are one table until Split 2 starts, as every week scored so far is
 * Split 1's. A split's table shows once a week of it has scored (spec/08, Tables).
 */
const seasonAndThisSplit = (standings: Standings): LeagueView["tables"] => ({ [COMPETITION.seasonTab]: standings, [THIS_SPLIT]: standings });

/** The league a bare /leagues opens: Overall, as Leagues in the top bar does (spec/08-leagues.md:156). */
export const OPEN_LEAGUE_ID = "overall";

/** The league the pictures of a private league's sheets and Admin menu open on (docs/design/approved/leagues/). */
export const PICTURE_LEAGUE_ID = "pub-league";

/** Each general league's mark past Overall's tier: the country's flag, the team's crest (plate.md, A league's mark). */
const GENERAL_MARKS: Record<string, LeagueMark> = {
  "united-kingdom": { kind: "flag", country: "United Kingdom" },
  "t1-supporters": { kind: "crest", team: "T1" },
};

function markOf({ id, kind }: MyLeague): LeagueMark {
  if (kind === "private") return { kind: "group" };
  const mark = GENERAL_MARKS[id];
  if (!mark) throw new Error(`${id} has no mark in GENERAL_MARKS`);
  return mark;
}

export const LEAGUE_LIST: LeagueSummary[] = [
  { id: "overall", name: "Overall", kind: "general", mark: { kind: "tier", tier: MY_OVERALL.tier }, rank: MY_OVERALL.rank, move: MY_OVERALL.move, size: MY_OVERALL.size },
  ...MY_LEAGUES.map((league): LeagueSummary => {
    const { id, name, kind, rank, move, size } = league;
    return { id, name, kind: kind === "private" ? "private" : "general", mark: markOf(league), rank, move, size };
  }),
];

type Line = [rank: number, move: number | null, team: string, manager: string, captain: string, week: number, total: number, split?: number];

/** A table's rows from its lines, each Captain with his team; the sample manager's row is marked yours, and with `chasing` tagged with the points to the row above. */
function rows(lines: Line[], chasing = false): StandingRow[] {
  return lines.map(([rank, move, team, manager, captain, week, total, split], i) => {
    const mine = team === SAMPLE_MANAGER.team;
    const above = lines[i - 1];
    const chase: StandingRow["chase"] = mine && chasing && above ? { kind: "chasing", points: above[6] - total, rank: above[0] } : null;
    return {
      rank,
      move,
      team,
      country: countryOf(manager),
      managerId: managerIdOf(manager),
      captains: [{ team: teamOf(captain), name: captain }],
      week,
      total,
      split,
      mine,
      chase,
    };
  });
}

/** The Captains the fillers take in turn: one played Double Captain, so has two. */
const FILLER_CAPTAINS = [["Faker"], ["Chovy"], ["Ruler", "ShowMaker"], ["Canyon"], ["Zeus"], ["Keria"]] as const;

/** The places the fillers moved, in turn. */
const FILLER_MOVES = [2, null, -1, 5, -3] as const;

/** Ranks `first` to `last` of a long table: the managers in `named`, and a filler at every rank between them, scoring what `points` gives his rank. */
function longTable(first: number, last: number, named: readonly StandingRow[], points: (rank: number) => { week: number; total: number }): StandingRow[] {
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const rank = first + i;
    const { id, team, country } = fillerAt(rank);
    return (
      named.find((row) => row.rank === rank) ?? {
        rank,
        move: FILLER_MOVES[rank % FILLER_MOVES.length]!,
        team,
        country,
        managerId: id,
        captains: FILLER_CAPTAINS[rank % FILLER_CAPTAINS.length]!.map((name) => ({ team: teamOf(name), name })),
        ...points(rank),
        mine: false,
        chase: null,
      }
    );
  });
}

/** The ranks a page holds of a table of `size`. */
const ranksOn = (page: number, size: number) => [(page - 1) * PAGE_SIZE + 1, Math.min(size, page * PAGE_SIZE)] as const;

/** The sample manager's row in a league, its rank and move his: his Week 3 so far, and a total counted from the league's first week. */
function me(leagueId: MyLeague["id"] | "overall", total: number): Line {
  const league = leagueId === "overall" ? MY_OVERALL : MY_LEAGUES.find((l) => l.id === leagueId);
  if (!league) throw new Error(`Baron Steal FC is not in ${leagueId}`);
  return [league.rank, league.move, SAMPLE_MANAGER.team, SAMPLE_MANAGER.name, "Faker", MY_WEEK3.liveTotal, total];
}

/** A made-up manager's row: his team and name from MANAGERS. */
const theirs = ({ team, name }: MadeUpManager, rank: number, move: number | null, captain: string, week: number, total: number): Line => [rank, move, team, name, captain, week, total];

/** A row whose total counts only this week: a league scoring from Week 3. */
const fromThisWeek = (rank: number, move: number | null, team: string, manager: string, captain: string, week: number): Line => [rank, move, team, manager, captain, week, week];

const PUB_LEAGUE: LeagueView = {
  kind: "private",
  id: "pub-league",
  name: "Pub League",
  scoringFrom: 1,
  code: "PUB-7K2Q",
  role: "maker",
  week: WEEK,
  deadlinePassed: true,
  openTab: COMPETITION.seasonTab,
  tables: seasonAndThisSplit({
    pages: 1,
    rows: rows(
      [
        theirs(MANAGERS.minji, 1, null, "Ruler", MINJI_WEEK3.points, MINJI_WEEK3.total),
        me("pub-league", MY_SEASON_TOTAL),
        theirs(MANAGERS.dan, 3, -1, "Faker", WEEK3_SO_FAR.dan, 296),
        theirs(MANAGERS.jae, 4, 2, "ucal", WEEK3_SO_FAR.jae, 291),
        theirs(MANAGERS.tom, 5, null, "Chovy", 61, 284),
        theirs(MANAGERS.sam, 6, -2, "Gumayusi", 49, 277),
        theirs(MANAGERS.priya, 7, 1, "Zeus", 70, 270),
        [8, -1, "Smeb Nostalgia", "Liam Byrne", "Kiin", 58, 263],
        theirs(MANAGERS.ella, 9, null, "Aiming", 63, 255),
        theirs(MANAGERS.joe, 10, 1, "Keria", 72, 246),
        [11, -1, "Ambition FC", "Chris Lee", "Canyon", 41, 235],
        [12, null, "Gank Plank", "Ruth Ade", "Faker", 55, 223],
      ],
      true,
    ),
  }),
};

/** The row the Remove pictures pick (remove-pick, remove). */
export const REMOVE_PICK = PUB_LEAGUE.tables.Season?.rows.find((r) => r.managerId === managerIdOf(MANAGERS.priya.name));

/** Flol Discord's managers by name: its top five, and yours 14th with his neighbours (spec/08's example). */
const FLOL_DISCORD_NAMED = [
  ...rows([
    fromThisWeek(1, 2, "Canyon Diff", "Hye-jin Lim", "Canyon", 120),
    fromThisWeek(2, -1, "Smash Mouth Kiin", "Leo Grant", "Kiin", 116),
    fromThisWeek(3, null, "Ward Hoarders", "Ama Owusu", "Keria", 113),
    fromThisWeek(4, 1, "Lehends Never Die", "Rui Tan", "Faker", 109),
    fromThisWeek(5, -2, "T1 Til I Die", "Nadia Khan", "Faker", 106),
  ]),
  ...rows(
    [
      fromThisWeek(12, 3, "Bdd Wolf", "Owen Shaw", "Bdd", 97),
      fromThisWeek(13, null, "Siwoo Sweep", "Mei Lin", "Chovy", 96),
      me("flol-discord", MY_WEEK3.liveTotal),
      fromThisWeek(15, 1, "Oner Way Ticket", "Sean Doyle", "Oner", 92),
      fromThisWeek(16, -1, "Clid Was Here", "Ines Silva", "Zeka", 90),
    ],
    true,
  ),
];

/** How many managers Flol Discord holds: 86, so two pages. */
const FLOL_DISCORD_SIZE = MY_LEAGUES.find((l) => l.id === "flol-discord")!.size;

/** A page of Flol Discord, which counts from this week, so a week's points are the total: they fall with rank, between and after the named. */
function flolDiscordPage(page: number): StandingRow[] {
  const points = (rank: number) => (rank < 12 ? 106 - Math.ceil((rank - 5) * 1.2) : 90 - Math.ceil((rank - 16) * 0.8));
  return longTable(...ranksOn(page, FLOL_DISCORD_SIZE), FLOL_DISCORD_NAMED, (rank) => ({ week: points(rank), total: points(rank) }));
}

const FLOL_DISCORD: LeagueView = {
  kind: "private",
  id: "flol-discord",
  name: "Flol Discord",
  scoringFrom: 3,
  code: "FLOL-22XB",
  role: "member",
  week: WEEK,
  deadlinePassed: true,
  openTab: COMPETITION.seasonTab,
  tables: seasonAndThisSplit({ pages: pagesOf(FLOL_DISCORD_SIZE), rows: flolDiscordPage(FIRST_PAGE) }),
};

/** Overall's managers by name: its top seven, and yours with his neighbours. Overall has no chase tag: Points shows the gap to the next tier. */
const OVERALL_NAMED = rows([
  [1, null, "Unkillable FC", "Ha-eun Seo", "Faker", 112, 352],
  [2, 3, TOP_MANAGER.team, TOP_MANAGER.name, "Ruler", POINTS_WEEK.highest, 349],
  [3, -1, "Faker's Fan Club", "Yuna Choi", "Faker", 88, 347],
  [4, -1, "Showmaker's Shadow", "Ben Price", "ShowMaker", 94, 344],
  [5, 2, "GenG Got Game", "Kenji Sato", "Chovy", 109, 342],
  [6, null, "Faker Ate My Homework", "Ollie Dunn", "Faker", 97, 340],
  [7, -2, "Viper's Nest", "Mina Lee", "Chovy", 80, 338],
  [MY_OVERALL.rank - 2, 6880, "Rookie Mistake", "Jon Park", "Bdd", 97, MY_SEASON_TOTAL + 1],
  [MY_OVERALL.rank - 1, 6901, "Smolder Shoulders", "Aisha Bello", "Aiming", 98, MY_SEASON_TOTAL],
  me("overall", MY_SEASON_TOTAL),
  [MY_OVERALL.rank + 1, -40, "Doran's Ring Bearer", "Tim Fox", "Doran", 52, MY_SEASON_TOTAL],
  [MY_OVERALL.rank + 2, 2114, "Moss Rock", "Ivy Moss", "Chovy", 61, MY_SEASON_TOTAL - 1],
]);

/** The last page Overall's pager shows, as the picture's. */
const OVERALL_PAGES = 1063;

/** A page of Overall, each manager with his tier from the tier function (spec/08): the totals fall from 7th's to your neighbours', then a point every thousand ranks. */
function overallPage(page: number): StandingRow[] {
  const [seventh, above] = [338, MY_SEASON_TOTAL + 1];
  const total = (rank: number) =>
    rank < MY_OVERALL.rank ? above + Math.round(((seventh - above) * (MY_OVERALL.rank - rank)) / MY_OVERALL.rank) : MY_SEASON_TOTAL - 1 - Math.floor((rank - MY_OVERALL.rank) / 1000);
  return longTable(...ranksOn(page, OVERALL_PAGES * PAGE_SIZE), OVERALL_NAMED, (rank) => ({ week: 50 + ((rank * 7) % 40), total: total(rank) })).map((row) => ({ ...row, tier: overallTierOf(row.rank) }));
}

/** Overall at Week 3: the season and Split 1 are one table until Split 2 starts. */
const OVERALL_STANDINGS: Standings = { pages: OVERALL_PAGES, rows: overallPage(FIRST_PAGE) };

const OVERALL: Extract<LeagueView, { kind: "overall" }> = {
  kind: "overall",
  id: "overall",
  name: "Overall",
  week: WEEK,
  deadlinePassed: true,
  openTab: COMPETITION.seasonTab,
  // Split 2 opens on your own group: the sample manager's rank, as Split 1's, puts him in Legend or Rise (spec/08).
  openGroup: inLegend(MY_OVERALL.rank, MY_OVERALL.size) ? WORDS.groups.legend : WORDS.groups.rise,
  tables: seasonAndThisSplit(OVERALL_STANDINGS),
};

/** The made-up leagues that run past one page, each by the page asked for. */
const LONG_LEAGUES: Record<string, (page: number) => StandingRow[]> = { overall: overallPage, "flol-discord": flolDiscordPage };

/** Page `page` of a league's table: its first is the league's own, a later one made up as it is turned to. */
export function tablePageOf(league: LeagueView, key: string, page: number): Standings | undefined {
  const table = league.tables[key];
  const later = LONG_LEAGUES[league.id];
  return page === FIRST_PAGE || !table || !later ? table : { ...table, rows: later(page) };
}

/** Each league the list opens, by its id. The two general leagues past Overall have no picture yet. */
export const LEAGUES: Record<string, LeagueView> = {
  overall: OVERALL,
  "united-kingdom": { kind: "general", id: "united-kingdom", name: "United Kingdom", week: WEEK, deadlinePassed: true, openTab: COMPETITION.seasonTab, tables: {} },
  "t1-supporters": { kind: "general", id: "t1-supporters", name: "T1 supporters", week: WEEK, deadlinePassed: true, openTab: COMPETITION.seasonTab, tables: {} },
  "pub-league": PUB_LEAGUE,
  "flol-discord": FLOL_DISCORD,
};

/** Every league the sample manager is in. */
export const MY_LEAGUES_NOW: MyLeagues = { list: LEAGUE_LIST, views: LEAGUES };

/** How many private leagues a manager can be in (spec/08). Data, per competition. */
export const PRIVATE_LEAGUE_CAP = 25;

/** The longest league name, as the Create sheet counts it (create.html, `11 / 30`): the season's data, as the server checks it. */
export const LEAGUE_NAME_MAX = SEASON_DATA.settings.leagueNameMax;

/** Week 4's first series, whose day its scoring starts on. */
const WEEK4_FIRST = seriesById(WEEK4_SERIES, "w4-wed-1");

/** This week on, this week first: scoring can start no earlier (spec/08). Week 5's day is made up. */
export const SCORING_WEEKS: ScoringWeeks = [
  { week: WEEK, starts: WEEK3_DEADLINE.day },
  { week: WEEK + 1, starts: WEEK4_FIRST.day },
  { week: WEEK + 2, starts: "Wed 27 Jan" },
];

/** The league the Create picture makes, and the code it is given (create.html, created.html). */
export const NEW_LEAGUE = { name: "Office Rift", code: "OFF-9R3D" } as const;

/** How a new or joined league's table opens: this week, Season, no rows yet. */
export const NEW_TABLE: NewTable = { week: WEEK, deadlinePassed: true, openTab: COMPETITION.seasonTab };

/** You, in a league with no table yet. */
export const EARLY_SELF: LeagueMember = { team: SAMPLE_MANAGER.team, country: SAMPLE_MANAGER.country, managerId: "me", supports: "T1", mine: true };

/** A league made to score from this week, its maker alone in it: his Week 3 so far is his total. */
export const NEW_LEAGUE_TABLES = seasonAndThisSplit({
  pages: 1,
  rows: rows([[1, null, SAMPLE_MANAGER.team, SAMPLE_MANAGER.name, "Faker", MY_WEEK3.liveTotal, MY_WEEK3.liveTotal]], true),
});

/** Dragon Pit's code: the league the sample manager was removed from. */
const DRAGON_PIT_CODE = "DRGN-5PX3";

/** A league the Join picture's code finds (join.html), and one the sample manager was removed from. Ranks and sizes are made up. */
export const JOINABLE: PrivateEntry[] = [
  {
    summary: { id: "gank-squad", name: "Gank Squad", kind: "private", mark: { kind: "group" }, rank: 9, move: null, size: 9 },
    view: { kind: "private", id: "gank-squad", name: "Gank Squad", code: "GANK-4TQ1", scoringFrom: 2, role: "member", ...NEW_TABLE, tables: {} },
  },
  {
    summary: { id: "dragon-pit", name: "Dragon Pit", kind: "private", mark: { kind: "group" }, rank: 4, move: null, size: 15 },
    view: { kind: "private", id: "dragon-pit", name: "Dragon Pit", code: DRAGON_PIT_CODE, scoringFrom: 1, role: "member", ...NEW_TABLE, tables: {} },
  },
];

/** The codes of the leagues the sample manager was removed from: Join finds nothing there (spec/08). */
export const REMOVED_FROM: ReadonlySet<string> = new Set([DRAGON_PIT_CODE]);

/** The code the join-bad picture types: one character off Gank Squad's. */
export const BAD_CODE = "GANK-4TQ9";

