import { useId } from "react";
import { Backdrop, countdownFiguresIn, cx, Empty, PageFrame, score, TabPanel, Tabs, useDeadline, ViewToggle } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { Fixtures } from "./FixturesTab";
import { startHub, weeksOf, type HubAction, type HubState, type WeekTab } from "./hubState";
import { News } from "./News";
import { Results } from "./ResultsTab";
import { Standings } from "./StandingsTab";
import { Teams } from "./TeamsTab";
import type { HubStage, HubTab, LckHubData } from "./types";
import { HUB_TABS, starts, TAB_NAMES, WORDS } from "./words";
import "./lck-hub.css";

/** A stage with nothing to show on a tab: when it starts, as the Play-In before it does, else `title`. */
const Nothing = ({ stage, title }: { stage: HubStage; title: string }) => <Empty title={stage.starts ? starts(stage.starts) : title} />;

const recordsOf = (data: LckHubData, stage: number): Partial<Record<string, string>> =>
  Object.fromEntries((data.stages[stage]?.groups ?? []).flatMap((g) => g.rows.map((r) => [r.team, score([r.won, r.lost])])));

/** The chosen tab's view, in the chosen stage. */
function TabView({ data, state, act }: { data: LckHubData; state: HubState; act: (a: HubAction) => void }) {
  if (state.tab === "Teams") return <Teams teams={data.teams} chosen={state.team} onChoose={(team) => act({ type: "team", team })} />;
  const stage = data.stages[state.stage];
  if (!stage) throw new Error(`The LCK hub has no stage ${state.stage}`);
  if (state.tab === "Standings") return stage.groups.length ? <Standings groups={stage.groups} /> : <Nothing stage={stage} title={WORDS.noResults} />;
  const tab: WeekTab = state.tab;
  const weeks = weeksOf(data, state, tab);
  const at = tab === "Fixtures" ? state.fixturesWeek : state.resultsWeek;
  const week = weeks[at];
  if (!week) return <Nothing stage={stage} title={tab === "Fixtures" ? WORDS.noFixtures : WORDS.noResults} />;
  const step = (s: -1 | 1) => (weeks[at + s] ? () => act({ type: "week", tab, step: s }) : undefined);
  return tab === "Fixtures" ? (
    <Fixtures week={week} records={recordsOf(data, state.stage)} onPrev={step(-1)} onNext={step(1)} {...(data.yours?.stage === state.stage && data.yours.week === week.label && { starters: data.yours.starters })} />
  ) : (
    <Results week={week} onPrev={step(-1)} onNext={step(1)} />
  );
}

/** A countdown under a day is two figures; with its days it is three, and steps down a size on a phone to stay on its line. */
const HOURS_AND_MINUTES = 2;

/** The head's figure (What binds 1 and 13): `Deadline`, its day and time, and the countdown, on the region's backdrop. */
function Countdown({ deadline, next, now }: { deadline: NonNullable<LckHubData["deadline"]>; next: LckHubData["nextDeadline"]; now?: () => number }) {
  const { local, countdown } = useDeadline(deadline, next, now);
  const figures = countdownFiguresIn(countdown);
  return (
    <div className="lck-hub__scene">
      <Backdrop />
      <div className="lck-hub__deadline">
        <span className="lck-hub__due">
          <span className="lck-hub__due-label">{WORDS.deadline}</span> <span className="lck-hub__due-time">{local}</span>
        </span>{" "}
        {countdown && (
          <b className={cx("lck-hub__count num", figures.length > HOURS_AND_MINUTES && "lck-hub__count--days")}>
            <span className="unseen">{countdown}</span>
            {figures.map(({ n, unit }) => (
              <span key={unit} aria-hidden="true">
                {n}
                <small>{unit}</small>
              </span>
            ))}
          </b>
        )}
      </div>
    </div>
  );
}

/**
 * Schedule, the LCK hub (docs/design/approved/lck-hub/): the page's name with the competition beside it and the
 * deadline at the right; under a heavy rule, the four tabs with the stage strip at their row's end (not on Teams) over
 * the chosen tab, and Sheep Esports' news in a column beside them, after them on a phone.
 */
export function LckHubPage({
  data,
  account,
  tab,
  state = startHub(data, tab),
  onAct: act = () => {},
  now,
}: {
  data: LckHubData;
  account: string | null;
  tab?: HubTab;
  /** The view, as its address holds it; else `tab`'s first. */
  state?: HubState;
  /** A move on the page, for the address to hold (focus comes back to a card's link on Back, plate.md:191). */
  onAct?: (action: HubAction) => void;
  /** The clock the deadline counts down by; none, it stands as the data gives it. */
  now?: () => number;
}) {
  const stageNames = data.stages.map((s) => s.name);
  const tabsId = useId();
  return (
    <PageFrame screen="lck-hub" active="hub" account={account}>
      <div className="lck-hub">
        <header className="lck-hub__head">
          <div className="lck-hub__name">
            <h1 className="lck-hub__page">{SCREEN_NAME.hub}</h1>
            <span className="lck-hub__competition">{data.title}</span>
          </div>
          {data.deadline && <Countdown deadline={data.deadline} next={data.nextDeadline} now={now} />}
        </header>
        <div className="lck-hub__work">
          <div className="lck-hub__main">
            <div className="lck-hub__bar">
              <div className="lck-hub__tabs">
                <Tabs id={tabsId} tabs={HUB_TABS} nameOf={(t) => TAB_NAMES[t]} chosen={state.tab} onChoose={(t) => act({ type: "tab", tab: t })} label={WORDS.hub} display />
              </div>
              {state.tab !== "Teams" && (
                <div className="lck-hub__stages">
                  <ViewToggle
                    options={stageNames}
                    chosen={stageNames[state.stage] ?? ""}
                    onChoose={(name) => act({ type: "stage", stage: stageNames.indexOf(name) })}
                    label={WORDS.stage}
                    filled
                  />
                </div>
              )}
            </div>
            <TabPanel id={tabsId}>
              <TabView data={data} state={state} act={act} />
            </TabPanel>
          </div>
          {data.news && <News news={data.news} />}
        </div>
      </div>
    </PageFrame>
  );
}
