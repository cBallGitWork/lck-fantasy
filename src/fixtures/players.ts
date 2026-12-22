// The Stats picture's players and coaches (stats.html), and the made-up rest of the LCK: every
// page's price, owned %, season points, form and points by week and by series for them, at the
// preview's moment (weeks.ts, NOW): Weeks 1 and 2 final, Week 3 so far. Baron Steal FC's nine are
// worked from their games (played.ts); everyone else's season is typed once here and spread over
// his team's series, Week 3's pinned where a page draws it. Every name and number is an example.

import madeUp from "./prices.json";
import { sum } from "../../shared/sum";
import { WON_PER_M } from "../parts/text/money";
import type { PersonRole } from "../rift";
import { seriesPoints, type TeamCode } from "./competition";
import { squadPlayedOf } from "./played";
import { seriesOf } from "./series";
import { WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS, type Series } from "./weeks";

/** A player or coach in the Stats list: Week 4 price in m, its move, owned %, season points. */
export interface StatsPlayer {
  name: string;
  team: TeamCode;
  role: PersonRole;
  priceM: number;
  /** −1 a fall, 0 none, 1 a rise. */
  move: -1 | 0 | 1;
  /** The one owned % every page shows for him. */
  ownedPct: number;
  /** Weeks 1 to 3 so far, a coach's series results in. */
  points: number;
}

/** A row as typed: the squad's nine without season points, which their games give. */
type Typed = Omit<StatsPlayer, "priceM" | "points"> & { points?: number };

/** Each pick's made-up price: a player's by handle, a coach's by team. */
const PRICES_M = new Map(
  madeUp.prices.flatMap(({ picks }) => picks).map((p) => [p.role === "coach" ? `coach:${p.team}` : p.handle, p.won / WON_PER_M]),
);

function priced(row: Typed): StatsPlayer {
  const priceM = PRICES_M.get(row.role === "coach" ? `coach:${row.team}` : row.name);
  if (priceM === undefined) throw new Error(`${row.name} has no price in src/fixtures/prices.json`);
  return { ...row, priceM, points: row.points ?? squadSeason(row.name) };
}

/** A squad member's season: every series he has played, Weeks 1 to 3 so far. */
function squadSeason(name: string): number {
  const weeks = squadPlayedOf(name);
  if (!weeks) throw new Error(`${name} has no season points and is not in Baron Steal FC's squad`);
  return sum(weeks.flat().map((s) => seriesPoints(s.games, s.coachResult)));
}

/**
 * The Stats picture's players and its first seven coaches, then Baron Steal FC's two off its first
 * page.
 */
