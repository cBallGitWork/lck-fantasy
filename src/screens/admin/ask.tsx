// An admin job's one way of asking: a sheet says what will change, and only its key does it; then what came of it, a
// refusal in words.
import { ConvexError } from "convex/values";
import { useState } from "react";
import { ErrorState, Modal, OutlinedKey, SheetKeys } from "../../parts";
import { asError, type Read } from "./AdminPage";
import { jobRefused, WORDS, type JobRefusal } from "./words";

/** A job waiting for its yes: the sheet's title, what will change, its key's word, and the call, which gives the line to say after. */
export interface Asked {
  title: string;
  line: string;
  act: string;
  run: () => Promise<string>;
}

/** What went wrong, as an Error the page can say: the server's refusal in words, or the failure itself. */
export const jobError = (thrown: unknown): Error => (thrown instanceof ConvexError ? new Error(jobRefused(thrown.data as JobRefusal)) : asError(thrown));

/** A job's question and its outcome. */
export function useAsk() {
  const [asked, setAsked] = useState<Asked>();
  const [result, setResult] = useState<Read<string>>();
  const [running, setRunning] = useState(false);
  const run = (call: () => Promise<string | undefined>) => {
    setAsked(undefined);
    setResult(undefined);
    setRunning(true);
    call()
      .then(setResult, (e: unknown) => setResult(jobError(e)))
      .finally(() => setRunning(false));
  };
  return { asked, result, running, ask: setAsked, run };
}

/** What the last press came to, once it has. */
export function Outcome({ result }: { result: Read<string> }) {
  if (result instanceof Error) return <ErrorState title={WORDS.failed} line={result.message} />;
  return result === undefined ? null : <p role="status">{result}</p>;
}

/** A job's confirm. */
export function AskSheet({ asked, onClose, onYes }: { asked: Asked; onClose: () => void; onYes: () => void }) {
  return (
    <Modal kind="sheet" title={asked.title} onClose={onClose}>
      <p>{asked.line}</p>
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={onYes}>
          {asked.act}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}
