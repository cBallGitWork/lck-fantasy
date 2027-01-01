// Leagues' states as the pictures draw them (docs/design/approved/leagues/README.md, The states): the
// sample manager's leagues at the cap, with no private league, with one whose scoring hasn't started,
// before the next deadline, and before gameweek 1 is final. Each is fixtures.ts's leagues, changed.

import { POINTS_WEEK, WEEK1_SERIES, WEEK4_DEADLINE } from "../../fixtures/week3";
import { COMPETITION, EARLY_SELF, LEAGUE_LIST, LEAGUES, MY_LEAGUES_NOW, NEW_LEAGUE, NEW_TABLE } from "./fixtures";
import { withLeague, type MyLeagues } from "./forms";
import { tableKey, type LeagueMember, type LeagueView, type PrivateEntry, type ScoringWeek } from "./types";

/** The names of the cap picture's private leagues past the sample manager's two (cap.html). */
const MORE_LEAGUES = [
  "Sunday Scrims",
  "Uni Mates",
  "LCK Nerds",
  "Mid Diff",
  "Top Gap",
  "Jungle Diff",
  "Bot Lane Besties",
  "Baron Buddies",
  "Family League",
  "Work Chat",
  "Pick Ban",
  "Solo Queue Survivors",
  "Inting Together",
  "Ward Bros",
  "Faker Fans UK",
  "Night Shift",
  "The Group Chat",
  "Drake Stakes",
  "Elder Gods",
  "Nexus Blitz",
  "Old School",
  "School Run",
  "Office Rift",
];

/** The moves the cap picture's leagues take in turn. */
const MOVES = [1, null, -2, 3, -1];

/** A private league the cap picture lists, its rank, move and size made up from its place. */
function another(name: string, i: number): PrivateEntry {
  const id = name.toLowerCase().replace(/\W+/g, "-");
  return {
    summary: { id, name, kind: "private", mark: { kind: "group" }, rank: 2 + ((i * 7) % 19), move: MOVES[i % MOVES.length] ?? null, size: 6 + ((i * 11) % 40) },
    view: { kind: "private", id, name, code: `CAP-${i + 1}`, scoringFrom: 1, role: "member", ...NEW_TABLE, tables: {} },
  };
}

/** At the cap: 25 private leagues (cap.html). */
export const AT_CAP: MyLeagues = MORE_LEAGUES.map(another).reduce(withLeague, MY_LEAGUES_NOW);

/** No private league yet (none.html). */
export const NO_PRIVATE: MyLeagues = {
  list: LEAGUE_LIST.filter((league) => league.kind === "general"),
  views: Object.fromEntries(Object.entries(LEAGUES).filter(([, view]) => view.kind !== "private")),
};

/** The week a league made this week counts from next week starts. */
const NEXT_WEEK: ScoringWeek = { week: POINTS_WEEK.week + 1, starts: WEEK4_DEADLINE.local };

/** Who is in Office Rift before week 4 (1440-early.png), yours first. */
const EARLY_MEMBERS: readonly LeagueMember[] = [
  EARLY_SELF,
  ...[
    { team: "Bang Bang Bot", country: "South Korea", supports: "GEN" },
    { team: "Blue Buff FC", country: "United Kingdom", supports: "KT" },
    { team: "Dean Machine FC", country: "United Kingdom", supports: "GEN" },
    { team: "Faker and Friends", country: "United Kingdom", supports: "T1" },
    { team: "Gaz's Café Rôdeurs", country: "United Kingdom", supports: "HLE" },
    { team: "Nexus Turret Club", country: "Japan", supports: "DK" },
    { team: "Patch Notes", country: "Ireland", supports: "T1" },
  ].map((one) => ({ ...one, managerId: one.team, mine: false })),
];

/** A league whose scoring hasn't started, made this week to count from next (soon.html). */
export const SOON_ID = NEW_LEAGUE.code.toLowerCase();
export const SOON: MyLeagues = {
  list: [...LEAGUE_LIST, { id: SOON_ID, name: NEW_LEAGUE.name, kind: "private", mark: { kind: "group" }, rank: null, move: null, size: EARLY_MEMBERS.length }],
  views: {
    ...LEAGUES,
    [SOON_ID]: { kind: "private", id: SOON_ID, name: NEW_LEAGUE.name, code: NEW_LEAGUE.code, scoringFrom: NEXT_WEEK.week, role: "maker", ...NEW_TABLE, tables: {}, startsOn: NEXT_WEEK, members: EARLY_MEMBERS },
  },
};

/** Overall before the next deadline: no Week or Captain column, no tier panel (before.html). */
export const BEFORE_DEADLINE: MyLeagues = {
  list: LEAGUE_LIST,
  views: { ...LEAGUES, overall: { ...LEAGUES.overall!, week: POINTS_WEEK.week + 1, deadlinePassed: false } },
};

const { overall } = LEAGUES;
if (overall?.kind !== "overall") throw new Error("overall is not Overall in the fixture");

/** Overall in Split 2, open on Legend (overall.html): the season's points with the split's beside them, the split's made up from the week's. */
export const IN_LEGEND: MyLeagues = {
  list: LEAGUE_LIST,
  views: {
    ...LEAGUES,
    overall: {
      ...overall,
      openTab: COMPETITION.groupedTab,
      tables: {
        [tableKey(COMPETITION, COMPETITION.groupedTab, overall.openGroup)]: {
          ...overall.tables.Season!,
          rows: overall.tables.Season!.rows.map((row) => ({ ...row, tier: undefined, split: row.week * 2 })),
          splitColumn: COMPETITION.groupedTab,
        },
      },
    },
  },
};

/** Week 1's first series: nobody has a rank until its week is final. */
const WEEK1_FIRST = WEEK1_SERIES[0]!;

/** A league before gameweek 1's first series is final: no table yet, Week 1 to come. */
const beforeWeek1 = (view: LeagueView): LeagueView => ({
  ...view,
  week: 1,
  deadlinePassed: false,
  openTab: COMPETITION.seasonTab,
  tables: {},
  startsOn: { week: 1, starts: WEEK1_FIRST.day },
});

/** Before gameweek 1 is final (unranked.html; spec/08): everyone Unranked, no league with a table or a rank. */
export const UNRANKED: MyLeagues = {
  list: LEAGUE_LIST.map((league) => ({
    ...league,
    rank: null,
    move: null,
    mark: league.mark.kind === "tier" ? { kind: "tier", tier: { tier: "unranked" } } : league.mark,
  })),
  views: Object.fromEntries(Object.entries(LEAGUES).map(([id, view]) => [id, beforeWeek1(view)])),
};
