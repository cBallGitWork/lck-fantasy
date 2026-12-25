import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { browserZone } from "../../parts";
import { PATHS, RULES_HASH } from "../../paths";
import { SEASON_DATA as season, TIER_CUTOFFS } from "../../../shared/region";
import type { HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import "./help.css";

/** The scoring tables (spec/05), the tier cut-offs (spec/08) and the split's deadlines, from the season's
 *  data until the backend serves the competition's live ones. */
export const HELP_DATA: Omit<HelpData, "zone"> = {
  player: season.settings.scoring.player,
  coach: season.settings.scoring.coach,
  series: season.settings.scoring.series,
  tiers: TIER_CUTOFFS,
  deadlines: season.gameweeks.map((gw) => ({ week: gw.number, deadline: gw.deadline })),
};

/** Help's route: the hash picks the guide page or the rule, which is brought into view. */
export function HelpScreen() {
  const hash = useRouterState({ select: (s) => s.location.hash });
  const navigate = useNavigate();
  useEffect(() => {
    const target = hash ? document.getElementById(hash) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash]);
  return (
    <HelpPage
      hash={hash}
      data={{ ...HELP_DATA, zone: browserZone() }}
      onTab={(tab) => void navigate({ to: PATHS.help, hash: tab === "Rules" ? RULES_HASH : "" })}
      onPick={(id) => void navigate({ to: PATHS.help, hash: id })}
    />
  );
}
