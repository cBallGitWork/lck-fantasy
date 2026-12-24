import { CHEER_KINDS, CHEER_LABEL, CHEER_WORD, cx, MainAction, Modal, ViewToggle, type CheerKind } from "../../parts";
import { type CheerLine, type Manager } from "./feed";
import { pickerTitle, WORDS } from "./words";
import "./following.css";

const KIND_OPTIONS = CHEER_KINDS.map((kind) => ({ value: kind, label: CHEER_WORD[kind] }));

/**
 * The cheer picker (approved/following/, Drawn before the reskin): Cheer or Jeer, the lines that fit the receiver's
 * week, filled with their numbers, then Cancel and Send. No preview: the truck's lit panel is gone (spec/14).
 */
export function CheerPicker({
  receiver,
  line,
  lines,
  kind,
  picked,
  onKind,
  onPick,
  onSend,
  onClose,
}: {
  receiver: Manager;
  /** `Deft Tomorrow · Week 3 · 31 pts so far, no transfers`. */
  line: string;
  lines: CheerLine[];
  kind: CheerKind;
  picked?: string;
  onKind: (kind: CheerKind) => void;
  onPick: (lineId: string) => void;
  onSend: () => void;
  onClose: () => void;
}) {
  const shown = lines.filter((l) => l.kind === kind);
  const chosen = shown.some((l) => l.id === picked);
  return (
    <Modal kind="sheet" title={pickerTitle(receiver.name)} onClose={onClose}>
      <p className="following__picker-sub">{line}</p>
      <div className="following__kinds">
        <ViewToggle options={KIND_OPTIONS} chosen={kind} onChoose={onKind} label={CHEER_LABEL} />
      </div>
      <div role="radiogroup" aria-label={WORDS.line}>
        {shown.map((l) => (
          <label key={l.id} className={cx("following__line-pick", l.id === picked && "following__line-pick--on")}>
            <input type="radio" className="following__radio" name="cheer-line" checked={l.id === picked} onChange={() => onPick(l.id)} />
            <span>{l.text}</span>
          </label>
        ))}
      </div>
      <div className="following__foot">
        <button type="button" className="following__cancel key-bare hover-line" onClick={onClose}>
          {WORDS.cancel}
        </button>
        {/* With no line picked there is nothing to send; the picture draws no reason for it. */}
        <MainAction onClick={onSend} disabledReason={chosen ? undefined : ""}>
          {WORDS.send}
        </MainAction>
      </div>
    </Modal>
  );
}
