// Who each test manager is (spec/10, The road to launch; Craig, 19 Nov 2026 on #400): his style, a
// made-up manager and team name, his country and, in each region he plays, his favourite team. Pure,
// and the same for test manager n on every run: data/testManagers.json holds every list and weight.
import { oneOf } from "../../shared/seeded";
import { sum } from "../../shared/sum";
import { TEST_MANAGER_EDGES, TEST_MANAGER_STYLES, type TestManagerEdge, type TestManagerStyle } from "./testManagers";

/** Which competitions a run's test managers play, and how many play just those. */
export interface TestManagerGroup {
  competitions: readonly string[];
  managers: number;
}

interface TestManagerNames {
  teamFirst: readonly string[];
  teamLast: readonly string[];
  /** Given names and the surname initials that go with them: Korean, Western. */
  people: readonly { given: readonly string[]; initials: readonly string[] }[];
}

/** A weight per key: a team code, a country. */
export type Weights = Readonly<Record<string, number>>;

/** A competition's fans (Craig, 24 Dec 2026 on #897: the LEC's are European): their names and
 *  countries, and how they pick its favourite team. */
export interface TestManagerRegion {
  favouriteTeams: Weights;
  otherTeams: number;
  countries: Weights;
  names: TestManagerNames;
}

interface TestManagerRoll {
  account: string;
  style: TestManagerStyle;
  /** Shown in tables beside the team name, such as `Minjun K.`: never the words test manager. */
  name: string;
  teamName: string;
  country: string;
}

/** The account a test manager signs up with: never shown to a manager. */
const TEST_MANAGER_ACCOUNT = "test-manager-";
export const testManagerAccount = (n: number) => `${TEST_MANAGER_ACCOUNT}${n}`;

/** A test manager's number from his account, so his rolls come out the same on every run. */
export function testManagerNumber(account: string): number {
  const n = Number(account.slice(TEST_MANAGER_ACCOUNT.length));
  if (!account.startsWith(TEST_MANAGER_ACCOUNT) || !Number.isInteger(n)) throw new Error(`${account} isn't a test manager's account.`);
  return n;
}

/** How many test managers a run's groups hold. */
export const testManagerCount = (groups: readonly TestManagerGroup[]) => sum(groups.map((group) => group.managers));

/** The competitions test manager `n` (from 0) plays: his group's, groups taking managers in order. */
export function competitionsOf(n: number, groups: readonly TestManagerGroup[]): readonly string[] {
  let first = 0;
  for (const group of groups) {
    if (n < first + group.managers) return group.competitions;
    first += group.managers;
  }
  throw new Error(`Test manager ${n} is past the run's ${first}.`);
}

/** Test manager `n`'s style: the styles in turn, so each is a quarter. */
export const styleOf = (n: number): TestManagerStyle => TEST_MANAGER_STYLES[n % TEST_MANAGER_STYLES.length]!;

/** Test manager `n`'s edge, if he tests one: the last of each `cycle` test managers test the edges in
 *  turn, one each, so a run's first few play plainly. */
export function edgeOf(n: number, cycle: number): TestManagerEdge | undefined {
  const place = n % cycle - (cycle - TEST_MANAGER_EDGES.length);
  return place < 0 ? undefined : TEST_MANAGER_EDGES[place];
}

/** Test manager `n`: his style; a name and a country at random, from `region`'s fans: his group's
 *  first competition's, so one who plays both regions is one person. */
export function rollTestManager(n: number, { names, countries }: TestManagerRegion, random: () => number): TestManagerRoll {
  const people = oneOf(names.people, random);
  return {
    account: testManagerAccount(n),
    style: styleOf(n),
    name: `${oneOf(people.given, random)} ${oneOf(people.initials, random)}.`,
    teamName: `${oneOf(names.teamFirst, random)} ${oneOf(names.teamLast, random)}`,
    country: weighted(Object.keys(countries), countries, 0, random),
  };
}

/** A favourite team among a season's `teams`, by code, like real fans: each by its weight, a team
 *  with none by `otherTeams`. */
export const rollFavouriteTeam = (teams: readonly string[], weights: Weights, otherTeams: number, random: () => number) =>
  weighted(teams, weights, otherTeams, random);

/** One of `keys`, each as likely as its weight, `otherwise` where it has none. */
function weighted(keys: readonly string[], weights: Weights, otherwise: number, random: () => number): string {
  const weightOf = (key: string) => weights[key] ?? otherwise;
  const total = sum(keys.map(weightOf));
  if (total <= 0) throw new Error(`No weight among ${keys.join(", ")}.`);
  let left = random() * total;
  for (const key of keys) {
    left -= weightOf(key);
    if (left < 0) return key;
  }
  // Rounding can leave a sliver: it goes to the last key that has a weight.
  return [...keys].reverse().find((key) => weightOf(key) > 0)!;
}
