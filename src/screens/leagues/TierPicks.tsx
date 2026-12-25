import { BuffIcon, cx, NONE, Panel, pct, RowPlayer, Table, tierInk, TierTag, type Column, weekName } from "../../parts";
import type { TierPick } from "./types";
import { WORDS } from "./words";

/**
 * Overall's panel of Captains and buffs by tier (spec/08; approved/leagues/1440-overall.png): a row a tier, Challenger down to
 * Iron, each with its most picked Captain and his share as a bar in the tier's colour, and its most played buff and its share,
 * which has no bar; a dash where nobody played one, and in a tier nobody held a dash for both (Craig, 28 Nov 2026). Your tier's row filled. For the week in the Week column, once its deadline
 * has passed: the page hides it before then.
 */
export function TierPicks({ week, picks }: { week: number; picks: TierPick[] }) {
  return (
    <Panel title={WORDS.captainsAndBuffs} sub={weekName(week)} className="leagues__tiers">
      <Table columns={COLUMNS} rows={picks} rowKey={(p) => p.tier} selected={(p) => p.mine} rowClass={(p) => (p.mine ? "leagues__p-mine" : undefined)} label={WORDS.captainsAndBuffs} className="leagues__tiers-table" />
    </Panel>
  );
}

const COLUMNS: Column<TierPick>[] = [
  {
    key: "tier",
    head: WORDS.tier,
    width: "colTier",
    className: "leagues__p-tier",
    headClass: "leagues__p-tier",
    cell: (p) => <TierTag tier={{ tier: p.tier, division: null }} className="leagues__tier" />,
  },
  {
    key: "captain",
    head: WORDS.topCaptain,
    width: "colCaptain",
    className: "leagues__p-captain",
    headClass: "leagues__p-captain",
    cell: (p) => (p.captain ? <RowPlayer team={p.captain.player.team} name={p.captain.player.name} /> : NONE),
  },
  {
    key: "captainShare",
    head: WORDS.share,
    className: "leagues__p-share",
    headClass: "leagues__p-share",
    cell: (p) =>
      p.captain && (
        <span className="leagues__share">
          <span className="leagues__share-figure num">{pct(p.captain.share)}</span>
          <span className={cx("leagues__share-bar", tierInk(p.tier))}>
            <i style={{ width: pct(p.captain.share) }} />
          </span>
        </span>
      ),
  },
  {
    key: "buff",
    head: WORDS.topBuff,
    width: "colCaptain",
    className: "leagues__p-buff",
    headClass: "leagues__p-buff",
    cell: (p) =>
      p.buff ? (
        <span className="leagues__buff">
          <BuffIcon effect={p.buff.effect} className="leagues__buff-icon" />
          {p.buff.name}
        </span>
      ) : (
        NONE
      ),
  },
  { key: "buffShare", head: WORDS.share, figure: true, width: "colFigure", className: "leagues__p-buff-share", headClass: "leagues__p-buff-share", cell: (p) => (p.buff ? pct(p.buff.share) : "") },
];
