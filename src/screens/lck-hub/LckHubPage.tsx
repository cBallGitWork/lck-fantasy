import { useId } from "react";
import { Columns, Deadline, Empty, PageFrame, PageHead, score, TabPanel, Tabs, useDeadline, ViewToggle } from "../../parts";
import { Fixtures } from "./FixturesTab";
import { startHub, weeksOf, type HubAction, type HubState, type WeekTab } from "./rules";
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
    <Fixtures week={week} records={recordsOf(data, state.stage)} onPrev={step(-1)} onNext={step(1)} />
  ) : (
    <Results week={week} onPrev={step(-1)} onNext={step(1)} />
  );
}

/** The deadline, counting down. */
function Countdown({ deadline, next, now }: { deadline: NonNullable<LckHubData["deadline"]>; next: LckHubData["nextDeadline"]; now?: () => number }) {
  const { local, countdown } = useDeadline(deadline, next, now);
  return <Deadline local={local} countdown={countdown} />;
}

/**
 * The LCK hub (docs/design/approved/lck-hub/): the competition and the deadline; Fixtures,
 * Results, Standings and Teams, with the stage under them save on Teams; Sheep Esports' news beside.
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
      <div className="lck-hub__head">
        <PageHead title={data.title} hangul={data.hangul} />
        {data.deadline && <Countdown deadline={data.deadline} next={data.nextDeadline} now={now} />}
      </div>
      <Tabs id={tabsId} tabs={HUB_TABS} nameOf={(t) => TAB_NAMES[t]} chosen={state.tab} onChoose={(t) => act({ type: "tab", tab: t })} label={WORDS.hub} />
      {state.tab !== "Teams" && (
        <div className="lck-hub__stages">
          <ViewToggle
            options={stageNames}
            chosen={stageNames[state.stage] ?? ""}
            onChoose={(name) => act({ type: "stage", stage: stageNames.indexOf(name) })}
            label={WORDS.stage}
          />
        </div>
      )}
      <Columns>
        <TabPanel id={tabsId}>
          <TabView data={data} state={state} act={act} />
        </TabPanel>
        <aside>{data.news && <News news={data.news} />}</aside>
      </Columns>
    </PageFrame>
  );
}
