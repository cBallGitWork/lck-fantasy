// The sign-in a screen reads (spec/09): which providers are open, whether this browser is signed in, and
// the two actions. The app fills it from Convex Auth (src/app/app.tsx); without Convex, as in tests,
// nobody is signed in and nothing is open.
import { createContext, useContext } from "react";

/** A provider by Convex Auth's id: `google`, `discord`. */
export interface SignIn {
  /** The providers whose keys are set on the deployment. */
  open: readonly string[];
  /** Signed in on this device, until Sign out (spec/09, Signing in again). */
  signedIn: boolean;
  /** Known signed out: the sign-in is live, has loaded, and nobody is in, so a manager's own page opens the
   *  signed-out window (spec/12, Home). Without Convex nobody is, and the pages show their made-up data. */
  signedOut: boolean;
  /** The signed-in manager's team name, for every page's top bar; null until read, or with no team. Left out
   *  without Convex, where a page names its made-up team. */
  teamName?: string | null;
  /** The signed-in account is an admin, so the top bar links to the admin section; left out until read. */
  admin?: boolean;
  /** Leaves for the provider's sign-in, then back to this page; rejects when it fails, for the screen to say. */
  signIn: (provider: string) => Promise<void>;
  /** Rejects when it fails, for the screen to say. */
  signOut: () => Promise<void>;
}

const nothing = async () => {};

/** No Convex: nobody signed in, nothing open, and the actions do nothing. */
export const NO_SIGN_IN: SignIn = { open: [], signedIn: false, signedOut: false, signIn: nothing, signOut: nothing };

const SignInContext = createContext<SignIn>(NO_SIGN_IN);

export const SignInProvider = SignInContext.Provider;

export const useSignIn = () => useContext(SignInContext);
