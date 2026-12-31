// The two sign-up sheets over the front door on Save team (spec/09, Signing up; the Settings
// picture's sign-up sheets, docs/design/approved/settings/).
import { useEffect, useRef, useState } from "react";
import { teamName } from "../../fixtures/competition";
import { Field, GoLink, MainAction, Modal, OutlinedKey, plainOptions, ProviderMark, Select, SheetKeys, Time, useSignIn, type SignIn } from "../../parts";
import { PATHS } from "../../paths";
import { capName, isBlankName, nameLength } from "../../../shared/names";
import { continueWith, opening, SIGN_IN_FAILED, SIGN_IN_NOT_OPEN, stepOf, UNFINISHED, WORDS, yourRegionTeam } from "./words";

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

function Step({ of }: { of: 1 | 2 }) {
  return <span className="pick-team-signed-out__step quiet num">{stepOf(of)}</span>;
}

/** Step 1, on Save team: sign in with Google or Discord. */
export function SignUpStepOne({ onContinue, onClose }: { onContinue: OnContinue; onClose: () => void }) {
  const close = useClose(onClose);
  return (
    <Modal kind="sheet" title={WORDS.saveTitle} onClose={close}>
      <Step of={1} />
      <Providers onContinue={onContinue} />
    </Modal>
  );
}

/** Log in (spec/09, Signing in again; Craig, 10 Dec 2026): step 1's sheet titled Log in, with no step
 *  count. */
export function LogInSheet({ onContinue, onClose }: { onContinue: OnContinue; onClose: () => void }) {
  const close = useClose(onClose);
  return (
    <Modal kind="sheet" title={WORDS.logIn} onClose={close}>
      <Providers onContinue={onContinue} />
    </Modal>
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
      {unfinished && <p role="status">{unfinished}</p>}
      <div className="pick-team-signed-out__providers">
        {PROVIDERS.map((provider) => (
          <OutlinedKey key={provider} onClick={() => void go(provider)} disabledReason={leaving ? "" : undefined}>
            <ProviderMark provider={provider} />
            {leaving === provider ? opening(provider) : continueWith(provider)}
          </OutlinedKey>
        ))}
      </div>
      <p className="pick-team-signed-out__warn quiet">
        {WORDS.noPassword}{" "}
        <GoLink newTab go={{ to: PATHS.privacy }} className="pick-team-signed-out__go">
          {WORDS.privacy} ›
        </GoLink>
        <GoLink newTab go={{ to: PATHS.terms }} className="pick-team-signed-out__go">
          {WORDS.terms} ›
        </GoLink>
      </p>
    </>
  );
}

/** What the short sheet's Save team waits for, said beside it: a team name, then a favourite team; none once both are in. */
export function secondTeamBlock({ teamName, favouriteTeam }: Pick<SignUpAnswers, "teamName" | "favouriteTeam">): string | undefined {
  if (isBlankName(teamName)) return WORDS.nameYourTeam;
  return favouriteTeam === null ? WORDS.pickFavourite : undefined;
}

/** The short sheet (spec/16, One account, two regions; approved/regions/, The short sheet): a manager with a team in
 *  another region gives only this one's team name and favourite team, the teams alphabetical; sign-in, country and the
 *  16+ tick are the account's. Back and ✕ close it, back to the squad. */
