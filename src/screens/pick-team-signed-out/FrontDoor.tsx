import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { allPicks, pickKey, type Squad } from "../../../convex/squads/squad";
import {
  useBackCloses,
  plural,
  BankFigure,
  BenchStrip,
  Backdrop,
  CAPTAIN_MARK,
  Crest,
  cx,
  DeadlineDue,
  DOT,
  EmptySlot,
  formatWon,
  MainAction,
  NO_SIGN_IN,
  NONE,
  OutlinedKey,
  PageFrame,
  QuietKey,
  SaveBar,
  SlotRow,
  StarterSlot,
  TeamBar,
  Toast,
  usePhone,
  useWrapped,
  Warning,
  type SaveOutcome,
  type SignIn,
  type SlotSeries,
  type TeamOption,
} from "../../parts";
import { benchName, BENCH_SLOTS, EmptyRow, firstSort, FixturesKey, HeldRow, isBench, keyFor, LINEUP_ORDER, PhoneWeeks, RatedWeeks, ROLE_NAME, RoleIcon, seasonPoints, SquadTable, type ListFilters, type SquadSlot, type WeeksAhead } from "../../rift";
import { pageId } from "../../server/week";
import { PlayerList } from "./PlayerList";
import {
  add,
  autoFilled,
  bankOf,
  captainOf,
  EMPTY_SQUAD,
  filterFor,
  fittedOnLanding,
  holders,
  isPicked,
  leftToPick,
  listKey,
  listedAs,
  mostFromATeam,
  pickOf,
  removeAt,
  removePick,
  saveBlock,
  possible,
  stillListed,
  unpicked,
  type FrontDoorRules,
  type GuestPlayer,
} from "./pick";
import type { KeptAnswers } from "./guestSquad";
import { continueSignIn, firstSignUpStep, LogInSheet, SecondTeamSheet, SignUpStepOne, SignUpStepTwo, unfinishedLine, type OnContinue, type SignUpAnswers } from "./SignUp";
import { WORDS as LEAGUE_WORDS } from "../leagues/words";
import { joinedCheer, WORDS } from "./words";
import "./pick-team-signed-out.css";

/** What Save team hands the host: the squad and the sign-up answers; who saves is the sign-in's. */
export interface SavedTeam {
  squad: Squad;
  answers: SignUpAnswers & { favouriteTeam: string };
}

/** What the short sheet's Save team hands the host: the squad and this region's two answers. */
export interface SecondTeam {
  squad: Squad;
  teamName: string;
  favouriteTeam: string;
}

/** Which sheet is open over the page: none, Save team's two steps, the short sheet for a second region, or Log in. */
type Sheet = 0 | 1 | 2 | "second" | "logIn";

