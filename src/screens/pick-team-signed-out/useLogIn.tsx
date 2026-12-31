import { useCallback, useState, type ReactNode } from "react";
import { Toast, type SignIn } from "../../parts";
import "./pick-team-signed-out.css";
import { continueSignIn, LogInSheet, unfinishedLine, type OnContinue } from "./SignUp";

/** A visitor's `Log in ›` on a page with no squad to save: its sheet, open by itself after an unfinished sign-in, and the line saying why a sign-in can't start. */
export function useLogIn(signIn: SignIn): { open: () => void; sheet: ReactNode } {
  const [loggingIn, setLoggingIn] = useState(unfinishedLine(signIn) !== undefined);
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  const endToast = useCallback(() => setToast(null), []);
  const signInWith: OnContinue = async (provider, closed) => {
    const line = await continueSignIn(provider, signIn, closed);
    if (line) setToast({ message: line, n: (toast?.n ?? 0) + 1 });
    return line;
  };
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
