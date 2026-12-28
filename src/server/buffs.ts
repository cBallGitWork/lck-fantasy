// The buffs played from Transfers as the server's week has them, for the two pages that show them: Transfers and
// Pick Team. Pure, so each page's tests read it without a deployment.
import { freesTransfers, isLimitless } from "../../convex/squads/buffs";
import { ALREADY_UNLIMITED, buffOn, squadBack, weekName, type BuffState, type TransferBuff } from "../parts";
import { doesOf, type ServerWeek } from "./week";

/** Where a buff stands this week, and why it is greyed where the picture says (approved/transfers/, What binds 16). */
function stateOf({ name, problems, playedIn }: ServerWeek["buffs"][number], played: string | null, back: string | undefined): BuffState {
  if (played === name) return { kind: "on", ...(back !== undefined && { then: squadBack(back) }) };
  if (playedIn !== null) return { kind: "played", week: playedIn };
  if (played !== null) return { kind: "unavailable", why: buffOn(played) };
  if (problems.length === 0) return { kind: "available" };
  return { kind: "unavailable", ...(problems.some(({ rule }) => rule === "alreadyUnlimited") && { why: ALREADY_UNLIMITED }) };
}

/** The buffs played from Transfers, those that free its transfers (spec/06, The buffs); none in a season with none. */
export function buffsOf({ buff, buffs, carriesInto }: ServerWeek): TransferBuff[] | undefined {
  const here = buffs.filter(freesTransfers).map((one) => {
    const back = isLimitless(one) && carriesInto !== null ? weekName(carriesInto) : undefined;
    return { name: one.name, effect: one.effect, does: doesOf(one.name), state: stateOf(one, buff, back), ...(back !== undefined && { back }) };
  });
  return here.length > 0 ? here : undefined;
}
