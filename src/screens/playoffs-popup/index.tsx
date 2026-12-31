// The playoffs pop-up (spec/12): over whatever page a manager is on, once a split, when a stage with raised limits comes next.
// The app draws it only while `myTeam` says it is due (src/app/router.tsx), so its script and its read wait until then.
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { useDevState, useWhenPageFree, useZone } from "../../parts";
import { helpGo, PATHS } from "../../paths";
import { useClock } from "../../server/useClock";
import { POPUP_STATES } from "./fixtures";
import { Popup } from "./Popup";
import { popupOf } from "./server";
import type { PopupData } from "./types";

/** Help's rule on the budget, where the rules on the raised limits start (src/screens/help/rules/words.ts). */
export const RAISED_RULE = "budget";

/** The pop-up with its keys working: each closes it, then goes. */
function WithKeys({ data, onClose }: { data: PopupData; onClose: () => void }) {
  const navigate = useNavigate();
  const goTo = (go: { to: string; hash?: string }) => () => {
    onClose();
    void navigate(go);
  };
  return <Popup data={data} onClose={onClose} onTransfers={goTo({ to: PATHS.transfers })} onRules={goTo(helpGo(RAISED_RULE))} />;
}

/** The manager's own. It waits while a sheet is open or a change isn't saved, then stays until it is closed, here or on another device. */
function ServerPopup({ mayOpen }: { mayOpen: boolean }) {
  const facts = useQuery(api.gameweeks.homeFacts.raisedStageFacts, REGION_SEASON);
  const markSeen = useMutation(api.gameweeks.homeFacts.raisedStageSeen);
  const zone = useZone();
  const now = useClock(facts?.simNow ?? null);
  const [opened, setOpened] = useState(false);
  const [closed, setClosed] = useState<number | null>(null);
  useWhenPageFree(Boolean(facts) && mayOpen && !opened, () => setOpened(true));
  if (!facts || !mayOpen || !opened || closed === facts.split) return null;
  const close = () => {
    setClosed(facts.split);
    // Closed here all the same; kept nowhere, it opens again on the next visit.
    markSeen({ ...REGION_SEASON, split: facts.split }).catch((error: unknown) => console.error("The playoffs pop-up's closing wasn't kept:", error));
  };
  return <WithKeys data={popupOf(facts, zone, now())} onClose={close} />;
}

/** The pictures' states, in dev with no server: `/?state=playoffs`. */
function MadeUpPopup() {
  const data = useDevState(POPUP_STATES);
  const [closed, setClosed] = useState(false);
  return data && !closed ? <WithKeys data={data} onClose={() => setClosed(true)} /> : null;
}

/** `mayOpen`: the page open is one it can stand over. Drawn on every page either way, so one closed stays closed as the page changes. */
export function PlayoffsPopup({ mayOpen }: { mayOpen: boolean }) {
  return import.meta.env.VITE_CONVEX_URL ? <ServerPopup mayOpen={mayOpen} /> : <MadeUpPopup />;
}
