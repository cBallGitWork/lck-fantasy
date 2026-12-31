// The sign-in a screen reads (spec/09): which providers are open, whether this browser is signed in, and
// the two actions. The app fills it from Convex Auth (src/app/app.tsx); without Convex, as in tests,
// nobody is signed in and nothing is open.
import { createContext, useContext } from "react";
import { browserZone, shownZone } from "../text/time";

/** A provider by Convex Auth's id: `google`, `discord`. */
export interface SignIn {
  /** The providers whose keys are set on the deployment; undefined while they are being read. */
  open: readonly string[] | undefined;
  /** Signed in on this device, until Sign out (spec/09, Signing in again). */
  signedIn: boolean;
  /** Known signed out: the sign-in is live, has loaded, and nobody is in, so a manager's own page opens the
   *  signed-out window (spec/12, Home). Without Convex nobody is, and the pages show their made-up data. */
  signedOut: boolean;
  /** The signed-in manager's team name, for every page's top bar; null until read, or with no team. Left out
   *  without Convex, where a page names its made-up team. */
  teamName?: string | null;
  /** The signed-in manager's own page in this region, by its address' id: the account menu's My profile. Null until read, and
   *  with no team here, which has no page; without Convex, the made-up manager's. */
  managerId?: string | null;
  /** The signed-in manager is still to be told of the raised limits of the stage next or on (spec/12, The playoffs pop-up);
   *  left out until read, and where there is nothing to tell. */
  raiseDue?: boolean;
  /** The signed-in account has no team in this region, whatever it has in another; left out until read, signed out
   *  and without Convex. True opens the top bar's Settings key, as there is no team name to carry the account menu
   *  (spec/16; #1170, #1243). */
  noTeam?: boolean;
  /** The zone the signed-in manager picked in Settings; null where they kept the browser's, left out until read,
   *  signed out and without Convex. Read through `useZone`. */
  timeZone?: string | null;
  /** The signed-in account is an admin, so the top bar links to the admin section; left out until read. */
  admin?: boolean;
  /** The provider this tab left for and came back from with no sign-in, as Discord sends back an account whose email isn't
   *  verified (spec/09, Signing in again); left out where none did. */
  unfinished?: string | null;
  /** Drops `unfinished` once it has been read, so it isn't said again on the next page. */
  forgetUnfinished?: () => void;
  /** This page load came back from a provider signed in, so a save kept for the log-in may go through; left out where it didn't. */
  backFromSignIn?: boolean;
  /** Back from a sign-in, every region's kept guest squad is still being checked, so the chooser waits before going on; left out where it isn't. */
  droppingKept?: boolean;
  /** Leaves for the provider's sign-in, then back to this page; rejects when it fails, for the screen to say. Once `closed`
   *  is aborted, as its sheet is shut, the browser stays where it is. */
  signIn: (provider: string, closed?: AbortSignal) => Promise<void>;
  /** Rejects when it fails, for the screen to say. */
  signOut: () => Promise<void>;
}

export type TabStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** This tab's storage, which a sign-in's trip to the provider and back keeps; undefined where the browser blocks it. */
export function tabStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === "undefined" ? undefined : sessionStorage;
  } catch (error) {
    console.error("This browser blocks the tab's storage:", error);
    return undefined;
  }
}

/** The tab's storage key for the provider a sign-in left for. */
const TRIED_KEY = "flol.signInTried";

/** Kept as the browser leaves for `provider`, for `unfinishedSignIn` when it is back. */
export const keepTried = (storage: TabStorage | undefined, provider: string) => storage?.setItem(TRIED_KEY, provider);

/** Forgets it: the sign-in was called off here, so there is nothing to say of it. */
const forgetTried = (storage: TabStorage | undefined) => storage?.removeItem(TRIED_KEY);

/** Once the browser has been sent on its way, keeps it here if the sheet that sent it is `closed`, before or after. */
export function stayOnceClosed(closed: AbortSignal | undefined, storage: TabStorage | undefined, stop: () => void): void {
  const stay = () => {
    forgetTried(storage);
    stop();
  };
  if (closed?.aborted) stay();
  else closed?.addEventListener("abort", stay, { once: true });
}

/** The address a provider sends the tab back to once signed in: Convex Auth's code is in it until Convex Auth reads it. */
export const signedInBack = (search: string) => new URLSearchParams(search).has("code");

/** The provider the tab came back from with no sign-in, read once as the app opens: a sign-in that worked comes back with
 *  its code in the address (Convex Auth), one turned away or given up without. */
export function unfinishedSignIn(storage: TabStorage | undefined, search: string): string | null {
  const tried = storage?.getItem(TRIED_KEY) ?? null;
  storage?.removeItem(TRIED_KEY);
  return signedInBack(search) ? null : tried;
}

const nothing = async () => {};

/** No Convex: nobody signed in, nothing open, and the actions do nothing. */
export const NO_SIGN_IN: SignIn = { open: [], signedIn: false, signedOut: false, signIn: nothing, signOut: nothing };

const SignInContext = createContext<SignIn>(NO_SIGN_IN);

export const SignInProvider = SignInContext.Provider;

export const useSignIn = () => useContext(SignInContext);

/** The zone every page shows times in: the one the manager saved in Settings, else the browser's; a saved zone that
 *  no longer exists shows UTC (spec/12, Settings). */
export function useZone(): string {
  const { timeZone } = useSignIn();
  return timeZone ? shownZone(timeZone) : browserZone();
}
