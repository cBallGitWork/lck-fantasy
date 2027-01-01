import lck from "../../../data/lck/teams.json";
import lec from "../../../data/lec/teams.json";
import { contrast } from "../../theme/contrast";
import { color } from "../../theme/tokens";
import { REGION_KEY } from "../../../shared/region";
import { cx } from "../util/cx";
import "./TeamBar.css";

/** Every region's teams, each with the one colour that stands for it. */
const TEAMS = [...lck.teams, ...lec.teams];

/** The region's teams by code, in its data's order. */
export const regionTeams: readonly string[] = { lck, lec }[REGION_KEY].teams.map((team) => team.code);

const COLOURS: Record<string, string> = Object.fromEntries(TEAMS.map((team) => [team.code, team.colour]));

/** The colour that stands for a team (`colour` in `data/<region>/teams.json`): its shirt's tile, its bar, and an edge or a rule drawn in it (Series' board and game lines). */
export const teamColour = (team: string) => COLOURS[team] ?? color.ink;

/** The ink that reads best on a team's colour, white or the region's dark: the words of a head filled with it (approved/sign-up/). */
export const inkOnTeam = (team: string) => (contrast(teamColour(team), color.shirtLine) >= contrast(teamColour(team), color.keyline) ? color.shirtLine : color.keyline);

/**
 * A small bar of a team's own colour before its code, wherever a list names a team; unseen by a screen
 * reader, as the code names the team. `wide` is Transfers' 6px (plate.md, A team's colour). `className` is its holder's own class.
 */
export function TeamBar({ team, wide, className }: { team: string; wide?: boolean; className?: string }) {
  const colour = COLOURS[team];
  return colour ? <i className={cx("team-bar", wide && "team-bar--wide", className)} style={{ background: colour }} aria-hidden="true" /> : null;
}
