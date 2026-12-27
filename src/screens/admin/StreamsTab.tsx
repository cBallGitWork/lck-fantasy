import { ConvexError } from "convex/values";
import { useState } from "react";
import { STREAM_PLATFORMS, type NewStream, type StoredStream, type StreamPlatform, type StreamRefusal } from "../../../convex/world/streams";
import { channelOf } from "../../fixtures/streams";
import { Empty, ErrorState, Field, Loading, Select, Table } from "../../parts";
import { asError, type Read } from "./AdminPage";
import { WORDS } from "./words";

/** The Streams tab's calls: a new stream, a stream changed by its id, and one taken off. */
export type StreamCalls = { onAddStream: (stream: NewStream) => Promise<unknown>; onEditStream: (id: string, stream: NewStream) => Promise<unknown>; onRemoveStream: (id: string) => Promise<unknown> };

const BLANK: NewStream = { name: "", language: "", lang: "", platform: "Twitch", channel: "", official: true };

/** Why a save failed, in words: a refusal names the rule it broke. */
export function streamFailure(thrown: unknown): Error {
  if (!(thrown instanceof ConvexError)) return asError(thrown);
  return new Error(WORDS.streamRefused(thrown.data as StreamRefusal));
}

/**
 * The Streams tab (spec/12, Live): the region's streams in the pickers' order, each with Edit and Remove, and a
 * form that adds one or saves the one being edited. Live and Home play them while a series is live.
 */
export function StreamsTab({ streams, onAddStream, onEditStream, onRemoveStream }: { streams: Read<StoredStream[]> } & StreamCalls) {
  const [form, setForm] = useState<NewStream>(BLANK);
  const [editing, setEditing] = useState<string>();
  const [result, setResult] = useState<Read<string>>();
  if (streams === undefined) return <Loading rows={3} />;
  if (streams instanceof Error) return <ErrorState title={WORDS.failed} line={streams.message} />;
  const set = (fields: Partial<NewStream>) => setForm({ ...form, ...fields });
  // A save empties the form; a removal leaves whatever is being typed.
  const press = (call: () => Promise<unknown>, done: string, saved = true) => {
    setResult(undefined);
    call().then(
      () => {
        if (saved) {
          setForm(BLANK);
          setEditing(undefined);
        }
        setResult(done);
      },
      (e: unknown) => setResult(streamFailure(e)),
    );
  };
  const edit = ({ id, ...stream }: StoredStream) => {
    setEditing(id);
    setForm(stream);
    setResult(undefined);
  };
  // Removing the stream being edited ends the edit, so Save can't aim at a stream that is gone.
  const remove = (id: string) => {
    if (id === editing) {
      setEditing(undefined);
      setForm(BLANK);
    }
    press(() => onRemoveStream(id), WORDS.streamRemoved, false);
  };
  return (
    <section className="admin__sim">
      <div className="admin__presses">
        <Field label={WORDS.streamName} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        <Field label={WORDS.language} value={form.language} onChange={(e) => set({ language: e.target.value })} />
        <Field label={WORDS.languageCode} value={form.lang} onChange={(e) => set({ lang: e.target.value })} />
        <Select label={WORDS.platform} value={form.platform} options={STREAM_PLATFORMS.map((value) => ({ value, label: value }))} onChange={(platform: StreamPlatform) => set({ platform })} />
        <Field label={WORDS.channel} value={form.channel} onChange={(e) => set({ channel: e.target.value })} aside={WORDS.channelShape[form.platform]} />
        <Select label={WORDS.kindHead} value={form.official ? "official" : "co"} options={[{ value: "official", label: WORDS.official }, { value: "co", label: WORDS.coStreamer }]} onChange={(kind) => set({ official: kind === "official" })} />
        {editing === undefined ? (
          <button type="button" className="admin__press" onClick={() => press(() => onAddStream(form), WORDS.streamAdded)}>
            {WORDS.addStream}
          </button>
        ) : (
          <button type="button" className="admin__press" onClick={() => press(() => onEditStream(editing, form), WORDS.streamSaved)}>
            {WORDS.saveStream}
          </button>
        )}
      </div>
      {result instanceof Error ? <ErrorState title={WORDS.failed} line={result.message} /> : result && <p role="status">{result}</p>}
      {streams.length === 0 ? (
        <Empty title={WORDS.noStreams} />
      ) : (
        <Table
          own="admin__alerts"
          rows={streams}
          rowKey={(stream) => stream.id}
          columns={[
            { key: "name", head: WORDS.streamName, cell: (stream) => stream.name },
            { key: "language", head: WORDS.language, cell: (stream) => <span lang={stream.lang}>{stream.language}</span> },
            { key: "platform", head: WORDS.platform, cell: (stream) => stream.platform },
            { key: "channel", head: WORDS.channel, className: "quiet", cell: channelOf },
            { key: "kind", head: WORDS.kindHead, cell: (stream) => (stream.official ? WORDS.official : WORDS.coStreamer) },
            {
              key: "edit",
              cell: (stream) => (
                <button type="button" className="admin__press" aria-label={`${WORDS.edit} ${stream.name} ${stream.language} ${stream.platform}`} onClick={() => edit(stream)}>
                  {WORDS.edit}
                </button>
              ),
            },
            {
              key: "remove",
              cell: (stream) => (
                <button type="button" className="admin__press" aria-label={`${WORDS.remove} ${stream.name} ${stream.language} ${stream.platform}`} onClick={() => remove(stream.id)}>
                  {WORDS.remove}
                </button>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}
