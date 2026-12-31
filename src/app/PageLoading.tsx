import { useRouterState } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { SIGNED_IN } from "../fixtures/week3";
import { Loading, LoadingFlol, LoadingPage, useScreenHere, useSignIn } from "../parts";
import { PRODUCT, SCREEN_NAME, tabTitle, type ScreenKey } from "../paths";
import { AT_CHOOSER } from "../../shared/region";
import { ThemeStyle } from "../theme";

/** Whether a page is the landing page: a visitor's at the region's address (src/app/router.tsx). */
const isLanding = (page: ScreenKey | undefined, signedOut: boolean) => page === "home" && signedOut;

/** A page whose script isn't here yet: its title over quiet bars, as every page loads (plate.md, States). */
export function PageLoading(): ReactElement {
  const page = useScreenHere();
  const { signedOut } = useSignIn();
  if (AT_CHOOSER && page === "home") return <Loading />;
  // The made-up team's name where there is no server; else PageFrame has the server's.
  return page && !isLanding(page, signedOut) ? <LoadingPage page={page} account={SIGNED_IN} /> : <LoadingFlol account={SIGNED_IN} />;
}

/** Round the router's pages: before the first of them is there to draw, a visit opens on its loading layout, never an empty window (Craig, 31 Dec 2026). */
export function FirstPage({ children }: { children: ReactNode }): ReactElement {
  const waiting: boolean = useRouterState({ select: (s) => s.matches.length === 0 });
  const page = useScreenHere();
  const { signedOut } = useSignIn();
  return (
    <>
      {waiting && (
        <>
          <title>{page && !AT_CHOOSER && !isLanding(page, signedOut) ? tabTitle(SCREEN_NAME[page]) : PRODUCT}</title>
          <ThemeStyle />
          <PageLoading />
        </>
      )}
      {children}
    </>
  );
}
