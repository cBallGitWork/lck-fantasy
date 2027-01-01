import { REGION } from "../../shared/region";
import { BREAK_WORDS, count, DeadlineHead, LEAGUE_NAME, ArrowLink, NONE, ordinal, PageFrame, SectionHead, splitOver, TierCrest, tierName, Time, type Standing } from "../parts";
import { PATHS, SCREEN_NAME, type Go } from "../paths";
import { SquadSide } from "./SquadSide";
import "./BreakPage.css";
import { EmptySquad } from "./EmptySquad";

/** The next split, once its dates are out, each time in the manager's zone (`7 Jul 8:45am`). */
export interface NextSplit {
  /** `Split 2`. */
  split: string;
  opens: string;
  /** Until its transfers open: `9d 4h 0m`. */
  countdown: string;
  firstDeadline: string;
}

export interface BreakPageData {
  account: string;
  /** The split that ended: `Split 1`. */
  over: string;
  next: NextSplit | null;
  overall: Standing;
  /** Overall's table. */
  overallGo: Go;
  /** The season's points; null with none yet. */
  points: number | null;
}

const PAGES = { pickTeam: { screen: "pick-team", active: "pickTeam" }, transfers: { screen: "transfers", active: "transfers" } } as const;

/**
 * Pick Team and Transfers between the splits (docs/design/approved/between-splits/): `Split 1 is over`, when transfers
 * open and the countdown to it; the empty squad, nothing in it to tap; at the right the season so far, then the next
 * split's first deadline. Until the next split's dates are out, `Split 1 is over` stands on the backdrop alone.
 */
export function BreakPage({ page, data }: { page: keyof typeof PAGES; data: BreakPageData }) {
  const { over, next, overall } = data;
  const ranked = overall.tier.tier !== "unranked" && overall.rank !== null;
  return (
    <PageFrame {...PAGES[page]} account={data.account}>
      <DeadlineHead
        wide
        title={SCREEN_NAME[page]}
        {...(next ? { week: splitOver(over), label: BREAK_WORDS.transfersOpen, local: next.opens } : { label: splitOver(over) })}
        countdown={next?.countdown ?? ""}
      />
      <div className="page-frame__body break-page__work">
        <EmptySquad className="break-page__squad" />
        <SquadSide as="aside" className="break-page__side">
          <SectionHead band>{REGION.season}</SectionHead>
          <div className="break-page__overall">
            <TierCrest tier={overall.tier.tier} large />
            <p>
              <ArrowLink go={data.overallGo}>{LEAGUE_NAME.overall}</ArrowLink> <b className="break-page__tier">{tierName(overall.tier)}</b>
            </p>
            <b className="break-page__figure num">{ranked ? ordinal(overall.rank!) : NONE}</b>
          </div>
          <div className="break-page__row">
            <ArrowLink go={{ to: PATHS.points }}>{BREAK_WORDS.points}</ArrowLink> <b className="break-page__figure num">{data.points === null ? NONE : count(data.points)}</b>
          </div>
          {next && (
            <>
              <SectionHead band>{next.split}</SectionHead>
              <div className="break-page__row">
                <span>{BREAK_WORDS.firstDeadline}</span>{" "}
                <b>
                  <Time local={next.firstDeadline} sans />
                </b>
              </div>
            </>
          )}
        </SquadSide>
      </div>
    </PageFrame>
  );
}
