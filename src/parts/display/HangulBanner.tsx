import { KOREAN } from "../../../shared/region";
import { cx } from "../util/cx";
import { teamBanner } from "./TeamBar";
import "./HangulBanner.css";

/**
 * A team name in hangul as a banner in the manager's favourite team's colours (spec/13, Hangul banner; it wins over the
 * approved pictures' grey text, Craig, 10 Dec 2026): Home's head and the profile's top. A team the data doesn't hold
 * keeps the banner's own gold on the stage. Nothing in the LEC (spec/16).
 */
export function HangulBanner({ hangul, team, className }: { hangul: string; team: string; className?: string }) {
  if (!KOREAN) return null;
  const colours = teamBanner(team);
  return (
    <span
      className={cx("hangul-banner", className)}
      lang="ko"
      style={colours && { background: colours.ground, color: colours.words, borderBottomColor: colours.rule }}
    >
      {hangul}
    </span>
  );
}
