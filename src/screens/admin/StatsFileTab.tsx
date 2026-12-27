import { useState } from "react";
import { driveFileId } from "../../../shared/driveFile";
import { Empty, ErrorState, Field, Loading } from "../../parts";
import { AskSheet, Outcome, useAsk } from "./ask";
import type { Jobs } from "./jobs";
import { jobRefused, JOBS, WORDS } from "./words";

/** The Stats file tab (spec/11, Final; #1016): the Oracle's Elixir file the season's final stats are read from, and the
 *  way to set or change it, by its Drive link or its id. */
export function StatsFileTab({ oeFile, onSetFile }: Pick<Jobs, "oeFile" | "onSetFile">) {
  const { asked, result, running, ask, run } = useAsk();
  const [pasted, setPasted] = useState("");
  const [unread, setUnread] = useState(false);
  if (oeFile === undefined) return <Loading rows={2} />;
  if (oeFile instanceof Error) return <ErrorState title={WORDS.failed} line={oeFile.message} />;
  if (oeFile.season === null) return <Empty title={WORDS.noSeason} />;
  const { season: { label, year }, driveId } = oeFile;
  const askSet = () => {
    const id = driveFileId(pasted);
    setUnread(id === null);
    if (id === null) return;
    ask({
      title: JOBS.setFileTitle(label),
      line: JOBS.setFileLine(id, driveId),
      act: JOBS.setFile,
      run: async () => {
        await onSetFile(year, id);
        setPasted("");
        return JOBS.fileSet;
      },
    });
  };
  return (
    <section className="admin__sim">
      <h2>{label}</h2>
      <p className="admin__id">
        {JOBS.file}: {driveId === null ? JOBS.noFile : <b className="num">{driveId}</b>}
      </p>
      <form
        className="admin__sim"
        onSubmit={(e) => {
          e.preventDefault();
          askSet();
        }}
      >
        <Field label={JOBS.driveFile} value={pasted} error={unread ? jobRefused({ rule: "notDriveFile" }) : undefined} onChange={(e) => setPasted(e.target.value)} />
        <div className="admin__presses">
          <button type="submit" className="admin__press key-off" disabled={running}>
            {JOBS.setFile}
          </button>
        </div>
      </form>
      <Outcome result={result} />
      {asked && <AskSheet asked={asked} onClose={() => ask(undefined)} onYes={() => run(asked.run)} />}
    </section>
  );
}
