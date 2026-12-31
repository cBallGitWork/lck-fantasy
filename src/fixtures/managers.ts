// The made-up managers the sample manager follows and plays with: Following, Profile, Leagues' Pub
// League and Home's feed show the same three, and Following and the Pub League five more. Names and
// teams are examples.

import { sum } from "../../shared/sum";
import type { SquadSlot } from "../rift";
import { isBench } from "../rift/roles"; // Not the index: it would load the Rift's styles after a screen's own.
import { DOUBLE_CAPTAIN_MULTIPLIER, HIT_POINTS, SAMPLE_MANAGER } from "./competition";
import { weekPointsOf } from "./players";

export interface MadeUpManager {
  id: string;
  name: string;
  team: string;
  /** The country set at sign-up: their flag in league tables and on their profile (spec/16, Flags). */
  country: string;
}

export const MANAGERS = {
  minji: { id: "minji", name: "Minji Park", team: "Chovy Was Right There", country: "South Korea" },
  jae: { id: "jae", name: "Jae Kim", team: "Deft Tomorrow", country: "South Korea" },
  dan: { id: "dan", name: "Dan Okafor", team: "Peanut Butter Gank", country: "United Kingdom" },
  ella: { id: "ella", name: "Ella Wong", team: "Ruler of None", country: "Netherlands" },
  joe: { id: "joe", name: "Joe Grant", team: "BeryL Backup Plan", country: "United Kingdom" },
  tom: { id: "tom", name: "Tom Reid", team: "Kiin Bean", country: "United Kingdom" },
  sam: { id: "sam", name: "Sam Hill", team: "Guma Gang", country: "United Kingdom" },
  priya: { id: "priya", name: "Priya Shah", team: "Zeus Juice", country: "United Kingdom" },
} as const satisfies Record<string, MadeUpManager>;

/** Each manager's country in Leagues' tables, for his flag (spec/16, Flags): the sample manager's and MANAGERS', then the
 *  rest, as the flags picture's (`approved/regions/flags-leagues.html`) and made up past it. */
const COUNTRY_OF: Record<string, string> = {
  [SAMPLE_MANAGER.name]: SAMPLE_MANAGER.country,
  ...Object.fromEntries(Object.values(MANAGERS).map((m) => [m.name, m.country])),
  "Liam Byrne": "Ireland",
  "Chris Lee": "United Kingdom",
  "Ruth Ade": "Nigeria",
  "Hye-jin Lim": "South Korea",
  "Leo Grant": "United Kingdom",
  "Ama Owusu": "United Kingdom",
  "Rui Tan": "Portugal",
  "Nadia Khan": "United Kingdom",
  "Owen Shaw": "United Kingdom",
  "Mei Lin": "Vietnam",
  "Sean Doyle": "Ireland",
  "Ines Silva": "Portugal",
  "Ha-eun Seo": "South Korea",
  "Marco Ruiz": "Spain",
  "Yuna Choi": "South Korea",
  "Ben Price": "United Kingdom",
  "Kenji Sato": "Japan",
  "Ollie Dunn": "Ireland",
  "Mina Lee": "South Korea",
  "Jon Park": "South Korea",
  "Aisha Bello": "Nigeria",
  "Tim Fox": "United Kingdom",
  "Ivy Moss": "United States",
};

/** Every made-up manager's own name, the sample manager's first: what no page draws beside a team's (spec/08). */
export const MADE_UP_MANAGER_NAMES: readonly string[] = Object.keys(COUNTRY_OF);

/** A made-up manager's id, from his name, as his league rows link it: `Tom Reid` is `tom-reid`. */
export const managerIdOf = (name: string) => name.toLowerCase().replace(/\W+/g, "-");

/** The two halves of a filler's team name, and the countries they come from. Their counts share no factor, so no two
 *  fillers on a page of 50 have one name; `Nexus Turret Thieves` is as long as a team name may be. */
const FILLER_FIRST = ["Baron", "Nexus Turret", "Elder Drake", "Blue Buff", "Wolf Camp", "Rift Herald", "Mid Lane", "Red Buff"] as const;
const FILLER_LAST = ["United", "Thieves", "Club", "Rovers", "FC", "Academy", "Town"] as const;
const FILLER_COUNTRIES = ["South Korea", "United Kingdom", "Vietnam", "Spain", "Japan"] as const;
const FILLER_ID = /^filler-[1-9]\d*$/;

