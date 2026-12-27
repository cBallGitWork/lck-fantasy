// @vitest-environment node
// spec/12, Live: the streams list is admin data, which an admin adds to, edits and removes from.
import { ConvexError } from "convex/values";
import type { ReactElement } from "react";
import { describe, expect, test } from "vitest";
import type { StoredStream } from "../../../convex/world/streams";
import { STREAMS } from "../../fixtures/streams";
import { Table } from "../../parts";
import { expectInOrder, html, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import type { Read } from "./AdminPage";
import { streamFailure, StreamsTab } from "./StreamsTab";
import { WORDS } from "./words";

const unsaved = () => Promise.reject(new Error("unsaved"));
const tab = (streams: Read<StoredStream[]>) => <StreamsTab streams={streams} onAddStream={unsaved} onEditStream={unsaved} onRemoveStream={unsaved} />;

describe("the Streams tab", () => {
  test("lists each stream in the pickers' order, with its channel's address, kind, Edit and Remove; the form adds one", () => {
    const out = text(tab(STREAMS));
    expectInOrder(out, [WORDS.addStream, "LCK", "English", "Twitch", "twitch.tv/lck", WORDS.official, WORDS.edit, WORDS.remove, "Caedrel", "English", "Twitch", "twitch.tv/caedrel", WORDS.coStreamer]);
    expect(html(tab(STREAMS))).toContain('<span lang="ko">한국어</span>');
    expect(out).not.toContain(WORDS.saveStream);
  });

  test("no stream yet, and a failed read, each say so", () => {
    expect(text(tab([]))).toContain(WORDS.noStreams);
    expect(text(tab(new Error("Server down")))).toContain("Server down");
  });

  test("removing the stream being edited ends the edit, so Save can't aim at a stream that is gone", () => {
    const press = (key: string, stream: StoredStream): Step => (drawn) => {
      const cell = given(drawn, Table).columns.find((column) => column.key === key)!.cell(stream) as ReactElement<{ onClick: () => void }>;
      cell.props.onClick();
    };
    const draw = () => StreamsTab({ streams: STREAMS, onAddStream: unsaved, onEditStream: unsaved, onRemoveStream: () => new Promise(() => {}) });
    const edited = text(<Stepped draw={draw} steps={[press("edit", STREAMS[0]!)]} />);
    expect(edited).toContain(WORDS.saveStream);
    const removed = text(<Stepped draw={draw} steps={[press("edit", STREAMS[0]!), press("remove", STREAMS[0]!)]} />);
    expect(removed).toContain(WORDS.addStream);
    expect(removed).not.toContain(WORDS.saveStream);
    const other = text(<Stepped draw={draw} steps={[press("edit", STREAMS[0]!), press("remove", STREAMS[1]!)]} />);
    expect(other).toContain(WORDS.saveStream);
  });

  test("a refused save says the rule it broke, in words", () => {
    expect(streamFailure(new ConvexError({ rule: "badChannel", platform: "YouTube" })).message).toBe(WORDS.streamRefused({ rule: "badChannel", platform: "YouTube" }));
    expect(streamFailure(new ConvexError({ rule: "noName" })).message).toBe("Give the stream a name.");
    expect(streamFailure(new Error("Server down")).message).toBe("Server down");
  });
});
