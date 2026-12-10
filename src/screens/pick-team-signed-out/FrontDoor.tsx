import { useCallback, useState } from "react";
import { allPicks, type Squad } from "../../../convex/squads/squad";
import { Cake, cx, Deadline, formatWon, MainAction, NO_SIGN_IN, NONE, OutlinedKey, PageFrame, PageHead, Toast, ViewToggle, type SignIn } from "../../parts";
import { BENCH_SLOTS, BenchBar, BenchTile, isBench, LINEUP_ORDER, Rift, RIFT_SLOTS, RIFT_VIEW, ROLE_NAME, Tile, type SquadSlot } from "../../rift";
import { firstSort, PlayerList, type ListFilters } from "./PlayerList";
import {
  add,
  autoFilled,
  bankOf,
  filterFor,
  holders,
  leftToPick,
  removeAt,
  saveBlock,
  squadSize,
  teamCapLine,
  unpicked,
  type FrontDoorRules,
  type GuestPlayer,
} from "./pick";
import type { SaveOutcome } from "./save";
import { continueSignIn, firstSignUpStep, LogInSheet, SignUpStepOne, SignUpStepTwo, type Provider, type SignUpAnswers, type TeamOption } from "./SignUp";
import { joinedCheer, keyFor, nextAgainst, WORDS } from "./words";
import "./pick-team-signed-out.css";

/** The front door's two views, as Transfers'. */
const VIEWS = [RIFT_VIEW, WORDS.listView] as const;
type View = (typeof VIEWS)[number];

/** What Save team hands the host: the squad and the sign-up answers; who saves is the sign-in's. */
export interface SavedTeam {
  squad: Squad;
  answers: SignUpAnswers & { favouriteTeam: string };
}

/** Which sheet is open over the page: none, Save team's two steps, or Log in. */
type Sheet = 0 | 1 | 2 | "logIn";

export interface FrontDoorProps {
  players: GuestPlayer[];
  rules: FrontDoorRules;
  /** Each team's next opponent this week. */
  next: Record<string, string>;
  /** The teams the Team filter offers. */
  teams: string[];
  /** The teams step 2 offers as the favourite. */
  favouriteTeams: TeamOption[];
  competition: string;
  week: string;
  deadline: { local: string; countdown?: string };
  /** The fixed list a country is picked from (spec/09). */
  countries: readonly string[];
  /** Where the visitor is, from the browser's time zone (spec/09: country is filled in from it). */
  country: string;
  nameMax: number;
  initialSquad: Squad;
  /** Each change to the squad, so the host keeps it in the browser (spec/09). */
  onSquad?: (squad: Squad) => void;
  /** Auto-fill's random, seeded in tests. */
  random?: () => number;
  /** Opens on a sheet, in dev and tests. */
  initialStep?: Sheet;
  /** Convex Auth's sign-in (`useSignIn`); nobody signed in and nothing open when not given. */
  signIn?: SignIn;
  /** Save team on the server: saved, or the line saying why not. */
  onSave: (saved: SavedTeam) => Promise<SaveOutcome>;
  /** Once the cheer has shown: the host takes the new manager to Pick Team (spec/09). */
  onJoined?: () => void;
}

