// Test managers' private leagues (spec/15, Leagues): leagues of 3 to 200 made by test managers, with
// spec/15's set cases in each big one: a late joiner, a removed member and a tied pair. Pure, and
// the same for the same test managers on every run: data/testManagers.json holds the sizes, names
// and the cases' gameweeks.

/** The leagues' part of data/testManagers.json. */
export interface TestManagerLeagueSettings {
  /** Each league's size as it is made, in order: each takes the next test managers, around once more
   *  after the last, so some are in two. */
  sizes: readonly number[];
  /** Each league's name, in turn. */
  names: readonly string[];
  /** A league of at least `minSize` holds the set cases: its late joiner joins in `lateJoinGameweek`,
   *  and its maker removes a member in `removeGameweek`. */
  cases: { minSize: number; lateJoinGameweek: number; removeGameweek: number };
}

/** The smallest private league a test manager makes (spec/15, Leagues). */
export const SMALLEST_LEAGUE = 3;

/** The leagues go round the test managers at most twice, so none is in more than two, well inside a
 *  manager's private league cap and league writes a run, however few test managers it has. */
const ROUNDS = 2;

/** One league, by test manager number. */
export interface TestManagerLeague {
  name: string;
  maker: number;
  /** Who join as it is made, the maker first. */
  founders: number[];
  /** Joins in `lateJoinGameweek`: the league's table still counts him from its start (spec/08). */
  lateJoiner?: number;
  /** A founder the maker removes in `removeGameweek`, who then tries the code again and must be refused (spec/08). */
  removed?: number;
  /** A founder who signs up with `source`'s squad and makes `source`'s every choice, so the two tie
   *  on points and every tie-break but the team id (spec/08, Tables). */
  twin?: { source: number; copy: number };
}

/**
 * The leagues a season's test managers make: `numbers` are those who play it, in sign-up order. A
 * league smaller than `SMALLEST_LEAGUE` once cut to them is skipped, as is one past the second round
 * or whose maker already made one. A twin pair is two founders `alike` (the same style), the copy signing up after his source;
 * nobody is in two pairs.
 */
export function testManagerLeagues(numbers: readonly number[], settings: TestManagerLeagueSettings, alike: (a: number, b: number) => boolean): TestManagerLeague[] {
  const leagues: TestManagerLeague[] = [];
  const makers = new Set<number>();
  const twinned = new Set<number>();
  let next = 0;
  settings.sizes.forEach((wanted, i) => {
    const size = Math.min(wanted, numbers.length);
    if (size < SMALLEST_LEAGUE || next + size > ROUNDS * numbers.length) return;
    const members = Array.from({ length: size }, (_, k) => numbers[(next + k) % numbers.length]!);
    next += size;
    const [maker] = members;
    if (makers.has(maker!)) return;
    makers.add(maker!);
    const name = settings.names[i % settings.names.length]!;
    if (size < settings.cases.minSize) {
      leagues.push({ name, maker: maker!, founders: members });
      return;
    }
    const [, removed, lateJoiner, ...rest] = members;
    const twin = twinAmong(rest, twinned, alike);
    leagues.push({ name, maker: maker!, founders: members.filter((n) => n !== lateJoiner), lateJoiner, removed, ...(twin && { twin }) });
  });
  return leagues;
}

/** The first two of `members`, neither in a pair yet, who are alike: the lower number the source. */
function twinAmong(members: readonly number[], twinned: Set<number>, alike: (a: number, b: number) => boolean) {
  const free = [...members].filter((n) => !twinned.has(n)).sort((a, b) => a - b);
  for (const [i, source] of free.entries()) {
    const copy = free.slice(i + 1).find((n) => alike(source, n));
    if (copy === undefined) continue;
    twinned.add(source).add(copy);
    return { source, copy };
  }
  return undefined;
}

/** Each copy's source in `leagues`, by number. */
export const twinSources = (leagues: readonly TestManagerLeague[]): Map<number, number> =>
  new Map(leagues.flatMap(({ twin }) => (twin === undefined ? [] : [[twin.copy, twin.source] as const])));
