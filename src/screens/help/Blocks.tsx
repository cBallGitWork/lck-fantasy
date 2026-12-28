import { BUFFS } from "../../fixtures/week3";
import { CaptainMark, cx, DIVISION_NUMERAL, ArrowLink, Loading, NONE, signed, TierCrest, tierInk, tierName, Time, weekOfSeason } from "../../parts";
import { helpGo, PATHS, type Go } from "../../paths";
import { ROLE_NAME, RoleIcon, type SlotKey } from "../../rift";
import { coachRows, deadlineIn, playerRows, tiersUp, type CoachRow, type HelpData } from "./facts";
import { GLOSSARY } from "./guide/words";
import { SCORING_RULE } from "./rules/words";
import {
  BUFF_HEADS,
  BUFF_LIKE,
  buffDoes,
  COACH_HEADS,
  COACH_STAT,
  coachLine,
  DEADLINE_HEADS,
  LINKS,
  NOTES,
  PLAYER_HEADS,
  playerLine,
  playerStat,
  TIER_HEAD,
  type Block,
  type ExPart,
  type Fact,
} from "./words";

/** The seven starting slots, in the lineup's order. */
const SLOTS = Object.keys(ROLE_NAME) as SlotKey[];

/** A scoring row's Points, the last column: a `+1` quiet, any other value large in the display face (What binds 11). */
function Points({ points }: { points: number }) {
  return <td className={cx("help__n help__pts num", points !== 1 && "help__pts--odd")}>{signed(points)}</td>;
}

