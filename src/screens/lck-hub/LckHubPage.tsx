import { useId, useState } from "react";
import type { TeamCode } from "../../fixtures/week3";
import { Columns, Deadline, Empty, PageFrame, PageHead, score, TabPanel, Tabs, ViewToggle } from "../../parts";
import { Fixtures } from "./FixturesTab";
import { nextHub, startHub, weeksOf, type HubAction, type HubState, type WeekTab } from "./rules";
import { News } from "./News";
import { Results } from "./ResultsTab";
import { Standings } from "./StandingsTab";
import { Teams } from "./TeamsTab";
import type { HubStage, HubTab, LckHubData } from "./types";
import { HUB_TABS, starts, WORDS } from "./words";
import "./lck-hub.css";

/** A stage with nothing to show yet, the Play-In before it starts, says when it starts. */
const NotStarted = ({ stage }: { stage: HubStage }) => <Empty title={starts(stage.starts)} />;

const recordsOf = (data: LckHubData, stage: number): Partial<Record<TeamCode, string>> =>
  Object.fromEntries((data.stages[stage]?.groups ?? []).flatMap((g) => g.rows.map((r) => [r.team, score([r.won, r.lost])])));

/** The chosen tab's view, in the chosen stage. */
function TabView({ data, state, act }: { data: LckHubData; state: HubState; act: (a: HubAction) => void }) {
  if (state.tab === "Teams") return <Teams teams={data.teams} chosen={state.team} onChoose={(team) => act({ type: "team", team })} />;
  const stage = data.stages[state.stage];
  if (!stage) throw new Error(`The LCK hub has no stage ${state.stage}`);
  if (state.tab === "Standings") return stage.groups.length ? <Standings groups={stage.groups} /> : <NotStarted stage={stage} />;
  const tab: WeekTab = state.tab;
  const weeks = weeksOf(data, state, tab);
  const at = tab === "Fixtures" ? state.fixturesWeek : state.resultsWeek;
  const week = weeks[at];
  if (!week) return <NotStarted stage={stage} />;
  const step = (s: -1 | 1) => (weeks[at + s] ? () => act({ type: "week", tab, step: s }) : undefined);
  return tab === "Fixtures" ? (
    <Fixtures week={week} bestOf={data.bestOf} records={recordsOf(data, state.stage)} onPrev={step(-1)} onNext={step(1)} />
  ) : (
    <Results week={week} bestOf={data.bestOf} onPrev={step(-1)} onNext={step(1)} />
  );
}

/**
 * The LCK hub (docs/design/approved/lck-hub/): the competition and the deadline; Fixtures,
 * Results, Standings and Teams, with the stage under them save on Teams; Sheep Esports' news beside.
 */
export function LckHubPage({
  data,
  account,
  tab,
  start,
  onState,
}: {
  data: LckHubData;
  account: string | null;
  tab?: HubTab;
  /** The view it opens on, as its address kept it; else `tab`'s first. */
  start?: HubState;
  /** Told each move, so the address keeps the view (focus comes back to a card's link on Back, plate.md:191). */
  onState?: (state: HubState) => void;
}) {
  const [state, setState] = useState(() => start ?? startHub(data, tab));
  const act = (action: HubAction) => {
    const next = nextHub(data, state, action);
    setState(next);
    onState?.(next);
  };
  const stageNames = data.stages.map((s) => s.name);
  const tabsId = useId();
  return (
    <PageFrame screen="lck-hub" active="hub" account={account}>
      <div className="lck-hub__head">
        <PageHead title={data.title} hangul={data.hangul} />
        <Deadline {...data.deadline} />
      </div>
      <Tabs id={tabsId} tabs={HUB_TABS} chosen={state.tab} onChoose={(t) => act({ type: "tab", tab: t })} label={WORDS.hub} />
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
        <aside>
          <News news={data.news} />
        </aside>
      </Columns>
    </PageFrame>
  );
}
