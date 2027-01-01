// @vitest-environment node
// spec/12, The pages (Craig, 9 Dec 2026): when the connection drops, `Offline, reconnecting` shows and Save and Confirm are off (UI-819, TR-820).
import { afterEach, expect, test, vi } from "vitest";
import { REMAKE } from "../fixtures/competition";
import { html, noop, text } from "../testing/render";
import { MainAction, PageFrame, playBuff } from ".";
import { CheerPicker } from "../screens/following/CheerPicker";
import { FOLLOWING } from "../screens/following/fixtures";
import { WORDS as FOLLOWING_WORDS } from "../screens/following/words";
import { LEAGUE_NAME_MAX, SCORING_WEEKS } from "../screens/leagues/fixtures";
import { RenameField } from "../screens/leagues/LeagueTable";
import { CreateSheet, JoinSheet, LeaveSheet } from "../screens/leagues/Sheets";
import { WORDS as LEAGUE_WORDS } from "../screens/leagues/words";
import { FollowKey } from "../screens/profile/head";
import { FOLLOW_LABEL } from "../screens/profile/words";
import { Buffs } from "../screens/transfers/Buffs";
import { JustDone } from "../screens/transfers/JustDone";
import { WORDS as TRANSFER_WORDS } from "../screens/transfers/words";
import { OutlinedKey } from "./controls/OutlinedKey";
import { isOnline, listen, watchServer, type ServerLink } from "./util/online";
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

test("offline, a key that sends a change is off, outlined too; a key that sends nothing isn't", () => {
  offline();
  expect(html(<MainAction sends>Save</MainAction>)).toContain("disabled");
  expect(html(<OutlinedKey sends>Undo</OutlinedKey>)).toContain("disabled");
  expect(html(<MainAction>Leave</MainAction>)).not.toContain("disabled");
  expect(html(<OutlinedKey>Close</OutlinedKey>)).not.toContain("disabled");
});

test("online, a key that sends a change is on", () => {
  expect(html(<MainAction sends>Save</MainAction>)).not.toContain("disabled");
  expect(html(<OutlinedKey sends>Undo</OutlinedKey>)).not.toContain("disabled");
});

// #1057: each of these sent its change once the signal came back, as Convex keeps an unsent mutation and sends it on reconnecting.
const offKey = (out: string, label: string) => new RegExp(`<button[^>]*disabled=""[^>]*>${label}</button>`).test(out);
const SENDING_KEYS: [string, () => string, string][] = [
  ["Remake's Play", () => html(<Buffs buffs={[{ ...REMAKE, state: { kind: "available" } }]} week="Week 3" asking={REMAKE.name} onAsk={noop} onBack={noop} onPlay={noop} />), playBuff(REMAKE.name)],
  ["Undo, just confirmed", () => html(<JustDone title="Done" moves={[]} onUndo={noop} onClose={noop} />), TRANSFER_WORDS.undo],
  ["Create", () => html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={{ count: 0, cap: 25 }} initialName="Office Rift" onCreate={async () => true} onClose={noop} />), LEAGUE_WORDS.createKey],
  ["Join", () => html(<JoinSheet privates={{ count: 0, cap: 25 }} initialCode="GANK-4TQ1" onJoin={async () => true} onClose={noop} />), LEAGUE_WORDS.joinKey],
  ["Leave league", () => html(<LeaveSheet name="Pub Quiz" rank={null} size={4} onLeave={noop} onClose={noop} />), LEAGUE_WORDS.leave],
  ["Follow", () => html(<FollowKey follow="follow" onFollow={noop} />), FOLLOW_LABEL.follow],
  ["Unfollow", () => html(<FollowKey follow="following" onFollow={noop} />), FOLLOW_LABEL.following],
  ["Send", () => html(<CheerPicker receiver={FOLLOWING.following[0]!} line="" lines={[{ id: "c1", kind: "cheer", text: "Nice" }]} kind="cheer" picked="c1" onKind={noop} onPick={noop} onSend={noop} onClose={noop} />), FOLLOWING_WORDS.send],
];

test.each(SENDING_KEYS)("offline, %s is off, so nothing is sent; online it is on", (_, draw, label) => {
  expect(offKey(draw(), label)).toBe(false);
  offline();
  expect(offKey(draw(), label)).toBe(true);
});

/** A Convex client stand-in: its connection, and a way to drop or bring it back. */
function fakeServer(state: { isWebSocketConnected: boolean; hasEverConnected: boolean }) {
  const told = new Set<() => void>();
  const link: ServerLink = {
    connectionState: () => state,
    subscribeToConnectionState: (changed) => (told.add(changed), () => told.delete(changed)),
  };
  const set = (next: Partial<typeof state>) => {
    Object.assign(state, next);
    for (const changed of told) changed();
  };
  return { link, set, listening: () => told.size };
}

test("with the browser online but the server cut off (Wi-Fi with no internet), a Save key is off", () => {
  const server = fakeServer({ isWebSocketConnected: false, hasEverConnected: true });
  watchServer(server.link);
  try {
    expect(html(<MainAction sends>Save</MainAction>)).toContain("disabled");
    expect(page()).toContain(WORDS.offline);
    server.set({ isWebSocketConnected: true });
    expect(html(<MainAction sends>Save</MainAction>)).not.toContain("disabled");
  } finally {
    watchServer(null);
  }
  expect(server.listening()).toBe(0);
});

test("while the server's first connection is still being made, nothing is offline", () => {
  watchServer(fakeServer({ isWebSocketConnected: false, hasEverConnected: false }).link);
  try {
    expect(isOnline()).toBe(true);
  } finally {
    watchServer(null);
  }
});

test("the server's connection dropping and coming back tells the page", () => {
  vi.stubGlobal("window", new EventTarget());
  const server = fakeServer({ isWebSocketConnected: true, hasEverConnected: true });
  watchServer(server.link);
  const seen: boolean[] = [];
  const stop = listen(() => seen.push(isOnline()));
  try {
    server.set({ isWebSocketConnected: false });
    server.set({ isWebSocketConnected: true });
    stop();
    server.set({ isWebSocketConnected: false });
  } finally {
    watchServer(null);
  }
  expect(seen).toEqual([false, true]);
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
