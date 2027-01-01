import { isLimitless } from "../../../convex/squads/buffs";
import { REGION, REGION_KEY } from "../../../shared/region";
import { ArrowLink, askBuff, BuffIcon, BuffKey, MainAction, Modal, playBuff, RegionBadge, SheetKeys, type TransferBuff } from "../../parts";
import { BUFFS_RULE, helpGo } from "../../paths";
import { buffLine, buffSays, fromTo, ONE_EACH, onlyOne, stays, weekCost, WORDS } from "./words";

/**
 * The buffs Transfers plays (approved/transfers/, What binds 20 and 21), always in sight at the top: one row each, at the
 * right of the money, one over the other under it on a phone. Its `i` says what it does; Play asks first: the region and
 * the week, what the buff does, what happens to a hit already confirmed this week (Remake drops it, Limitless leaves it),
 * and that it is the split's only one and can't be undone. None has Cancel.
 */
export function Buffs({
  buffs,
  week,
  weekHit,
  asking,
  sending,
  onAsk,
  onBack,
  onPlay,
}: {
  buffs: readonly TransferBuff[];
  /** `Week 4`. */
  week: string;
  /** The week's confirmed hits, as the page writes them (`−6 pts`), which Remake drops and Limitless leaves; none when there are none. */
  weekHit?: string;
  /** The buff whose sheet is open. */
  asking: string | null;
  sending?: boolean;
  onAsk: (name: string) => void;
  onBack: () => void;
  onPlay: (name: string) => void;
}) {
  const asked = buffs.find((b) => b.name === asking);
  return (
    <section className="transfers__buffs" aria-labelledby="transfers-buffs">
      <h2 className="transfers__buffs-label" id="transfers-buffs">
        {WORDS.buffs}
      </h2>
      <div className="transfers__buff-list">
        {buffs.map((b) => (
          <BuffKey
            key={b.name}
            effect={b.effect}
            name={b.name}
            line={buffLine(b)}
            info={
              <>
                <p>{buffSays(b)}</p>
                <p>{ONE_EACH}</p>
                <ArrowLink go={helpGo(BUFFS_RULE)}>{WORDS.buffsInRules}</ArrowLink>
              </>
            }
            state={b.state}
            onPlay={() => onAsk(b.name)}
          />
        ))}
      </div>
      {asked && (
        <Modal
          kind="sheet"
          title={askBuff(asked.name)}
          icon={<BuffIcon effect={asked.effect} />}
          head={
            <>
              <RegionBadge region={REGION_KEY} />
              <b>{REGION.name}</b> {week}
            </>
          }
          onClose={onBack}
        >
          <div className="transfers__ask">
            <p>{buffSays(asked)}</p>
            {weekHit !== undefined && (
              <dl className="transfers__figs">
                <div>
                  <dt>{weekCost(week)}</dt>
                  <dd className="num">{isLimitless(asked) ? stays(weekHit) : fromTo(weekHit, 0)}</dd>
                </div>
              </dl>
            )}
            <p className="transfers__ask-warn">{onlyOne(asked.name)}</p>
          </div>
          <SheetKeys wide onBack={onBack}>
            <MainAction sends wide disabledReason={sending ? "" : undefined} onClick={() => onPlay(asked.name)}>
              {playBuff(asked.name)}
            </MainAction>
          </SheetKeys>
        </Modal>
      )}
    </section>
  );
}