export const STATS_PLAYERS: StatsPlayer[] = ([
  { role: "mid", name: "Chovy", team: "GEN", move: 1, ownedPct: 41, points: 61 },
  { role: "mid", name: "Faker", team: "T1", move: 1, ownedPct: 46 },
  { role: "bot", name: "Ruler", team: "GEN", move: 0, ownedPct: 38 },
  { role: "bot", name: "Peyz", team: "T1", move: 1, ownedPct: 33, points: 52 },
  { role: "sup", name: "Keria", team: "T1", move: 0, ownedPct: 47, points: 52 },
  { role: "jng", name: "Canyon", team: "GEN", move: 0, ownedPct: 29 },
  { role: "top", name: "Zeus", team: "HLE", move: 0, ownedPct: 31 },
  { role: "top", name: "Doran", team: "T1", move: -1, ownedPct: 18, points: 45 },
  { role: "jng", name: "Oner", team: "T1", move: 0, ownedPct: 22, points: 43 },
  { role: "bot", name: "Gumayusi", team: "HLE", move: -1, ownedPct: 26, points: 42 },
  { role: "mid", name: "Zeka", team: "HLE", move: 0, ownedPct: 15, points: 41 },
  { role: "top", name: "Kiin", team: "GEN", move: 0, ownedPct: 21, points: 40 },
  { role: "sup", name: "Delight", team: "HLE", move: 0, ownedPct: 19 },
  { role: "mid", name: "BuLLDoG", team: "DNS", move: 1, ownedPct: 6, points: 36 },
  { role: "top", name: "Siwoo", team: "DK", move: 1, ownedPct: 12 },
  { role: "sup", name: "Duro", team: "GEN", move: 0, ownedPct: 14, points: 35 },
  { role: "mid", name: "ShowMaker", team: "DK", move: -1, ownedPct: 9, points: 33 },
  { role: "jng", name: "Kanavi", team: "HLE", move: 0, ownedPct: 11, points: 32 },
  { role: "bot", name: "Aiming", team: "DK", move: -1, ownedPct: 8, points: 31 },
  { role: "jng", name: "Pyosik", team: "DNS", move: 0, ownedPct: 4, points: 30 },
  { role: "coach", name: "kkOma", team: "T1", move: 0, ownedPct: 24 },
  { role: "coach", name: "Ryu", team: "GEN", move: 0, ownedPct: 21, points: 26 },
  { role: "coach", name: "Homme", team: "HLE", move: 0, ownedPct: 9, points: 18 },
  { role: "coach", name: "Ssong", team: "DNS", move: 1, ownedPct: 3, points: 14 },
  { role: "coach", name: "cvMax", team: "DK", move: 0, ownedPct: 5, points: 13 },
  { role: "coach", name: "Score", team: "KT", move: 0, ownedPct: 2, points: 12 },
  { role: "coach", name: "Joker", team: "KRX", move: 0, ownedPct: 2, points: 11 },
  { role: "jng", name: "Cuzz", team: "KT", move: 0, ownedPct: 7 },
  { role: "mid", name: "Bdd", team: "KT", move: 0, ownedPct: 5 },
] satisfies Typed[]).map(priced);

/** Made up past the picture's first page, then the picture's last three coaches. */
export const OFF_PAGE_PLAYERS: StatsPlayer[] = ([
  { role: "top", name: "Kingen", team: "NS", move: 1, ownedPct: 3, points: 24 },
  { role: "mid", name: "Clozer", team: "BRO", move: 1, ownedPct: 2, points: 28 },
  { role: "bot", name: "Teddy", team: "BRO", move: 0, ownedPct: 4, points: 28 },
  { role: "sup", name: "Peter", team: "KT", move: 0, ownedPct: 2, points: 27 },
  { role: "top", name: "PerfecT", team: "KT", move: 0, ownedPct: 3, points: 27 },
  { role: "mid", name: "ucal", team: "KRX", move: -1, ownedPct: 3, points: 26 },
  { role: "jng", name: "Lucid", team: "DK", move: 1, ownedPct: 5, points: 26 },
  { role: "bot", name: "deokdam", team: "KT", move: 0, ownedPct: 2, points: 25 },
  { role: "sup", name: "BeryL", team: "DK", move: 0, ownedPct: 4, points: 25 },
  { role: "top", name: "Rich", team: "KRX", move: 0, ownedPct: 1, points: 24 },
  { role: "jng", name: "Willer", team: "KRX", move: 0, ownedPct: 1, points: 23 },
  { role: "top", name: "DuDu", team: "DNS", move: -1, ownedPct: 2, points: 23 },
  { role: "bot", name: "Berserker", team: "DNS", move: 0, ownedPct: 3, points: 22 },
  { role: "sup", name: "Andil", team: "KRX", move: 0, ownedPct: 1, points: 21 },
  { role: "sup", name: "Life", team: "DNS", move: 0, ownedPct: 1, points: 20 },
  { role: "jng", name: "GIDEON", team: "BRO", move: 0, ownedPct: 1, points: 19 },
  { role: "mid", name: "Scout", team: "NS", move: -1, ownedPct: 1, points: 18 },
  { role: "bot", name: "Taeyoon", team: "NS", move: 0, ownedPct: 2, points: 18 },
  { role: "sup", name: "Lehends", team: "NS", move: 0, ownedPct: 1, points: 17 },
  { role: "top", name: "Casting", team: "BRO", move: 0, ownedPct: 1, points: 16 },
  { role: "jng", name: "Sponge", team: "NS", move: 0, ownedPct: 1, points: 15 },
  { role: "bot", name: "Hype", team: "KRX", move: 1, ownedPct: 1, points: 15 },
  { role: "sup", name: "Pollu", team: "BRO", move: 0, ownedPct: 1, points: 14 },
  { role: "top", name: "Clear", team: "BFX", move: -1, ownedPct: 1, points: 14 },
  { role: "jng", name: "Raptor", team: "BFX", move: 0, ownedPct: 1, points: 13 },
  { role: "mid", name: "VicLa", team: "BFX", move: 0, ownedPct: 1, points: 13 },
  { role: "bot", name: "Diable", team: "BFX", move: -1, ownedPct: 1, points: 12 },
  { role: "sup", name: "Kellin", team: "BFX", move: 0, ownedPct: 1, points: 11 },
  { role: "coach", name: "DanDy", team: "NS", move: -1, ownedPct: 1, points: 7 },
  { role: "coach", name: "Edgar", team: "BRO", move: -1, ownedPct: 1, points: 4 },
  { role: "coach", name: "Mowgli", team: "BFX", move: 0, ownedPct: 1, points: 3 },
] satisfies Typed[]).map(priced);

