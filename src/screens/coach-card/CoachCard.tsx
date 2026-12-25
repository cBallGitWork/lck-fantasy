import type { ReactNode } from "react";
import { playerId } from "../../fixtures/week3";
import { CardFixtures, CardHistory, Empty, FullCard, OutlinedKey } from "../../parts";
import { compareGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import { CoachRoster } from "./CoachRoster";
import { CoachThisWeek } from "./CoachThisWeek";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";
import { EMPTY_TAB, TAB_NAMES, TABS, WORDS } from "./words";
import "./coach-card.css";

/**
 * The full coach card (docs/design/approved/coach-card/): the player card with the coach's lines, and a Roster in place
 * of Champions. From Pick Team it can sell him; from any other page, only Compare. A coach is never Captain.
 */
export function CoachCard({
  data,
  id = playerId(data.name),
  from,
  initialTab,
  onTransferOut,
}: {
  data: CoachCardData;
  /** The coach the address names: his team's code on the server, `t1`. */
  id?: string;
  from?: CoachFrom;
  initialTab: CoachTab;
  onTransferOut?: () => void;
}) {
  return (
    <FullCard
      card={data}
      role={ROLE_NAME.coach}
      keys={
        from === "pickTeam" && (
          <OutlinedKey quiet onClick={onTransferOut}>
            {WORDS.transferOut}
          </OutlinedKey>
        )
      }
      compare={compareGo(id)}
      label={WORDS.card}
      tabs={TABS}
      nameOf={(tab) => TAB_NAMES[tab]}
      initialTab={initialTab}
      body={(tab) => tabBody(data, tab) ?? <Empty title={EMPTY_TAB[tab]} />}
    />
  );
}

/** The chosen tab's content; none when this opening has no data for it. */
function tabBody(data: CoachCardData, tab: CoachTab): ReactNode {
  switch (tab) {
    case "This week":
      return data.week && <CoachThisWeek week={data.week} />;
    case "Fixtures":
      return data.fixtures && <CardFixtures team={data.team} fixtures={data.fixtures} next={data.next} />;
    case "History":
      return data.history && <CardHistory history={data.history} />;
    case "Roster":
      return data.roster && <CoachRoster team={data.team} rows={data.roster} />;
  }
}
