// The view a manager last chose, kept in this browser, so per device, a guest's too (spec/12, Pick
// Team). Where storage is blocked (a private window) the first view opens and nothing is kept.

/** Where each remembered view is kept: Pick Team, Points and Perfect game share one; `transfers` is only what a browser
 *  still holds from when Transfers had two views (Craig, 24 Dec 2026: it has one), and no page reads it; Home's and Live's stream pickers share the last stream picked; Settings' theme is kept here too (spec/12, Settings). */
export const VIEW_KEYS = { board: "flol.boardView", transfers: "flol.transfersView", stream: "flol.stream", theme: "flol.theme" } as const;
export type ViewKey = (typeof VIEW_KEYS)[keyof typeof VIEW_KEYS];

type ViewStorage = Pick<Storage, "getItem" | "setItem">;

/** This browser's storage, read here and nowhere else; none outside a browser, or where the browser blocks it so that merely reading it throws. */
export function browserStorage(): Storage | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch (error) {
    console.error("This browser blocks storage, so nothing is kept in it:", error);
    return undefined;
  }
}

/** The view kept under `key`, or the first of `views` on the first visit, for an unknown value, or where storage can't be read. */
export function rememberedView<T extends string>(key: ViewKey, views: readonly [T, ...T[]], storage: ViewStorage | undefined = browserStorage()): T {
  try {
    const kept = storage?.getItem(key);
    return views.find((v) => v === kept) ?? views[0];
  } catch (error) {
    console.error("A remembered view can't be read in this browser:", error);
    return views[0];
  }
}

/** Keeps `view` under `key`; where storage is blocked, the view is simply not remembered. */
export function rememberView(key: ViewKey, view: string, storage: ViewStorage | undefined = browserStorage()) {
  try {
    storage?.setItem(key, view);
  } catch (error) {
    console.error("A view can't be remembered in this browser:", error);
  }
}
