import { useNavigate } from "@tanstack/react-router";
import { PATHS } from "../../paths";
import type { FollowingData } from "../following/rules";
import { FOLLOWING } from "../following/fixtures";
import { useCheerPicker, type Picking } from "../following/useCheerPicker";
import { HomeView } from "./HomeView";
import type { HomeData } from "./types";

/**
 * Home in whichever state its data is in: a series live, or nothing live. `following` feeds the
 * cheer picker its Following panel opens (spec/14), Following's made-up Week 3 until the backend
 * feeds it (#89, #90); `initialPicking` opens the picker.
 */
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
  const navigate = useNavigate();
  const cheering = useCheerPicker(following, initialPicking);
  const actions = {
    onPickTeam: () => void navigate({ to: PATHS.pickTeam }),
    onTransfers: () => void navigate({ to: PATHS.transfers }),
    onPickStream,
    sent: cheering.data.sent,
    onCheer: cheering.open,
  };
  return (
    <>
      <HomeView data={data} actions={actions} />
      {cheering.sheet}
    </>
  );
}