/** Weeks 1 to 3 have been played at the preview's moment, Week 3 in part. */
const WEEKS_PLAYED = 3;

/** Form, made up as a third of his season points: the same figure on every page. */
export const formOf = (points: number) => Math.round((points / WEEKS_PLAYED) * 10) / 10;

/** Everyone in the Stats list, players and coaches. */
export const EVERYONE: readonly StatsPlayer[] = [...STATS_PLAYERS, ...OFF_PAGE_PLAYERS];

/** A player or coach in the Stats list; one missing from it is a broken fixture. */
export function statsOf(name: string): StatsPlayer {
  const found = EVERYONE.find((p) => p.name === name);
  if (!found) throw new Error(`${name} is not in the Stats list`);
  return found;
}

// Points by series: one figure per player per series, as every page that names it shows it.

/** Each week's series at the preview's moment: Weeks 1 and 2 final, Week 3 so far. */
export const SERIES_BY_WEEK: readonly (readonly Series[])[] = [WEEK1_SERIES, WEEK2_SERIES, WEEK3_SERIES_AT_POINTS];

/** A series that has points yet: played, or live. */
const started = (s: Series) => s.state !== "next";

/** The series a team has started in a week, 1 to 3, at the preview's moment. */
const startedIn = (team: TeamCode, week: number) => seriesOf(SERIES_BY_WEEK[week - 1] ?? [], team).filter(started);

/**
 * Week 3's series points that a page draws, for players off Baron Steal FC's squad: the Series
 * page's GEN v HLE and T1 v DK so far, Following's feed, a coach's result in.
 */
const WEEK3_PINNED: Record<string, Record<string, number>> = {
  Kiin: { "w3-sat-1": 5, "w3-wed-2": 9 },
  Chovy: { "w3-sat-1": 8, "w3-wed-2": 14 },
  Duro: { "w3-sat-1": 5, "w3-wed-2": 6 },
  Ryu: { "w3-sat-1": 9 },
  Gumayusi: { "w3-sat-1": 2 },
  Homme: { "w3-sat-1": 3 },
  Doran: { "w3-sat-2": 3 },
  Oner: { "w3-sat-2": 3, "w3-wed-1": 11 },
  Peyz: { "w3-sat-2": 4, "w3-wed-1": 12 },
  Zeka: { "w3-sat-1": 2, "w3-wed-1": 9 },
  Kanavi: { "w3-sat-1": 2, "w3-wed-1": 10 },
  Keria: { "w3-sat-2": 2, "w3-wed-1": 5 },
  Lucid: { "w3-sat-2": -1 },
  ShowMaker: { "w3-sat-2": 0 },
  Aiming: { "w3-sat-2": 0 },
  BeryL: { "w3-sat-2": 0 },
  cvMax: { "w3-sat-2": 0 },
  Rich: { "w3-fri-2": 4 },
  ucal: { "w3-fri-2": 2 },
  Lehends: { "w3-fri-2": 3 },
  Pyosik: { "w3-thu-2": 10 },
  BuLLDoG: { "w3-thu-2": 9 },
};

