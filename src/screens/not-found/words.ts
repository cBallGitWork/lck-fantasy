// The wrong-address page's words, named once. Every word a player reads on this screen lives here.

import { SCREEN_NAME } from "../../paths";

export const WORDS = {
  /** The page's one line, and its tab's title: `No such page · Flol`. */
  title: "No such page",
  /** The way on, as a missing series has its `LCK hub ›` (spec/12, Series page): the top bar's own name for Home. */
  home: SCREEN_NAME.home,
} as const;
