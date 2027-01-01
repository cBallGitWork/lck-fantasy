// The sign-up windows over the front door on Save team, and Log in's (spec/09, Signing up; docs/design/approved/sign-up/).
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { teamName } from "../../fixtures/competition";
import { ArrowLink, BACK, cx, Crest, GoLink, MainAction, OutlinedKey, plainOptions, Select, teamColour, Time, useSignIn, type SignIn } from "../../parts";
import { PATHS } from "../../paths";
import { capName, isBlankName, nameLength } from "../../../shared/names";
import { ProviderLogo } from "./ProviderLogo";
import { SignUpWindow, type NinePick } from "./SignUpWindow";
import { continueWith, opening, SIGN_IN_FAILED, SIGN_IN_NOT_OPEN, UNFINISHED, WORDS, yourRegionTeam } from "./words";

const PROVIDERS = ["Google", "Discord"] as const;
export type Provider = (typeof PROVIDERS)[number];

/** Continue with a provider (Craig, 2 Dec 2026): off to sign in when its keys are set, the page coming
 *  back to the kept squad; until then, the line saying sign-in isn't open yet, and the squad stays kept.
 *  Pressed before the open providers are read, it tries. The line to show; null when the browser is off to sign in,
 *  or its sheet has `closed`. */
export async function continueSignIn(provider: Provider, { open, signIn }: SignIn, closed: AbortSignal): Promise<string | null> {
  const id = provider.toLowerCase();
  if (open && !open.includes(id)) return SIGN_IN_NOT_OPEN;
  try {
    await signIn(id, closed);
    return null;
  } catch (error) {
    console.error(`Sign-in with ${provider} failed:`, error);
    return closed.aborted ? null : SIGN_IN_FAILED;
  }
}

/** What to say back from a provider with no sign-in, as the sheet opens by itself; undefined where there is nothing to. */
export const unfinishedLine = ({ unfinished }: SignIn): string | undefined => UNFINISHED[unfinished ?? ""];

/** Off to sign in with `provider`; done once the browser is leaving, or a line says why it isn't. */
export type OnContinue = (provider: Provider, closed: AbortSignal) => Promise<string | null>;

/** Closes a sign-in sheet, and what it said of an unfinished sign-in with it. */
function useClose(onClose: () => void) {
  const { forgetUnfinished } = useSignIn();
  return () => {
    forgetUnfinished?.();
    onClose();
  };
}

/** Save team's first sheet: step 1 picks a sign-in, so a signed-in browser skips to step 2. */
export const firstSignUpStep = (signedIn: boolean): 1 | 2 => (signedIn ? 2 : 1);

/** Step 2's answers; the favourite team is its option's value, the server's id for the team. */
export interface SignUpAnswers {
  teamName: string;
  favouriteTeam: string | null;
  country: string;
  ticked: boolean;
}

/** A favourite team on offer: its value as Save team sends it, its code as Your team shows it, its name as step 2 does. */
export interface TeamOption {
  value: string;
  code: string;
  label: string;
}

/** A team on offer: by its full name where it has one, else its code. */
export const teamOption = (value: string, code: string): TeamOption => ({ value, code, label: teamName(code) });

/** Save team is offered once the team is named (spaces alone are no name), a favourite team picked,
 *  a country set and the 16+ box ticked (spec/09). */
export const canSaveTeam = (a: SignUpAnswers) => !isBlankName(a.teamName) && a.favouriteTeam !== null && a.country !== "" && a.ticked;

/** The chosen favourite team's code, whose crest and colour lead the window; none until one is chosen. */
const codeOf = (teams: readonly TeamOption[], value: string | null) => teams.find((team) => team.value === value)?.code;

/** Step 1, on Save team: the nine just picked, then sign in with Google or Discord. */
export function SignUpStepOne({ onContinue, onClose, team, nine }: { onContinue: OnContinue; onClose: () => void; team?: string; nine?: readonly NinePick[] }) {
  const close = useClose(onClose);
  return (
    <SignUpWindow title={WORDS.saveTitle} step={1} team={team} nine={nine} onClose={close}>
      <Providers onContinue={onContinue} />
    </SignUpWindow>
  );
}

/** Log in (spec/09, Signing in again; Craig, 10 Dec 2026): step 1's window titled Log in, with no step
 *  count. */
export function LogInSheet({ onContinue, onClose }: { onContinue: OnContinue; onClose: () => void }) {
  const close = useClose(onClose);
  return (
    <SignUpWindow title={WORDS.logIn} onClose={close}>
      <Providers onContinue={onContinue} />
    </SignUpWindow>
  );
}

