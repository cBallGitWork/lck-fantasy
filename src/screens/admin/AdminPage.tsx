import { useId, useState, type ReactNode } from "react";
import { ALERT_KINDS } from "../../../convex/admin/alertKinds";
import type { AlertCounts, ListedAlert } from "../../../convex/admin/alerts";
import type { RoleSpread } from "../../../convex/admin/priceSpread";
import type { SeasonReport } from "../../../convex/admin/seasonReport";
import type { Played, SimState } from "../../../convex/admin/sim";
import { TRIGGERS, type CheerLine, type NewLine } from "../../../convex/following/lines";
import { CHEER_KINDS, CHEER_WORD, DOT, Empty, ErrorState, Field, formatWon, Loading, Modal, momentIn, NONE, OutlinedKey, PageFrame, PageHead, Select, SheetKeys, Table, TabPanel, Tabs } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import type { TopUps } from "../../../convex/admin/topUps";
import type { StoredStream } from "../../../convex/world/streams";
import { NewsTab, type NewsDesk } from "./NewsTab";
import { StreamsTab, type StreamCalls } from "./StreamsTab";
import { TopUpsTab, type OnTopUp } from "./TopUpsTab";
import { CorrectionsTab } from "./CorrectionsTab";
import { StatsFileTab } from "./StatsFileTab";
import type { Jobs } from "./jobs";
import { TAB_NAMES, TABS, WORDS, type AdminTab } from "./words";
import "./admin.css";

/** A read from the server: undefined while loading, else its value or why it failed. */
export type Read<T> = T | undefined | Error;

/** What was thrown, as an Error the page can say. */
export const asError = (thrown: unknown): Error => (thrown instanceof Error ? thrown : new Error(String(thrown)));

export type Alert = ListedAlert;
export type Press = "nextDay" | "weekEnd" | "playToEnd";
/** A press, from the sim's moment the page showed when it was pressed. */
type OnPress = (press: Press, at: number) => Promise<Played>;
/** Start signs up that many test managers; Wipe clears the run. */
/** The cheer lines' calls: the drafts loaded says how many were new. */
export type LineCalls = { onDrafts: () => Promise<number>; onAdd: (line: NewLine) => Promise<unknown>; onApprove: (id: string) => Promise<unknown> };
export type Run = { onStart: (managers: number) => Promise<unknown>; onWipe: () => Promise<unknown> };

/** A moment as the Sim page shows it, in the admin's own zone with no label: `Thu 15 Jan 12:00am`, or the day alone. */
export function simMoment(at: number, zone: string, withTime = true): string {
  return momentIn(at, zone, { date: true, time: withTime });
}

/** What a press played, as one line: the clock stops at the midnight after the day it played. */
export function playedLine(played: Played, zone: string): string {
  if ("ignored" in played) return WORDS.ignored;
  const { to, series, deadlines } = played;
  return to === null ? WORDS.noGamesLeft : WORDS.played(simMoment(to - 1, zone, false), series, deadlines);
}

/** Why the admin section is shut, and, signed out, a key for each sign-in open on the deployment: an
 *  admin signs in like any manager (#617). */