function PlayersTable({ data }: { data: HelpData }) {
  return (
    <table className="help__table help__score">
      <thead>
        <tr>
          <th className="help__score-what" colSpan={2}>
            {PLAYER_HEADS.what}
          </th>
          <th className="help__n help__cap">{PLAYER_HEADS.cap}</th>
          <th className="help__n help__pts">{PLAYER_HEADS.points}</th>
        </tr>
      </thead>
      <tbody>
        {playerRows(data.player).map((row) => (
          <tr key={row.line === "multikill" ? `multikill-${row.size}` : row.line}>
            <td className="help__stat">{playerStat(row)}</td>
            <td className="help__does">{playerLine(row)}</td>
            <td className="help__n help__cap num">{"cap" in row ? signed(row.cap) : NONE}</td>
            <Points points={row.points} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CoachRows({ rows, minutes }: { rows: CoachRow[]; minutes: number }) {
  return rows.map((row) => (
    <tr key={row.line}>
      <td className="help__stat">{COACH_STAT[row.line]}</td>
      <td className="help__does">{coachLine(row.line, minutes)}</td>
      <Points points={row.points} />
    </tr>
  ));
}

function CoachTable({ data }: { data: HelpData }) {
  const { game, series } = coachRows(data.coach, data.series);
  const minutes = data.coach.quickWin.underMinutes;
  return (
    <table className="help__table help__score help__score--coach">
      <tbody>
        <tr>
          <th className="help__score-what" colSpan={2}>
            {COACH_HEADS.game}
          </th>
          <th className="help__n help__pts">{COACH_HEADS.points}</th>
        </tr>
        <CoachRows rows={game} minutes={minutes} />
        <tr>
          <th className="help__score-what" colSpan={2}>
            {COACH_HEADS.series}
          </th>
          <td className="help__n help__pts" />
        </tr>
        <CoachRows rows={series} minutes={minutes} />
      </tbody>
    </table>
  );
}

function BuffsTable() {
  return (
    <table className="help__table help__table--named help__table--stack">
      <thead>
        <tr>
          <th>{BUFF_HEADS.buff}</th>
          <th>{BUFF_HEADS.does}</th>
          <th>{BUFF_HEADS.like}</th>
        </tr>
      </thead>
      <tbody>
        {BUFFS.map((buff) => (
          <tr key={buff}>
            <td>{buff}</td>
            <td>{buffDoes(buff)}</td>
            <td className="help__like">{BUFF_LIKE[buff]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A tier's cut-off at a division, or a dash where the tier has no such step. */
const cutOff = (tops: readonly number[], division: number) => tops[division] ?? NONE;

/**
 * Ranks (What binds 12 and 18). On a desk the ten tier crests in one row, Iron to Challenger, each over its name and
 * a bar of its colour, then a row a division. On a narrow window a row a tier: its bar, crest, name and four figures.
 */
function TiersTable({ data }: { data: HelpData }) {
  const tiers = tiersUp(data.tiers).map((row) => ({ ...row, name: tierName({ tier: row.tier, division: null }) }));
  return (
    <>
      <table className="help__tiers">
        <thead>
          <tr>
            <th>{TIER_HEAD}</th>
            {tiers.map(({ tier, name }) => (
              <th key={tier}>
                <span className="help__tier">
                  <TierCrest tier={tier} home className="help__crest" />
                  <b>{name}</b>
                  <i className={cx("help__tier-bar", tierInk(tier))} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DIVISION_NUMERAL.map((numeral, division) => (
            <tr key={numeral}>
              <th>{numeral}</th>
              {tiers.map(({ tier, tops }) => (
                <td key={tier} className="num">
                  {cutOff(tops, division)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <table className="help__tier-rows">
        <thead>
          <tr>
            <th className="help__tier-rows-head">{TIER_HEAD}</th>
            {DIVISION_NUMERAL.map((numeral) => (
              <th key={numeral}>{numeral}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tiers.map(({ tier, name, tops }) => (
            <tr key={tier}>
              <td className={cx("help__tier-bar", tierInk(tier))} />
              <td className="help__tier-crest">
                <TierCrest tier={tier} home className="help__crest" />
              </td>
              <th className="help__tier-name">{name}</th>
              {DIVISION_NUMERAL.map((numeral, division) => (
                <td key={numeral} className="num">
                  {cutOff(tops, division)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function DeadlinesTable({ data }: { data: HelpData }) {
  if (!data.deadlines) return <Loading />;
  return (
    <table className="help__table help__table--named">
      <thead>
        <tr>
          <th>{DEADLINE_HEADS.week}</th>
          <th>{DEADLINE_HEADS.deadline}</th>
        </tr>
      </thead>
      <tbody>
        {data.deadlines.map(({ week, deadline }) => (
          <tr key={week}>
            <td>{weekOfSeason(week)}</td>
            <td className="help__when">
              <Time {...deadlineIn(deadline, data.zone)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Glossary() {
  return (
    <table className="help__table help__table--named help__table--stack">
      {GLOSSARY.map(({ group, terms }) => (
        <tbody key={group}>
          <tr>
            <th colSpan={2}>{group}</th>
          </tr>
          {terms.map(([term, meaning]) => (
            <tr key={term}>
              <td>{term}</td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

const TABLES = { players: PlayersTable, coach: CoachTable, buffs: BuffsTable, tiers: TiersTable, deadlines: DeadlinesTable, glossary: Glossary };

function List({ items, captainMark, check }: { items: readonly string[]; captainMark?: boolean; check?: boolean }) {
  return (
    <ul className={cx("help__list", check && "help__list--check")}>
      {items.map((item, i) => (
        <li key={item}>
          {captainMark && i === 0 && <CaptainMark size="fact" className="help__captain" />}
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The seven slots' icons, each over its name (What binds 6). */
function Slots() {
  return (
    <span className="help__slots">
      {SLOTS.map((slot) => (
        <span key={slot}>
          <RoleIcon role={slot} solid unread className="help__slot-icon" />
          {ROLE_NAME[slot]}
        </span>
      ))}
    </span>
  );
}

/**
 * A ruled list of facts. One with figures is Flol in 60 seconds' (What binds 6 and 17): a fact's name, its figure in
 * the lit column, its words, with the slots' icons or the Captain's C where the row carries them. One without is a
 * name and its words.
 */
function Facts({ facts }: { facts: readonly Fact[] }) {
  const lit = facts.some(([, , note]) => note !== undefined);
  return (
    <dl className={cx("help__facts", lit && "help__facts--lit")}>
      {facts.map(([name, value, note, mark]) => (
        <div key={name} className="help__fact">
          <dt>{name}</dt>
          {note === undefined ? (
            <dd className="help__fact-words">{value}</dd>
          ) : (
            <>
              <dd className="help__fact-figure num">{value}</dd>
              <dd className="help__fact-words">
                <span className="help__fact-line">
                  {mark === "captain" && <CaptainMark size="fact" unread className="help__captain" />}
                  {note}
                </span>
                {mark === "slots" && <Slots />}
              </dd>
            </>
          )}
        </div>
      ))}
    </dl>
  );
}

/** A worked example's piece: its words, or a rise on the green chip (What binds 14). */
const exPart = (part: ExPart, i: number) => (typeof part === "string" ? part : <span key={i} className="rise help__rise">{part.rise}</span>);

/** One piece of a guide page or a rule. */
export function BlockView({ block, data }: { block: Block; data: HelpData }) {
  if ("p" in block) return <p className="help__p">{block.p}</p>;
  if ("list" in block) return <List items={block.list} captainMark={block.captainMark} check={block.check} />;
  if ("ex" in block) return <p className="help__ex">{typeof block.ex === "string" ? block.ex : block.ex.map(exPart)}</p>;
  if ("notes" in block) return <List items={NOTES[block.notes](data.series.bestGames)} />;
  if ("facts" in block) return <Facts facts={block.facts} />;
  if ("table" in block) {
    const Table = TABLES[block.table];
    return <Table data={data} />;
  }
  const go: Go = block.link === "priceChanges" ? { to: PATHS.priceChanges } : helpGo(SCORING_RULE);
  return (
    <p className="help__p help__go">
      <ArrowLink go={go}>{LINKS[block.link]}</ArrowLink>
    </p>
  );
}
