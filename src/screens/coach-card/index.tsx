import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { EVERYONE } from "../../fixtures/players";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME } from "../../paths";
import { CoachCardPage, TRANSFER_OUT } from "./CoachCardPage";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import type { CoachTab } from "./types";
import { WORDS } from "./words";

/** Every made-up coach's id a page links to: `kkoma`. */
const COACH_IDS: ReadonlySet<string> = new Set(EVERYONE.filter((p) => p.role === "coach").map((p) => playerId(p.name)));

/** The coach card route, on Week 3's made-up data until the backend feeds it: kkOma's for any made-up coach; an id naming nobody says so, never another coach's card (spec/12). `?from=pickTeam` or `?from=points` opens it as those pages do; ✕ goes back to the opener. In dev, `?state=roster` on Roster. */
export function CoachCardScreen() {
  const { coachId = "" } = useParams({ strict: false });
  const from = cardFrom(useSearch({ strict: false }));
  const back = useBackToOpener();
  const navigate = useNavigate();
  const initialTab = useDevState<CoachTab>({ roster: "Roster" });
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
