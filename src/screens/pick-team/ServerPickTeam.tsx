import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { LoadingPage, useZone } from "../../parts";
import { CardSeries } from "../../server/CardSeries";
import { useLogInToSave, type Saves } from "../../server/logInToSave";
import { MyWeek } from "../../server/MyWeek";
import { useNewsList } from "../../server/news";
import type { PickView } from "./model";
import { openedOn, type Asked } from "./opening";
import { PickTeamPage } from "./PickTeam";
import { dataOf, refusedLine, sentTeam, teamOf } from "./server";
import { SAVE_FAILED, WORDS } from "./words";

type SaveTeamArgs = FunctionArgs<typeof api.squads.weekStore.saveTeam>;

/** Pick Team's one save, `saveTeam`, as a log-in waits for it; a refusal's times show in `zone`. */
export const pickTeamSaves = (saveTeam: (args: SaveTeamArgs) => Promise<unknown>, zone: string): Saves<"save"> => ({
  run: (_, args) => saveTeam(args as SaveTeamArgs),
  lineOf: (refusal) => refusedLine(refusal, zone),
  failed: () => SAVE_FAILED,
  done: () => WORDS.saved,
});

/**
 * Pick Team on the server (spec/12): the manager's own week at the prices and names the front door lists, and
 * Save team as `saveTeam`. It opens on `view` and hands a chosen one to `onView`. `asked` opens with a player tapped or made
 * Captain, unsaved, if he is in the squad. A save made as the sign-in runs out opens Log in, and goes through once it is back (spec/12).
 */
export function ServerPickTeam({ view, asked = {}, onView }: { view: PickView; asked?: Asked; onView: (view: PickView) => void }) {
  const { save, kept, logIn } = useLogInToSave("pickTeam", pickTeamSaves(useMutation(api.squads.weekStore.saveTeam), useZone()));
  const news = useNewsList();
  return (
    <>
      <MyWeek page="pickTeam">
        {({ week, market, schedule, stats, now, zone }) => {
          if (news === undefined) return <LoadingPage page="pickTeam" />;
          const team = teamOf(week);
          return (
            <PickTeamPage
              data={dataOf(week, market.picks, { schedule, stats, news }, zone)}
              initial={openedOn(team, view, asked)}
              team={team}
              now={now}
              onSave={(sent) => save("save", { ...REGION_SEASON, gameweek: week.gameweek, ...sentTeam(sent, week) })}
              keptForLogIn={kept}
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
      {logIn}
    </>
  );
}
