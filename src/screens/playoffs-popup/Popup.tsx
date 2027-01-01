import type { ReactNode } from "react";
import { Backdrop, count, Crest, cx, formatWonShort, MainAction, Modal, OutlinedKey, ShirtTile } from "../../parts";
import "./playoffs-popup.css";
import type { Limit, PopupData } from "./types";
import { overTitle, toSpend, WORDS } from "./words";

/** More teams than this and their tiles are lower, as each is narrower. */
const ROOMY = 6;
/** This many teams or fewer stand two to a line on a phone. */
const FEW = 4;

/** The title sized to its line: the look's largest, or as large as its letters allow (approved/profile/ does the same). */
const fits = (title: string) => ({ fontSize: `min(1em, calc(100cqi / (${Math.max(title.length, 1)} * var(--share-display-capital))))` });

/** The teams still in, best seed first: each one's shirt on its colour, its crest and code on the plate. */
function Teams({ teams }: { teams: readonly string[] }) {
  return (
    <ul className={cx("playoffs-popup__teams", teams.length > ROOMY && "playoffs-popup__teams--many", teams.length <= FEW && "playoffs-popup__teams--few")}>
      {teams.map((team) => (
        <li key={team} className="playoffs-popup__team">
          <ShirtTile team={team} size="wall" />
          <span className="playoffs-popup__plate on-plate">
            <span className="playoffs-popup__crest" aria-hidden="true">
              <Crest team={team} size="posterCrest" onDark />
            </span>
            <b>{team}</b>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One raised limit: its name, the figure now, and what it was where it has changed. */
function Raised({ name, limit, write, beside, note }: { name: string; limit: Limit; write: (n: number) => string; beside?: ReactNode; note?: string }) {
  const figure = (n: number | null) => (n === null ? WORDS.noLimit : write(n));
  return (
    <section className="playoffs-popup__fact">
      <h3 className="playoffs-popup__name">{name}</h3>
      <div className="playoffs-popup__line">
        <p className={cx("playoffs-popup__figure num", limit.now === null && "playoffs-popup__figure--words")}>{figure(limit.now)}</p>
        {beside}
      </div>
      <p className="playoffs-popup__was num">
        {limit.now !== limit.was && (
          <span>
            {WORDS.was} <s>{figure(limit.was)}</s>
          </span>
        )}
        {note && <b>{note}</b>}
      </p>
    </section>
  );
}

/** The most from one team as that many of one team's shirts. */
function Shirts({ team, most }: { team: string; most: number }) {
  return (
    <span className="playoffs-popup__shirts">
      {Array.from({ length: most }, (_, i) => (
        <ShirtTile key={i} team={team} size="three" />
      ))}
    </span>
  );
}

/** The pop-up itself (approved/playoffs-popup/): the stage, who is left in it, the two raised limits, and the week's transfers, Remake and deadline. */
export function Popup({ data, onClose, onTransfers, onRules }: { data: PopupData; onClose: () => void; onTransfers: () => void; onRules: () => void }) {
  const { stage, teams, shirt, budget, teamCap, freeTransfers, remake, deadline } = data;
  const more = budget.now !== null && budget.was !== null && budget.now > budget.was ? toSpend(formatWonShort(budget.now - budget.was)) : undefined;
  const week: [string, string][] = [
    [WORDS.freeTransfers, freeTransfers === null ? WORDS.unlimited : count(freeTransfers)],
    ...(remake ? [[remake.name, remake.played ? WORDS.played : WORDS.ready] as [string, string]] : []),
    [WORDS.deadline, deadline],
  ];
  return (
    <Modal kind="poster" title={stage} onClose={onClose}>
      <header className="playoffs-popup__head">
        <div className="playoffs-popup__backdrop">
          <Backdrop />
        </div>
        <p className="playoffs-popup__over">{overTitle(teams?.length ?? null)}</p>
        <h2 className="playoffs-popup__title">
          <span style={fits(stage)}>{stage}</span>
        </h2>
      </header>
      {teams && <Teams teams={teams} />}
      <div className="playoffs-popup__facts">
        <Raised name={WORDS.budget} limit={budget} write={formatWonShort} note={more} />
        <Raised name={WORDS.teamCap} limit={teamCap} write={count} beside={shirt !== null && teamCap.now !== null && <Shirts team={shirt} most={teamCap.now} />} note={WORDS.coach} />
      </div>
      <dl className="playoffs-popup__week">
        {week.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd className="num">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="playoffs-popup__keys">
        <MainAction wide tall keyClassName="playoffs-popup__key" onClick={onTransfers}>
          {WORDS.transfers}
        </MainAction>
        <OutlinedKey className="playoffs-popup__key" onClick={onRules}>
          {WORDS.rules}
        </OutlinedKey>
      </div>
    </Modal>
  );
}