export interface FrontDoorProps {
  players: GuestPlayer[];
  rules: FrontDoorRules;
  /** Each team's series this week, in the order they are played; a team with none is absent. */
  series: Record<string, readonly SlotSeries[]>;
  /** The next weeks past this one, as Transfers' (spec/12, Fixture difficulty). */
  ahead?: WeeksAhead;
  /** Opens on them. */
  aheadOpen?: boolean;
  /** The teams the Team filter offers. */
  teams: string[];
  /** The teams Your team and step 2 offer as the favourite. */
  favouriteTeams: TeamOption[];
  competition: string;
  week: string;
  deadline: { local: string; countdown?: string };
  /** The fixed list a country is picked from (spec/09). */
  countries: readonly string[];
  /** Where the visitor is (spec/09: country is filled in from it). */
  country: string;
  nameMax: number;
  initialSquad: Squad;
  /** Each change to the squad, so the host keeps it in the browser (spec/09). */
  onSquad?: (squad: Squad) => void;
  /** The favourite team this browser kept, by its option's value; none when it is no longer offered. */
  initialFavourite?: string | null;
  /** Each favourite team picked, so the host keeps it in the browser: sign-up starts on it (spec/09). */
  onFavourite?: (team: string) => void;
  /** The sign-up's answers this tab kept, and where a change to them is kept. */
  initialAnswers?: KeptAnswers;
  onAnswers?: (answers: KeptAnswers) => void;
  /** Auto-fill's random, seeded in tests. */
  random?: () => number;
  /** Opens with this empty slot in play, as the part-picked picture has the Jungle's. */
  initialInPlay?: SquadSlot;
  /** The player a card's Buy came back for, by his card's id (`chovy`, a coach `t1`): the list opens on his role with his row
   *  framed and brought into view (#1203). Nobody, where he is picked already or not listed. */
  buying?: string;
  /** Once `buying` is read, the host takes it out of the address, so a later card's ✕, stepping back here, brings back neither
   *  his role nor his frame (#1286). */
  onBought?: () => void;
  /** Opens on a sheet, in dev and tests. */
  initialStep?: Sheet;
  /** Back signed in from Save team's sign-in: opens on step 2 by itself, if the squad can still be saved (spec/09, Signing up). */
  signingUp?: boolean;
  /** Off to sign in, from Save team or not, and Save team's sheet closed: the host keeps which for when the tab is back. */
  onSigningUp?: (waiting: boolean) => void;
  /** Convex Auth's sign-in (`useSignIn`); nobody signed in and nothing open when not given. */
  signIn?: SignIn;
  /** Save team on the server: saved, or the line saying why not. */
  onSave: (saved: SavedTeam) => Promise<SaveOutcome>;
  /** A manager who has a team name but no team for the new split (spec/03): the same page under his own top bar, with nothing
   *  asked at sign-up; Save team saves at once. */
  newTeam?: { account: string; onSave: (squad: Squad) => Promise<SaveOutcome> };
  /** A manager with a team in another region (spec/16, One account, two regions): Save team opens the short sheet, asking
   *  only this region's team name and favourite team. */
  secondTeam?: { region: string; onSave: (saved: SecondTeam) => Promise<SaveOutcome> };
  /** The league whose link brought him here, which he joins once he has a team (spec/08, Private leagues). */
  joining?: { name: string; size: number } | null;
  /** Once the cheer has shown: the host takes the new manager to Pick Team (spec/09). */
  onJoined?: () => void;
}

/** The league whose link brought him here (approved/front-door/, What binds 20): its name and how many are in it, under the head. */
const Joining = ({ name, size }: { name: string; size: number }) => (
  <p className="pick-team-signed-out__joining">
    <span className="caps-label">{WORDS.joining}</span>
    <b className="pick-team-signed-out__joining-name">
      <bdi>{name}</bdi>
    </b>
    <span className="pick-team-signed-out__joining-size num">{plural(size, LEAGUE_WORDS.manager)}</span>
  </p>
);

/**
 * The head (approved/front-door/, What binds 3 and 15): `Pick your squad` and the competition's week at the left; at
 * the right, on the region's backdrop, `Deadline` over its day and time, then the countdown. On a phone the deadline
 * and the countdown keep the width under the name. The page's name alone while the players load.
 */
export function Head({ week, deadline }: { week?: string; deadline?: FrontDoorProps["deadline"] }) {
  return (
    <header className="pick-team-signed-out__head">
      <div className="pick-team-signed-out__name">
        <h1 className="pick-team-signed-out__title">{WORDS.title}</h1>
        {week !== undefined && <span className="pick-team-signed-out__week">{week}</span>}
      </div>
      {deadline && (
        <DeadlineDue className="pick-team-signed-out__due" local={deadline.local} countdown={deadline.countdown ?? ""}>
          <Backdrop className="pick-team-signed-out__backdrop" />
        </DeadlineDue>
      )}
    </header>
  );
}

/**
 * Your team (What binds 13): the favourite team, asked first (spec/09), from one filled strip of the region's crests
 * with their codes. None is chosen until one is tapped; the chosen one takes the role chips' ink underline.
 */
export function YourTeam({ teams, chosen, onChoose }: { teams: readonly TeamOption[]; chosen: string | null; onChoose: (team: string) => void }) {
  return (
    <section className="pick-team-signed-out__fav" aria-labelledby="pick-team-signed-out-team">
      <h2 className="pick-team-signed-out__label display-face" id="pick-team-signed-out-team">
        {WORDS.yourTeam}
      </h2>
      <div className="pick-team-signed-out__teams">
        {teams.map(({ value, code }) => (
          <button
            key={value}
            type="button"
            className={cx("pick-team-signed-out__team", chosen === value && "pick-team-signed-out__team--on")}
            aria-pressed={chosen === value}
            onClick={() => onChoose(value)}
          >
            <span aria-hidden="true">
              <Crest team={code} size="doorCrest" />
            </span>
            {code}
          </button>
        ))}
      </div>
    </section>
  );
}

