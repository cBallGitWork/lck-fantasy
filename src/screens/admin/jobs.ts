// The Corrections and Stats file tabs' reads and calls (#1015, #1016), each in the region the page is on.
import { useConvex, useMutation, useQueries } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { Forfeits } from "../../../convex/admin/forfeits";
import type { PlayerMoves } from "../../../convex/admin/playerMoves";
import type { FoundLeague, FoundTeam, NamesFound } from "../../../convex/admin/teamNames";
import type { OeFile } from "../../../convex/feeds/settled";
import { REGION } from "../../../shared/region";
import type { Read } from "./AdminPage";

/** A forfeit to enter: `winner` given the series `winnerGames` to 0 over `loser`, at its scheduled start. */
export type Forfeit = { winner: string; loser: string; winnerGames: number; at: number };
/** A player to move, by his handle, to a team by its code, in the season `year`. */
export type PlayerMove = { year: number; handle: string; team: string };

export interface Jobs {
  forfeits: Read<Forfeits>;
  moves: Read<PlayerMoves>;
  oeFile: Read<OeFile>;
  onForfeit: (forfeit: Forfeit) => Promise<unknown>;
  /** Gives the gameweek he moves from. */
  onMove: (move: PlayerMove) => Promise<{ gameweek: number }>;
  onFindTeams: (name: string) => Promise<NamesFound<FoundTeam>>;
  /** Gives the stand-in name. */
  onResetTeam: (entry: Id<"entries">) => Promise<string>;
  onFindLeagues: (name: string) => Promise<NamesFound<FoundLeague>>;
  /** Gives the name as it is stored. */
  onRenameLeague: (league: Id<"leagues">, name: string) => Promise<string>;
  onSetFile: (year: number, file: string) => Promise<unknown>;
}

const COMPETITION = { competition: REGION.name };

/** Made once: `useQueries` resubscribes whenever its object is a new one (#575). */
const QUERIES = {
  forfeits: { query: api.admin.forfeits.forfeits, args: COMPETITION },
  moves: { query: api.admin.playerMoves.playerMoves, args: COMPETITION },
  oeFile: { query: api.feeds.settled.oeFile, args: COMPETITION },
};

export function useJobs(): Jobs {
  const reads = useQueries(QUERIES);
  const convex = useConvex();
  const enterForfeit = useMutation(api.admin.forfeits.enterForfeit);
  const movePlayer = useMutation(api.admin.playerMoves.movePlayer);
  const resetTeamName = useMutation(api.admin.teamNames.resetTeamName);
  const renameLeague = useMutation(api.admin.teamNames.renameLeague);
  const setOeFile = useMutation(api.feeds.settled.setOeFile);
  return {
    forfeits: reads.forfeits as Read<Forfeits>,
    moves: reads.moves as Read<PlayerMoves>,
    oeFile: reads.oeFile as Read<OeFile>,
    onForfeit: (forfeit) => enterForfeit({ ...COMPETITION, ...forfeit }),
    onMove: (move) => movePlayer({ ...COMPETITION, ...move }),
    onFindTeams: (name) => convex.query(api.admin.teamNames.findTeams, { ...COMPETITION, name }),
    onResetTeam: (entry) => resetTeamName({ entry }),
    onFindLeagues: (name) => convex.query(api.admin.teamNames.findLeagues, { ...COMPETITION, name }),
    onRenameLeague: (league, name) => renameLeague({ league, name }),
    onSetFile: (year, file) => setOeFile({ ...COMPETITION, year, file }),
  };
}
