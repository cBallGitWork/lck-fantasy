import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { NEXT_SPLIT, SPLIT_OVER } from "../../fixtures/break";
import { deadlineIn, useDeadline, useDevState, useSignIn, useZone } from "../../parts";
import { useBetweenSplits } from "../../server/betweenSplits";
import { useClock } from "../../server/useClock";
import { WEEK } from "../pick-team-signed-out/fixtures";
import { readInviteCode, withStorage } from "../pick-team-signed-out/guestSquad";
import { useLogIn } from "../pick-team-signed-out/useLogIn";
import { SHUT_LINE } from "../pick-team-signed-out/words";
import { Landing, type LandingProps } from "./Landing";

type Shown = Omit<LandingProps, "onLogIn">;

const PICKING: Shown = { deadline: WEEK.deadline, between: null, shut: null, inviteOnly: false };

/** The pictures' states with no server, each opened at Home's address by `?state=` in dev (src/app/devStates.ts). */
const DEV: Record<string, Shown> = {
  visitor: PICKING,
  "visitor-break": { ...PICKING, between: { over: SPLIT_OVER, next: NEXT_SPLIT } },
  "visitor-break-no-dates": { ...PICKING, between: { over: SPLIT_OVER, next: null } },
};

/**
 * What a visitor sees at the region's address (spec/09, Picking as a guest); a signed-in manager has Home there
 * (src/app/router.tsx). Only the deadline and the break are read, and the page doesn't wait for them.
 */
export function LandingScreen() {
  const logIn = useLogIn(useSignIn());
  const Data = import.meta.env.VITE_CONVEX_URL ? ServerLanding : MadeUpLanding;
  return (
    <>
      <Data onLogIn={logIn.open} />
      {logIn.sheet}
    </>
  );
}

function ServerLanding({ onLogIn }: Pick<LandingProps, "onLogIn">) {
  const zone = useZone();
  const between = useBetweenSplits(zone) ?? null;
  const read = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  // Why sign-up is shut, once nothing is left to pick for: the key goes only then, never while either read loads (#1224).
  const shut = useQuery(api.signIn.frontDoor.signUpShut, REGION_SEASON);
  // By invite only, a visitor who has opened an invite link keeps its code in this browser, so still gets the key (#1352).
  const inviteOnly = read?.inviteOnly === true && withStorage(readInviteCode, undefined) === undefined;
  const now = useClock(read?.simNow ?? null);
  const due = useDeadline({ at: new Date(read?.deadline ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  return <Landing between={between} shut={read === null && shut ? SHUT_LINE[shut] : null} inviteOnly={inviteOnly} deadline={read ? { local: deadlineIn(read.deadline, zone, now()), countdown: due.countdown } : null} onLogIn={onLogIn} />;
}

function MadeUpLanding({ onLogIn }: Pick<LandingProps, "onLogIn">) {
  return <Landing {...(useDevState(DEV) ?? PICKING)} onLogIn={onLogIn} />;
}
