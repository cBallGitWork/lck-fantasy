// @vitest-environment happy-dom
// Back pressed while a sheet is open over changes not saved: "Leave without saving?" comes up over it, and never under it,
// where neither sheet could be pressed (Transfers' confirm, 1 Jan 2027).
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { LeaveSheet } from "./controls/LeaveGuard";
import { Modal } from "./controls/Modal";
import { LEAVE_WORDS } from "./words";

let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.body.innerHTML = "<div id=app></div>";
  root = createRoot(document.getElementById("app")!);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

const onStay = vi.fn();
const onClose = vi.fn();
/** The leave sheet first, as Transfers and Pick Team draw it, then the sheet that was open before it. */
const draw = (leaving: boolean) =>
  act(async () =>
    root.render(
      <main>
        {leaving && <LeaveSheet onStay={onStay} onLeave={() => {}} />}
        <Modal kind="sheet" title="Confirm your transfers" onClose={onClose}>
          Out, in
        </Modal>
      </main>,
    ),
  );
const shellOf = (title: string) => document.querySelector(`[role=dialog][aria-label="${title}"]`)!.closest<HTMLElement>(".modal")!;

test("it stands over the open sheet and can be pressed; Escape is its own; the sheet works again once it closes", async () => {
  await draw(false);
  await draw(true);
  expect(shellOf(LEAVE_WORDS.title).classList).toContain("modal--over");
  expect(shellOf(LEAVE_WORDS.title).closest("[inert]")).toBeNull();
  expect(shellOf("Confirm your transfers").inert).toBe(true);
  await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(onStay).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
  await draw(false);
  expect(shellOf("Confirm your transfers").inert).toBe(false);
});

test("its layer is above every other sheet's", () => {
  const css = cssFile(import.meta.dirname, "controls/Modal.css");
  const layer = (rule: string) => Number(/z-index: (\d+)/.exec(cssRule(css, rule))![1]);
  expect(layer(".modal--over")).toBeGreaterThan(layer(".modal"));
});
