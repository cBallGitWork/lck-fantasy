// The window a signed-out action opens (spec/12, Home; Craig, 9 Dec 2026): Log in for a returning
// manager, Pick a team for someone new. Log in comes back to the page it was opened on.
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { MainAction, Modal, OutlinedKey, PageFrame, Toast, useSignIn } from "../../parts";
import { PATHS } from "../../paths";
import { continueSignIn, discordUnfinished, LogInSheet, type Provider } from "./SignUp";
import { WORDS } from "./words";
import "./pick-team-signed-out.css";

/** The window, then Log in's own sheet once Log in is pressed; a sign-in that can't start says why. */
export function SignedOutWindow({ onClose }: { onClose: () => void }) {
  const signIn = useSignIn();
  const navigate = useNavigate();
  const [loggingIn, setLoggingIn] = useState(discordUnfinished(signIn));
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  const say = (message: string) => setToast({ message, n: (toast?.n ?? 0) + 1 });
  const signInWith = (chosen: Provider) => void continueSignIn(chosen, signIn).then((line) => line && say(line));
  return (
    <>
      {loggingIn ? (
        <LogInSheet onContinue={signInWith} onClose={onClose} />
      ) : (
        <Modal kind="sheet" title={WORDS.signedOutTitle} onClose={onClose}>
          <div className="pick-team-signed-out__providers">
            <OutlinedKey onClick={() => setLoggingIn(true)}>{WORDS.logIn}</OutlinedKey>
            <MainAction wide onClick={() => void navigate({ to: PATHS.createTeam })}>
              {WORDS.pickATeam}
            </MainAction>
          </div>
        </Modal>
      )}
      {toast && <Toast message={toast.message} n={toast.n} onDone={() => setToast(null)} />}
    </>
  );
}

/** A manager's own page opened signed out: the visitor's frame with the window over it; closing it goes Home. */
export function SignedOutPage() {
  const navigate = useNavigate();
  return (
    <PageFrame screen="signed-out" account={null}>
      <SignedOutWindow onClose={() => void navigate({ to: PATHS.home, replace: true })} />
    </PageFrame>
  );
}
