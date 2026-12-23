// The wrong-address page's words, named once. Every word a player reads on this screen lives here.

import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  /** The page's one line, and its tab's title: `No such page · Flol`. */
  title: "No such page",
  /** The page's one line at a region this site hasn't opened: `The LCK isn't open yet`. */
  closed: (region: string) => `The ${region} isn't open yet`,
  /** The way on, as a missing series has its `LCK hub ›` (spec/12, Series page): the top bar's own name for Home. */
  home: SCREEN_NAME.home,
} as const;