/** The Google and Discord keys, over them why a sign-in just didn't work, then the line that no password is stored. */
function Providers({ onContinue }: { onContinue: OnContinue }) {
  const unfinished = unfinishedLine(useSignIn());
  /** The provider pressed, its keys off till the browser leaves: `closed` calls it off. */
  const [leaving, setLeaving] = useState<Provider | null>(null);
  const closed = useRef<AbortController | null>(null);
  useEffect(() => {
    const callOff = () => closed.current?.abort();
    // The browser's Back can bring this page back just as it was left, its keys still off.
    const back = ({ persisted }: PageTransitionEvent) => {
      if (!persisted) return;
      callOff();
      setLeaving(null);
    };
    window.addEventListener("pageshow", back);
    return () => {
      window.removeEventListener("pageshow", back);
      callOff();
    };
  }, []);
  const go = async (provider: Provider) => {
    const trip = new AbortController();
    closed.current = trip;
    setLeaving(provider);
    if ((await onContinue(provider, trip.signal)) !== null) setLeaving(null);
  };
  return (
    <>
      {unfinished && (
        <p role="status" className="pick-team-signed-out__sign-up-said">
          {unfinished}
        </p>
      )}
      <div className="pick-team-signed-out__sign-up-providers">
        {PROVIDERS.map((provider) => (
          <OutlinedKey key={provider} className={cx("pick-team-signed-out__sign-up-provider", !leaving && `pick-team-signed-out__sign-up-provider--${provider.toLowerCase()}`)} onClick={() => void go(provider)} disabledReason={leaving ? "" : undefined}>
            {!leaving && <ProviderLogo provider={provider} />}
            {leaving === provider ? opening(provider) : continueWith(provider)}
          </OutlinedKey>
        ))}
      </div>
      <p className="pick-team-signed-out__sign-up-small quiet">
        {WORDS.noPassword}{" "}
        <ArrowLink newTab go={{ to: PATHS.privacy }}>
          {WORDS.privacy}
        </ArrowLink>
        <ArrowLink newTab go={{ to: PATHS.terms }}>
          {WORDS.terms}
        </ArrowLink>
      </p>
    </>
  );
}

/** What Save team waits for, said beside it: a team name, then a favourite team; none once both are in. The 16+ box says it for itself. */
export function answerBlock({ teamName, favouriteTeam }: Pick<SignUpAnswers, "teamName" | "favouriteTeam">): string | undefined {
  if (isBlankName(teamName)) return WORDS.nameYourTeam;
  return favouriteTeam === null ? WORDS.pickFavourite : undefined;
}

/** What both windows that name a team take. */
interface NamingProps {
  answers: SignUpAnswers;
  onChange: (patch: Partial<SignUpAnswers>) => void;
  /** The competition's teams, one of them the favourite (spec/08). */
  teams: TeamOption[];
  /** The nine just picked. */
  nine?: readonly NinePick[];
  /** The season's cap on a team name (data, spec/09). */
  nameMax: number;
  /** The manager's first deadline, when what he can't change later locks. */
  deadline: { local: string };
  /** Save team is on its way to the server: pressed once, it is off until the answer. */
  saving?: boolean;
  onSave: () => void;
  onClose: () => void;
}

/** The team's name as the window's head takes it, typed at the head's size. */
const nameField = ({ answers, onChange, nameMax }: Pick<NamingProps, "answers" | "onChange" | "nameMax">) => ({
  value: answers.teamName,
  count: `${nameLength(answers.teamName)}/${nameMax}`,
  onChange: (name: string) => onChange({ teamName: capName(name, nameMax) }),
});

/** The favourite team: every team's crest and code, one chosen. */
function FavouriteTeam({ teams, chosen, onChoose }: { teams: readonly TeamOption[]; chosen: string | null; onChoose: (team: string) => void }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="caps-label">
        {WORDS.favouriteTeam}
      </h3>
      <div className="pick-team-signed-out__sign-up-teams">
        {teams.map(({ value, code, label }) => (
          <button key={value} type="button" className={cx("pick-team-signed-out__sign-up-team", chosen === value && "pick-team-signed-out__sign-up-team--on")} aria-pressed={chosen === value} aria-label={label} title={label} style={chosen === value ? { borderColor: teamColour(code) } : undefined} onClick={() => onChoose(value)}>
            <span aria-hidden="true">
              <Crest team={code} size="signUpTeamCrest" />
            </span>
            {code}
          </button>
        ))}
      </div>
    </section>
  );
}

