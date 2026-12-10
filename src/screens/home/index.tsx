import { Navigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { useDevState, useSignIn } from "../../parts";
import { PATHS } from "../../paths";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./HomePage";
import { keepStream, keptStream } from "./stream";

/** The route: made-up data until the backend's query feeds it (issue #80), with the manager's kept
 *  stream pick. `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
export function HomeScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpHome />;
  return <ServerHome />;
}

/** On the server, a signed-in manager with no team yet starts where a visitor does, on the pick-a-team
 *  page (spec/09; Craig, 8 Dec 2026); anyone else sees Home. */
export function ServerHome() {
  const { signedIn } = useSignIn();
  const hasTeam = useQuery(api.signIn.store.hasTeam, signedIn ? REGION_SEASON : "skip");
  if (hasTeam === false) return <Navigate to={PATHS.createTeam} replace />;
  return <MadeUpHome />;
}

function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <HomePage data={withPick} onPickStream={keepStream} />;
}