/** The front door (front-door/, Craig 17 Nov 2026): the squad on the Rift, its bench and the bar; the list beside it. */
export function FrontDoor(props: FrontDoorProps) {
  const { players, rules, signIn = NO_SIGN_IN, onJoined } = props;
  const [squad, setSquad] = useState(props.initialSquad);
  const [view, setView] = useState<View>(RIFT_VIEW);
  const [filters, setFilters] = useState<ListFilters>({ role: null, search: "", team: null, sort: firstSort(players) });
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  const [step, setStep] = useState<Sheet>(props.initialStep ?? 0);
  const [answers, setAnswers] = useState<SignUpAnswers>({ teamName: "", favouriteTeam: null, country: props.country, ticked: false });
  const [saving, setSaving] = useState(false);
  // Saved: the cheer shows, then the host takes the manager to Pick Team.
  const [joined, setJoined] = useState(false);
  const endToast = useCallback(() => {
    setToast(null);
    if (joined) onJoined?.();
  }, [joined, onJoined]);

  const say = (message: string) => setToast({ message, n: (toast?.n ?? 0) + 1 });
  const signInWith = (chosen: Provider) => void continueSignIn(chosen, signIn).then((line) => line && say(line));
  const save = async (favouriteTeam: string) => {
    setSaving(true);
    const outcome = await props.onSave({ squad, answers: { ...answers, favouriteTeam } });
    setSaving(false);
    if ("refused" in outcome) return say(outcome.refused);
    setStep(0);
    setJoined(true);
    say(joinedCheer(answers.teamName));
  };
  const change = (next: Squad) => {
    setSquad(next);
    props.onSquad?.(next);
  };
  const pick = (player: GuestPlayer) => {
    const done = add(squad, player, rules.squad);
    if ("refused" in done) return say(done.refused);
    change(done.squad);
    say(done.news);
  };
  /** A picked tile's `×` empties it; an empty one filters the list to its role. */
  const tap = (slot: SquadSlot, held: GuestPlayer | undefined) => {
    if (held) change(removeAt(squad, slot));
    else setFilters({ ...filters, role: filterFor(slot) });
  };

  const held = holders(squad, players);
  const left = leftToPick(squad, rules.squad);
  const bank = bankOf(squad, players, rules.budget);
  const block = saveBlock(squad, players, rules);
  const tileOf = (slot: SquadSlot) => {
    const p = held[slot];
    return p
      ? { name: p.name, team: p.team, price: formatWon(p.priceWon), sell: true, line: nextAgainst(props.next[p.team]) || NONE }
      : { name: isBench(slot) ? WORDS.anyRole : ROLE_NAME[slot as keyof typeof ROLE_NAME], team: "", empty: true, line: "+" };
  };

  return (
    <PageFrame
      screen="pick-team-signed-out"
      account={null}
      onLogIn={() => setStep("logIn")}
      side={<PlayerList players={unpicked(squad, players)} next={props.next} teams={props.teams} filters={filters} onFilters={setFilters} onPick={pick} />}
    >
      <PageHead title={WORDS.title} hangul={WORDS.hangul} sub={<>{props.competition} {props.week} · <Deadline {...props.deadline} /></>}>
        <div className="pick-team-signed-out__figures">
          <span className="pick-team-signed-out__figure quiet">
            {WORDS.picked} <b className="num">{allPicks(squad).length} / {allPicks(squad).length + left}</b>
          </span>
          {bank !== null && (
            <span className={cx("pick-team-signed-out__figure quiet", bank < 0 && "pick-team-signed-out__figure--over")}>
              {WORDS.bank} <b className="num">{formatWon(bank)}</b>
            </span>
          )}
          <span className="pick-team-signed-out__figure quiet">
            {WORDS.teamCap} <b className="num">{teamCapLine(squad, rules.squad.teamCap)}</b>
          </span>
        </div>
      </PageHead>
      <div className="pick-team-signed-out__controls">
        <ViewToggle options={VIEWS} chosen={view} onChoose={setView} label={WORDS.view} />
        <span className="pick-team-signed-out__keys">
          {allPicks(squad).length > 0 && <OutlinedKey onClick={() => change({ starters: [], bench: [] })}>{WORDS.reset}</OutlinedKey>}
          <OutlinedKey onClick={() => change(autoFilled(squad, players, rules, props.random))} disabledReason={left === 0 ? "" : undefined}>
            {WORDS.autoFill}
          </OutlinedKey>
        </span>
      </div>
      {view === RIFT_VIEW ? (
        <>
          <Rift>
            {LINEUP_ORDER.map((slot) => (
              <Tile key={slot} slot={slot} at={RIFT_SLOTS[slot]} {...tileOf(slot)} onSelect={() => tap(slot, held[slot])} />
            ))}
          </Rift>
          <BenchBar>
            {BENCH_SLOTS.map((slot, i) => {
              const p = held[slot];
              return <BenchTile key={slot} order={i + 1} role={p?.role} {...tileOf(slot)} onSelect={() => tap(slot, p)} />;
            })}
          </BenchBar>
        </>
      ) : (
        <table className="pick-team-signed-out__squad">
          <tbody>
            {[...LINEUP_ORDER, ...BENCH_SLOTS].map((slot, i) => {
              const p = held[slot];
              const name = i < LINEUP_ORDER.length ? ROLE_NAME[slot as keyof typeof ROLE_NAME] : `${WORDS.bench} ${i - LINEUP_ORDER.length + 1}`;
              return (
                <tr key={slot}>
                  <td className="quiet">{name}</td>
                  <td>{p ? <><b>{p.name}</b><Cake name={p.name} /></> : NONE} {p?.team}</td>
                  <td className="pick-team-signed-out__num num">{p ? formatWon(p.priceWon) : ""}</td>
                  <td>
                    <button type="button" className="pick-team-signed-out__add" aria-label={p ? keyFor(WORDS.remove, p.name) : name} onClick={() => tap(slot, p)}>
                      {p ? "×" : "+"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <div className="pick-team-signed-out__bar">
        <span className="quiet">{block}</span>
        <MainAction disabledReason={block === undefined && !joined ? undefined : ""} onClick={() => setStep(firstSignUpStep(signIn.signedIn))}>
          {WORDS.save}
        </MainAction>
      </div>
      {step === "logIn" && <LogInSheet onContinue={signInWith} onClose={() => setStep(0)} />}
      {step === 1 && <SignUpStepOne squadSize={squadSize(rules.squad)} onContinue={signInWith} onClose={() => setStep(0)} />}
      {step === 2 && (
        <SignUpStepTwo
          answers={answers}
          onChange={(patch) => setAnswers({ ...answers, ...patch })}
          teams={props.favouriteTeams}
          countries={props.countries}
          nameMax={props.nameMax}
          deadline={props.deadline}
          saving={saving}
          onBack={() => setStep(1)}
          onSave={() => answers.favouriteTeam && void save(answers.favouriteTeam)}
          onClose={() => setStep(0)}
        />
      )}
      {toast && <Toast message={toast.message} n={toast.n} onDone={endToast} />}
    </PageFrame>
  );
}
