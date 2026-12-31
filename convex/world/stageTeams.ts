// The teams a season file names for a stage (spec/10, Knockouts), checked before they are stored: each one of the season's, once.
import type { SeasonFile } from "./season";

/** Throws, naming every bad list, unless each stage's `teams` are the season's own, none twice; a stage with no list is
 *  one whose teams aren't known yet. */
export function requireStageTeams({ competition, year, stages = [], prices }: Pick<SeasonFile, "competition" | "year" | "stages" | "prices">): void {
  const known = new Set(prices.flatMap(({ picks }) => picks.map((pick) => pick.team)));
  const problems = stages.flatMap(({ name, split, teams }) => {
    if (teams === undefined) return [];
    const strangers = teams.filter((team) => !known.has(team));
    const repeated = [...new Set(teams.filter((team, i) => teams.indexOf(team) !== i))];
    return [
      ...(teams.length === 0 ? ["is empty: leave it out until its teams are known"] : []),
      ...(strangers.length > 0 ? [`names ${strangers.join(", ")}, no team of the season's`] : []),
      ...(repeated.length > 0 ? [`names ${repeated.join(", ")} twice`] : []),
    ].map((problem) => `split ${split}'s ${name} ${problem}`);
  });
  if (problems.length > 0) throw new Error(`The ${competition.name}'s ${year} season file has a bad list of teams: ${problems.join("; ")}.`);
}
