// All managers' counts for a gameweek kept as the week goes (spec/12, Home, All managers; #1019): each save adds what it
// changed, its Captains and its transfers, to the gameweek's rows (weekPicksTable.ts), so Home reads a few rows, never
// every manager. A squad nobody changes carries over each deadline (storedWeek.ts), so a week's saved Captains carry
// with it until something in the week changes, and only then is it given rows of its own.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Armband } from "./carry";
import { pickKey, type Squad } from "./squad";

/** What a row counts. */
type Count = "saved" | "limitless" | "second" | "bought" | "sold" | "gone";
const COUNTS: readonly Count[] = ["saved", "limitless", "second", "bought", "sold", "gone"];

/** What a change adds to some picks' counts, by `pickKey`. */
export type PicksChange = Map<string, Partial<Record<Count, number>>>;

/** A pick's counts in a gameweek. */
export type WeekPick = Required<Pick<Doc<"weekPicks">, "key" | Count>>;

/** Where a gameweek is: its season, its number and its split's first gameweek. */
export interface PicksWeek {
  season: Id<"seasons">;
  gameweek: number;
  splitStart: number;
}

const rowsOf = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("weekPicks").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).collect();

/** A gameweek's counts as they stand: its own rows once something in it changed; else the saved Captains of the latest
 *  earlier week of its split that has rows, less its teams gone since, carried as nobody has changed them since. None in
 *  a split nobody has saved in. */
export async function weekPicksOf(ctx: QueryCtx, { season, gameweek, splitStart }: PicksWeek): Promise<WeekPick[]> {
  for (let week = gameweek; week >= splitStart; week--) {
    const rows = await rowsOf(ctx, season, week);
    if (rows.length === 0) continue;
    if (week === gameweek) return rows.map(({ key, saved, limitless, second, bought, sold, gone = 0 }) => ({ key, saved, limitless, second, bought, sold, gone }));
    return rows
      .map(({ key, saved, gone = 0 }) => ({ key, saved: saved - gone, limitless: 0, second: 0, bought: 0, sold: 0, gone: 0 }))
      .filter(({ saved }) => saved !== 0);
  }
  return [];
}

/** `change` added to a gameweek's counts. Its first change gives it rows, carrying in the saved Captains first. */
export async function addToWeekPicks(ctx: MutationCtx, week: PicksWeek, change: PicksChange): Promise<void> {
  const changed = [...change].filter(([, adds]) => Object.values(adds).some((n) => n !== 0));
  if (changed.length === 0) return;
  const { season, gameweek } = week;
  let rows = await rowsOf(ctx, season, gameweek);
  if (rows.length === 0) {
    for (const carried of await weekPicksOf(ctx, week)) await ctx.db.insert("weekPicks", { season, gameweek, ...carried });
    rows = await rowsOf(ctx, season, gameweek);
  }
  for (const [key, adds] of changed) {
    const row = rows.find((one) => one.key === key);
    const sum = (count: Count) => (row?.[count] ?? 0) + (adds[count] ?? 0);
    const counts = Object.fromEntries(COUNTS.map((count) => [count, sum(count)])) as Record<Count, number>;
    if (row === undefined) await ctx.db.insert("weekPicks", { season, gameweek, key, ...counts });
    else await ctx.db.patch(row._id, counts);
  }
}

/** A manager's squads standing for a gameweek: the saved one, carried over if unchanged and so with no second Captain
 *  (spec/04), and his Limitless week's own while it is on (spec/06). */
export interface StandingSquads {
  saved: { squad: Squad; armband: Armband } | null;
  limitless: { squad: Squad; armband: Armband } | null;
}

/** A Captain's `pickKey`, by his id among the squad's starters. */
function captainKey(squad: Squad, id: string): string {
  const captain = squad.starters.find(({ pick }) => pick.id === id);
  if (captain === undefined) throw new Error(`Captain ${id} isn't a starter.`);
  return pickKey(captain.pick);
}

/** `n` added to a pick's `count` in `change`. */
const addTo = (change: PicksChange, key: string, count: Count, n: number) => change.set(key, { ...change.get(key), [count]: (change.get(key)?.[count] ?? 0) + n });

/** What a manager's squads add to the counts, `times` over: his saved Captain, the Limitless week's in its place, and a second Captain. */
function countsOf({ saved, limitless }: StandingSquads, times: number, change: PicksChange) {
  const add = (key: string, count: Count, n: number) => addTo(change, key, count, n * times);
  if (saved === null) return;
  const savedCaptain = captainKey(saved.squad, saved.armband.captain);
  add(savedCaptain, "saved", 1);
  if (limitless !== null) {
    add(captainKey(limitless.squad, limitless.armband.captain), "limitless", 1);
    add(savedCaptain, "limitless", -1);
  }
  const playing = limitless ?? saved;
  const second = playing.armband.secondCaptain;
  if (second !== undefined) add(captainKey(playing.squad, second), "second", 1);
}

/** A team deleted while no week is open, marked gone on its saved Captain in the week whose deadline passed last, so
 *  that week keeps its counts and the next week of its split starts without it (#1329). */
export function goneChange({ saved }: StandingSquads): PicksChange {
  const change: PicksChange = new Map();
  if (saved !== null) addTo(change, captainKey(saved.squad, saved.armband.captain), "gone", 1);
  return change;
}

/** What a save changed in the counts: what the squads add after it, less what they added before. */
export function squadsChange(before: StandingSquads, after: StandingSquads): PicksChange {
  const change: PicksChange = new Map();
  countsOf(after, 1, change);
  countsOf(before, -1, change);
  return change;
}

/** A confirm's transfers counted, or taken off again (`times` −1) by its Undo. */
export function transfersChange(transfers: readonly { out: string; in: string }[], times: 1 | -1): PicksChange {
  const change: PicksChange = new Map();
  for (const { out, in: bought } of transfers) {
    addTo(change, bought, "bought", times);
    addTo(change, out, "sold", times);
  }
  return change;
}
