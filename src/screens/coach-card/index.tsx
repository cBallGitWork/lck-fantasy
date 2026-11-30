import { useNavigate, useSearch } from "@tanstack/react-router";
import { useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { CoachCardPage, TRANSFER_OUT } from "./CoachCardPage";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import type { CoachFrom, CoachTab } from "./types";

/** Where ✕ goes back to. */
const OPENER = { pickTeam: PATHS.pickTeam, points: PATHS.points } as const;

/** The coach card route, on Week 3's made-up data until the backend feeds it. `?from=points` opens it as Points does; in dev, `?state=roster` on Roster. */
export function CoachCardScreen() {
  const search: { from?: unknown } = useSearch({ strict: false });
  const from: CoachFrom = search.from === "points" ? "points" : "pickTeam";
  const navigate = useNavigate();
  return (
    <CoachCardPage
      data={from === "points" ? FROM_POINTS : FROM_PICK_TEAM}
      from={from}
      initialTab={useDevState<CoachTab>({ roster: "Roster" })}
      onClose={() => void navigate({ to: OPENER[from] })}
      onTransferOut={() => void navigate({ href: TRANSFER_OUT })}
    />
  );
}
