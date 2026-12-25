import lck from "../../../data/lck/teams.json";
import lec from "../../../data/lec/teams.json";
import { contrast } from "../../theme/contrast";
import { color } from "../../theme/tokens";
import { REGION_KEY } from "../../../shared/region";
import { cx } from "../util/cx";
import "./TeamBar.css";

/** Every region's teams, each with the one colour that stands for it and its kit's three. */
const TEAMS = [...lck.teams, ...lec.teams];

/** The region's teams by code, in its data's order. */
export const regionTeams: readonly string[] = { lck, lec }[REGION_KEY].teams.map((team) => team.code);

const COLOURS: Record<string, string> = Object.fromEntries(TEAMS.map((team) => [team.code, team.colour]));

/** The colour that stands for a team (`colour` in `data/<region>/teams.json`): its shirt's tile, its bar, and an edge or a rule drawn in it (Series' board and game lines). */
export const teamColour = (team: string) => COLOURS[team] ?? color.ink;

/** The least contrast at which a banner's large hangul reads on its ground (WCAG 2.2, large text). */
const READS = 3;

/** A team's banner: its kit's body as the ground, the kit colour that reads best on it as the words, the other as the rule under it. */
export interface TeamBanner {
  ground: string;
  words: string;
  rule: string;
}

const BANNERS: Record<string, TeamBanner> = Object.fromEntries(
  TEAMS.map((team) => {
    const [best, other] = [team.accent, team.secondary].sort((a, b) => contrast(b, team.primary) - contrast(a, team.primary)) as [string, string];
    const words = contrast(best, team.primary) >= READS ? best : [color.plateInk, color.actInk].sort((a, b) => contrast(b, team.primary) - contrast(a, team.primary))[0]!;
    return [team.code, { ground: team.primary, words, rule: other }];
  }),
);

/** A team's banner colours (spec/13, Hangul banner); none for a code the data doesn't hold. */
export const teamBanner = (team: string): TeamBanner | undefined => BANNERS[team];

/**
 * A small bar of a team's own colour before its code, wherever a list names a team; unseen by a screen
 * reader, as the code names the team. `wide` is Transfers' 6px (plate.md, A team's colour). `className` is its holder's own class.
 */
export function TeamBar({ team, wide, className }: { team: string; wide?: boolean; className?: string }) {
  const colour = COLOURS[team];
  return colour ? <i className={cx("team-bar", wide && "team-bar--wide", className)} style={{ background: colour }} aria-hidden="true" /> : null;
}
