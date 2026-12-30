// The league forms as the pictures draw them (docs/design/approved/leagues/): each a sheet over the
// Leagues page. Each is fed by props; the screen (index.tsx) holds the leagues.
import { useId, useRef, useState, type ReactNode } from "react";
import { count, Field, GoLink, MainAction, Modal, OutlinedKey, placeOf, plural, SheetKeys, useOnline } from "../../parts";
import { leagueGo } from "../../paths";
import { CopyKey } from "./CopyKey";
import { capReason, nameReason } from "./forms";
import type { PrivateCount, PrivateLeague, ScoringWeeks } from "./types";
import { deleteLine, deleteTitle, leaveTitle, nameCount, privateCountLine, removeTitle, scoringFrom, weekChoice, WORDS } from "./words";
import "./Sheets.css";

const CountLine = ({ count, cap }: PrivateCount) => <p className="leagues__count quiet">{privateCountLine(count, cap)}</p>;

/** Whether a sheet's call went through, at once or once the server answers. */
type WentThrough = boolean | Promise<boolean>;

/** A sheet's key that acts once: a press while its call runs, as a double-click's second, does nothing,
 *  nor does one after it went through. A call refused or thrown gives the key back. */
function useActsOnce<Args extends unknown[]>(call: (...args: Args) => WentThrough) {
  const pressed = useRef(false);
  return async (...args: Args) => {
    if (pressed.current) return;
    pressed.current = true;
    let wentThrough = false;
    try {
      wentThrough = await call(...args);
    } finally {
      pressed.current = wentThrough;
    }
  };
}

/** A sheet's box and keys as a form: Enter in the box, or a phone's Go, does what its main key does, and nothing while that is off. */
function SheetForm({ disabledReason, onSubmit, children }: { disabledReason?: string; onSubmit: () => void; children: ReactNode }) {
  // Enter sends nothing while the connection is down, as the key is off (spec/12).
  const online = useOnline();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (disabledReason === undefined && online) onSubmit();
      }}
    >
      {children}
    </form>
  );
}

