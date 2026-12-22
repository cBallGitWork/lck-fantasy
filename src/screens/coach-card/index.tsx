import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { EVERYONE } from "../../fixtures/players";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { Empty, LinkGo, Modal, PageFrame, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME, transfersSelling } from "../../paths";
import { CoachCard } from "./CoachCard";
import "./coach-card.css";
import { FROM_PICK_TEAM, FROM_POINTS } from "./fixtures";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";
import { cardTitle, WORDS } from "./words";

/** The tab each opening starts on, as the picture draws it: History from Pick Team, This week from Points. */
export const FIRST_TAB: Record<CoachFrom, CoachTab> = { pickTeam: "History", points: "This week" };

/** Where Sell goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card as a page: the card over the page that opened it, its tabs working on the data. */
export function CoachCardPage({
  data,
  from,
  initialTab = from ? FIRST_TAB[from] : "History",
  onClose,
  onTransferOut,
}: {
  data: CoachCardData;
  /** The page that opened it, where its keys differ; none for any other page. */
  from?: CoachFrom;
  initialTab?: CoachTab;
  onClose: () => void;
  onTransferOut?: () => void;
}) {
  const [tab, setTab] = useState<CoachTab>(initialTab);
  return (
    <PageFrame screen="coach-card" active={from} account={SIGNED_IN}>
      <Modal kind="card" title={cardTitle(data.head.name)} onClose={onClose}>
        <CoachCard data={data} from={from} tab={tab} onTab={setTab} onTransferOut={onTransferOut} />
      </Modal>
    </PageFrame>
  );
}

/** Every made-up coach's id a page links to: `kkoma`. */
const COACH_IDS: ReadonlySet<string> = new Set(EVERYONE.filter((p) => p.role === "coach").map((p) => playerId(p.name)));

/** The coach card route, on Week 3's made-up data until the backend feeds it: kkOma's for any made-up coach; an id naming nobody says so, never another coach's card (spec/12). `?from=pickTeam` or `?from=points` opens it as those pages do; ✕ goes back to the opener. In dev, `?state=roster` on Roster. */
export function CoachCardScreen() {
  const { coachId = "" } = useParams({ strict: false });
  const from = cardFrom(useSearch({ strict: false }));
  const back = useBackToOpener();
  const navigate = useNavigate();
  const initialTab = useDevState<CoachTab>({ roster: "Roster" });
  if (!COACH_IDS.has(coachId))
    return (
      <PageFrame screen="coach-card" account={SIGNED_IN}>
        <Empty wholePage title={WORDS.noSuchCoach}>
          <LinkGo go={{ to: PATHS.stats }}>{SCREEN_NAME.stats}</LinkGo>
        </Empty>
      </PageFrame>
    );
  return (
    <CoachCardPage
      data={from === "points" ? FROM_POINTS : FROM_PICK_TEAM}
      from={from}
      initialTab={initialTab}
      onClose={back}
      onTransferOut={() => void navigate({ href: TRANSFER_OUT })}
    />
  );
}
