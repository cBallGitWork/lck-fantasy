// The Transfers picture's moment (transfers.html): Week 4, Tuesday night before the deadline,
// Siwoo sold and Kingen bought into the Flex at −6. Built on the shared made-up week
// (src/fixtures/week3.ts); the list's players and the week's confirms are the picture's own.

import { opponent, seriesOf } from "../../fixtures/series";
import {
  COMPETITION,
  formOf,
  HIT_POINTS,
  SIGNED_IN,
  PICK_TEAM_SQUAD,
  playerId,
  rankAmong,
  roleCount,
  seriesPlayedBy,
  statsOf,
  STATS_PLAYERS,
  TEAM_CAP,
  WEEK4_DEADLINE,
  WEEK4_FREE_TRANSFERS,
  WEEK4_SERIES,
  WEEK5_DEADLINE,
  type TeamCode,
} from "../../fixtures/week3";
import { mToWon, sum, timeIn } from "../../parts";
import { weekPointsOf } from "../../fixtures/players";
import { SEASON_PLAYERS } from "../stats/fixtures";
import type { CardFacts } from "./card";
import { EMPTY_PLAN, type Confirm, type Fixture, type ListPlayer, type Plan, type SquadPlayer, type TransferRules } from "./plan";
import type { TransfersPageProps } from "./TransfersPage";


const TEAMS_PLAYING = [...new Set(WEEK4_SERIES.flatMap((s) => [s.home, s.away]))];

/** Each team's opponents this week, in order, with the day. */
const FIXTURES: Record<string, Fixture[]> = Object.fromEntries(
  TEAMS_PLAYING.map((team) => [
    team,
    seriesOf(WEEK4_SERIES, team).map((s) => ({ opponent: opponent(s, team), day: s.day })),
  ]),
);

/** Baron Steal FC before this week's unconfirmed changes (pick.html's squad and prices); owned %, season and Week 3 as Stats and Points give them. */
export const SQUAD: SquadPlayer[] = PICK_TEAM_SQUAD.map((p) => ({
  slot: p.slot,
  id: playerId(p.name),
  name: p.name,
  team: p.team,
  role: p.role,
  priceWon: mToWon(p.priceM),
  weekPoints: weekPointsOf(p.name, 3),
  form: p.form,
  points: statsOf(p.name).points,
  ownedPct: statsOf(p.name).ownedPct,
  mark: p.mark,
}));

/** A list player: his form follows from his season points, his Week 3 is every page's. */
const player = (role: ListPlayer["role"], name: string, team: TeamCode, priceM: number, points: number, ownedPct: number): ListPlayer => ({
  id: playerId(name),
  name,
  team,
  role,
  priceWon: mToWon(priceM),
  weekPoints: weekPointsOf(name, 3),
  form: formOf(points),
  points,
  ownedPct,
});

/** A player in Stats' list, with its price, season points and owned %. */
const listed = (name: string) => {
  const p = statsOf(name);
  return player(p.role, p.name, p.team, p.priceM, p.points, p.ownedPct);
};

/** The picture's list (Stats' figures where Stats lists him), and Stats' coaches so the Coach can be sold too. */
export const PLAYERS: ListPlayer[] = [
  listed("Chovy"),
  listed("Keria"),
  listed("Aiming"),
  listed("ShowMaker"),
  listed("Lucid"),
  listed("Oner"),
  listed("Lehends"),
  listed("Kingen"),
  listed("PerfecT"),
  listed("DuDu"),
  listed("Hype"),
  listed("Clear"),
  listed("Clozer"),
  listed("Pollu"),
  ...STATS_PLAYERS.filter((p) => p.role === "coach" && !SQUAD.some((s) => s.name === p.name)).map((p) =>
    player("coach", p.name, p.team, p.priceM, p.points, p.ownedPct),
  ),
];

/** The picture's zone, London, where the confirms' times are read. */
const ZONE = "Europe/London";

/** When a confirm was made: the instant, and it in London. */
const madeAt = (at: string) => ({ at, ...timeIn(at, ZONE) });

