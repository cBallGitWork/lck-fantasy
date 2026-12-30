// What an admin alert is about (Craig, 19 Nov 2026, #401): its kind, held apart from alerts.ts so the
// schema and the admin page can read it.
import type { Id } from "../_generated/dataModel";

/** A live game's feed went down; a live player has no lane opponent, or matches no stored or priced
 *  player (#1049); a test manager's points, as
 *  the app scored them, differ from the backtest scorer's (spec/10, The road to launch, step 1); a page
 *  broke in a manager's browser (#620); a settled stats fetch failed, a match day's games never came
 *  in, a game has no Leaguepedia page yet (spec/11, Final; #618), or a load couldn't place a game in a
 *  series (spec/11, Live); the league page names a team that isn't one of ours (#515); a deadline's price
 *  move couldn't run (spec/02, Price moves); a gameweek can't store its points or turn final (spec/10,
 *  Gameweeks; #758); a split's last stored week comes with a stage of it still to load (#1198); a reloaded season file dropped a price for a week already
 *  played, so it was kept (spec/02, First prices); an LEC player has no nationality in data (spec/16, Flags); a test manager's week was refused by a save's rules
 *  (#400); a game's settled stats have no gold figures, so its gold leads come from the live reading or are 0 (spec/11, Live; #1353); a test manager a private league's maker removed rejoined it with its code, or a test managers' league's late join or removal never ran by the season's
 *  end (spec/08, Private leagues; spec/15, Leagues); a rule-breaking test manager's try went through, or was refused
 *  for another rule than the one it breaks (spec/15, Test managers). */
export const ALERT_KINDS = [
  "feedDown",
  "noLaneOpponent",
  "pointsMismatch",
  "pageError",
  "fetchFailed",
  "noNewGames",
  "noMatchData",
  "unplacedGame",
  "unknownTeam",
  "priceMove",
  "weekStuck",
  "stagesToLoad",
  "priceKept",
  "noNationality",
  "testManagerRefused",
  "removedRejoined",
  "leagueCaseMissed",
  "unknownLivePlayer",
  "ruleBreakAllowed",
  "noGoldFigures",
] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

/** An alert to raise: its kind, its line, what it names (a game, a manager, a pick), and its season; one
 *  with none, such as a page that broke, is the site's own (#768). */
export interface NewAlert {
  kind: AlertKind;
  message: string;
  names: string[];
  season?: Id<"seasons">;
}
