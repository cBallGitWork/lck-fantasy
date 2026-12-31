import type { ReactNode } from "react";
import { GoLink, type SlotSeries } from "../../parts";
import { cardGo } from "../../paths";
import { listed, PlayerTable, type ListFacts, type ListFilters, type WeeksAhead } from "../../rift";
import { pageId } from "../../server/week";
import { listKey, pickOf, type GuestPlayer } from "./pick";
import { WORDS } from "./words";

/** A player as the list shows him. */
export const factsOf = (player: GuestPlayer): ListFacts => ({ ...player, key: listKey(player) });

/**
 * The list to pick from (approved/front-door/, What binds 10, 11 and 17): the shared table, Transfers' own. A row opens his
 * card, named as opened from here so its Buy comes back (#1203). The picked stay in their place, greyed, with `×`, as
 * Transfers' (Craig, 31 Dec 2026); a refused `+` says why under him.
 */
export function PlayerList({
  week,
  ahead,
  tool,
  players,
  series,
  teams,
  filters,
  refused,
  shown = null,
  onFilters,
  isPicked,
  onPick,
  onRemove,
}: {
  /** `Week 4`: the head of the week's opponents. */
  week: string;
  ahead?: WeeksAhead;
  tool?: ReactNode;
  players: GuestPlayer[];
  series: Record<string, readonly SlotSeries[]>;
  teams: string[];
  filters: ListFilters;
  /** Why a `+` was refused, on the row it was pressed on. */
  refused: { key: string; text: string } | null;
  /** The player a card's Buy came back for, by his list key: his row is framed. */
  shown?: string | null;
  onFilters: (filters: ListFilters) => void;
  /** In the squad already. */
  isPicked: (player: GuestPlayer) => boolean;
  onPick: (player: GuestPlayer) => void;
  onRemove: (player: GuestPlayer) => void;
}) {
  return (
    <PlayerTable
      id="pick-team-signed-out-players"
      title={WORDS.players}
      week={week}
      ahead={ahead}
      tool={tool}
      rows={listed(players, filters, factsOf)}
      factsOf={factsOf}
      series={series}
      teams={teams}
      filters={filters}
      onFilters={onFilters}
      addWord={WORDS.pick}
      onAdd={onPick}
      yours={{ has: isPicked, word: WORDS.remove, onRemove }}
      opener={(p, className, inside) => (
        <GoLink go={cardGo(pageId(pickOf(p)), p.role === "coach", "createTeam")} className={className}>
          {inside}
        </GoLink>
      )}
      warnings={(p) => ({ tried: refused?.key === listKey(p) ? refused.text : undefined })}
      shown={shown}
    />
  );
}
