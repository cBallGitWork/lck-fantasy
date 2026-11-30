/**
 * A key's click that acts on a single click only: a double click's second click (`detail` 2 or more)
 * is dropped. Transfers' keys change under the pointer once pressed (× Sell turns into + Buy, a bought
 * row leaves the list), so a second click would undo the first or press another key. A key pressed by
 * keyboard has `detail` 0 and always acts.
 */
export const firstClick =
  (act: () => void) =>
  (e: { detail: number }): void => {
    if (e.detail < 2) act();
  };
