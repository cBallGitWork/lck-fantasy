import { GoLink, type SlotSeries } from "../../parts";
import { cardGo } from "../../paths";
import { listed, PlayerTable, type ListFacts, type ListFilters } from "../../rift";
import { pageId } from "../../server/week";
import { listKey, pickOf, type GuestPlayer } from "./pick";
import { WORDS } from "./words";

/** A player as the list shows him. */
export const factsOf = (player: GuestPlayer): ListFacts => ({ ...player, key: listKey(player) });

/** The list's title, so an empty slot can lead to it. */
export const PLAYERS_ID = "pick-team-signed-out-players";

/**
 * The list to pick from (approved/front-door/, What binds 10, 11 and 17): the shared table, Transfers' own. A row opens his
 * card; no row is greyed: a refused `+` says why under him.
 */
export function PlayerList({
  week,
  players,
  series,
  teams,
  filters,
  refused,
  onFilters,
  onPick,
}: {
  /** `Week 4`: the head of the week's opponents. */
  week: string;
  players: GuestPlayer[];
  series: Record<string, readonly SlotSeries[]>;
  teams: string[];
  filters: ListFilters;
  /** Why a `+` was refused, on the row it was pressed on. */
  refused: { key: string; text: string } | null;
  onFilters: (filters: ListFilters) => void;
  onPick: (player: GuestPlayer) => void;
}) {
  return (
    <PlayerTable
      id={PLAYERS_ID}
      title={WORDS.players}
      week={week}
      rows={listed(players, filters, factsOf)}
      factsOf={factsOf}
      series={series}
      teams={teams}
      filters={filters}
      onFilters={onFilters}
      addWord={WORDS.pick}
      onAdd={onPick}
      opener={(p, className, inside) => (
        <GoLink go={cardGo(pageId(pickOf(p)), p.role === "coach")} className={className}>
          {inside}
        </GoLink>
      )}
      warnings={(p) => ({ tried: refused?.key === listKey(p) ? refused.text : undefined })}
    />
  );
}
