import { useNavigate, useSearch } from "@tanstack/react-router";
import { useBackToOpener, useDevState } from "../../parts";
import { cardFrom, transfersSelling } from "../../paths";
import { CoachCardPage } from "./CoachCardPage";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import type { CoachTab } from "./types";

/** Where Sell goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card route, on Week 3's made-up data until the backend feeds it. `?from=pickTeam` or `?from=points` opens it as those pages do; ✕ goes back to the opener. In dev, `?state=roster` on Roster. */
export function CoachCardScreen() {
  const from = cardFrom(useSearch({ strict: false }));
  const back = useBackToOpener();
  const navigate = useNavigate();
  return (
    <CoachCardPage
      data={from === "points" ? FROM_POINTS : FROM_PICK_TEAM}
      from={from}
      initialTab={useDevState<CoachTab>({ roster: "Roster" })}
      onClose={back}
      onTransferOut={() => void navigate({ href: TRANSFER_OUT })}
    />
  );
}
