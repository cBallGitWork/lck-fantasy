import { useState } from "react";
import type { TopUps } from "../../../convex/admin/topUps";
import { DOT, Empty, ErrorState, Loading, Modal, OutlinedKey, SheetKeys, weekOfSeason } from "../../parts";
import { asError, simMoment, type Read } from "./AdminPage";
import { WORDS } from "./words";

/** A top-up's call, by the gameweek it is for. */
export type OnTopUp = (gameweek: number) => Promise<unknown>;

/** The Top-ups tab (spec/03, Top-ups): the next gameweek, with a key that tops every manager's free
 *  transfers up to the cap for it once confirmed, and the weeks already topped up. */
export function TopUpsTab({ topUps, onTopUp, zone }: { topUps: Read<TopUps>; onTopUp: OnTopUp; zone: string }) {
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<Read<string>>();
  if (topUps === undefined) return <Loading rows={2} />;
  if (topUps instanceof Error) return <ErrorState title={WORDS.failed} line={topUps.message} />;
  if (topUps.season === null) return <Empty title={WORDS.noSeason} />;
  const { next, toppedUp } = topUps;
  const topUp = (gameweek: number) => {
    setAsking(false);
    setResult(undefined);
    onTopUp(gameweek).then(
      () => setResult(WORDS.toppedUpWeek(gameweek)),
      (e: unknown) => setResult(asError(e)),
    );
  };
  return (
    <section className="admin__sim">
      <h2>{topUps.season}</h2>
      {next === null ? (
        <p>{WORDS.noDeadlineLeft}</p>
      ) : (
        <>
          <p>{WORDS.nextWeek(next.gameweek, simMoment(next.deadline, zone))}</p>
          <div className="admin__presses">
            {next.toppedUp ? (
              <span className="quiet">{WORDS.toppedUpWeek(next.gameweek)}</span>
            ) : (
              <button type="button" className="admin__press key-off" onClick={() => setAsking(true)}>
                {WORDS.topUp(next.gameweek)}
              </button>
            )}
          </div>
        </>
      )}
      {result instanceof Error ? <ErrorState title={WORDS.failed} line={result.message} /> : result && <p role="status">{result}</p>}
      <p>
        {WORDS.toppedUp}: {toppedUp.length === 0 ? WORDS.none : toppedUp.map((gameweek) => weekOfSeason(gameweek)).join(DOT)}
      </p>
      {asking && next !== null && <TopUpSheet gameweek={next.gameweek} onClose={() => setAsking(false)} onTopUp={() => topUp(next.gameweek)} />}
    </section>
  );
}

/** A top-up's confirm: what it does, for good. */
export function TopUpSheet({ gameweek, onClose, onTopUp }: { gameweek: number; onClose: () => void; onTopUp: () => void }) {
  return (
    <Modal kind="sheet" title={WORDS.topUpTitle(gameweek)} onClose={onClose}>
      <p>{WORDS.topUpLine(gameweek)}</p>
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={onTopUp}>
          {WORDS.topUp(gameweek)}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}
