import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { savedOrRefused } from "../../parts";
import { CardSeries } from "../../server/CardSeries";
import { MyWeek } from "../../server/MyWeek";
import type { Refusal } from "../../server/week";
import { slotOf, type PickView } from "./model";
import { PickTeamPage } from "./PickTeamPage";
import { dataOf, refusedLine, sentTeam, teamOf } from "./server";
import { SAVE_FAILED } from "./words";

/**
 * Pick Team on the server (spec/12): the manager's own week at the prices and names the front door lists, and
 * Save team as `saveTeam`. It opens on `view` and hands a chosen one to `onView`. `swapping` opens with that player tapped, if he is in the squad.
 */
export function ServerPickTeam({ view, swapping, onView }: { view: PickView; swapping?: string; onView: (view: PickView) => void }) {
  const saveTeam = useMutation(api.squads.weekStore.saveTeam);
  return (
    <MyWeek page="pickTeam">
      {({ week, market, schedule, stats, now, zone }) => {
        const team = teamOf(week);
        return (
          <PickTeamPage
            data={dataOf(week, market.picks, { schedule, stats }, zone)}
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
            withSeries={(player, draw) => (
              <CardSeries key={player.id} id={player.id} coach={player.role === "coach"}>
                {(rows) => draw(rows?.last3)}
              </CardSeries>
            )}
          />
        );
      }}
    </MyWeek>
  );
}
