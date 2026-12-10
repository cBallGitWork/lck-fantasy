import teams from "../../../data/lck/teams.json";
import { contrast } from "../../theme/contrast";
import { color } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./HangulBanner.css";

/** The least contrast at which the banner's hangul reads: WCAG's large text, as it is set at the title's size, bold. */
const BANNER_READS = 3;

/**
 * A banner's colours in a team's kit: the shirt's body as the ground, its pattern as the rule, and as the hangul the kit's
 * colour that reads best on the body; where none reads (Kiwoom DRX's magenta on navy), the theme's text or ground, whichever reads.
 */
export interface BannerColours {
  ground: string;
  ink: string;
  rule: string;
}

/** Of `colours`, the one that reads best on `ground`. */
const bestOn = (ground: string, colours: readonly string[]) => colours.reduce((best, c) => (contrast(c, ground) > contrast(best, ground) ? c : best));

const COLOURS: Record<string, BannerColours> = Object.fromEntries(
  teams.teams.map((team) => {
    const kit = bestOn(team.primary, [team.accent, team.secondary]);
    const ink = contrast(kit, team.primary) >= BANNER_READS ? kit : bestOn(team.primary, [color.text, color.bg]);
    return [team.code, { ground: team.primary, ink, rule: team.secondary }];
  }),
);

/** A team's banner colours; none for a code no team has. */
export const bannerColours = (team: string): BannerColours | undefined => COLOURS[team];

/**
 * The hangul banner (spec/13, Hangul banner): a manager's team name in hangul, in their favourite team's colours,
 * on Home and their profile (Craig, 10 Dec 2026: the banner wins over the Home picture's grey text).
 */
export function HangulBanner({ hangul, team, className }: { hangul: string; team: string; className?: string }) {
  const colours = bannerColours(team);
  if (!colours) throw new Error(`No kit colours for the favourite team "${team}"`);
  return (
    <span
      className={cx("hangul-banner", className)}
      lang="ko"
      style={{ background: colours.ground, color: colours.ink, borderBottomColor: colours.rule }}
    >
      {hangul}
    </span>
  );
}
