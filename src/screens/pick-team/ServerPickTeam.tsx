import { useMutation, useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, Empty, LoadingPage, PageFrame, PageHead, savedOrRefused, useFocusOnceLoaded } from "../../parts";
import { slotOf, type PickView } from "./model";
import { PickTeamPage } from "./PickTeam";
import { dataOf, refusedLine, sentTeam, teamOf, type Refusal } from "./server";
import { SAVE_FAILED, SEASON_OVER, WORDS } from "./words";

/**
 * Pick Team on the server (spec/12): the manager's own week from `myWeek`, at the prices and names the front
 * door lists, and Save team as `saveTeam`. Its clock is the real one, or the sim's on the sim. A team saved
 * on another page shows here straight away. `swapping` opens with that player tapped, if he is in the squad.
 */
export function ServerPickTeam({ view, swapping, onView }: { view: PickView; swapping?: string; onView: (view: PickView) => void }) {
  const week = useQuery(api.squads.weekStore.myWeek, REGION_SEASON);
  const market = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  const saveTeam = useMutation(api.squads.weekStore.saveTeam);
  const simNow = week?.simNow ?? null;
  const now = useMemo(() => (simNow === null ? Date.now : () => simNow), [simNow]);
  if (week === undefined || market === undefined) return <LoadingPage page="pickTeam" />;
  if (week === null) return <SeasonOver />;

  const zone = browserZone();
  const team = teamOf(week);
  return (
    <PickTeamPage
      data={dataOf(week, market?.picks ?? [], zone)}
      initial={{ saved: team, draft: team, view, ...(swapping && slotOf(team, swapping) && { selected: swapping }) }}
      team={team}
      now={now}
      onSave={(sent) =>
        savedOrRefused<Refusal>(
          () => saveTeam({ ...REGION_SEASON, gameweek: week.gameweek, ...sentTeam(sent, week) }),
          (refusal) => refusedLine(refusal, zone),
          SAVE_FAILED,
        )
      }
      onView={onView}
    />
  );
}

/** Every deadline has passed: a team, and nothing left to pick for. */
function SeasonOver() {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="pick-team" active="pickTeam" account={null}>
      <PageHead title={WORDS.title} hangul={WORDS.hangul} />
      <Empty {...SEASON_OVER} />
    </PageFrame>
  );
}
