import { useCallback, useState } from "react";
import { REGION } from "../../../shared/region";
import { BREAK_WORDS, DeadlineHead, NO_SIGN_IN, PageFrame, splitOver, Time, Toast, type SignIn } from "../../parts";
import { EmptySquad, type NextSplit } from "../../rift";
import { YourTeam } from "./FrontDoor";
import "./pick-team-signed-out.css";
import { continueSignIn, discordUnfinished, LogInSheet, type Provider, type TeamOption } from "./SignUp";
import { WORDS } from "./words";

export interface FrontDoorBreakProps {
  /** The split that ended: `Split 1`. */
  over: string;
  /** Null until the next split's dates are out. */
  next: NextSplit | null;
  favouriteTeams: readonly TeamOption[];
  /** The favourite team this browser kept, by its option's value. */
  initialFavourite?: string | null;
  /** Each favourite team picked, so the host keeps it in the browser for sign-up. */
  onFavourite?: (team: string) => void;
  signIn?: SignIn;
}

/**
 * The front door between the splits (docs/design/approved/between-splits/, The front door), when nobody can pick a team
 * or make an account: `Split 1 is over` and when picking opens; Your team, kept for sign-up; the next split's first
 * deadline; and the empty squad across the page. Log in still opens, for a manager who has an account.
 */
export function FrontDoorBreak({ over, next, favouriteTeams, initialFavourite = null, onFavourite, signIn = NO_SIGN_IN }: FrontDoorBreakProps) {
  const [chosen, setChosen] = useState(initialFavourite);
  const [loggingIn, setLoggingIn] = useState(discordUnfinished(signIn));
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  const endToast = useCallback(() => setToast(null), []);
  const signInWith = (provider: Provider) => void continueSignIn(provider, signIn).then((line) => line && setToast({ message: line, n: (toast?.n ?? 0) + 1 }));
  const choose = (team: string) => {
    setChosen(team);
    onFavourite?.(team);
  };
  return (
    <PageFrame screen="pick-team-signed-out" account={null} onLogIn={() => setLoggingIn(true)}>
      <DeadlineHead wide title={splitOver(over)} {...(next ? { label: BREAK_WORDS.pickingOpens, local: next.opens } : { label: REGION.season })} countdown={next?.countdown ?? ""} />
      <div className="pick-team-signed-out__work">
        <div className="pick-team-signed-out__stage">
          <YourTeam teams={favouriteTeams} chosen={chosen} onChoose={choose} />
          {next && (
            <div className="pick-team-signed-out__split">
              <h2 className="pick-team-signed-out__label">{`${REGION.season} ${next.split}`}</h2>
              <p>
                {BREAK_WORDS.firstDeadline}{" "}
                <b>
                  <Time local={next.firstDeadline} sans />
                </b>
              </p>
            </div>
          )}
          <EmptySquad title={WORDS.squad} className="pick-team-signed-out__shut" />
        </div>
      </div>
      {loggingIn && <LogInSheet onContinue={signInWith} onClose={() => setLoggingIn(false)} />}
      {toast && <Toast message={toast.message} n={toast.n} onDone={endToast} />}
    </PageFrame>
  );
}
