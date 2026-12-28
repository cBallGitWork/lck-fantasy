import { oneDecimal, score, Table } from "../../parts";
import type { ChampionRow } from "./card";
import { WORDS } from "./words";

/** Champions: each champion, most games first, with W–L and average points, where some champion has them. */
export function Champions({ rows }: { rows: ChampionRow[] }) {
  const byGames = [...rows].sort((a, b) => b.games - a.games);
  const scored = rows.some((r) => r.scored);
  return (
    <div className="full-card__champions">
      <Table
        own="full-card__table full-card__table--strip"
        label={WORDS.champions}
        rows={byGames}
        rowKey={(r) => r.champion}
        columns={[
          { key: "champion", head: WORDS.champion, className: "full-card__name full-card__grow", headClass: "full-card__grow", cell: (r) => r.champion },
          { key: "games", head: WORDS.games, figure: true, headClass: "full-card__col-games", cell: (r) => r.games },
          ...(scored
            ? [
                { key: "record", head: WORDS.record, figure: true, className: "full-card__quiet", headClass: "full-card__col-aside full-card__quiet", cell: ({ scored: his }: ChampionRow) => his && score([his.wins, his.losses]) },
                { key: "average", head: WORDS.average, figure: true, className: "full-card__pts", headClass: "full-card__col-kda", cell: ({ scored: his }: ChampionRow) => his && oneDecimal(his.average) },
              ]
            : []),
        ]}
      />
    </div>
  );
}
