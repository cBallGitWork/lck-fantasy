// A real season's first prices (spec/02, First prices and The formula; Craig, 10 Dec 2026): the
// formula over past seasons' games for each player on the competition's rosters file
// (data/<region>/rosters-<year>.json, from Leaguepedia), and each team's coach. Craig then edits any
// price in the season file and prices each rookie there. An academy player takes the academy price
// and carries his mark, which sets his floor; a price set by hand in the rosters file stands. Past
// games are scored as the sim's are (simPrices.ts).
import type { OeGame } from "../feeds/oraclesElixir";
import { firstPrices, type FirstPriceInput } from "../squads/prices";
import { coachKey, playerKey, type PlayerRole } from "../squads/squad";
import { academyOf, type SeasonFile } from "./season";
import { playerIdOf, seasonScores, seasonTeamShares, type SimIds, type SplitPriceLine } from "./simPrices";
import { sum } from "../../shared/sum";

/** A player on a rosters file: his team's code, role and handle, whether he is in its academy, and a
 *  price set by hand, in won. */
export interface RosterPlayer {
  team: string;
  role: PlayerRole;
  handle: string;
  academy?: boolean;
  won?: number;
}

/**
 * First prices for `roster`, on `past` (each season's games, last season first). A player is matched
 * to his past games by handle, in any case. Each roster's team gets a coach. A rookie, under the
 * formula's series and with no hand price, is written at the floor and named in `rookies`, for Craig
 * to price by hand.
 */
export function rosterPrices(
  roster: readonly RosterPlayer[],
  past: readonly (readonly OeGame[])[],
  ids: SimIds,
  settings: SeasonFile["settings"],
): { picks: SeasonFile["prices"][number]["picks"]; line: SplitPriceLine["line"]; teamShares: SplitPriceLine["teamShares"]; rookies: string[] } {
  const seasons = past.map((games) => seasonScores(games, ids, settings.scoring));
  // Each handle's id, the latest season's first.
  const idOf = new Map<string, string>();
  for (const games of [...past].reverse()) {
    for (const p of games.flatMap((g) => g.players)) idOf.set(p.playerName.toLowerCase(), playerIdOf(ids, p.playerId));
  }
  const pointsOf = (key: string) => seasons.map((s) => s.points.get(key) ?? []);
  const codes = [...new Set(roster.map((p) => p.team))];
  const players = roster.map((p) => {
    const id = idOf.get(p.handle.toLowerCase());
    const seasonPoints = id === undefined ? seasons.map(() => []) : pointsOf(playerKey(id));
    // His past series stand in for series for his team: the most-played in a role is its starter.
    const played = sum(seasonPoints.map((xs) => xs.length));
    return { key: `${p.team}:${p.handle}`, role: p.role, teamId: p.team, seasonPoints, played, byHand: p.won, academy: p.academy };
  });
  const coaches = codes.map((code) => ({ key: coachKey(code), role: "coach" as const, teamId: code, seasonPoints: pointsOf(coachKey(code)), played: 0 }));
  const inputs: FirstPriceInput[] = [...players, ...coaches];
  const { prices, line } = firstPrices(inputs, seasonTeamShares(seasons, codes), settings.prices);
  const priced = prices.map((price, i) => {
    const { team, role, handle, academy } = i < roster.length ? roster[i]! : { team: codes[i - roster.length]!, role: "coach" as const, handle: undefined, academy: undefined };
    return { pick: { team, role, ...(handle === undefined ? {} : { handle }), won: price.won ?? settings.prices.floor, ...academyOf({ academy }) }, rookie: price.won === null, teamShare: price.teamShare };
  });
  return {
    picks: priced.map((p) => p.pick),
    line,
    teamShares: priced
      .filter((p) => p.pick.role === "coach")
      .map((p) => ({ team: p.pick.team, share: p.teamShare }))
      .sort((a, b) => a.team.localeCompare(b.team)),
    rookies: priced.filter((p) => p.rookie).map(({ pick }) => pick.handle ?? `${pick.team}'s coach`),
  };
}

/** `split`'s first gameweek in `season`, refused in words when the file doesn't hold the split or it has no gameweek yet. */
function firstGameweek(season: SeasonFile, split: number): SeasonFile["gameweeks"][number] {
  if (!season.splits.some((s) => s.number === split)) {
    throw new Error(`The ${season.year} season has no split ${split}: it holds ${season.splits.map((s) => s.number).join(" and ")}.`);
  }
  const gameweek = season.gameweeks.find((gw) => gw.split === split);
  if (gameweek === undefined) throw new Error(`Split ${split} has no gameweek to price from.`);
  return gameweek;
}

/**
 * The games `split`'s first prices run on, last season first, from `gamesByYear` (each year's games).
 * A season's first split is priced on the two years before it; a later split, as the sim's are, on
 * the season's split before it as last season, then last year (spec/02, Price moves: each split set
 * like the first; spec/15, The sim). A year `gamesByYear` doesn't hold is refused in words.
 */
export function splitPast(season: SeasonFile, split: number, gamesByYear: Readonly<Record<number, readonly OeGame[] | undefined>>): (readonly OeGame[])[] {
  const from = firstGameweek(season, split);
  const i = season.splits.findIndex((s) => s.number === split);
  const years = i === 0 ? [season.year - 1, season.year - 2] : [season.year, season.year - 1];
  const missing = years.filter((year) => gamesByYear[year] === undefined);
  if (missing.length > 0) throw new Error(`No games for ${missing.join(" and ")}: add the year's Oracle's Elixir file to data/ and its tests/support loader.`);
  const [last, before] = years.map((year) => gamesByYear[year]!) as [readonly OeGame[], readonly OeGame[]];
  if (i === 0) return [last, before];
  const start = Date.parse(firstGameweek(season, season.splits[i - 1]!.number).deadline);
  const end = Date.parse(from.deadline);
  return [last.filter((g) => g.startedAt >= start && g.startedAt < end), before];
}

/** `season` with `priced` as `split`'s first prices (its first split by default), from its first
 *  gameweek, and its line; every other gameweek's prices and split's line kept. */
export function withFirstPrices(
  season: SeasonFile,
  priced: Pick<ReturnType<typeof rosterPrices>, "picks" | "line" | "teamShares">,
  split: number = season.splits[0]!.number,
): SeasonFile {
  const fromGameweek = firstGameweek(season, split).number;
  const byGameweek = (a: { fromGameweek: number }, b: { fromGameweek: number }) => a.fromGameweek - b.fromGameweek;
  return {
    ...season,
    prices: [...season.prices.filter((p) => p.fromGameweek !== fromGameweek), { fromGameweek, picks: priced.picks }].sort(byGameweek),
    priceLines: [...(season.priceLines ?? []).filter((l) => l.split !== split), { split, line: priced.line, teamShares: priced.teamShares }].sort((a, b) => a.split - b.split),
  };
}
