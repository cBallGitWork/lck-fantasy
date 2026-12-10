// A real season's first prices (spec/02, First prices and The formula; Craig, 10 Dec 2026): the
// formula over past seasons' games for each player on the competition's rosters file
// (data/<region>/rosters-<year>.json, from Leaguepedia), and each team's coach. Craig then edits any
// price in the season file and prices each rookie there. An academy player takes the academy price; a
// price set by hand in the rosters file stands. Past games are scored as the sim's are (simPrices.ts).
import type { OeGame } from "../feeds/oraclesElixir";
import { firstPrices, type FirstPriceInput } from "../squads/prices";
import { coachKey, playerKey, type PlayerRole } from "../squads/squad";
import type { SeasonFile } from "./season";
import { seasonScores, type SimIds } from "./simPrices";

/** A player on a rosters file: his team's code, role and handle, whether he is in its academy, and a
 *  price set by hand, in won. */
export interface RosterPlayer {
  team: string;
  role: PlayerRole;
  handle: string;
  academy?: boolean;
  won?: number;
}

type Split = NonNullable<SeasonFile["priceLines"]>[number];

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
): { picks: SeasonFile["prices"][number]["picks"]; line: Split["line"]; teamShares: Split["teamShares"]; rookies: string[] } {
  const seasons = past.map((games) => seasonScores(games, ids, settings.scoring));
  // Each handle's id as the scores key it, the latest season's first.
  const idOf = new Map<string, string>();
  for (const games of [...past].reverse()) {
    for (const p of games.flatMap((g) => g.players)) idOf.set(p.playerName.toLowerCase(), ids.players.get(p.playerId) ?? p.playerId);
  }
  const pointsOf = (key: string) => seasons.map((s) => s.points.get(key) ?? []);
  const codes = [...new Set(roster.map((p) => p.team))];
  const players = roster.map((p) => {
    const id = idOf.get(p.handle.toLowerCase());
    const seasonPoints = id === undefined ? seasons.map(() => []) : pointsOf(playerKey(id));
    // His past series stand in for series for his team: the most-played in a role is its starter.
    const played = seasonPoints.reduce((n, xs) => n + xs.length, 0);
    return { key: `${p.team}:${p.handle}`, role: p.role, teamId: p.team, seasonPoints, played, byHand: p.won, academy: p.academy };
  });
  const coaches = codes.map((code) => ({ key: coachKey(code), role: "coach" as const, teamId: code, seasonPoints: pointsOf(coachKey(code)), played: 0 }));
  const inputs: FirstPriceInput[] = [...players, ...coaches];
  const teamShares = new Map(
    codes.map((code) => [
      code,
      seasons.map(({ record }) => {
        const r = record.get(code);
        return r === undefined ? undefined : r.won / r.played;
      }),
    ]),
  );
  const { prices, line } = firstPrices(inputs, teamShares, settings.prices);
  const priced = prices.map((price, i) => {
    const { team, role, handle } = i < roster.length ? roster[i]! : { team: codes[i - roster.length]!, role: "coach" as const, handle: undefined };
    return { pick: { team, role, ...(handle === undefined ? {} : { handle }), won: price.won ?? settings.prices.floor }, rookie: price.won === null, teamShare: price.teamShare };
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

/** `season` with `priced` as its first split's first prices, from its first gameweek, and its line;
 *  every other gameweek's prices and split's line kept. */
export function withFirstPrices(season: SeasonFile, priced: Pick<ReturnType<typeof rosterPrices>, "picks" | "line" | "teamShares">): SeasonFile {
  const split = season.splits[0]!.number;
  const fromGameweek = season.gameweeks.find((gw) => gw.split === split)?.number;
  if (fromGameweek === undefined) throw new Error(`Split ${split} has no gameweek to price from.`);
  const byGameweek = (a: { fromGameweek: number }, b: { fromGameweek: number }) => a.fromGameweek - b.fromGameweek;
  return {
    ...season,
    prices: [...season.prices.filter((p) => p.fromGameweek !== fromGameweek), { fromGameweek, picks: priced.picks }].sort(byGameweek),
    priceLines: [...(season.priceLines ?? []).filter((l) => l.split !== split), { split, line: priced.line, teamShares: priced.teamShares }].sort((a, b) => a.split - b.split),
  };
}
