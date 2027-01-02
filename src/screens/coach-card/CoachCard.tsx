import type { ReactNode } from "react";
import { playerId } from "../../fixtures/week3";
import { CardFixtures, CardHistory, Empty, FullCard, OutlinedKey } from "../../parts";
import { compareGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import { CoachRoster } from "./CoachRoster";
import { CoachThisWeek } from "./CoachThisWeek";
import type { CoachCardData, CoachTab } from "./types";
import { EMPTY_TAB, TAB_NAMES, TABS, WORDS } from "./words";
import "./coach-card.css";

/**
 * The full coach card (docs/design/approved/coach-card/): the player card with the coach's lines, and a Roster in place
 * of Champions. From Points it only compares; from any other page it has its transfer key (`transfer`). A coach is never Captain.
 */
export function CoachCard({
  data,
  id = playerId(data.name),
  transfer,
  initialTab,
}: {
  data: CoachCardData;
  /** The coach the address names: his team's code on the server, `t1`. */
  id?: string;
  /** Sell for your coach, Buy for another. */
  transfer?: { mine: boolean; onTransfer: () => void };
  initialTab: CoachTab;
}) {
  return (
    <FullCard
      card={data}
      role={ROLE_NAME.coach}
      keys={
        transfer && (
          <OutlinedKey quiet onClick={transfer.onTransfer}>
            {transfer.mine ? WORDS.transferOut : WORDS.transferIn}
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
      // Every series to come, the strip's next three too, as the player card's.
      return data.fixtures && <CardFixtures fixtures={data.fixtures} />;
    case "History":
      return data.history && <CardHistory history={data.history} />;
    case "Roster":
      return data.roster && <CoachRoster team={data.team} rows={data.roster} />;
  }
}
