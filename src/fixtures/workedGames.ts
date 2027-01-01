// What each line of a made-up game was worth, by the season's own table: Points' sheet and Live's strip.
import { lineScores, scoreCoachGame, scorePlayerGame } from "../../convex/scoring/game";
import type { PlayerRole } from "../../convex/squads/squad";
import { SEASON_DATA } from "../../shared/region";
import { STARTER_SLOT_OF } from "../rift";
import { workedLines, type WorkedLine } from "../server/games";
import { LINE, type GameDetail } from "./games";
import type { PointsPick } from "./squads";

const SCORING = SEASON_DATA.settings.scoring;
/** Long enough that the gold mark was passed and no win was quick. */
const GAME_SECONDS = 2000;

/** A made-up game's scoring lines, each worth what the season's table gives it; none where the game's detail isn't made up. */
export function workedOf({ role }: Pick<PointsPick, "role">, detail: GameDetail | undefined): WorkedLine[] {
  if (!detail) return [];
  const scored = (line: GameDetail["lines"][number]) => detail.lines.includes(line);
  const once = (line: GameDetail["lines"][number]) => (scored(line) ? 1 : 0);
  const over = { won: false, lengthSeconds: GAME_SECONDS };
  if (role === "coach") {
    const ours = { drakes: once(LINE.drakes), barons: once(LINE.baron), elders: once(LINE.elders) };
    return workedLines(lineScores(scoreCoachGame({ ...over, ...ours, firstTower: scored(LINE.firstTower), opponent: { drakes: 0, barons: 0, elders: 0 } }, SCORING.coach)));
  }
  const [kills, deaths, assists] = detail.kda ?? [0, 0, 0];
  const stats = {
    ...over, role: STARTER_SLOT_OF[role] as PlayerRole, kills, deaths, assists, goldLeadAt: once(LINE.gold), soloKills: once(LINE.solo), firstBlood: scored(LINE.firstBlood), biggestMultikill: 0, steals: once(LINE.steal),
    // No deaths in a game still being played isn't Deathless yet.
    playing: !scored(LINE.deathless),
  };
  return workedLines(lineScores(scorePlayerGame(stats, SCORING.player)));
}
