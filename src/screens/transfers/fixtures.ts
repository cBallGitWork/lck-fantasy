// The Transfers picture's week (docs/design/approved/transfers/): Week 4, Tuesday night before the deadline,
// Siwoo sold (the picture's moment, `SOLD_PLAN`) or sold and Kingen bought into the Flex at −6 (`PICTURE_PLAN`). Built on the shared made-up week
// (src/fixtures/week3.ts); the list's players and the week's confirms are the picture's own.

import { AHEAD } from "../../fixtures/ahead";
import { opponent, seriesOf } from "../../fixtures/series";
import {
  BUFF_DOES,
  LIMITLESS as SIM_LIMITLESS,
  HIT_POINTS,
  SIGNED_IN,
  PICK_TEAM_SQUAD,
  playerId,
  REMAKE,
  statsOf,
  STATS_PLAYERS,
  TEAM_CAP,
  WEEK4_DEADLINE,
  WEEK4_FREE_TRANSFERS,
  WEEK4_SERIES,
  WEEK5_DEADLINE,
  type TeamCode,
} from "../../fixtures/week3";
import { SEASON_DATA } from "../../../shared/region";
import { mToWon, sum, timeIn, weekName, type TransferBuff } from "../../parts";
import { riftMins } from "../../rift";
import type { CardFacts } from "./card";
import type { Confirm, Moved } from "./confirm";
import { EMPTY_PLAN, type ListPlayer, type Plan, type SquadPlayer, type TransferRules } from "./plan";
import type { Fixture } from "./plan";
import type { TransfersPageProps } from "./TransfersPage";


const TEAMS_PLAYING = [...new Set(WEEK4_SERIES.flatMap((s) => [s.home, s.away]))];

/** Each team's opponents this week, in order, with the day. */
const FIXTURES: Record<string, Fixture[]> = Object.fromEntries(
  TEAMS_PLAYING.map((team) => [
    team,
    seriesOf(WEEK4_SERIES, team).map((s) => ({ opponent: opponent(s, team), day: s.day })),
  ]),
);

/** How far each of the nine has risen past what he sells for, in ₩0.1m, made up: he cost as much under it (spec/02, Selling). */
const RISES = [0, 1, 3, 0, 2, 3, 1, 0, 0];
const boughtAt = (sellsM: number, i: number) => ({ paidWon: mToWon(sellsM - RISES[i]! / 10), nowWon: mToWon(sellsM + RISES[i]! / 10) });

/** The players in the news, made up: wherever one of them is listed. */
const NEWS: Record<string, ListPlayer["news"]> = { Siwoo: { flag: "Not starting", note: "Wed 20 Jan" }, Lucid: { flag: "Not starting", note: "Fri 22 Jan" } };
const newsOf = (name: string) => NEWS[name] && { news: NEWS[name] };

/** Baron Steal FC before this week's unconfirmed changes (pick.html's squad and prices); owned %, season and Week 3 as Stats and Points give them. */
export const SQUAD: SquadPlayer[] = PICK_TEAM_SQUAD.map((p, i) => ({
  slot: p.slot,
  id: playerId(p.name),
  name: p.name,
  team: p.team,
  role: p.role,
  priceWon: mToWon(p.priceM),
  stats: { points: statsOf(p.name).points, ownedPct: statsOf(p.name).ownedPct },
  bought: boughtAt(p.priceM, i),
  mark: p.mark,
  ...newsOf(p.name),
}));

/** A player in Stats' list: his Week 3 is every page's. */
function listed(name: string): ListPlayer {
  const { role, team, priceM, points, ownedPct } = statsOf(name);
  return { id: playerId(name), name, team, role, priceWon: mToWon(priceM), stats: { points, ownedPct }, ...newsOf(name) };
}

/** The picture's list (Stats' figures where Stats lists him), Stats' coaches so the Coach can be sold too, and the nine,
 *  whom the page greys while they are in the squad and offers again once their sale is confirmed. */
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
  ...STATS_PLAYERS.filter((p) => p.role === "coach" && !SQUAD.some((s) => s.name === p.name)).map((p) => listed(p.name)),
  ...SQUAD.map((p) => ({ ...listed(p.name), priceWon: p.bought?.nowWon ?? p.priceWon })),
];

/** The picture's zone, London, where the confirms' times are read. */
const ZONE = "Europe/London";

/** When a confirm was made: the instant, and it in London. */
const madeAt = (at: string) => ({ at, ...timeIn(at, ZONE) });

/** A player in a confirm's line, with the team Stats lists him at. */
const moved = (name: string): Moved => ({ id: playerId(name), name, team: statsOf(name).team });

