// A private league's name (spec/08, Private leagues): the same check whether its maker or an admin
// names it.
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { refuse } from "../refusal";
import { nameLength } from "../../shared/names";
import type { LeagueRefusal } from "./store";

/** The name, trimmed; refused when empty or over its season's cap, counted as a reader counts it. */
export async function leagueName(ctx: QueryCtx, seasonId: Id<"seasons">, name: string): Promise<string> {
  const trimmed = name.trim();
  if (trimmed === "") throw refuse<LeagueRefusal>({ rule: "noName" });
  const season = await ctx.db.get(seasonId);
  if (season === null) throw new Error(`No season ${seasonId}.`);
  const maxLength = season.settings.leagueNameMaxLength;
  if (nameLength(trimmed) > maxLength) throw refuse<LeagueRefusal>({ rule: "nameTooLong", maxLength });
  return trimmed;
}
