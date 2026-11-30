// The made-up managers the sample manager follows and plays with: Following, Profile, Leagues' Pub
// League and Home's feed show the same three, and Following and the Pub League five more. Names and
// teams are examples.

import { SAMPLE_MANAGER } from "./competition";

/** The countries a manager may pick, in Settings and at sign-up, until the backend gives the full list. */
export const COUNTRIES = ["United Kingdom", "South Korea", "United States", "France", "Germany", "Vietnam"];

export interface MadeUpManager {
  id: string;
  name: string;
  /** How Home's feed names him: the first name. */
  first: string;
  /** His fantasy team's name. */
  teamName: string;
  /** The country set at sign-up: their flag in league tables and on their profile (spec/16, Flags). */
  country: string;
}

export const MANAGERS = {
  minji: { id: "minji", name: "Minji Park", first: "Minji", teamName: "Chovy Was Right There", country: "South Korea" },
  jae: { id: "jae", name: "Jae Kim", first: "Jae", teamName: "Deft Tomorrow", country: "South Korea" },
  dan: { id: "dan", name: "Dan Okafor", first: "Dan", teamName: "Peanut Butter Gank", country: "United Kingdom" },
  ella: { id: "ella", name: "Ella Wong", first: "Ella", teamName: "Ruler of None", country: "Netherlands" },
  joe: { id: "joe", name: "Joe Grant", first: "Joe", teamName: "BeryL Backup Plan", country: "United Kingdom" },
  tom: { id: "tom", name: "Tom Reid", first: "Tom", teamName: "Kiin Bean", country: "United Kingdom" },
  sam: { id: "sam", name: "Sam Hill", first: "Sam", teamName: "Guma Gang", country: "United Kingdom" },
  priya: { id: "priya", name: "Priya Shah", first: "Priya", teamName: "Zeus Juice", country: "United Kingdom" },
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

/** A made-up manager's country, by his name. */
export function countryOf(manager: string): string {
  const country = COUNTRY_OF[manager];
  if (!country) throw new Error(`${manager} has no country in COUNTRY_OF`);
  return country;
}

/** Minji's Weeks 1 and 2, final: her profile shows them. */
export const MINJI_EARLIER_WEEKS = [110, 112] as const;

/** Minji's Week 3 at Points' moment, not final, and her season total then: her profile and Pub League show them. */
const MINJI_WEEK3_POINTS = 93;
export const MINJI_WEEK3 = { points: MINJI_WEEK3_POINTS, total: MINJI_EARLIER_WEEKS[0] + MINJI_EARLIER_WEEKS[1] + MINJI_WEEK3_POINTS } as const;

/** One series of each followed manager's Week 3 and his points in it, as Following's and Home's feeds show them; Dan's with his Captain. */
export const FOLLOWED_WEEK3 = {
  minji: { seriesId: "w3-sat-1", points: 20 },
  dan: { seriesId: "w3-wed-1", points: 34, captain: "Faker" },
  jae: { seriesId: "w3-fri-2", points: 9 },
} as const;
