import { perGame, signed, Table } from "../../parts";
import type { PlayerCardData } from "./card";
import { gamesCount, WORDS } from "./words";

/** The Season's lines, on every tab (approved/player-card/, What binds 11): each scoring line's total, per game and points, the points with their sign. */
export function SeasonRail({ season }: { season: PlayerCardData["season"] }) {
  return (
    <section className="player-card__lines">
      <h2 className="player-card__title">
        {WORDS.season} <span className="player-card__note">{gamesCount(season.games)}</span>
      </h2>
      <Table
        own="player-card__table player-card__line-table"
        label={WORDS.season}
        rows={season.lines}
        rowKey={(l) => l.line}
        columns={[
          { key: "line", head: "", className: "player-card__name player-card__grow", headClass: "player-card__grow", cell: (l) => l.line },
          { key: "total", head: WORDS.total, figure: true, headClass: "player-card__col-pts", cell: (l) => l.total },
          { key: "perGame", head: WORDS.perGame, figure: true, className: "player-card__quiet", headClass: "player-card__col-aside player-card__quiet", cell: (l) => perGame(l.total, season.games) },
          { key: "points", head: WORDS.pts, figure: true, className: "player-card__pts", headClass: "player-card__col-pts", cell: (l) => signed(l.points) },
        ]}
      />
    </section>
  );
}
