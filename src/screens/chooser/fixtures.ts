// The chooser's made-up weeks, as the approved picture draws them (docs/design/approved/regions/chooser.html): shown without
// Convex. Every week, time and series is an example.

import type { RegionKey } from "../../../shared/region";
import type { ChooserWeek } from "./Chooser";

/** A week's series from `[when, home, away]`, each a best-of-three. */
const seriesOf = (rows: readonly (readonly [string, string, string])[]) => rows.map(([when, home, away]) => ({ id: `${home}-${away}`, when, teams: [home, away] as const, bestOf: 3 }));

export const WEEKS: Record<RegionKey, ChooserWeek> = {
  lck: {
    week: "Split 1 · Week 4",
    deadline: { local: "Wed 20 Jan 7:45am", countdown: "9h 45m" },
    series: seriesOf([
      ["Wed 20 Jan 8:00am", "HLE", "DK"],
      ["Wed 20 Jan 10:30am", "T1", "KT"],
      ["Thu 21 Jan 8:00am", "GEN", "NS"],
      ["Thu 21 Jan 10:30am", "BFX", "KRX"],
      ["Fri 22 Jan 8:00am", "DNS", "BRO"],
    ]),
  },
  lec: {
    week: "Spring · Week 2",
    deadline: { local: "Sat 23 Jan 3:45pm", countdown: "3d 4h" },
    series: seriesOf([
      ["Sat 23 Jan 4:00pm", "G2", "FNC"],
      ["Sat 23 Jan 7:00pm", "KC", "MKOI"],
      ["Sun 24 Jan 4:00pm", "VIT", "TH"],
      ["Sun 24 Jan 7:00pm", "SK", "GX"],
      ["Mon 25 Jan 4:00pm", "SHFT", "G2"],
    ]),
  },
};
