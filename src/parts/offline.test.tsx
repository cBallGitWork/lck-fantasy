// @vitest-environment node
// spec/12, The pages (Craig, 9 Dec 2026): when the connection drops, `Offline, reconnecting` shows and Save and Confirm are off (UI-819, TR-820).
import { afterEach, expect, test, vi } from "vitest";
import { html, text } from "../testing/render";
import { MainAction, PageFrame } from ".";
import { RenameField } from "../screens/leagues/LeagueTable";
import { isOnline, listen } from "./util/online";
import { WORDS } from "./words";

const offline = () => vi.stubGlobal("navigator", { onLine: false });

afterEach(() => vi.unstubAllGlobals());

const page = () =>
  text(
    <PageFrame screen="points" account={null}>
      <p>main</p>
    </PageFrame>,
  );

test("online, no offline line shows", () => {
  expect(page()).not.toContain(WORDS.offline);
});

test("offline, every page shows Offline, reconnecting", () => {
  offline();
  expect(WORDS.offline).toBe("Offline, reconnecting");
  expect(page()).toContain(WORDS.offline);
});

test("offline, a Save or Confirm key is off; other main keys aren't", () => {
  offline();
  expect(html(<MainAction saves>Save</MainAction>)).toContain("disabled");
  expect(html(<MainAction>Leave</MainAction>)).not.toContain("disabled");
});

test("online, a Save key is on", () => {
  expect(html(<MainAction saves>Save</MainAction>)).not.toContain("disabled");
});

test("offline, a league's rename Save is off too", () => {
  const rename = () => html(<RenameField name="Pub Quiz" maxLength={30} onDone={() => {}} />);
  expect(rename()).not.toContain("disabled");
  offline();
  expect(rename()).toContain("disabled");
});

test("going offline and coming back both tell the page, until it stops listening", () => {
  const page = new EventTarget();
  const connection = { onLine: true };
  vi.stubGlobal("window", page);
  vi.stubGlobal("navigator", connection);
  const seen: boolean[] = [];
  const stop = listen(() => seen.push(isOnline()));
  connection.onLine = false;
  page.dispatchEvent(new Event("offline"));
  connection.onLine = true;
  page.dispatchEvent(new Event("online"));
  stop();
  page.dispatchEvent(new Event("offline"));
  expect(seen).toEqual([false, true]);
});
