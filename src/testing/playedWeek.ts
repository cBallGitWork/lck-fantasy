// A manager's played gameweek as the server gives it, for the tests of Points and Live on a deployment.
import type { Id } from "../../convex/_generated/dataModel";
import type { WeekFigures } from "../../convex/gameweeks/weekFigures";
import type { PlayedGame, PlayedPick, PlayedWeekSeries } from "../../convex/gameweeks/myPoints";
import type { PlayedGames } from "../server/liveWeek";
import type { MyPoints } from "../server/myPoints";
import { MS_PER_HOUR } from "../../shared/time";
import { WEEK } from "./serverWeek";

const game = (number: number, points: number, counted: boolean, more: Partial<PlayedGame> = {}): PlayedGame => ({
  id: `g${number}`, game: number, won: true, points, counted, lengthSeconds: 1800, lines: [], linePoints: {}, player: { role: "mid", champion: "Azir", kda: [3, 1, 5], multikill: 0 }, ...more,
});
const pick = (key: string, team: string, points: number, games = [game(1, points, true)], coachResult?: number): PlayedPick => ({ key, team, points, games, coachResult });
const series = (id: string, startedAt: number, picks: PlayedPick[], more: Partial<PlayedWeekSeries> = {}): PlayedWeekSeries => ({
  id: id as Id<"series">, startedAt, endedAt: startedAt + 2 * MS_PER_HOUR, teams: ["HLE", "T1"], score: [1, 2], final: true, picks, ...more,
});

export const WEDNESDAY = Date.UTC(2027, 0, 13, 8);
const FAKER = pick("player:Faker", "T1", 9, [game(1, 4, true, { lines: ["kills", "goldLeadAt", "multikill"], linePoints: { kills: 2, goldLeadAt: 1, multikill: 2 }, player: { role: "mid", champion: "Azir", kda: [6, 1, 9], multikill: 5 } }), game(2, 1, false, { won: false }), game(3, 5, true)]);
const COACH = pick("coach:T1", "T1", 4, [game(1, 1, true, { lines: ["firstTower", "mostBarons"], linePoints: { firstTower: 1, mostBarons: 1 }, player: undefined })], 3);
/** T1 v HLE on Wednesday: Zeus 7, Faker 9 and T1's coach 4; and KT's Bdd, benched, 6 on Thursday. */
export const GAMES: PlayedGames = {
  final: false,
  series: [
    series("s1", WEDNESDAY, [pick("player:Zeus", "HLE", 7), FAKER, COACH]),
    series("s2", WEDNESDAY + 86_400_000, [pick("player:Bdd", "KT", 6)], { teams: ["KT", "DNS"], score: [2, 0], final: false }),
  ],
};
const held = (key: string, effectiveOwnership: number, counting: number) => ({ key, effectiveOwnership, counting, points: 0 });
/** The week's figures over ten managers: seven of them have Faker counting, five as Captain. */
export const FIGURES: WeekFigures = {
  managers: 10, average: 21, captain: 14, highest: { points: 44, team: { entry: "e1" as Id<"entries">, teamName: "Baron Nashers" } }, perfect: 61,
  picks: [held("player:Zeus", 0.31, 3), held("player:Faker", 0.95, 7), held("coach:T1", 0.2, 2), held("player:Canyon", 0.4, 4)],
};
export const WEEKS = { first: 2, latest: 4 };
export const MY_WEEK: NonNullable<MyPoints["week"]> = {
  gameweek: 3, split: 1, squad: WEEK.squad, armband: { captain: "Faker" }, buff: null, hits: 1,
  names: [{ key: "player:Bdd", name: "Bidi" }], rules: { captainMultiplier: 1.5, hitPoints: 6, bestGames: 2 },
};
/** The region's week being played: MY_WEEK's. */
export const PLAYING: NonNullable<MyPoints["playing"]> = { gameweek: 3, split: 1, rules: { bestGames: 2 } };
export const MINE: MyPoints = { teamName: "Sam's Nine", simNow: null, weeks: WEEKS, week: MY_WEEK, playing: PLAYING };