/** One of the money row's big figures: its label over it. */
function Figure({ label, last = false, children }: { label: string; last?: boolean; children: ReactNode }) {
  return (
    <span className={cx("pick-team-signed-out__figure", last && "pick-team-signed-out__figure--last")}>
      <span className="pick-team-signed-out__figure-label caps-label">{label}</span> <b className="num">{children}</b>
    </span>
  );
}

/** The second half of a count: ` / 9`. */
const Of = ({ of }: { of: number | string }) => <span className="pick-team-signed-out__of">/ {of}</span>;

/**
 * The front door (docs/design/approved/front-door/): under the head, Your team until the first pick, the money, the squad
 * as Transfers' list and the bench at the left; the player list in its column at the right, from the top of the body; the save bar pinned to
 * the window's foot. No Rift. On a phone the slots are short rows and the list comes straight after the bench.
 */
export function FrontDoor(props: FrontDoorProps) {
  const { players, rules, signIn = NO_SIGN_IN, newTeam, secondTeam, onJoined } = props;
  const phone = usePhone();
  const wrapped = useWrapped();
  const [picked, setPicked] = useState(() => possible(props.initialSquad, players, rules.squad));
  const squad = stillListed(picked, players);
  const [looksAhead, setLooksAhead] = useState(props.aheadOpen ?? false);
  const ahead = looksAhead ? props.ahead : undefined;
  const fixturesKey = props.ahead && <FixturesKey week={props.week} ahead={props.ahead} open={looksAhead} onOpen={setLooksAhead} />;
  const ratedOf = (team: string) => ahead && <RatedWeeks team={team} series={props.series} ahead={ahead} />;
  const [tapped, setTapped] = useState<SquadSlot | null>(props.initialInPlay ?? null);
  const [wanted] = useState(() => listedAs(unpicked(squad, players), props.buying));
  /** The player a card's Buy came back for, framed until the squad changes. */
  const [shown, setShown] = useState(wanted ? listKey(wanted) : null);
  const [filters, setFilters] = useState<ListFilters>({
    role: wanted ? wanted.role : props.initialInPlay ? filterFor(props.initialInPlay) : null,
    search: "",
    team: null,
    sort: firstSort(players.map((p) => p.points)),
  });
  const [toast, setToast] = useState<{ message: string; n: number } | null>(null);
  /** The squad Reset has just emptied, for Undo; null once anything else is picked. */
  const [cleared, setCleared] = useState<Squad | null>(null);
  // Why the last `+` was refused, said on his row until the squad changes.
  const [refused, setRefused] = useState<{ key: string; text: string } | null>(null);
  /** The sheet opened or closed here; null until one is, as Save team's step 2 opens by itself back from its sign-in. */
  const [opened, setStep] = useState<Sheet | null>(props.initialStep ?? (unfinishedLine(signIn) === undefined ? null : leftToPick(squad, rules.squad) === 0 ? 1 : "logIn"));
  /** Whether the nine fitted the moment he landed back signing up; null until he does. */
  const [fitted, setFitted] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<SignUpAnswers>({
    teamName: "",
    favouriteTeam: props.favouriteTeams.find((team) => team.value === props.initialFavourite)?.value ?? null,
    country: props.country,
    ticked: false,
    ...props.initialAnswers,
  });
  const [saving, setSaving] = useState(false);
  // Saved: the cheer shows, then the host takes the manager to Pick Team.
  const [joined, setJoined] = useState(false);
  const endToast = useCallback(() => {
    setToast(null);
    if (joined) onJoined?.();
  }, [joined, onJoined]);

  const say = (message: string) => setToast({ message, n: (toast?.n ?? 0) + 1 });
  const signInFor = (saving: boolean): OnContinue => async (chosen, closed) => {
    props.onSigningUp?.(saving);
    const line = await continueSignIn(chosen, signIn, closed);
    if (line) say(line);
    return line;
  };
  const closeSignUp = () => {
    props.onSigningUp?.(false);
    setStep(0);
  };
  const save = async (saved: Promise<SaveOutcome>, teamName: string) => {
    setSaving(true);
    const outcome = await saved;
    setSaving(false);
    if ("refused" in outcome) return say(outcome.refused);
    setStep(0);
    setJoined(true);
    say(joinedCheer(teamName));
  };
  const signUp = (favouriteTeam: string) => {
    setStep(2);
    return save(props.onSave({ squad, answers: { ...answers, favouriteTeam } }), answers.teamName);
  };
  /** Save team: a new split's team at once, the short sheet for a second region, or the sign-up sheet. */
  const press = () => (newTeam ? void save(newTeam.onSave(squad), newTeam.account) : setStep(secondTeam ? "second" : firstSignUpStep(signIn.signedIn)));
  const saveSecond = (favouriteTeam: string) => secondTeam && void save(secondTeam.onSave({ squad, teamName: answers.teamName, favouriteTeam }), answers.teamName);
  const answer = (patch: Partial<SignUpAnswers>) => {
    const next = { ...answers, ...patch };
    setAnswers(next);
    props.onAnswers?.(next);
    if (patch.favouriteTeam) props.onFavourite?.(patch.favouriteTeam);
  };
  const change = (next: Squad) => {
    setPicked(next);
    setCleared(null);
    setRefused(null);
    setShown(null);
    props.onSquad?.(next);
  };
  const reset = () => {
    change(EMPTY_SQUAD);
    setCleared(squad);
  };
  const pick = (player: GuestPlayer) => {
    const done = add(squad, player, rules.squad, (held) => players.find((p) => pickKey(pickOf(p)) === pickKey(held))?.name ?? held.id);
    if ("refused" in done) return setRefused({ key: listKey(player), text: done.refused });
    change(done.squad);
    say(done.news);
  };
  /** The player list, under the nine in a window with one column. */
  const list = useRef<HTMLDivElement>(null);
  // Back from his card's Buy, his row is brought into view: on a phone the list stands under the bench.
  useEffect(() => {
    if (wanted) list.current?.querySelector(".player-table__row--shown")?.scrollIntoView?.({ block: "nearest" });
  }, [wanted]);
  const { buying, onBought } = props;
  useEffect(() => {
    if (buying !== undefined) onBought?.();
  }, [buying, onBought]);
  /** An empty slot's tap puts it in play: the list shows its role, brought into the window where it stands under the squad. */
  const play = (slot: SquadSlot) => {
    setTapped(slot);
    setFilters({ ...filters, role: filterFor(slot) });
    if (wrapped) list.current?.scrollIntoView({ block: "start" });
  };

  const held = holders(squad, players);
  const captain = captainOf(squad, players);
  const isCaptain = (p: GuestPlayer, slot: SquadSlot) => !isBench(slot) && pickKey(pickOf(p)) === captain;
  const count = allPicks(squad).length;
  const left = leftToPick(squad, rules.squad);
  const bank = bankOf(squad, players, rules.budget);
  const block = saveBlock(squad, players, rules);
  // Back from Save team's sign-in, step 2 opens by itself only if the nine fitted as he landed; else Save team opens it (spec/09).
  const fits = fittedOnLanding(fitted, props.signingUp === true, block === undefined);
  if (fits !== fitted) setFitted(fits);
  const step = opened ?? (fits === true && block === undefined ? (secondTeam ? "second" : 2) : 0);
  // On a phone a sheet is the whole screen, so Back closes it and the squad stays.
  useBackCloses(phone && step !== 0, () => {
    signIn.forgetUnfinished?.();
    closeSignUp();
  });
  const cap = mostFromATeam(squad);
  const busy = joined || (newTeam !== undefined && saving);
  // All nine in and still not a team to save, as over the budget: a warning, under the money or in a phone's bar.
  const blocked = left === 0 && block !== undefined && <Warning className={phone ? undefined : "pick-team-signed-out__blocked"}>{block}</Warning>;
  /** The nine as the sign-up windows show them, in the lineup's order. */
  const nine = [...LINEUP_ORDER, ...BENCH_SLOTS].flatMap((slot) => {
    const p = held[slot];
    return p ? [{ place: isBench(slot) ? WORDS.bench : ROLE_NAME[slot], team: p.team, name: p.name }] : [];
  });
  /** Save team, the page's one filled key: beside Reset and Auto-fill, or in a phone's save bar (What binds 12). */
  const saveKey = (
    <MainAction wide={phone} tall={phone} sends={newTeam !== undefined} keyClassName={phone ? undefined : "pick-team-signed-out__save"} disabledReason={busy || block !== undefined ? "" : undefined} onClick={press}>
      {WORDS.save}
    </MainAction>
  );
  // The slot in play: the empty one last tapped, while the list still shows its role.
  const inPlay = tapped !== null && !held[tapped] && filters.role === filterFor(tapped) ? tapped : null;
  const lineup = `${props.week} lineup`;
  /** One of the nine on a desk: picked, his row and the `×` that takes him out; empty, the row that puts it in play. */
  const rowOf = (slot: SquadSlot, benchOrder?: number) => {
    const p = held[slot];
    if (!p) return <EmptyRow key={slot} slot={slot} benchOrder={benchOrder} inPlay={inPlay === slot} onSelect={() => play(slot)} />;
    return <HeldRow key={slot} slot={slot} benchOrder={benchOrder} player={{ ...p, id: pageId(pickOf(p)) }} points={p.points} captain={isCaptain(p, slot)} series={props.series[p.team] ?? []} news={p.news} rated={ratedOf(p.team)} removeLabel={keyFor(WORDS.remove, p.name)} onRemove={() => change(removeAt(squad, slot))} />;
  };
  /** The same on a phone: picked, his slot with his price and the `×` that takes him out; empty, the dashed slot that puts it in play. */
  const slotOf = (slot: SquadSlot, benchOrder?: number) => {
    const p = held[slot];
    if (!p) {
      const takes = isBench(slot) || slot === "flex" ? WORDS.anyRole : ROLE_NAME[slot];
      return (
        <EmptySlot
          key={slot}
          icon={benchOrder === undefined ? <RoleIcon role={slot as keyof typeof ROLE_NAME} solid unread /> : undefined}
          role={benchOrder === undefined ? ROLE_NAME[slot as keyof typeof ROLE_NAME] : benchName(benchOrder)}
          takes={takes}
          benchOrder={benchOrder}
          inPlay={inPlay === slot}
          onSelect={() => play(slot)}
        />
      );
    }
    return (
      <StarterSlot
        key={slot}
        short
        icon={<RoleIcon role={isBench(slot) ? p.role : (slot as keyof typeof ROLE_NAME)} solid unread />}
        role={isCaptain(p, slot) ? `${ROLE_NAME[slot as keyof typeof ROLE_NAME]}${DOT}${CAPTAIN_MARK.name}` : ROLE_NAME[isBench(slot) ? p.role : (slot as keyof typeof ROLE_NAME)]}
        captain={isCaptain(p, slot)}
        team={p.team}
        name={p.name}
        brief
        news={p.news}
        weeks={ratedOf(p.team)}
        pts={p.points === null ? undefined : seasonPoints(p.points)}
        series={props.series[p.team] ?? []}
        figures={{ price: formatWon(p.priceWon) }}
        action={<QuietKey mark="cross" size="slot" label={keyFor(WORDS.remove, p.name)} onClick={() => change(removeAt(squad, slot))} />}
        benchOrder={benchOrder}
      />
    );
  };

  return (
    <PageFrame wide screen="pick-team-signed-out" account={newTeam?.account ?? null} {...(!newTeam && { onLogIn: () => setStep("logIn") })}>
      <Head week={`${props.competition} ${props.week}`} deadline={props.deadline} />
      {props.joining && <Joining {...props.joining} />}
      <div className="page-frame__body pick-team-signed-out__work">
        <div className="pick-team-signed-out__stage">
          {count === 0 && !newTeam && <YourTeam teams={props.favouriteTeams} chosen={answers.favouriteTeam} onChoose={(favouriteTeam) => answer({ favouriteTeam })} />}
          <div className="pick-team-signed-out__money">
            <Figure label={WORDS.picked}>
              {count} <Of of={count + left} />
            </Figure>
            {bank !== null && (
              <Figure label={WORDS.bank}>
                <BankFigure won={bank} />
              </Figure>
            )}
            <Figure label={WORDS.teamCap} last>
              {cap.team !== null && (
                <>
                  <span className="pick-team-signed-out__cap-team">
                    <TeamBar team={cap.team} wide />
                    <span className="pick-team-signed-out__cap-crest">
                      <Crest team={cap.team} size="crestGame" />
                    </span>
                    {cap.team}
                  </span>{" "}
                </>
              )}
              {cap.most} <Of of={rules.squad.teamCap ?? NONE} />
            </Figure>
            <span className="pick-team-signed-out__keys">
              {count > 0 && (
                <OutlinedKey tall onClick={reset}>
                  {WORDS.reset}
                </OutlinedKey>
              )}
              {cleared && (
                <OutlinedKey tall onClick={() => change(cleared)}>
                  {WORDS.undo}
                </OutlinedKey>
              )}
              <OutlinedKey tall onClick={() => change(autoFilled(squad, players, rules, props.random))} disabledReason={left === 0 ? "" : undefined}>
                {WORDS.autoFill}
              </OutlinedKey>
              {!phone && saveKey}
            </span>
          </div>
          {!phone && blocked}
          {phone ? (
            <>
              <SlotRow title={lineup} className="pick-team-signed-out__lineup">
                <PhoneWeeks week={props.week} ahead={ahead} tool={fixturesKey} />
                {LINEUP_ORDER.map((slot) => slotOf(slot))}
              </SlotRow>
              <BenchStrip>{BENCH_SLOTS.map((slot, i) => slotOf(slot, i + 1))}</BenchStrip>
            </>
          ) : (
            <SquadTable title={lineup} weeks={[props.week, ...(ahead?.weeks.map(({ head }) => head) ?? [])]} className="pick-team-signed-out__lineup">
              {LINEUP_ORDER.map((slot) => rowOf(slot))}
              {BENCH_SLOTS.map((slot, i) => rowOf(slot, i + 1))}
            </SquadTable>
          )}
        </div>
        <div className="pick-team-signed-out__side" ref={list}>
          <PlayerList week={props.week} ahead={ahead} tool={fixturesKey} players={players} series={props.series} teams={props.teams} filters={filters} refused={refused} shown={shown} onFilters={setFilters} isPicked={(p) => isPicked(squad, pickOf(p))} onPick={pick} onRemove={(p) => change(removePick(squad, pickOf(p)))} />
        </div>
      </div>
      {phone && (
        <SaveBar label={WORDS.saveLabel} count={blocked || block}>
          {saveKey}
        </SaveBar>
      )}
      {step === "logIn" && <LogInSheet onContinue={signInFor(false)} onClose={() => setStep(0)} />}
      {step === 1 && <SignUpStepOne onContinue={signInFor(true)} onClose={closeSignUp} team={props.favouriteTeams.find(({ value }) => value === answers.favouriteTeam)?.code} nine={nine} />}
      {step === 2 && (
        <SignUpStepTwo
          answers={answers}
          onChange={answer}
          teams={props.favouriteTeams}
          nine={nine}
          countries={props.countries}
          nameMax={props.nameMax}
          deadline={props.deadline}
          saving={saving}
          onBack={() => setStep(1)}
          onSave={() => answers.favouriteTeam && void signUp(answers.favouriteTeam)}
          onClose={closeSignUp}
        />
      )}
      {step === "second" && secondTeam && (
        <SecondTeamSheet
          region={secondTeam.region}
          answers={answers}
          onChange={answer}
          teams={props.favouriteTeams}
          nine={nine}
          nameMax={props.nameMax}
          deadline={props.deadline}
          saving={saving}
          onSave={() => answers.favouriteTeam && saveSecond(answers.favouriteTeam)}
          onClose={closeSignUp}
        />
      )}
      {toast && <Toast message={toast.message} n={toast.n} onDone={endToast} />}
    </PageFrame>
  );
}
