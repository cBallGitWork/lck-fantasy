// The edges some test managers also test (spec/15, Test managers), each through a manager's own saves,
// so no rule is skipped: the late panicker's week saved in the deadline's last minutes, the
// rule-breaker's tries, each of which must be refused, and the social one's follows, cheers, jeers and
// league joins. Every test manager, whatever his edge, accepts the requests waiting for him (#1215).
// Gone quiet and the buff spammer need no saves of their own (testManagerDeadline.ts, testManagers.ts).
// Which test manager tests which edge is testManagerRoll.ts's `edgeOf`.
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { oneOf } from "../../shared/seeded";
import { MS_PER_MINUTE } from "../../shared/time";
import { linesFrom, sendFrom, type Sender } from "../following/cheerStore";
import { acceptFollow } from "../following/follows";
import { askingUnder, followsOf, stepFor } from "../following/page";
import { joinPrivateLeagueFor } from "../leagues/privateLeagues";
import type { FoundSeason } from "../following/receiver";
import { entryIn, entryOf } from "../signIn/store";
import type { Transfer } from "../squads/budget";
import type { Armband } from "../squads/carry";
import type { Squad } from "../squads/squad";
import {
  confirmTransfersFor,
  saveLineupFor,
  type Saver,
} from "../squads/weekStore";
import type { NewAlert } from "./alertKinds";
import { testManagerAccount } from "./testManagerRoll";
import testManagerData from "../../data/testManagers.json";

/** How the edges play: the sim's data, never code (data/testManagers.json). */
export const EDGES = testManagerData.edges;

/** When a late panicker saves his week: a minute of the deadline's last `lastMinutes`, at random, or
 *  now when the clock is already inside them. */
export function lateAt(
  at: number,
  deadline: number,
  random: () => number,
): number {
  const minutes = 1 + Math.floor(random() * EDGES.lastMinutes);
  return Math.max(at, deadline - minutes * MS_PER_MINUTE);
}

/** A rule-breaker's week, as he goes into it: his saves, the gameweek and its deadline, and his tries. */
export interface RuleBreaker {
  saver: Saver;
  name: string;
  gameweek: number;
  deadline: number;
  /** His lineup and Captain this week, sent once more a minute after the deadline. */
  lineup: { squad: Squad } & Armband;
  /** A transfer over his budget; null when he can afford every buy, or has no team yet. */
  overBudget: Transfer | null;
}

/** A rule-breaker's tries, before his week: a transfer over his budget, and his lineup after the deadline.
 *  Each must be refused, for that rule; one that goes through, or is refused for another, is an alert. */
export async function breakRules(
  ctx: MutationCtx,
  breaker: RuleBreaker,
): Promise<NewAlert[]> {
  const { saver, gameweek, deadline, lineup, overBudget } = breaker;
  const tries: { what: string; rule: string; run: () => Promise<unknown> }[] = [
    {
      what: "lineup after the deadline",
      rule: "deadlinePassed",
      run: () =>
        saveLineupFor(
          ctx,
          { ...saver, at: deadline + MS_PER_MINUTE },
          { gameweek, ...lineup },
        ),
    },
  ];
  if (overBudget !== null)
    tries.unshift({
      what: "transfer over budget",
      rule: "overBudget",
      run: () =>
        confirmTransfersFor(ctx, saver, { gameweek, transfers: [overBudget] }),
    });
  const alerts: NewAlert[] = [];
  for (const { what, rule, run } of tries) {
    const refused = await refusedRule(run);
    if (refused === rule) continue;
    const how =
      refused === null
        ? "went through"
        : refused === undefined
          ? `was refused with no rule, not ${rule}`
          : `was refused as ${refused}, not ${rule}`;
    alerts.push({
      kind: "ruleBreakAllowed",
      message: `${breaker.name}'s ${what} in gameweek ${gameweek} ${how}.`,
      names: [saver.account],
      season: saver.season._id,
    });
  }
  return alerts;
}

/** The rule a save was refused for; null when it went through, undefined when it was refused with no rule. */
export async function refusedRule(
  run: () => Promise<unknown>,
): Promise<string | null | undefined> {
  try {
    await run();
    return null;
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error;
    const data: unknown = error.data;
    if (typeof data !== "object" || data === null || !("rule" in data))
      return undefined;
    return typeof data.rule === "string" ? data.rule : undefined;
  }
}

/** A social test manager's week, as he goes into it. */
export interface Social {
  sender: Sender;
  /** The number his choices come from: his own, or a twin's source's. */
  seed: number;
  gameweek: number;
  found: FoundSeason;
  random: () => number;
}

/** A test manager's tries in `gameweek`: one the rules refuse goes on `alerts`, and the rest carry on. */
function trier(
  manager: Doc<"managers">,
  gameweek: number,
  season: Id<"seasons">,
  alerts: NewAlert[],
) {
  return async (what: string, run: () => Promise<unknown>) => {
    const refused = await refusedRule(run);
    if (refused !== null)
      alerts.push({
        kind: "testManagerRefused",
        message: `${manager.name}'s ${what} in gameweek ${gameweek} was refused: ${refused}`,
        names: [manager.account],
        season,
      });
  };
}