export function Shut({
  line,
  providers = [],
  failed,
  onSignIn,
}: {
  line: string;
  providers?: readonly string[];
  /** Why the last sign-in pressed didn't start. */
  failed?: Error;
  onSignIn?: (provider: string) => void;
}) {
  return (
    <div className="admin__shut">
      {failed && <Failed error={failed} />}
      <p>{line}</p>
      {providers.length > 0 && (
        <div className="admin__presses">
          {providers.map((provider) => (
            <button key={provider} type="button" className="admin__press" onClick={() => onSignIn?.(provider)}>
              {WORDS.signInWith(provider)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Failed({ error }: { error: Error }) {
  return <ErrorState title={WORDS.failed} line={error.message} />;
}

function Sim({ state, onPress, onStart, onWipe, zone }: { state: Read<SimState>; onPress: OnPress; zone: string } & Run) {
  const [pressing, setPressing] = useState(false);
  const [result, setResult] = useState<Read<string>>();
  const [managers, setManagers] = useState<string>();
  const [wiping, setWiping] = useState(false);
  if (state === undefined) return <Loading rows={2} />;
  if (state instanceof Error) return <Failed error={state} />;
  if (!state.sim) return <Empty title={WORDS.notSim} />;
  if (state.now === null) return <Empty title={WORDS.notStarted} />;
  const at = state.now;
  const press = async (send: () => Promise<string>) => {
    setPressing(true);
    setResult(undefined);
    try {
      setResult(await send());
    } catch (e) {
      setResult(asError(e));
    } finally {
      setPressing(false);
    }
  };
  // Greyed out while a press plays, here or on the server, until the day's replays are final, and once no game is left, unless a gameweek that failed is left to run again.
  const playing = pressing || state.playing;
  const replaying = state.replaying > 0;
  const done = !state.gamesLeft && !state.weekLeft;
  const off = playing || replaying || done;
  const signUps = managers ?? String(state.start);
  return (
    <section className="admin__sim">
      <p>
        {WORDS.simDate}: <b className="num">{simMoment(state.now, zone)}</b>
      </p>
      <div className="admin__presses">
        {state.start !== null ? (
          <>
            <Field label={WORDS.testManagers} type="number" min={1} max={state.start} value={signUps} onChange={(e) => setManagers(e.target.value)} />
            <button
              type="button"
              className="admin__press key-off"
              disabled={playing}
              onClick={() => void press(() => onStart(Number(signUps)).then(() => WORDS.started(Number(signUps))))}
            >
              {WORDS.start}
            </button>
          </>
        ) : (
          (["nextDay", "weekEnd", "playToEnd"] as const).map((which) => (
            <button key={which} type="button" className="admin__press key-off" disabled={off} onClick={() => void press(() => onPress(which, at).then((played) => playedLine(played, zone)))}>
              {WORDS[which]}
            </button>
          ))
        )}
        <button type="button" className="admin__press key-off" disabled={playing} onClick={() => setWiping(true)}>
          {WORDS.wipe}
        </button>
        {playing && <span className="quiet">{WORDS.pressing}</span>}
        {!playing && replaying && <span className="quiet">{WORDS.replaying(state.replaying)}</span>}
        {!playing && !replaying && done && <span className="quiet">{WORDS.noGamesLeft}</span>}
      </div>
      {result instanceof Error ? <Failed error={result} /> : result && <p role="status">{result}</p>}
      {wiping && <WipeSheet onClose={() => setWiping(false)} onWipe={() => void press(() => onWipe().then(() => WORDS.wiping))} />}
    </section>
  );
}

/** Wipe's confirm: what goes, for good. */
export function WipeSheet({ onClose, onWipe }: { onClose: () => void; onWipe: () => void }) {
  const wipe = () => {
    onClose();
    onWipe();
  };
  return (
    <Modal kind="sheet" title={WORDS.wipeTitle} onClose={onClose}>
      <p>{WORDS.wipeLine}</p>
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={wipe}>
          {WORDS.wipe}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}

function Alerts({ alerts, onClose, zone }: { alerts: Read<Alert[]>; onClose: (id: string) => Promise<unknown>; zone: string }) {
  const [closeFailed, setCloseFailed] = useState<Error>();
  if (alerts === undefined) return <Loading />;
  if (alerts instanceof Error) return <Failed error={alerts} />;
  if (alerts.length === 0) return <Empty title={WORDS.noAlerts} />;
  const close = (id: string) => {
    setCloseFailed(undefined);
    onClose(id).catch((e: unknown) => setCloseFailed(asError(e)));
  };
  return (
    <>
      {closeFailed && <Failed error={closeFailed} />}
      <Table
        own="admin__alerts"
        rows={alerts}
        rowKey={(alert) => alert.id}
        columns={[
          { key: "at", className: "num quiet", cell: (alert) => simMoment(alert.at, zone) },
          { key: "kind", cell: (alert) => WORDS.kind[alert.kind] },
          {
            key: "message",
            cell: (alert) => (
              <>
                {alert.message}
                {alert.names.length > 0 && <div className="quiet">{alert.names.join(DOT)}</div>}
              </>
            ),
          },
          {
            key: "close",
            cell: (alert) =>
              alert.open ? (
                <button type="button" className="admin__press" onClick={() => close(alert.id)}>
                  {WORDS.close}
                </button>
              ) : (
                <span className="quiet">{WORDS.closedAlert}</span>
              ),
          },
        ]}
      />
    </>
  );
}

const priced = (p: { name: string; won: number }) => WORDS.priced(p.name, formatWon(p.won));
const ends = (side: RoleSpread["start"]) => (side === null ? NONE : `${priced(side.dearest)}, ${priced(side.cheapest)}`);
const movers = (list: { name: string; won: number }[]) => (list.length === 0 ? WORDS.none : list.map(priced).join(DOT));

/** The end-of-season report (#401): its season, picked from those stored (spec/15); open alerts by kind, the mismatches, and the prices. */
function Report({ report, onSeason }: { report: Read<SeasonReport>; onSeason?: (year: number) => void }) {
  if (report === undefined) return <Loading rows={3} />;
  if (report instanceof Error) return <Failed error={report} />;
  const { openAlerts, siteAlerts, mismatches, prices } = report;
  const byKind = (counts: AlertCounts) => ALERT_KINDS.map((kind) => `${WORDS.kind[kind]} ${counts[kind]}`).join(DOT);
  return (
    <section className="admin__report">
      <h2>{report.season ?? WORDS.noSeason}</h2>
      {report.year !== null && (
        <Select
          label={WORDS.seasonPicker}
          value={String(report.year)}
          options={report.seasons.map((s) => ({ value: String(s.year), label: WORDS.seasonOption(s.year, s.sim) }))}
          onChange={(year) => onSeason?.(Number(year))}
        />
      )}
      <p>
        {WORDS.openAlerts}: {byKind(openAlerts)}
      </p>
      <p>
        {WORDS.siteAlerts}: {byKind(siteAlerts)}
      </p>
      <p>
        {WORDS.mismatches}: <b className="num">{mismatches}</b> <span className="quiet">({WORDS.mismatchesNote})</span>
      </p>
      <h3>{WORDS.prices}</h3>
      <Table
        own="admin__alerts"
        rows={prices.roles}
        rowKey={(role) => role.role}
        columns={[
          { key: "role", head: WORDS.role, cell: (role) => role.role },
          {
            key: "start",
            head: (
              <>
                {WORDS.first} <span className="quiet">({WORDS.dearestCheapest})</span>
              </>
            ),
            className: "num",
            cell: (role) => ends(role.start),
          },
          { key: "end", head: WORDS.end, className: "num", cell: (role) => ends(role.end) },
        ]}
      />
      <p>
        {WORDS.weeks}: {prices.weeks.length === 0 ? WORDS.none : prices.weeks.map((w) => WORDS.week(w.gameweek, w.rises, w.falls)).join(DOT)}
      </p>
      <p>
        {WORDS.risers}: {movers(prices.risers)}
      </p>
      <p>
        {WORDS.fallers}: {movers(prices.fallers)}
      </p>
    </section>
  );
}

/** The cheer and jeer lines (spec/14, Lines): each waits until Approve, and only then can a manager send it. */
function Lines({ lines, onDrafts, onAdd, onApprove }: { lines: Read<CheerLine[]> } & LineCalls) {
  const [result, setResult] = useState<Read<string>>();
  const [kind, setKind] = useState<CheerLine["kind"]>("cheer");
  const [trigger, setTrigger] = useState<CheerLine["trigger"]>("any");
  const [text, setText] = useState("");
  const [weight, setWeight] = useState("1");
  if (lines === undefined) return <Loading rows={3} />;
  if (lines instanceof Error) return <Failed error={lines} />;
  const press = async (call: () => Promise<string | undefined>) => {
    setResult(undefined);
    try {
      setResult(await call());
    } catch (e) {
      setResult(asError(e));
    }
  };
  const add = async () => {
    // No line is ever deleted, so the count makes a new id each time.
    await onAdd({ id: `added-${lines.length + 1}`, kind, trigger, text, weight: Number(weight) });
    setText("");
    return WORDS.added;
  };
  return (
    <section className="admin__sim">
      <div className="admin__presses">
        <button type="button" className="admin__press" onClick={() => void press(() => onDrafts().then(WORDS.loaded))}>
          {WORDS.loadDrafts}
        </button>
        <span className="quiet">{WORDS.approvedOf(lines.filter((line) => line.approved).length, lines.length)}</span>
      </div>
      <div className="admin__presses">
        <Select label={WORDS.kindHead} value={kind} options={CHEER_KINDS.map((value) => ({ value, label: CHEER_WORD[value] }))} onChange={(value) => setKind(value as CheerLine["kind"])} />
        <Select label={WORDS.fits} value={trigger} options={TRIGGERS.map((value) => ({ value, label: value }))} onChange={(value) => setTrigger(value as CheerLine["trigger"])} />
        <Field label={WORDS.line} value={text} onChange={(e) => setText(e.target.value)} />
        <Field label={WORDS.weight} type="number" min={1} value={weight} onChange={(e) => setWeight(e.target.value)} />
        <button type="button" className="admin__press" onClick={() => void press(add)}>
          {WORDS.addLine}
        </button>
      </div>
      {result instanceof Error ? <Failed error={result} /> : result && <p role="status">{result}</p>}
      {lines.length === 0 ? (
        <Empty title={WORDS.noLines} />
      ) : (
        <Table
          own="admin__alerts"
          rows={lines}
          rowKey={(line) => line.id}
          columns={[
            { key: "kind", head: WORDS.kindHead, cell: (line) => CHEER_WORD[line.kind] },
            { key: "fits", head: WORDS.fits, className: "quiet", cell: (line) => line.trigger },
            { key: "text", head: WORDS.line, cell: (line) => line.text },
            {
              key: "approve",
              cell: (line) =>
                line.approved ? (
                  <span className="quiet">{WORDS.approved}</span>
                ) : (
                  <button type="button" className="admin__press" aria-label={`${WORDS.approve} ${line.text}`} onClick={() => void press(() => onApprove(line.id).then(() => undefined))}>
                    {WORDS.approve}
                  </button>
                ),
            },
          ]}
        />
      )}
    </section>
  );
}

/** The admin section (Craig, 19 Nov 2026): a plain page with no picture, its Sim tab, its Alerts,
 *  the season's Report, the cheer lines, the top-ups, the streams, the news, the corrections and the stats file. */
export function AdminPage({
  sim,
  alerts,
  report,
  lines,
  topUps,
  streams,
  onAddStream,
  onEditStream,
  onRemoveStream,
  onDrafts,
  onAdd,
  onApprove,
  onTopUp,
  onPress,
  onStart,
  onWipe,
  onClose,
  zone,
  tab: firstTab = TABS[0],
  onSeason,
  jobs,
  newsDesk,
}: {
  sim: Read<SimState>;
  alerts: Read<Alert[]>;
  report: Read<SeasonReport>;
  lines: Read<CheerLine[]>;
  topUps: Read<TopUps>;
  streams: Read<StoredStream[]>;
  onTopUp: OnTopUp;
  /** The Report's season picked, by year. */
  onSeason?: (year: number) => void;
  onPress: OnPress;
  onClose: (alert: string) => Promise<unknown>;
  /** The admin's own time zone, which every moment is shown in. */
  zone: string;
  tab?: AdminTab;
  /** The Corrections and Stats file tabs' reads and calls. */
  jobs: Jobs;
  /** The News tab's reads and calls. */
  newsDesk: NewsDesk;
} & Run &
  LineCalls &
  StreamCalls) {
  const id = useId();
  const [tab, setTab] = useState(firstTab);
  return (
    <AdminFrame>
      <Tabs id={id} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} />
      <TabPanel id={id} className="admin__panel">
        {tab === "Sim" && <Sim state={sim} onPress={onPress} onStart={onStart} onWipe={onWipe} zone={zone} />}
        {tab === "Alerts" && <Alerts alerts={alerts} onClose={onClose} zone={zone} />}
        {tab === "Report" && <Report report={report} onSeason={onSeason} />}
        {tab === "Lines" && <Lines lines={lines} onDrafts={onDrafts} onAdd={onAdd} onApprove={onApprove} />}
        {tab === "TopUps" && <TopUpsTab topUps={topUps} onTopUp={onTopUp} zone={zone} />}
        {tab === "Streams" && <StreamsTab streams={streams} onAddStream={onAddStream} onEditStream={onEditStream} onRemoveStream={onRemoveStream} />}
        {tab === "News" && <NewsTab {...newsDesk} zone={zone} />}
        {tab === "Corrections" && <CorrectionsTab jobs={jobs} zone={zone} />}
        {tab === "StatsFile" && <StatsFileTab oeFile={jobs.oeFile} onSetFile={jobs.onSetFile} />}
      </TabPanel>
    </AdminFrame>
  );
}

/** The admin section's frame: its page and its title. */
export function AdminFrame({ children }: { children: ReactNode }) {
  return (
    <PageFrame screen="admin" active="admin" account={null}>
      <PageHead title={SCREEN_NAME.admin} />
      <div className="admin">{children}</div>
    </PageFrame>
  );
}