export function SecondTeamSheet({
  region,
  answers,
  onChange,
  teams,
  nameMax,
  deadline,
  saving = false,
  onSave,
  onClose,
}: {
  /** The region the team is for: `Your LEC team`. */
  region: string;
  answers: SignUpAnswers;
  onChange: (patch: Partial<SignUpAnswers>) => void;
  teams: TeamOption[];
  nameMax: number;
  /** The manager's first deadline in the region, when both answers lock. */
  deadline: { local: string };
  saving?: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  const block = secondTeamBlock(answers);
  return (
    <Modal kind="sheet" title={yourRegionTeam(region)} onClose={onClose}>
      <Field
        label={WORDS.teamName}
        aside={`${nameLength(answers.teamName)}/${nameMax}`}
        value={answers.teamName}
        onChange={(e) => onChange({ teamName: capName(e.target.value, nameMax) })}
      />
      <label className="pick-team-signed-out__field">
        {WORDS.favouriteTeam}
        <Select
          label={WORDS.favouriteTeam}
          value={answers.favouriteTeam}
          options={[...teams].sort((a, b) => a.label.localeCompare(b.label))}
          empty={WORDS.chooseTeam}
          onChange={(favouriteTeam) => onChange({ favouriteTeam })}
        />
      </label>
      <p className="pick-team-signed-out__sub quiet">
        {WORDS.lockAfterFirst} <Time {...deadline} />.
      </p>
      <SheetKeys onBack={onClose}>
        <MainAction sends onClick={onSave} disabledReason={block ?? (saving ? "" : undefined)}>
          {WORDS.save}
        </MainAction>
      </SheetKeys>
    </Modal>
  );
}

/** Step 2: team name, favourite team, country and the 16+ tick; Save team makes the account. */
export function SignUpStepTwo({
  answers,
  onChange,
  teams,
  countries,
  nameMax,
  deadline,
  saving = false,
  onBack,
  onSave,
  onClose,
}: {
  answers: SignUpAnswers;
  onChange: (patch: Partial<SignUpAnswers>) => void;
  /** The competition's teams, one of them the favourite (spec/08). */
  teams: TeamOption[];
  countries: readonly string[];
  /** The season's cap on a team name (data, spec/09). */
  nameMax: number;
  /** The manager's first deadline, when favourite team and country lock. */
  deadline: { local: string };
  /** Save team is on its way to the server: pressed once, it is off until the answer. */
  saving?: boolean;
  onBack: () => void;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <Modal kind="sheet" title={WORDS.yourTeam} onClose={onClose}>
      <Step of={2} />
      <Field
        label={WORDS.teamName}
        aside={`${nameLength(answers.teamName)}/${nameMax}`}
        value={answers.teamName}
        onChange={(e) => onChange({ teamName: capName(e.target.value, nameMax) })}
      />
      <div className="pick-team-signed-out__two">
        <label className="pick-team-signed-out__field">
          {WORDS.favouriteTeam}
          <Select
            label={WORDS.favouriteTeam}
            value={answers.favouriteTeam}
            options={teams}
            empty={WORDS.chooseTeam}
            onChange={(favouriteTeam) => onChange({ favouriteTeam })}
          />
        </label>
        <label className="pick-team-signed-out__field">
          {WORDS.country}
          <Select
            label={WORDS.country}
            value={answers.country === "" ? null : answers.country}
            options={plainOptions(countries)}
            empty={WORDS.chooseCountry}
            onChange={(country) => onChange({ country })}
          />
        </label>
      </div>
      <p className="pick-team-signed-out__sub quiet">
        {WORDS.lockAt} <Time {...deadline} />.
      </p>
      <label className="pick-team-signed-out__tick">
        <input
          type="checkbox"
          className="pick-team-signed-out__tick-box"
          checked={answers.ticked}
          onChange={(e) => onChange({ ticked: e.target.checked })}
        />
        <span>
          {WORDS.tickStart}{" "}
          <GoLink newTab go={{ to: PATHS.terms }} className="pick-team-signed-out__underlined">
            {WORDS.terms}
          </GoLink>{" "}
          {WORDS.and}{" "}
          <GoLink newTab go={{ to: PATHS.privacy }} className="pick-team-signed-out__underlined">
            {WORDS.privacy}
          </GoLink>
        </span>
      </label>
      <SheetKeys onBack={onBack}>
        <MainAction sends onClick={onSave} disabledReason={canSaveTeam(answers) && !saving ? undefined : ""}>
          {WORDS.save}
        </MainAction>
      </SheetKeys>
    </Modal>
  );
}
