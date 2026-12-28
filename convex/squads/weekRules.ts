// A gameweek's rules (spec/10, Stages and their settings; spec/06): what its stage sets over the
// season's settings, and what a buff takes off them.
import type { SettledGameweek } from "../world/gameweekSettings";
import { isLimitless, type Buff } from "./buffs";
import type { SquadSettings } from "./squad";

/** What a gameweek's stage sets over the settings it runs under (spec/10, Stages and their settings): the squad's
 *  rules with its team cap, how much more than the season's budget it allows (null with no budget),
 *  and whether its transfers are unlimited. A season with no stages runs on its own settings. */
interface WeekRules {
  squad: SquadSettings;
  /** The stage's budget less the season's: the knockouts' raise, spendable from the bank. */
  raise: number | null;
  unlimited: boolean;
}

/** A knockout stage: one allowed more from a team than the season's cap (spec/10, Knockouts). Not its transfers:
 *  no knockout's are unlimited now (Craig, 21 Dec 2026). */
export function isKnockout(stage: { teamCap: number | null }, seasonCap: number | null): boolean {
  return stage.teamCap !== null && seasonCap !== null && stage.teamCap > seasonCap;
}

export function weekRules(gameweek: SettledGameweek): WeekRules {
  const { settings, stages } = gameweek.runsUnder;
  if (gameweek.stage === undefined) {
    return { squad: settings.squad, raise: settings.budget === null ? null : 0, unlimited: false };
  }
  const stage = stages?.find((one) => one.name === gameweek.stage);
  if (stage === undefined) throw new Error(`Gameweek ${gameweek.number}'s stage ${gameweek.stage} isn't its season's.`);
  return {
    squad: { ...settings.squad, teamCap: stage.teamCap },
    raise: stage.budget === null || settings.budget === null ? null : stage.budget - settings.budget,
    unlimited: stage.unlimitedTransfers,
  };
}

/** What a whole new squad may cost in `gameweek`: the season's budget plus its stage's raise (spec/10); null with no budget. */
export function weekBudget(gameweek: SettledGameweek): number | null {
  const { budget } = gameweek.runsUnder.settings;
  const { raise } = weekRules(gameweek);
  return budget === null || raise === null ? null : budget + raise;
}

/** A gameweek's rules for an entry with `buff` on: Limitless takes off the budget, the team cap and the limit on
 *  transfers, and leaves the rest (spec/06). */
export function rulesUnder(gameweek: SettledGameweek, buff: Pick<Buff, "effect"> | null): WeekRules {
  const rules = weekRules(gameweek);
  return isLimitless(buff) ? { squad: { ...rules.squad, teamCap: null }, raise: null, unlimited: true } : rules;
}
