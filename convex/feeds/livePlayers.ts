// A live game's players matched to the handles their picks use (spec/11, Final: a player is known by
// his id, not his name, and keeps his picks when renamed; #1049). The feed sends `GEN Chovy `, its own
// player ids and, after a rename, his new name; squads hold the handle he was first stored under.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { NewAlert } from "../admin/alertKinds";
import { now } from "../admin/clock";
import { priceRowsOf } from "../world/season";
import { splitHandle, splitHandlesAt } from "../world/splitHandle";
import type { LivePlayer, LiveReading } from "./liveWindow";

/** A team in a reading that is one of the competition's: its code and its players. */
export interface KnownLiveTeam {
  teamId: string;
  code: string;
  players: LivePlayer[];
}

/** The reading's teams we know, by `codes` (teams.ts's `codesByOeId`). The feed names its players
 *  `T1 Faker` and its teams by ids of its own; a replay, both as Oracle's Elixir does. */
export function knownTeams(reading: LiveReading, codes: ReadonlyMap<string, string>): KnownLiveTeam[] {
  const known = new Set(codes.values());
  return reading.teams.flatMap(({ teamId }) => {
    const players = reading.players.filter((player) => player.teamId === teamId);
    const code = codes.get(teamId) ?? players.map(({ name }) => name.trim().split(" ")[0]!).find((one) => known.has(one));
    return code === undefined ? [] : [{ teamId, code, players }];
  });
}

/** The feed's name for a player, his team's code cut off and trimmed: `GEN Chovy ` is `Chovy`. */
export function feedName(name: string, code: string): string {
  const trimmed = name.trim();
  return trimmed.startsWith(`${code} `) ? trimmed.slice(code.length + 1).trim() : trimmed;
}

/** The reading with each known team's player given the handle his picks use, and an alert for each
 *  player we can't match. Matched by the feed's id (a replay's is Oracle's Elixir's own), then by the
 *  feed id kept from an earlier live game, then by handle or latest name, which keeps the feed's id for
 *  next time; a priced player with no stored games yet matches his price. A stored player renamed
 *  between splits takes the handle the split prices him by (convex/world/splitHandle.ts). Run on a
 *  game's first reading, when its players are named. */
export async function withHandles(
  ctx: MutationCtx,
  reading: LiveReading,
  codes: ReadonlyMap<string, string>,
  season: Id<"seasons">,
): Promise<{ reading: LiveReading; alerts: NewAlert[] }> {
  const priced = new Set((await priceRowsOf(ctx, season)).flatMap(({ handle }) => (handle === undefined ? [] : [handle])));
  const inSplit = await splitHandlesAt(ctx, season, await now(ctx));
  const handles = new Map<number, string>();
  const alerts: NewAlert[] = [];
  for (const { code, players } of knownTeams(reading, codes)) {
    for (const player of players) {
      const name = feedName(player.name, code);
      const stored = await storedPlayer(ctx, player.esportsPlayerId, name);
      const handle = stored !== undefined ? await splitHandle(ctx, stored, name, inSplit) : priced.has(name) ? name : undefined;
      handles.set(player.participantId, handle ?? name);
      if (handle === undefined) {
        alerts.push({
          kind: "unknownLivePlayer",
          message: `Live game ${reading.gameId}: ${code}'s ${player.role} "${player.name}" (feed id ${player.esportsPlayerId}) matches no stored or priced player, so his live points reach no squad, and his settled ones only if a price names him as Oracle's Elixir does.`,
          names: [reading.gameId, name],
          season,
        });
      }
    }
  }
  const players = reading.players.map((player) => {
    const handle = handles.get(player.participantId);
    return handle === undefined ? player : { ...player, handle };
  });
  return { reading: { ...reading, players }, alerts };
}

/** The stored player the feed's id or name is; undefined for none, or for a name two players with
 *  different handles share. */
async function storedPlayer(ctx: MutationCtx, feedId: string, name: string): Promise<Doc<"players"> | undefined> {
  const byId =
    (await ctx.db.query("players").withIndex("by_oeId", (q) => q.eq("oeId", feedId)).first()) ??
    (await ctx.db.query("players").withIndex("by_feedId", (q) => q.eq("feedId", feedId)).first());
  if (byId !== null) return byId;
  const byHandle = await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", name)).collect();
  const matched = byHandle.length > 0 ? byHandle : await ctx.db.query("players").withIndex("by_name", (q) => q.eq("name", name)).collect();
  if (new Set(matched.map(({ handle }) => handle)).size !== 1) return undefined;
  await keepFeedId(ctx, matched, feedId);
  return matched[0]!;
}

/** The feed's id kept on the one stored player a name matched, so a later rename still finds him. */
async function keepFeedId(ctx: MutationCtx, rows: readonly Doc<"players">[], feedId: string): Promise<void> {
  const [row, ...more] = rows;
  if (row !== undefined && more.length === 0 && row.feedId === undefined) await ctx.db.patch(row._id, { feedId });
}