/** One of a long table's managers with no part in the made-up story, by his rank on it: he has no name of his own. */
export const fillerAt = (rank: number) => ({
  id: `filler-${rank}`,
  team: `${FILLER_FIRST[rank % FILLER_FIRST.length]} ${FILLER_LAST[rank % FILLER_LAST.length]}`,
  country: FILLER_COUNTRIES[rank % FILLER_COUNTRIES.length]!,
});

/** Every named made-up manager's id a page links to: MANAGERS' own and each league row's. */
const NAMED_MANAGER_IDS: ReadonlySet<string> = new Set([...Object.values(MANAGERS).map((m) => m.id), ...Object.keys(COUNTRY_OF).map(managerIdOf)]);

/** Whether an id is a made-up manager's, a long table's filler among them. Any other `/manager/<id>` names nobody. */
export const isMadeUpManager = (id: string) => NAMED_MANAGER_IDS.has(id) || FILLER_ID.test(id);

/** A made-up manager's country, by his name. */
export function countryOf(manager: string): string {
  const country = COUNTRY_OF[manager];
  if (!country) throw new Error(`${manager} has no country in COUNTRY_OF`);
  return country;
}

/** Minji's Weeks 1 and 2, final: her profile shows them. */
export const MINJI_EARLIER_WEEKS = [110, 112] as const;

/** A followed manager's Week 3 pick: his slot, name, and the Captain's mark. */
export interface WeekPick {
  slot: SquadSlot;
  name: string;
  mark?: "C";
}

/** Minji's Week 3 nine, Double Captain on, so two wear the C: her profile draws them, and her week is worked from them. */
export const MINJI_WEEK3_TEAM: readonly WeekPick[] = [
  { slot: "top", name: "Kiin" },
  { slot: "jng", name: "Canyon" },
  { slot: "mid", name: "Chovy" },
  { slot: "bot", name: "Ruler", mark: "C" },
  { slot: "sup", name: "Keria", mark: "C" },
  { slot: "flex", name: "Kingen" },
  { slot: "coach", name: "kkOma" },
  { slot: "bench1", name: "Bdd" },
  { slot: "bench2", name: "Cuzz" },
];

/** The transfers Minji paid for in Week 3, over her free one. */
export const MINJI_WEEK3_HITS = 3;

/** Her Week 3 pick's points so far, Double Captain's ×2 in for her two Captains. */
export const weekPickPoints = (p: WeekPick) => weekPointsOf(p.name, 3) * (p.mark === "C" ? DOUBLE_CAPTAIN_MULTIPLIER : 1);

/** Minji's Week 3 so far: her seven starters, less her hits. */
const MINJI_WEEK3_POINTS = sum(MINJI_WEEK3_TEAM.filter((p) => !isBench(p.slot)).map(weekPickPoints)) - MINJI_WEEK3_HITS * HIT_POINTS;

/** Minji's Week 3 at the preview's moment, not final, and her season total then: her profile, Following and Pub League show them. */
export const MINJI_WEEK3 = { points: MINJI_WEEK3_POINTS, total: MINJI_EARLIER_WEEKS[0] + MINJI_EARLIER_WEEKS[1] + MINJI_WEEK3_POINTS } as const;

/** Dan's and Jae's Week 3 so far: Following's cheer picker and the Pub League show them. */
export const WEEK3_SO_FAR = { minji: MINJI_WEEK3.points, dan: 77, jae: 66 } as const;

/** The manager with Week 3's Highest so far, Double Captain played: every Highest › opens his profile (Craig, 30 Nov 2026). */
export const TOP_MANAGER = {
  id: "marco-ruiz",
  name: "Marco Ruiz",
 
  team: "Bang Bang Bot",
  country: "Spain",
} as const satisfies MadeUpManager;

/** One series of each followed manager's Week 3 and his points in it, as Following's and Home's feeds show them; Dan's with his Captain. */
export const FOLLOWED_WEEK3 = {
  minji: { seriesId: "w3-sat-1", points: 20 },
  dan: { seriesId: "w3-wed-1", points: 34, captain: "Faker" },
  jae: { seriesId: "w3-fri-2", points: 9 },
} as const;
