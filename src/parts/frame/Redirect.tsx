import { Navigate } from "@tanstack/react-router";
import { createContext, use } from "react";
import { PATHS, type ScreenKey } from "../../paths";
import { LoadingFlol, LoadingPage } from "./LoadingPage";
import { useScreenHere } from "./pages";

/** A page with no `$params` in its path, so its key is the whole of where to go. */
export type PlainPage = { [K in ScreenKey]: (typeof PATHS)[K] extends `${string}$${string}` ? never : K }[ScreenKey];

/** Told where a page being read out of sight sends the browser on to (src/app/Rehearsal.tsx): never shown, it can't send it itself. */
export const SentToContext = createContext<((to: PlainPage) => void) | null>(null);

/** Sends the browser on to `to`, in this page's place in the history. The page's own loading layout stands meanwhile, never an empty page. */
export function Redirect({ to }: { to: PlainPage }) {
  use(SentToContext)?.(to);
  const here = useScreenHere();
  return (
    <>
      {here ? <LoadingPage page={here} /> : <LoadingFlol />}
      <Navigate to={PATHS[to]} replace />
    </>
  );
}