/** The week's confirms, newest first: Tuesday 9:10pm and Monday 6:02pm in London. */
export const CONFIRMS: Confirm[] = [
  { id: "c2", ...madeAt("2027-01-19T21:10:00Z"), moves: [{ out: moved("Kiin"), in: moved("Zeus") }], hit: HIT_POINTS },
  {
    id: "c1",
    ...madeAt("2027-01-18T18:02:00Z"),
    moves: [
      { out: moved("Peyz"), in: moved("Ruler") },
      { out: moved("Lehends"), in: moved("Delight") },
    ],
    hit: 0,
  },
];

/** Free transfers left: the week's, less every move confirmed so far. */
const freeLeft = Math.max(0, WEEK4_FREE_TRANSFERS - sum(CONFIRMS.map((c) => c.moves.length)));

export const RULES: TransferRules = { freeTransfers: freeLeft, unlimited: false, hitPoints: HIT_POINTS, teamCap: TEAM_CAP, minPerRole: riftMins(SEASON_DATA.settings.squad.minPerRole), bank: mToWon(0.5) };

/** The picture's moment (approved/transfers/1440.png): Siwoo just sold, his Flex slot empty. */
export const SOLD_PLAN: Plan = { sold: { flex: null }, replacing: "flex" };

/** Siwoo sold, Kingen in. */
export const PICTURE_PLAN: Plan = { sold: { flex: PLAYERS.find((p) => p.name === "Kingen") ?? null }, replacing: null };

/** Limitless, for its pictures' states: the made-up season doesn't hold it, so Remake stands alone on the page (What binds 16). */
export const LIMITLESS = { name: SIM_LIMITLESS.name, effect: SIM_LIMITLESS.effect, does: BUFF_DOES.Limitless, back: weekName(5) } satisfies Omit<TransferBuff, "state">;

/** A plan that sells each first and buys each second, by name. */
const swaps = (pairs: readonly (readonly [string, string])[]): Plan => ({
  sold: Object.fromEntries(pairs.map(([out, into]) => [SQUAD.find((p) => p.name === out)!.slot, PLAYERS.find((p) => p.name === into)!])),
  replacing: null,
});

/** Limitless's four (approved/transfers/1440-limitless.png): over the budget, and more from T1 than the cap. */
export const LIMITLESS_PLAN = swaps([["Siwoo", "Kingen"], ["Cuzz", "Oner"], ["Bdd", "Chovy"], ["Delight", "Keria"]]);

/** The confirm window's three and five (approved/transfers/1440-confirm-three.png, 1440-confirm-five.png): the Captain among the sold. */
const THREE = [["Siwoo", "Kingen"], ["Faker", "ShowMaker"], ["Delight", "Pollu"]] as const;
export const THREE_PLAN = swaps(THREE);
export const FIVE_PLAN = swaps([...THREE, ["Ruler", "Aiming"], ["Cuzz", "Oner"]]);

/** Week 5's first series for each team, made up, so every card has its next 3. */
const WEEK5_FIRST: { teams: [TeamCode, TeamCode]; day: string }[] = [
  { teams: ["T1", "DK"], day: "Wed 27 Jan" },
  { teams: ["NS", "KRX"], day: "Wed 27 Jan" },
  { teams: ["KT", "BRO"], day: "Thu 28 Jan" },
  { teams: ["HLE", "GEN"], day: "Thu 28 Jan" },
  { teams: ["DNS", "BFX"], day: "Fri 29 Jan" },
];

/** His next 3: the week's series, then Week 5's first. */
function next3Of(team: string): CardFacts["next3"] {
  const week5 = WEEK5_FIRST.filter((s) => s.teams.includes(team as TeamCode)).map((s) => ({ opponent: s.teams.find((t) => t !== team) ?? team, day: s.day }));
  return [...(FIXTURES[team] ?? []), ...week5].slice(0, 3);
}

/** A person's strip figures: his price's last move and his next 3. */
const cardOf = (p: ListPlayer): CardFacts => ({ priceMoveWon: statsOf(p.name).move * SEASON_DATA.settings.prices.step || undefined, next3: next3Of(p.team) });

/** Everything the picture shows, as the page's props. */
export const TRANSFERS_PICTURE: TransfersPageProps = {
  account: SIGNED_IN,
  week: weekName(4),
  deadline: WEEK4_DEADLINE,
  nextDeadline: WEEK5_DEADLINE,
  squad: SQUAD,
  players: PLAYERS,
  rules: RULES,
  confirms: CONFIRMS,
  fixtures: FIXTURES,
  ahead: AHEAD,
  teams: TEAMS_PLAYING,
  initialPlan: PICTURE_PLAN,
  buffs: [{ ...REMAKE, state: { kind: "available" } }],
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
