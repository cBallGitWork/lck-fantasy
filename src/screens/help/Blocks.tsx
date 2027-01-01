import { BUFFS } from "../../fixtures/week3";
import { CaptainMark, cx, ArrowLink } from "../../parts";
import { helpGo, PATHS, type Go } from "../../paths";
import { ROLE_NAME, RoleIcon, type SlotKey } from "../../rift";
import type { HelpData } from "./facts";
import { GLOSSARY } from "./guide/words";
import { Shown } from "./rules/Shown";
import { SCORING_RULE } from "./rules/words";
import { BUFF_HEADS, BUFF_LIKE, buffDoes, LINKS, type Block, type ExPart, type Fact } from "./words";

/** The seven starting slots, in the lineup's order. */
export const SLOTS = Object.keys(ROLE_NAME) as SlotKey[];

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

const TABLES = { buffs: BuffsTable, glossary: Glossary };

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
  if ("p" in block)
    return (
      <p className="help__p">
        {block.lead && <b className="help__lead">{block.lead} </b>}
        {block.p}
      </p>
    );
  if ("steps" in block)
    return (
      <ol className="help__order">
        {block.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    );
  if ("shown" in block) return <Shown what={block.shown} data={data} />;
  if ("list" in block) return <List items={block.list} captainMark={block.captainMark} check={block.check} />;
  if ("ex" in block) return <p className="help__ex">{typeof block.ex === "string" ? block.ex : block.ex.map(exPart)}</p>;
  if ("facts" in block) return <Facts facts={block.facts} />;
  if ("table" in block) {
    const Table = TABLES[block.table];
    return <Table />;
  }
  const go: Go = block.link === "priceChanges" ? { to: PATHS.priceChanges } : helpGo(SCORING_RULE);
  return (
    <p className="help__p help__go">
      <ArrowLink go={go}>{LINKS[block.link]}</ArrowLink>
    </p>
  );
}
