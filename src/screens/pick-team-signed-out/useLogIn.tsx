import { useCallback, useState, type ReactNode } from "react";
import { Toast, type SignIn } from "../../parts";
import "./pick-team-signed-out.css";
import { continueSignIn, discordUnfinished, LogInSheet, type Provider } from "./SignUp";

/** A visitor's `Log in ›` on a page with no squad to save: its sheet, open by itself after an unfinished Discord sign-in, and the line saying why a sign-in can't start. */
export function useLogIn(signIn: SignIn): { open: () => void; sheet: ReactNode } {
  const [loggingIn, setLoggingIn] = useState(discordUnfinished(signIn));
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  const endToast = useCallback(() => setToast(null), []);
  const signInWith = (provider: Provider) => void continueSignIn(provider, signIn).then((line) => line && setToast({ message: line, n: (toast?.n ?? 0) + 1 }));
  return {
    open: () => setLoggingIn(true),
    sheet: (
      <>
        {loggingIn && <LogInSheet onContinue={signInWith} onClose={() => setLoggingIn(false)} />}
        {toast && <Toast message={toast.message} n={toast.n} onDone={endToast} />}
      </>
    ),
  };
}
