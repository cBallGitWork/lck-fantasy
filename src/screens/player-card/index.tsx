import { useDevState } from "../../parts";
import { CARD_FROM_POINTS, CARD_WITH_NEWS } from "./fixtures";
import { PlayerCardPage } from "./PlayerCardPage";

/** The route: until the backend feeds it, the pictures' Faker, opened from Pick Team on History. `?state=week`, `fixtures` or `champs` opens those pictures, in dev. */
export function PlayerCardScreen() {
  const dev = useDevState<Parameters<typeof PlayerCardPage>[0]>({
    week: { card: CARD_FROM_POINTS, initialTab: "This week", openedFrom: "points" },
    fixtures: { card: CARD_WITH_NEWS, initialTab: "Fixtures" },
    champs: { initialTab: "Champions" },
  });
  return <PlayerCardPage {...dev} />;
}