/** Create a league: its name, and the week scoring starts, the next open week by default (create.html). */
export function CreateSheet({
  weeks,
  nameMax,
  privates,
  initialName = "",
  onCreate,
  onClose,
}: {
  weeks: ScoringWeeks;
  nameMax: number;
  privates: PrivateCount;
  initialName?: string;
  onCreate: (name: string, scoringFrom: number) => WentThrough;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [picked, setWeek] = useState(weeks[0].week);
  // The list moves on while the sheet is open, as a deadline passes: a week dropped from it gives way to its first, as the box shows (#1216).
  const week = weeks.some((w) => w.week === picked) ? picked : weeks[0].week;
  const weekId = useId();
  const createOnce = useActsOnce(onCreate);
  const create = () => void createOnce(name.trim(), week);
  const disabledReason = capReason(privates.count, privates.cap) ?? nameReason(name);
  return (
    <Modal kind="sheet" title={WORDS.create} onClose={onClose}>
      <SheetForm disabledReason={disabledReason} onSubmit={create}>
        <Field label={WORDS.name} value={name} maxLength={nameMax} aside={nameCount(name.length, nameMax)} onChange={(e) => setName(e.target.value)} />
        <div className="leagues__week">
          <label className="leagues__label" htmlFor={weekId}>
            {WORDS.scoringStarts}
          </label>
          <select id={weekId} className="leagues__select" value={week} onChange={(e) => setWeek(Number(e.target.value))}>
            {weeks.map((w) => (
              <option key={w.week} value={w.week}>
                {weekChoice(w.week, w.starts)}
              </option>
            ))}
          </select>
        </div>
        <SheetKeys onBack={onClose}>
          <MainAction sends disabledReason={disabledReason} onClick={create}>
            {WORDS.createKey}
          </MainAction>
        </SheetKeys>
      </SheetForm>
      <CountLine {...privates} />
    </Modal>
  );
}

/** The league made: its code, Copy code, Copy link and Open league (created.html). */
export function CreatedSheet({
  league,
  onCopyCode,
  onCopyLink,
  onClose,
}: {
  league: PrivateLeague;
  /** Each copies, saying whether the clipboard took it. */
  onCopyCode: () => Promise<boolean>;
  onCopyLink: () => Promise<boolean>;
  onClose: () => void;
}) {
  return (
    <Modal kind="sheet" title={league.name} onClose={onClose}>
      <p className="leagues__sheet-sub">{scoringFrom(league.scoringFrom)}</p>
      <div className="leagues__made">
        <b className="leagues__made-code num">{league.code}</b>
        <CopyKey onCopy={onCopyCode}>{WORDS.copyCode}</CopyKey>
        <CopyKey onCopy={onCopyLink}>{WORDS.copyLink}</CopyKey>
      </div>
      <div className="sheet-keys">
        <GoLink className="leagues__open" go={leagueGo(league.id)}>
          {WORDS.openLeague}
        </GoLink>
      </div>
    </Modal>
  );
}

/** Join a league with a code or a link (join.html). */
export function JoinSheet({
  privates,
  initialCode = "",
  error,
  onJoin,
  onClose,
}: {
  privates: PrivateCount;
  initialCode?: string;
  /** Why the last code found nothing. */
  error?: string;
  onJoin: (codeOrLink: string) => WentThrough;
  onClose: () => void;
}) {
  const [code, setCode] = useState(initialCode);
  const joinOnce = useActsOnce(onJoin);
  const join = () => void joinOnce(code);
  const disabledReason = capReason(privates.count, privates.cap) ?? (code.trim() === "" ? WORDS.noCode : undefined);
  return (
    <Modal kind="sheet" title={WORDS.join} onClose={onClose}>
      <SheetForm disabledReason={disabledReason} onSubmit={join}>
        <div className="leagues__code-field">
          <Field label={WORDS.codeOrLink} value={code} error={error} onChange={(e) => setCode(e.target.value)} />
        </div>
        <SheetKeys onBack={onClose}>
          <MainAction sends disabledReason={disabledReason} onClick={join}>
            {WORDS.joinKey}
          </MainAction>
        </SheetKeys>
      </SheetForm>
      <CountLine {...privates} />
    </Modal>
  );
}

/** A member leaving: the league, their rank in it where they have one, then Leave (leave.html). */
export function LeaveSheet({ name, rank, size, onLeave, onClose }: { name: string; rank: number | null; size: number; onLeave: () => void; onClose: () => void }) {
  return (
    <Modal kind="sheet" title={leaveTitle(name)} onClose={onClose}>
      {rank !== null && <p>{placeOf(rank, count(size))}</p>}
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={onLeave}>
          {WORDS.leave}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}

/** The maker deleting their league: its size and first week, then Delete league (delete.html). */
export function DeleteSheet({
  name,
  size,
  scoringFrom: firstWeek,
  onDelete,
  onClose,
}: {
  name: string;
  size: number;
  scoringFrom: number;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <Modal kind="sheet" title={deleteTitle(name)} onClose={onClose}>
      <p>{deleteLine(plural(size, WORDS.manager), firstWeek)}</p>
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={onDelete}>
          {WORDS.deleteKey}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}

/** The maker removing a manager: the team, the ban, then Remove (remove.html; spec/08). */
export function RemoveSheet({ team, onRemove, onClose }: { team: string; onRemove: () => void; onClose: () => void }) {
  return (
    <Modal kind="sheet" title={removeTitle(team)} onClose={onClose}>
      <p>{WORDS.cantRejoin}</p>
      <SheetKeys onBack={onClose}>
        <OutlinedKey ends sends onClick={onRemove}>
          {WORDS.remove}
        </OutlinedKey>
      </SheetKeys>
    </Modal>
  );
}
