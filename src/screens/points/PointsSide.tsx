import { DOT, type FactKind, FactMark, Hint, HINTS, LinkGo, Panel, pct, pointsOf, RankMove, RowPlayer, Table, TierCrest, tierName } from "../../parts";
import { PATHS } from "../../paths";
import type { PointsData, WeekPick } from "./types";
import { approx, PICK_WORDS, WORDS } from "./words";

/** Your week's line and the shared mark it carries. */
const WEEK_FACT: Record<WeekPick["label"], FactKind> = { Star: "star", Flop: "flop", Killer: "killer" };

/** Your week, below the series (approved/points/, What binds 9): Stars, the Flop and Killers, the word and mark on each group's first row only and no rule inside a group, then the player as `T1 Faker`, his points and his effective ownership; no dot. */
export function YourWeek({ picks }: { picks: WeekPick[] }) {
  return (
    <Panel title={WORDS.yourWeek} band className="points__side">
      <Table
        own="panel__rows points__picks"
        rows={picks.map((pick, i) => ({ pick, first: picks[i - 1]?.label !== pick.label }))}
        rowKey={({ pick }) => `${pick.label}-${pick.name}`}
        rowClass={(r) => (r.first ? undefined : "points__pick--more")}
        columns={[
          {
            key: "fact",
            className: "quiet",
            cell: ({ pick, first }) =>
              first && (
                <span className="points__fact">
                  <FactMark kind={WEEK_FACT[pick.label]} />
                  {pick.label === "Killer" ? <Hint line={HINTS.killer}>{PICK_WORDS[pick.label]}</Hint> : PICK_WORDS[pick.label]}
                </span>
              ),
          },
          { key: "player", cell: ({ pick }) => <RowPlayer team={pick.team} name={pick.name} /> },
          { key: "points", head: WORDS.pts, headClass: "num", figure: true, cell: ({ pick }) => <b>{pointsOf(pick.points)}</b> },
          { key: "owned", head: WORDS.owned, headClass: "num", figure: true, className: "points__owned quiet", cell: ({ pick }) => pct(pick.ownedPct) },
        ]}
      />
    </Panel>
  );
}

/** The side column's first panel (What binds 7): each league's rank and its move; under Overall, both tier gaps, the number alone bold; All leagues › alone at the foot. */
export function Leagues({ leagues, tierGaps }: Pick<PointsData, "leagues" | "tierGaps">) {
  const gaps = [
    tierGaps.promote && { ...tierGaps.promote, words: WORDS.ptsTo },
    tierGaps.demote && { ...tierGaps.demote, words: WORDS.ptsClearOf },
  ].filter((gap) => gap !== null);
  return (
    <Panel title={WORDS.leagues} band className="points__side">
      <Table
        own="panel__rows points__ranks"
        rows={leagues}
        rowKey={(l) => l.name}
        rowBelow={(l) =>
          l.tier && gaps.length > 0
            ? {
                className: "points__gaps",
                cell: gaps.map((gap) => (
                  <span key={gap.words} className="points__gap quiet">
                    <b className="points__fig num">{approx(gap.points)}</b> {gap.words} <Hint line={HINTS.tier}>{tierName(gap.tier)}</Hint>
                  </span>
                )),
              }
            : undefined
        }
        columns={[
          {
            key: "name",
            cell: (l) => (
              <>
                {l.tier && <TierCrest tier={l.tier.tier} className="points__crest" />}
                {l.name}
                {l.tier && (
                  <>
                    {DOT}
                    <Hint line={HINTS.tier}>{tierName(l.tier)}</Hint>
                  </>
                )}
              </>
            ),
          },
          { key: "rank", figure: true, cell: (l) => <b>{l.rank}</b> },
          { key: "move", figure: true, className: "points__move", cell: (l) => <RankMove move={l.move} /> },
        ]}
      />
      <div className="points__leagues-foot">
        <LinkGo go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</LinkGo>
      </div>
    </Panel>
  );
}
