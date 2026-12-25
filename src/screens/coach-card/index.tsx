import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { EVERYONE } from "../../fixtures/players";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME } from "../../paths";
import { CoachCardPage, TRANSFER_OUT } from "./CoachCardPage";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import { ServerCoachCard } from "./ServerCoachCard";
import type { CoachTab } from "./types";
import { WORDS } from "./words";

export { CoachCardPage, FIRST_TAB, TRANSFER_OUT } from "./CoachCardPage";

/** Every made-up coach's id a page links to: `kkoma`, or his team's code as the server's are, `t1`. */
const COACH_IDS: ReadonlySet<string> = new Set(EVERYONE.filter((p) => p.role === "coach").flatMap((p) => [playerId(p.name), p.team.toLowerCase()]));

/** The coach card route: on a deployment, the coach the address names by his team's code, `t1`, off the server (#891);
 *  without Convex, Week 3's kkOma for any made-up coach. An id naming nobody says so, never another coach's card
 *  (spec/12). `?from=pickTeam` or `?from=points` opens it as those pages do; ✕ goes back to the opener. In dev,
 *  `?state=roster` on Roster. */
export function CoachCardScreen() {
  const { coachId = "" } = useParams({ strict: false });
  const from = cardFrom(useSearch({ strict: false }));
  const back = useBackToOpener();
  const navigate = useNavigate();
  const initialTab = useDevState<CoachTab>({ roster: "Roster" });
  if (initialTab === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerCoachCard id={coachId} from={from} onClose={back} onGo={(href) => void navigate({ href })} />;
  if (!COACH_IDS.has(coachId))
    return <NoSuchPage screen="coach-card" account={SIGNED_IN} title={WORDS.noSuchCoach} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  return (
    <CoachCardPage
      data={from === "points" ? FROM_POINTS : FROM_PICK_TEAM}
      from={from}
      initialTab={initialTab}
      onClose={back}
      onTransferOut={() => void navigate({ href: TRANSFER_OUT })}
    />
  );
}
