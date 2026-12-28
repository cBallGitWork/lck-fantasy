import { Table } from "../display/Table";
import { SectionHead } from "../frame/SectionHead";
import { gamesCount, orNone, perGame, signed } from "../text/figures";
import { HEADS } from "../words";
import type { CardFacts, SeasonLine } from "./types";

/** The Season's lines, on every tab (approved/player-card/, What binds 11): each scoring line's total, per game and points, the points with their sign; a coach's series lines have no per game. Points show only where some line has them: none while a week is stored without them. */
export function SeasonLines({ season }: { season: CardFacts["season"] }) {
  const scored = season.lines.some((l) => l.points !== null);
  return (
    <section className="full-card__lines">
      <SectionHead band="card" className="full-card__title" noteClass="full-card__note" note={gamesCount(season.games)}>
        {HEADS.season}{" "}
      </SectionHead>
      <Table
        own="full-card__table full-card__line-table"
        label={HEADS.season}
        rows={season.lines}
        rowKey={(l) => l.line}
        columns={[
          { key: "line", head: "", className: "full-card__name full-card__grow", headClass: "full-card__grow", cell: (l) => l.line },
          { key: "total", head: HEADS.total, figure: true, headClass: "full-card__col-pts", cell: (l) => l.total },
          { key: "perGame", head: HEADS.perGame, figure: true, className: "full-card__quiet", headClass: "full-card__col-aside full-card__quiet", cell: (l) => !l.series && perGame(l.total, season.games) },
          ...(scored ? [{ key: "points", head: HEADS.pts, figure: true, className: "full-card__pts", headClass: "full-card__col-pts", cell: (l: SeasonLine) => orNone(l.points, signed) }] : []),
        ]}
      />
    </section>
  );
}
