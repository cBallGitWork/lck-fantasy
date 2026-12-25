// Who a league action is for, the write it counts, and why it is refused: shared by the leagues every
// manager joins (store.ts) and private leagues (privateLeagues.ts).
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { refuse } from "../refusal";
import { countWrite, type WriteKind } from "../signIn/writeLimits";
import type { joinProblems } from "./membership";

/** Why a league action was refused, for the page to say: first, nobody signed in or another account's entry. */
export type LeagueRefusal =
  | { rule: "signedOut" | "notYours" }
  | ReturnType<typeof joinProblems>[number]
  | { rule: "noName" | "notMaker" | "makerLeaves" | "notMember" | "favouriteTeamFixed" | "countryFixed" | "noCountry" }
  | { rule: "nameTooLong"; max: number }
  | { rule: "startGameweek"; choices: number[] }
  | { rule: "unknownTeam"; teamId: string }
  | { rule: "unknownCountry"; country: string }
  | { rule: "joinPaused"; retryAt: number };

export const refuseLeague = refuse<LeagueRefusal>;

/** Who a private league action is for: the signed-in account and its own entry, with the entry's season
 *  and competition. Made from the sign-in only, by page.ts's `actingEntry`. */
export interface Acting {
  account: string;
  entry: Doc<"entries">;
  season: Doc<"seasons">;
  competition: Doc<"competitions">;
}

/** Counts a `kind` of write by the account, and gives the count's row; refused when its limit is reached (#617). */
export const countActing = async (ctx: MutationCtx, { account, season }: Pick<Acting, "account" | "season">, kind: WriteKind) =>
  countWrite(ctx, account, kind, season.settings.writeLimits, await now(ctx));
