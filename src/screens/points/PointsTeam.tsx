import { against, captainHint, cx, DOT, Hint, HINTS, NONE, pointsOrNone, StarterSlot } from "../../parts";
import { ROLE_NAME, RoleIcon } from "../../rift";
import { PlayerWeek } from "./PointsCard";
import "./PointsTeam.css";
import type { PointsPlayer, PointsStarter } from "./types";
import { stillToPlay, WORDS } from "./words";

/**
 * A slot's figure (approved/points/, What binds 3): the week's total; with a series still to come, the total
 * so far and that opponent (`7, v GEN`). A live series is under way, so its figure is the total alone. Points that don't
 * count, a bench player's with no auto-sub, are quiet.
 */
function SlotTotal({ player }: { player: PointsPlayer }) {
  const next = player.series.find((s) => s.state === "next");
  return (
    <span className={player.counts ? "num" : "points__off num"}>
      {pointsOrNone(player.points)}
      {next && <span className="points__next">{stillToPlay(next.opponent)}</span>}
    </span>
  );
}

/** Under a total, every opponent of his week, played or to come: `v HLE, DK` (Craig, 24 Dec 2026); a dash where his team has none. */
const opponentsOf = ({ series }: PointsPlayer) => (series.length > 0 ? against(series.map((s) => s.opponent)) : NONE);

interface TeamProps {
  /** The player whose week a tap opened, by name: on a phone it opens under his row. */
  open?: string;
  /** The player whose week shows under the lineup: the tapped one, the Captain before any tap. */
  shown?: string;
  onOpen: (name: string) => void;
}

/** What a slot and a bench row share: the tap, the frame, the total over his opponents, or `Didn't play` once the week is over, and on a phone his week under his row. */
const slotOf = (p: PointsPlayer, { open, shown, onOpen }: TeamProps) =>
  ({
    short: true,
    team: p.team,
    name: p.name,
    total: <SlotTotal player={p} />,
    ...(p.satOut ? { note: WORDS.didntPlay } : { under: opponentsOf(p) }),
    state: p.name === shown ? "tapped" : undefined,
    opens: p.name === open ? "open" : "closed",
    onSelect: () => onOpen(p.name),
  }) as const;

/** The seven starters in one row, in role order (What binds 3 and 4): five roles, a small gap, then the Flex and the Coach. */
export function Lineup({ starters, ...team }: TeamProps & { starters: PointsStarter[] }) {
  return (
    <section className="points__slots" aria-label={WORDS.lineup}>
      {starters.map((p) => (
        <div key={p.slot} className={cx("points__slot", p.slot === "flex" && "points__slot--apart", p.name === team.shown && "points__slot--tapped")}>
          <StarterSlot
            {...slotOf(p, team)}
            icon={<RoleIcon role={p.slot} solid unread />}
            role={
              p.plays ? (
                <>
                  <Hint line={HINTS.flex}>{ROLE_NAME[p.slot]}</Hint>
                  {DOT}
                  {ROLE_NAME[p.plays]}
                </>
              ) : (
                ROLE_NAME[p.slot]
              )
            }
            captain={p.mark === "C"}
            captainLine={p.captain && captainHint(p.captain.by)}
          />
          {p.name === team.open && <PlayerWeek player={p} phone />}
        </div>
      ))}
    </section>
  );
}

/** The bench, one thin row under the player's week (What binds 6): each in his order, his points at the row's end. */
export function Bench({ bench, ...team }: TeamProps & { bench: PointsPlayer[] }) {
  return (
    <section className="points__bench" aria-labelledby="points-bench">
      <h2 className="points__label" id="points-bench">
        {WORDS.bench}
      </h2>
      {bench.map((p, i) => (
        <div key={p.name} className={cx("points__slot", p.name === team.shown && "points__slot--tapped")}>
          <StarterSlot {...slotOf(p, team)} icon={<RoleIcon role={p.role} solid unread />} role={ROLE_NAME[p.role]} benchOrder={i + 1} />
          {p.name === team.open && <PlayerWeek player={p} phone />}
        </div>
      ))}
    </section>
  );
}
