import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { EVERYONE } from "../../fixtures/players";
import { MY_PLAYERS, playerId, SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME } from "../../paths";
import { CoachCardPage } from "./CoachCardPage";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import { ServerCoachCard } from "./ServerCoachCard";
import type { CoachTab } from "./types";
import { WORDS } from "./words";

export { CoachCardPage, FIRST_TAB, TRANSFER_OUT } from "./CoachCardPage";

/** The made-up coach an address names: `kkoma`, or his team's code as the server's are, `t1`. */
const coachAt = (id: string) => EVERYONE.find((p) => p.role === "coach" && [playerId(p.name), p.team.toLowerCase()].includes(id));

/** The coach card route: on a deployment, the coach the address names by his team's code, `t1`, off the server (#891);
 *  without Convex, Week 3's kkOma for any made-up coach, its keys the address's own. An id naming nobody says so, never another coach's card
 *  (spec/12). `?from=pickTeam` or `?from=points` opens it as those pages do; ✕ goes back to the opener. In dev,
 *  `?state=roster` on Roster. */
export function CoachCardScreen() {
  const { coachId = "" } = useParams({ strict: false });
  const from = cardFrom(useSearch({ strict: false }));
  const back = useBackToOpener();
  const navigate = useNavigate();
  const initialTab = useDevState<CoachTab>({ roster: "Roster" });
  const go = (href: string) => void navigate({ href });
  if (initialTab === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerCoachCard id={coachId} from={from} onClose={back} onGo={go} />;
  const coach = coachAt(coachId);
  if (coach === undefined)
    return <NoSuchPage screen="coach-card" account={SIGNED_IN} title={WORDS.noSuchCoach} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  return (
    <CoachCardPage
      data={from === "points" ? FROM_POINTS : FROM_PICK_TEAM}
      id={playerId(coach.name)}
      from={from}
      initialTab={initialTab}
      mine={MY_PLAYERS.has(coach.name)}
      onClose={back}
      onGo={go}
    />
  );
}
