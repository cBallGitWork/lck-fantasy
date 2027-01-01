import { COPY, copyText, SectionHead, useCopied } from "../../../parts";
import { addressOf, helpGo } from "../../../paths";
import { BlockView } from "../Blocks";
import type { HelpData } from "../facts";
import type { Item } from "../words";
import { HeroOf } from "./Heroes";
import { copyRule, RULES } from "./words";

/** A rule's whole address, as its link mark copies it. */
const ruleLink = (id: string) => new URL(addressOf(helpGo(id)), location.origin).href;

/** The link mark beside a rule's name: it copies the rule's address, then says so for a moment. */
function CopyMark({ rule }: { rule: Item }) {
  const { result, press } = useCopied(() => copyText(COPY.link, ruleLink(rule.id)));
  return (
    <>
      <button type="button" className="help__copy" aria-label={copyRule(COPY.link, rule.title)} onClick={press}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M8 12l4-4M9 5.5l1.8-1.8a3.6 3.6 0 0 1 5.1 5.1L14 10.7M11 14.5l-1.8 1.8a3.6 3.6 0 0 1-5.1-5.1L6 9.3" />
        </svg>
      </button>
      <span className="help__copied" role="status">
        {result && COPY[result]}
      </span>
    </>
  );
}

const Rule = ({ rule, data }: { rule: Item; data: HelpData }) => (
  <article id={rule.id} className="help__rule">
    <div className="help__rule-head">
      <h3 className="help__rule-title">{rule.title}</h3>
      <CopyMark rule={rule} />
    </div>
    {rule.blocks.map((block, i) => (
      <BlockView key={i} block={block} data={data} />
    ))}
  </article>
);

/** Every rule, open (What binds 8): a section's head, its rule shown, then its rules in one column or two. */
export const RulesList = ({ data }: { data: HelpData }) => (
  <div>
    {RULES.map(({ id, title, hero, columns }) => (
      <section key={id} id={id} className="help__group">
        <SectionHead band>{title}</SectionHead>
        <HeroOf hero={hero} data={data} />
        <div className={columns.length > 1 ? "help__columns help__columns--two" : "help__columns"}>
          {columns.map((rules) => (
            <div key={rules[0]?.id}>
              {rules.map((rule) => (
                <Rule key={rule.id} rule={rule} data={data} />
              ))}
            </div>
          ))}
        </div>
      </section>
    ))}
  </div>
);
