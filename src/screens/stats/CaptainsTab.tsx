import { BuffIcon, cx, Empty, NONE, pct, RowPlayer, Table, tierInk, TierTag, type Column, weekName } from "../../parts";
import type { TierPick } from "../leagues/types";
import { WORDS } from "./words";
import "./captains.css";

export interface Captains {
  week: number;
  picks: readonly TierPick[];
}

/**
 * Stats' Captains tab (spec/08): a row a tier, Challenger down to Iron, each with its most picked Captain and his share as a
 * bar in the tier's colour, then its most played buff and its share. A dash where nobody played one, and for both in a tier
 * nobody held. Your tier's row is marked.
 */
export function CaptainsTab({ captains }: { captains: Captains | undefined }) {
  if (!captains || captains.picks.length === 0) return <Empty title={WORDS.noCaptains} />;
  return (
    <section className="stats__captains">
      <h2 className="stats__captains-week">{weekName(captains.week)}</h2>
      <Table columns={COLUMNS} rows={[...captains.picks]} rowKey={(p) => p.tier} selected={(p) => p.mine} rowClass={(p) => (p.mine ? "stats__cap-mine" : undefined)} label={WORDS.captainsAndBuffs} className="stats__captains-table" />
    </section>
  );
}

const cls = (name: string) => ({ className: name, headClass: name });

const COLUMNS: Column<TierPick>[] = [
  { key: "tier", head: WORDS.tier, ...cls("stats__cap-tier"), cell: (p) => <TierTag tier={{ tier: p.tier, division: null }} className="stats__tier" /> },
  { key: "captain", head: WORDS.topCaptain, ...cls("stats__cap-captain"), cell: (p) => (p.captain ? <RowPlayer team={p.captain.player.team} name={p.captain.player.name} /> : NONE) },
  {
    key: "captainShare",
    head: <span className="unseen">{WORDS.share}</span>,
    ...cls("stats__cap-share"),
    cell: (p) =>
      p.captain && (
        <span className="stats__share">
          <span className="stats__share-figure num">{pct(p.captain.share)}</span>
          <span className={cx("stats__share-bar", tierInk(p.tier))}>
            <i style={{ width: pct(p.captain.share) }} />
          </span>
        </span>
      ),
  },
  {
    key: "buff",
    head: WORDS.topBuff,
    ...cls("stats__cap-buff"),
    cell: (p) =>
      p.buff ? (
        <span className="stats__buff">
          <BuffIcon effect={p.buff.effect} className="stats__buff-icon" />
          {p.buff.name}
          <b className="num">{pct(p.buff.share)}</b>
        </span>
      ) : (
        NONE
      ),
  },
];
