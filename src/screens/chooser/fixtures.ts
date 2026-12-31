// The home page's made-up data, as the approved picture draws it (docs/design/approved/home-page/page.js): shown without
// Convex. Every week, time, series and figure is an example.

import type { HomeRegions, HomeSeries, KeptSquad, TopWeek } from "./regions";
import { WON_PER_M } from "../../parts";

const seriesOf = (rows: readonly (readonly [string, string, string, string])[]): HomeSeries[] => rows.map(([day, time, home, away]) => ({ id: `${home}-${away}`, day, time, teams: [home, away] }));

const topOf = (rows: readonly (readonly [TopWeek["scorers"][number]["slot"], string, string, number])[]): TopWeek => ({ week: "Week 3", scorers: rows.map(([slot, team, name, points]) => ({ slot, team, name, points })) });

/** A new visitor's. */
export const NEW: HomeRegions = {
  lck: {
    picking: { deadline: "Wed 3 Feb 7:45am", inviteOnly: false },
    top: topOf([
      ["top", "GEN", "Kiin", 19],
      ["jng", "GEN", "Canyon", 12],
      ["mid", "T1", "Faker", 22],
      ["bot", "GEN", "Ruler", 17],
      ["sup", "T1", "Keria", 12],
    ]),
    week: {
      week: "Week 4",
      bestOf: 3,
      series: seriesOf([
        ["Wed 3 Feb", "10:30am", "T1", "KT"],
        ["Sat 6 Feb", "8:00am", "HLE", "NS"],
        ["Sun 7 Feb", "10:30am", "T1", "GEN"],
      ]),
    },
  },
  lec: {
    picking: { deadline: "Fri 5 Feb 4:45pm", inviteOnly: false },
    top: topOf([
      ["top", "KC", "Canna", 13],
      ["jng", "TH", "Razork", 8],
      ["mid", "G2", "Caps", 23],
      ["bot", "KC", "Caliste", 21],
      ["sup", "G2", "Mikyx", 8],
    ]),
    week: {
      week: "Week 4",
      bestOf: 3,
      series: seriesOf([
        ["Fri 5 Feb", "7:15pm", "G2", "FNC"],
        ["Sun 7 Feb", "5:00pm", "FNC", "KC"],
        ["Sun 7 Feb", "7:15pm", "G2", "MKOI"],
      ]),
    },
  },
};

const pick = (team: string, name: string, priceM: number) => ({ team, name, priceWon: priceM * WON_PER_M });

const KEPT: KeptSquad = {
  picks: {
    top: pick("HLE", "Zeus", 14),
    jng: pick("GEN", "Canyon", 15.5),
    mid: pick("T1", "Faker", 18.5),
    bot: pick("GEN", "Ruler", 16),
    sup: pick("HLE", "Delight", 10),
    coach: pick("T1", "kkOma", 7),
  },
  left: 3,
  size: 9,
  bank: 19 * WON_PER_M,
};

/** The picture's other states and the ones only words describe, each opened by `?state=` in dev: back with a squad started, the LEC by invite only, no week
 *  finished yet, nothing to pick for, and nothing read. */
export const DEV: Record<string, HomeRegions> = {
  back: { ...NEW, lck: { ...NEW.lck, kept: KEPT } },
  "back-lec": { ...NEW, lec: { ...NEW.lec, kept: { ...KEPT, picks: { mid: pick("G2", "Caps", 18), bot: pick("KC", "Caliste", 17) }, left: 7, bank: 65 * WON_PER_M } } },
  spring: { ...NEW, lec: { ...NEW.lec, picking: { deadline: "Fri 5 Feb 4:45pm", inviteOnly: true } } },
  first: { lck: { ...NEW.lck, top: null }, lec: { ...NEW.lec, top: null } },
  over: { lck: { ...NEW.lck, picking: null, week: null }, lec: { ...NEW.lec, picking: null, week: null } },
  loading: { lck: { picking: undefined, top: undefined, week: undefined }, lec: { picking: undefined, top: undefined, week: undefined } },
};