/** The week's confirms, newest first: Tuesday 9:10pm and Monday 6:02pm in London. */
export const CONFIRMS: Confirm[] = [
  { id: "c2", ...madeAt("2027-01-19T21:10:00Z"), moves: [{ out: "Kiin", in: "Zeus" }], hit: HIT_POINTS },
  {
    id: "c1",
    ...madeAt("2027-01-18T18:02:00Z"),
    moves: [
      { out: "Peyz", in: "Ruler" },
      { out: "Lehends", in: "Delight" },
    ],
    hit: 0,
  },
];

/** Free transfers left: the week's, less every move confirmed so far. */
const freeLeft = Math.max(0, WEEK4_FREE_TRANSFERS - sum(CONFIRMS.map((c) => c.moves.length)));

export const RULES: TransferRules = { freeTransfers: freeLeft, unlimited: false, hitPoints: HIT_POINTS, teamCap: TEAM_CAP, bank: mToWon(0.5) };

/** Siwoo sold, Kingen in. */
export const PICTURE_PLAN: Plan = { sold: { flex: PLAYERS.find((p) => p.name === "Kingen") ?? null }, replacing: null };

/** Week 5's first series for each team, made up, so every card has its next 3. */
const WEEK5_FIRST: { teams: [TeamCode, TeamCode]; day: string }[] = [
  { teams: ["T1", "DK"], day: "Wed" },
  { teams: ["NS", "KRX"], day: "Wed" },
  { teams: ["KT", "BRO"], day: "Thu" },
  { teams: ["HLE", "GEN"], day: "Thu" },
  { teams: ["DNS", "BFX"], day: "Fri" },
];

/** His last three series and his points in each, every page's: T1 v DK so far. */
const last3Of = (name: string, team: string): CardFacts["last3"] =>
  seriesPlayedBy(name)
    .slice(-3)
    .map(({ series, points }) => ({ points, opponent: opponent(series, team) }));

/** His next 3: the week's series, then Week 5's first. */
function next3Of(team: string): CardFacts["next3"] {
  const week4 = seriesOf(WEEK4_SERIES, team).map((s) => ({ opponent: opponent(s, team), day: s.day }));
  const week5 = WEEK5_FIRST.filter((s) => s.teams.includes(team as TeamCode)).map((s) => ({ opponent: s.teams.find((t) => t !== team) ?? team, day: s.day }));
  return [...week4, ...week5].slice(0, 3);
}

/** A person's card figures: Stats' season lines for a player, his ranks among his role, his series. */
function cardOf(p: ListPlayer): CardFacts {
  const row = p.role === "coach" ? undefined : SEASON_PLAYERS.find((s) => s.name === p.name);
  const line = (key: string) => {
    const value = row?.lines[key];
    if (value === undefined) throw new Error(`No ${key} line for ${p.name}`);
    return value;
  };
  return {
    among: roleCount(p.name),
    pointsRank: rankAmong(p.name, (o) => o.points),
    ownedRank: rankAmong(p.name, (o) => o.ownedPct),
    season: row && {
      games: row.games,
      kills: line("kills"),
      deaths: line("deaths"),
      assists: line("assists"),
      goldLead: line("gd15"),
      soloKills: line("soloKills"),
      firstBlood: line("firstBlood"),
    },
    last3: last3Of(p.name, p.team),
    next3: next3Of(p.team),
  };
}

/** Everything the picture shows, as the page's props. */
export const TRANSFERS_PICTURE: TransfersPageProps = {
  account: SIGNED_IN,
  competition: COMPETITION,
  week: "Week 4",
  lastWeek: 3,
  deadline: WEEK4_DEADLINE,
  nextDeadline: WEEK5_DEADLINE,
  squad: SQUAD,
  players: PLAYERS,
  rules: RULES,
  confirms: CONFIRMS,
  fixtures: FIXTURES,
  teams: TEAMS_PLAYING,
  initialPlan: PICTURE_PLAN,
  cards: Object.fromEntries([...SQUAD, ...PLAYERS].map((p) => [p.id, cardOf(p)])),
};

/**
 * The route's week, the preview's story (src/fixtures/weeks.ts, NOW): Week 3 under way, no Week 4
 * transfers made yet, so every free transfer Home counts and nothing staged on open.
 */
export const TRANSFERS_NOW: TransfersPageProps = {
  ...TRANSFERS_PICTURE,
  rules: { ...RULES, freeTransfers: WEEK4_FREE_TRANSFERS },
  confirms: [],
  initialPlan: EMPTY_PLAN,
};
