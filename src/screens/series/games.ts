import type { Game } from "./types";

/** Whether the team won the game; one still played, or whose winner isn't known yet, nobody has. */
export const gameWon = (game: Game, code: string) => "winner" in game && game.winner === code;
