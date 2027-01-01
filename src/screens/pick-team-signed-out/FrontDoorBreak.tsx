import { useState } from "react";
import { REGION } from "../../../shared/region";
import { BREAK_WORDS, DeadlineHead, NO_SIGN_IN, PageFrame, splitOver, Time, type SignIn } from "../../parts";
import { EmptySquad, type NextSplit } from "../../rift";
import { YourTeam } from "./FrontDoor";
import "./pick-team-signed-out.css";
import type { TeamOption } from "./SignUp";
import { useLogIn } from "./useLogIn";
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
 * deadline; and the empty squad across the page. Only a signed-in manager with no team in the region sees it: a visitor stays on the landing page
 * (spec/09, Picking as a guest). Log in still opens, for a manager who has an account.
 */
export function FrontDoorBreak({ over, next, favouriteTeams, initialFavourite = null, onFavourite, signIn = NO_SIGN_IN }: FrontDoorBreakProps) {
  const [chosen, setChosen] = useState(initialFavourite);
  const logIn = useLogIn(signIn);
  const choose = (team: string) => {
    setChosen(team);
    onFavourite?.(team);
  };
  return (
    <PageFrame screen="pick-team-signed-out" account={null} onLogIn={logIn.open}>
      <DeadlineHead wide title={splitOver(over)} {...(next ? { label: BREAK_WORDS.pickingOpens, local: next.opens } : { label: REGION.season })} countdown={next?.countdown ?? ""} />
      <div className="page-frame__body pick-team-signed-out__work">
        <div className="pick-team-signed-out__stage">
          <YourTeam teams={favouriteTeams} chosen={chosen} onChoose={choose} />
          {next && (
            <div className="pick-team-signed-out__split">
              <h2 className="pick-team-signed-out__label display-face">{`${REGION.season} ${next.split}`}</h2>
              <p>
                {BREAK_WORDS.firstDeadline}{" "}
                <b>
                  <Time local={next.firstDeadline} sans />
                </b>
              </p>
            </div>
          )}
          <EmptySquad list title={WORDS.squad} className="pick-team-signed-out__shut" />
        </div>
      </div>
      {logIn.sheet}
    </PageFrame>
  );
}