/** A small, steady wobble from a name and a series, −2 to 2, so made-up series differ. */
function wobble(key: string): number {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return (h % 5) - 2;
}

/** An even share of `total` over `count` parts, the odd points to the first. */
const share = (total: number, count: number, index: number) => Math.floor(total / count) + (index < total % count ? 1 : 0);

/** A player off the squad: Week 3's series pinned or made up near his average, Weeks 1 and 2 the rest of his season. */
function madeUpSeries(p: StatsPlayer): Map<string, number> {
  const out = new Map<string, number>();
  const perSeries = Math.round(p.points / 6);
  /** At most a quarter of his season a series, so Weeks 1 and 2 keep the rest. */
  const most = Math.floor(p.points / 4);
  for (const s of startedIn(p.team, 3)) out.set(s.id, WEEK3_PINNED[p.name]?.[s.id] ?? Math.min(most, perSeries + wobble(p.name + s.id)));
  const rest = p.points - sum([...out.values()]);
  for (const week of [1, 2]) {
    const list = startedIn(p.team, week);
    const weekTotal = share(rest, 2, week - 1);
    list.forEach((s, i) => out.set(s.id, share(weekTotal, list.length, i)));
  }
  return out;
}

/** A squad member's series points, from his games. */
function squadSeries(name: string): Map<string, number> | undefined {
  const weeks = squadPlayedOf(name);
  return weeks && new Map(weeks.flat().map((s) => [s.id, seriesPoints(s.games, s.coachResult)]));
}

/** Everyone's points by series id, by name. */
const BY_SERIES: ReadonlyMap<string, ReadonlyMap<string, number>> = new Map(EVERYONE.map((p) => [p.name, squadSeries(p.name) ?? madeUpSeries(p)]));

/** A player's points in a series, a coach's result in; none if he has no points in it. */
export const seriesPointsIn = (name: string, seriesId: string): number | undefined => BY_SERIES.get(name)?.get(seriesId);

/** A player's points in a week, 1 to 3, at the preview's moment: his series in it added up. */
export function weekPointsOf(name: string, week: number): number {
  const ids = new Set((SERIES_BY_WEEK[week - 1] ?? []).map((s) => s.id));
  const his = BY_SERIES.get(name);
  if (!his) throw new Error(`${name} is not in the Stats list`);
  return sum([...his].filter(([id]) => ids.has(id)).map(([, points]) => points));
}

/** Every series he has points in so far, oldest first, a live one's so far. */
export const seriesPlayedBy = (name: string): { series: Series; points: number }[] =>
  SERIES_BY_WEEK.flat().flatMap((series) => {
    const points = seriesPointsIn(name, series.id);
    return points === undefined ? [] : [{ series, points }];
  });

/** His last three series with points, oldest first: a card's Last 3. */
export const last3PlayedBy = (name: string) => seriesPlayedBy(name).slice(-3);

/** Where a figure places him among his role: 1st for the most, a tie sharing the higher place. */
export function rankAmong(name: string, figure: (p: StatsPlayer) => number): number {
  const me = statsOf(name);
  return 1 + EVERYONE.filter((p) => p.role === me.role && figure(p) > figure(me)).length;
}

/** How many share his role, the field a rank is among. */
export const roleCount = (name: string) => EVERYONE.filter((p) => p.role === statsOf(name).role).length;
