/** A press: its target, as a `pointerdown` carries it. */
type Press = { target: EventTarget | null };

/** What `onPressOutside` listens on: the document, or a stand-in in a test. */
export type PressTarget = {
  addEventListener(type: "pointerdown", listener: (e: Press) => void): void;
  removeEventListener(type: "pointerdown", listener: (e: Press) => void): void;
};

/**
 * Calls `close` on a press anywhere outside `inside` (an open menu and its key), as most menus close
 * (UI-016). A press inside leaves it to the menu's own keys. Returns the way to stop listening.
 */
export function onPressOutside(doc: PressTarget, inside: Pick<Node, "contains">, close: () => void): () => void {
  const press = (e: Press) => {
    if (!inside.contains(e.target as Node | null)) close();
  };
  doc.addEventListener("pointerdown", press);
  return () => doc.removeEventListener("pointerdown", press);
}