/** The window's foot, always on screen: what it is given, why Save team is off, then Back and Save team. */
function Foot({ children, answers, off, saving, onBack, onSave }: { children?: ReactNode; answers: SignUpAnswers; off: boolean; saving: boolean; onBack: () => void; onSave: () => void }) {
  return (
    <footer className="pick-team-signed-out__sign-up-foot">
      {children}
      <p className="pick-team-signed-out__sign-up-why">{answerBlock(answers)}</p>
      <OutlinedKey className="pick-team-signed-out__sign-up-key pick-team-signed-out__sign-up-back" onClick={onBack}>
        {BACK}
      </OutlinedKey>
      <MainAction sends className="pick-team-signed-out__sign-up-save" keyClassName="pick-team-signed-out__sign-up-key" onClick={onSave} disabledReason={off || saving ? "" : undefined}>
        {WORDS.save}
      </MainAction>
    </footer>
  );
}

/** The short window (spec/16, One account, two regions): a manager with a team in another region gives only this one's
 *  team name and favourite team, the teams alphabetical; sign-in, country and the 16+ tick are the account's. Back and ✕
 *  close it, back to the squad. */
export function SecondTeamSheet({ region, answers, onChange, teams, nine, nameMax, deadline, saving = false, onSave, onClose }: NamingProps & {
  /** The region the team is for: `Your LEC team`. */
  region: string;
}) {
  return (
    <SignUpWindow
      title={yourRegionTeam(region)}
      team={codeOf(teams, answers.favouriteTeam)}
      name={nameField({ answers, onChange, nameMax })}
      nine={nine}
      onClose={onClose}
      foot={<Foot answers={answers} off={answerBlock(answers) !== undefined} saving={saving} onBack={onClose} onSave={onSave} />}
    >
      <FavouriteTeam teams={[...teams].sort((a, b) => a.label.localeCompare(b.label))} chosen={answers.favouriteTeam} onChoose={(favouriteTeam) => onChange({ favouriteTeam })} />
      <p className="pick-team-signed-out__sign-up-lock quiet">
        {WORDS.lockAfterFirst} <Time {...deadline} />.
      </p>
    </SignUpWindow>
  );
}

/** Step 2: team name, favourite team, country and the 16+ tick; Save team makes the account. */
export function SignUpStepTwo({ answers, onChange, teams, countries, nine, nameMax, deadline, saving = false, onBack, onSave, onClose }: NamingProps & { countries: readonly string[]; onBack: () => void }) {
  return (
    <SignUpWindow
      title={WORDS.yourTeam}
      step={2}
      team={codeOf(teams, answers.favouriteTeam)}
      name={nameField({ answers, onChange, nameMax })}
      nine={nine}
      onClose={onClose}
      foot={
        <Foot answers={answers} off={!canSaveTeam(answers)} saving={saving} onBack={onBack} onSave={onSave}>
          <label className="pick-team-signed-out__sign-up-tick">
            <input type="checkbox" className="pick-team-signed-out__sign-up-box" checked={answers.ticked} onChange={(e) => onChange({ ticked: e.target.checked })} />
            <span>
              {WORDS.tickStart}{" "}
              <GoLink newTab go={{ to: PATHS.terms }} className="pick-team-signed-out__sign-up-underlined">
                {WORDS.terms}
              </GoLink>{" "}
              {WORDS.and}{" "}
              <GoLink newTab go={{ to: PATHS.privacy }} className="pick-team-signed-out__sign-up-underlined">
                {WORDS.privacy}
              </GoLink>
            </span>
          </label>
        </Foot>
      }
    >
      <FavouriteTeam teams={teams} chosen={answers.favouriteTeam} onChoose={(favouriteTeam) => onChange({ favouriteTeam })} />
      <div className="pick-team-signed-out__sign-up-where">
        <label className="pick-team-signed-out__sign-up-country">
          <span className="caps-label">{WORDS.country}</span>
          <Select
            label={WORDS.country}
            value={answers.country === "" ? null : answers.country}
            options={plainOptions(countries)}
            empty={WORDS.chooseCountry}
            onChange={(country) => onChange({ country })}
          />
        </label>
        <p className="pick-team-signed-out__sign-up-lock quiet">
          {WORDS.lockAt} <Time {...deadline} />.
        </p>
      </div>
    </SignUpWindow>
  );
}
