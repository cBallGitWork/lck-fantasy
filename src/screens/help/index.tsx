import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";
import { useZone } from "../../parts";
import { PATHS, RULES_HASH } from "../../paths";
import { REGION_SEASON, SEASON_DATA as season, TIER_CUTOFFS } from "../../../shared/region";
import type { HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import "./help.css";

/** The scoring tables (spec/05), the tier cut-offs (spec/08) and the split's deadlines, from the season's
 *  data; on a deployment the deadlines are the server's (`ServerHelp`). */
export const HELP_DATA: Omit<HelpData, "zone"> = {
  player: season.settings.scoring.player,
  coach: season.settings.scoring.coach,
  series: season.settings.scoring.series,
  tiers: TIER_CUTOFFS,
  deadlines: season.gameweeks.map((gw) => ({ week: gw.number, deadline: gw.deadline })),
};

/** Help's route, its deadlines off the server, or from the season's data where there is none. */
export const HelpScreen = () => (import.meta.env.VITE_CONVEX_URL ? <ServerHelp /> : <Help deadlines={HELP_DATA.deadlines} />);

/** A week's deadline moves with its first series (spec/10), so on a deployment each is the one the server holds now. */
function ServerHelp() {
  return <Help deadlines={useQuery(api.gameweeks.seasonSchedule.seasonDeadlines, REGION_SEASON)} />;
}

/** The hash picks the guide page or the rule, which is brought into view. */
function Help({ deadlines }: Pick<HelpData, "deadlines">) {
  const hash = useRouterState({ select: (s) => s.location.hash });
  const navigate = useNavigate();
  const zone = useZone();
  useEffect(() => {
    const target = hash ? document.getElementById(hash) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash]);
  return (
    <HelpPage
      hash={hash}
      data={{ ...HELP_DATA, deadlines, zone }}
      onTab={(tab) => void navigate({ to: PATHS.help, hash: tab === "Rules" ? RULES_HASH : "" })}
      onPick={(id) => void navigate({ to: PATHS.help, hash: id })}
    />
  );
}
