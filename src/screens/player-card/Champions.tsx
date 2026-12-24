import { oneDecimal, score, Table } from "../../parts";
import type { ChampionRow } from "./card";
import { WORDS } from "./words";

/** Champions: each champion, most games first, with W–L and average points. */
export function Champions({ rows }: { rows: ChampionRow[] }) {
  const byGames = [...rows].sort((a, b) => b.games - a.games);
  return (
    <div className="player-card__champions">
      <Table
        own="player-card__table"
        label={WORDS.champions}
        rows={byGames}
        rowKey={(r) => r.champion}
        columns={[
          { key: "champion", head: WORDS.champion, className: "player-card__name player-card__grow", headClass: "player-card__grow", cell: (r) => r.champion },
          { key: "games", head: WORDS.games, figure: true, headClass: "player-card__col-games", cell: (r) => r.games },
          { key: "record", head: WORDS.record, figure: true, className: "player-card__quiet", headClass: "player-card__col-aside player-card__quiet", cell: (r) => score([r.wins, r.losses]) },
          { key: "average", head: WORDS.average, figure: true, className: "player-card__pts", headClass: "player-card__col-kda", cell: (r) => oneDecimal(r.average) },
        ]}
      />
    </div>
  );
}
