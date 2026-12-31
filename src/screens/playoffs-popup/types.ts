// What the playoffs pop-up shows (docs/design/approved/playoffs-popup/).

/** A limit now and in the stage before; null is no limit. Won, for the budget. */
export interface Limit {
  now: number | null;
  was: number | null;
}

export interface PopupData {
  /** The stage's name, the pop-up's title. */
  stage: string;
  /** Who is in it, best seed first; null where that isn't known. */
  teams: readonly string[] | null;
  /** Whose shirts stand beside the most from one team; null for none. */
  shirt: string | null;
  budget: Limit;
  teamCap: Limit;
  /** Null for unlimited. */
  freeTransfers: number | null;
  /** The buff that frees a week's transfers, by its name; null in a season without one. */
  remake: { name: string; played: boolean } | null;
  /** The open week's deadline, in the manager's own time. */
  deadline: string;
}
