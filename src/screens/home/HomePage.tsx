import { useNavigate } from "@tanstack/react-router";
import { PATHS } from "../../paths";
import type { FollowingData } from "../following/rules";
import { FOLLOWING } from "../following/fixtures";
import { useCheerPicker, type Picking } from "../following/useCheerPicker";
import type { HomeCheering } from "./Columns";
import { HomeView } from "./HomeView";
import type { HomeData } from "./types";

/** The made-up Home in whichever state its data is in: a series live, or nothing live. `following` feeds the cheer
 *  picker; `initialPicking` opens it. */
export function HomePage({
  data,
  onPickStream,
  following = FOLLOWING,
  initialPicking = null,
}: {
  data: HomeData;
  onPickStream?: (id: string) => void;
  following?: FollowingData;
  initialPicking?: Picking | null;
}) {
  const { data: cheered, open, sheet } = useCheerPicker(following, initialPicking);
  return <HomeWithKeys data={data} onPickStream={onPickStream} cheering={{ sent: cheered.sent, onCheer: open, sheet }} />;
}

/** Home with its keys working. */
export function HomeWithKeys({ data, onPickStream, cheering: { sheet, ...cheering } }: { data: HomeData; onPickStream?: (id: string) => void; cheering: HomeCheering }) {
  const navigate = useNavigate();
  const actions = {
    onPickSquad: () => void navigate({ to: PATHS.createTeam }),
    onPickTeam: () => void navigate({ to: PATHS.pickTeam }),
    onTransfers: () => void navigate({ to: PATHS.transfers }),
    onPickStream,
    ...cheering,
  };
  return (
    <>
      <HomeView data={data} actions={actions} />
      {sheet}
    </>
  );
}
