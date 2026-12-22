/**
 * A key's click that acts on a single click only: a double click's second click (`detail` 2 or more)
 * is dropped. For keys that change under the pointer once pressed (on Transfers × Sell turns into + Buy
 * and a bought row leaves the list; a buff's Play turns into Cancel), where a second click would undo the
 * first or press another key, and for a sheet's dim, where it would close the sheet the first opened. A
 * key pressed by keyboard has `detail` 0 and always acts.
 */
export const firstClick =
  (act: () => void) =>
  (e: { detail: number }): void => {
    if (e.detail < 2) act();
  };