/** Every test manager, one gone quiet too, accepts the requests waiting for him as his week is made, so a
 *  tester who asks to follow one follows him by the next week (spec/14, Following; #1215). A request from a
 *  manager with no entry in this season waits. A refused accept is an alert, and the rest carry on. */
export async function acceptRequests(
  ctx: MutationCtx,
  manager: Doc<"managers">,
  gameweek: number,
  season: Id<"seasons">,
): Promise<NewAlert[]> {
  const alerts: NewAlert[] = [];
  const tryTo = trier(manager, gameweek, season, alerts);
  const waiting = await ctx.db
    .query("follows")
    .withIndex("by_followed", (q) => q.eq("followed", manager._id))
    .collect();
  for (const request of waiting.filter((row) => !row.accepted)) {
    const theirs = await entryIn(ctx, await ctx.db.get(request.follower), season);
    if (theirs !== null)
      await tryTo("accepting a follow", () =>
        stepFor(ctx, manager._id, theirs._id, acceptFollow),
      );
  }
  return alerts;
}

/** A social test manager's week, once he has accepted the requests waiting for him (`acceptRequests`): he
 *  asks to follow the social test managers nearest him he hasn't yet, cheers or jeers one he follows, and in
 *  his first weeks joins one more of the test managers' private leagues. A step the rules refuse is an alert,
 *  and the rest carry on. */
export async function beSocial(
  ctx: MutationCtx,
  social: Social,
): Promise<NewAlert[]> {
  const { sender, gameweek, found, random } = social;
  const { season, competition } = found;
  const { manager, entry } = sender;
  const entryOfManager = async (id: Id<"managers">) =>
    entryIn(ctx, await ctx.db.get(id), season._id);
  const alerts: NewAlert[] = [];
  const tryTo = trier(manager, gameweek, season._id, alerts);

  const asked = new Set(
    (await followsOf(ctx, manager._id)).map((row) => row.followed),
  );
  for (const theirs of await nearestSocial(ctx, social.seed, season._id)) {
    if (theirs.manager === manager._id || asked.has(theirs.manager)) continue;
    await tryTo("follow", () =>
      stepFor(
        ctx,
        manager._id,
        theirs._id,
        askingUnder(season.settings.followCap),
      ),
    );
  }

  const followed = (await followsOf(ctx, manager._id)).filter(
    (row) => row.accepted,
  );
  if (followed.length > 0) {
    const to = await entryOfManager(oneOf(followed, random).followed);
    const lines = to && (await linesFrom(ctx, found, sender, to._id));
    if (to !== null && lines !== null && lines.length > 0) {
      const { id, kind } = oneOf(lines, random);
      await tryTo("cheer or jeer", () =>
        sendFrom(ctx, found, sender, { entry: to._id, kind, line: id }),
      );
    }
  }

  // His first made week is his second gameweek: he picked his first as he signed up.
  if (gameweek - entry.firstGameweek <= EDGES.leagueJoins) {
    const league = await leagueToJoin(ctx, entry, random);
    if (league !== null) {
      await tryTo(`join of ${league.name}`, async () => {
        const joined = await joinPrivateLeagueFor(
          ctx,
          { account: manager.account, entry, season, competition },
          league.code,
        );
        if ("wrong" in joined) throw new ConvexError(joined.wrong);
      });
    }
  }
  return alerts;
}

type PrivateLeague = Extract<Doc<"leagues">, { kind: "private" }>;

/** The `EDGES.follows` social test managers nearest test manager `n`, either side, nearest first: each
 *  `EDGES.cycle` holds one. */
async function nearestSocial(
  ctx: QueryCtx,
  n: number,
  season: Id<"seasons">,
): Promise<Doc<"entries">[]> {
  const found: Doc<"entries">[] = [];
  for (let step = 1; step <= EDGES.follows; step++) {
    for (const m of [n - step * EDGES.cycle, n + step * EDGES.cycle]) {
      const entry =
        m < 0 ? null : await entryOf(ctx, testManagerAccount(m), season);
      if (entry !== null && found.length < EDGES.follows) found.push(entry);
    }
  }
  return found;
}

/** One of the test managers' private leagues, at random, that `entry` isn't in and was never removed from;
 *  null when there is none. */
async function leagueToJoin(
  ctx: QueryCtx,
  entry: Doc<"entries">,
  random: () => number,
): Promise<PrivateLeague | null> {
  const rows = await ctx.db
    .query("testManagerLeagues")
    .withIndex("by_season", (q) => q.eq("season", entry.season))
    .collect();
  const outside: PrivateLeague[] = [];
  for (const { league } of rows) {
    const isIn = async (table: "leagueEntries" | "leagueRemovals") =>
      (await ctx.db
        .query(table)
        .withIndex("by_league", (q) =>
          q.eq("league", league).eq("entry", entry._id),
        )
        .first()) !== null;
    if ((await isIn("leagueEntries")) || (await isIn("leagueRemovals")))
      continue;
    const row = await ctx.db.get(league);
    if (row?.kind === "private") outside.push(row);
  }
  return outside.length === 0 ? null : oneOf(outside, random);
}
