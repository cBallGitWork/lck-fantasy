import { useId } from "react";
import { COMPETITION_TITLE, SIGNED_IN } from "../../fixtures/week3";
import { Backdrop, cx, GoLink, PageFrame, SectionHead, TabPanel, Tabs } from "../../parts";
import { helpGo, RULES_HASH, SCREEN_NAME } from "../../paths";
import { BlockView } from "./Blocks";
import type { HelpData } from "./facts";
import { GUIDE, INTRO } from "./guide/words";
import { FIRST_RULE, RULES } from "./rules/words";
import { MENU_TITLE, pageTitle, TAB_NAMES, TABS, type HelpTab, type Item } from "./words";

/** What a link's hash opens: a guide page on Help, or a rule open on Rules. Anything else is the guide's first page. */
type HelpView = { tab: "Help"; page: Item } | { tab: "Rules"; open: string };

const RULE_IDS = new Set(RULES.flatMap((group) => group.items.map((item) => item.id)));

/** Rules' groups as places to jump to: each group's name, and its first rule's id. */
const GROUPS = RULES.map(({ group, items }) => ({ id: items[0]?.id ?? RULES_HASH, label: group, ids: items.map((item) => item.id) }));

export function viewOf(hash: string): HelpView {
  if (hash === RULES_HASH) return { tab: "Rules", open: FIRST_RULE };
  if (RULE_IDS.has(hash)) return { tab: "Rules", open: hash };
  const page = GUIDE.find((item) => item.id === hash) ?? GUIDE[0];
  if (!page) throw new Error("Help's guide has no pages.");
  return { tab: "Help", page };
}

/** The head (What binds 1 and 16): `Help` at the left, the competition's name at the right on the region's backdrop. No figure. */
function HelpHead() {
  return (
    <header className="help__head">
      <Backdrop className="help__backdrop" />
      <h1 className="help__title">{SCREEN_NAME.help}</h1>
      <p className="help__comp display-face">{COMPETITION_TITLE}</p>
    </header>
  );
}

/** Rules' seven groups as quiet links at the right of the tabs' line (What binds 9): each moves the page to its group. */
function JumpLinks() {
  return (
    <nav className="help__jump" aria-label={TAB_NAMES.Rules}>
      {GROUPS.map((group) => (
        <GoLink key={group.id} go={helpGo(group.id)} className="help__jump-link hover-line">
          {group.label}
        </GoLink>
      ))}
    </nav>
  );
}

/**
 * The narrow window's one picker under the tabs (What binds 16): `HELP` and the page's name, or `RULES` and the
 * group's, with a caret. It lists the guide's pages on Help and the groups on Rules, and stays at the top of the
 * screen as the page scrolls.
 */
function Picker({ view, onPick }: { view: HelpView; onPick?: (id: string) => void }) {
  const lines = view.tab === "Help" ? GUIDE.map((item) => ({ id: item.id, label: item.title })) : GROUPS;
  const chosen = view.tab === "Help" ? view.page.id : (GROUPS.find((group) => group.ids.includes(view.open))?.id ?? RULES_HASH);
  return (
    <div className="help__pick">
      <label className={cx("help__pick-key quiet-box", view.tab === "Rules" && "help__pick-key--rules")}>
        <span className="help__pick-tab">{TAB_NAMES[view.tab]}</span>
        <select className="help__pick-select" aria-label={view.tab === "Help" ? MENU_TITLE : TAB_NAMES.Rules} value={chosen} onChange={(change) => onPick?.(change.target.value)}>
          {lines.map((line) => (
            <option key={line.id} value={line.id}>
              {line.label}
            </option>
          ))}
        </select>
        <span className="help__pick-caret" aria-hidden="true" />
      </label>
    </div>
  );
}

/** Back and Next under a page of the guide (What binds 7): links, never keys; the first page has Next only. */
function Pager({ back, next }: { back?: Item; next?: Item }) {
  return (
    <nav className="help__pager">
      {back && (
        <GoLink go={helpGo(back.id)} className="help__pager-link hit-target">
          ‹ {pageTitle(back)}
        </GoLink>
      )}
      {next && (
        <GoLink go={helpGo(next.id)} className="help__pager-link help__pager-link--next hit-target">
          {pageTitle(next)} ›
        </GoLink>
      )}
    </nav>
  );
}

/** The Help menu (What binds 5): the guide's eleven pages, the seven steps numbered; the page you are on in bold ink, the rest quiet. */
function Menu({ page }: { page: Item }) {
  return (
    <aside className="help__menu">
      <SectionHead band className="help__section">{MENU_TITLE}</SectionHead>
      <ol>
        {GUIDE.map((item) => (
          <li key={item.id}>
            <GoLink go={helpGo(item.id)} className={cx("help__menu-line", item === page && "help__menu-line--on")} current={item === page}>
              {item.step !== undefined && <i className="help__step num">{item.step}</i>}
              {item.title}
            </GoLink>
          </li>
        ))}
      </ol>
    </aside>
  );
}

/** The Help tab (What binds 3 and 4): the intro across both columns on the first page only, then one page of the guide beside the Help menu. */
function Guide({ page, data }: { page: Item; data: HelpData }) {
  const at = GUIDE.indexOf(page);
  return (
    <>
      {at === 0 && (
        <div className="help__intro">
          <p className="help__intro-big">{INTRO.big}</p>
          <p>{INTRO.rest}</p>
        </div>
      )}
      <div className="help__cols">
        <article className="help__page">
          <SectionHead band className="help__section">{pageTitle(page)}</SectionHead>
          {page.blocks.map((block, i) => (
            <BlockView key={i} block={block} data={data} />
          ))}
          <Pager back={GUIDE[at - 1]} next={GUIDE[at + 1]} />
        </article>
        <Menu page={page} />
      </div>
    </>
  );
}

/** Rules (What binds 8): every rule in its group, a group's name over its items, each opening and closing; the one asked for starts open. */
function RulesList({ open, data }: { open: string; data: HelpData }) {
  return RULES.map(({ group, items }) => (
    <section key={group} className="help__group">
      <SectionHead band className="help__section">{group}</SectionHead>
      {items.map((item) => (
        <details key={item.id} id={item.id} className="help__rule" open={item.id === open}>
          <summary className="help__rule-title">{item.title}</summary>
          <div className="help__rule-body">
            {item.blocks.map((block, i) => (
              <BlockView key={i} block={block} data={data} />
            ))}
          </div>
        </details>
      ))}
    </section>
  ));
}

/**
 * Help, as FPL's (spec/12, Help; docs/design/approved/help/): two tabs on the second line of nav. Help is the guide,
 * one page at a time beside the Help menu, with Back and Next; Rules is every rule in seven groups that open and
 * close, the groups' names at the tabs' right. The hash picks the page or the rule: `/help#prices` opens Player
 * prices. On a narrow window one picker stands in for the menu's place and the groups' names.
 */
export function HelpPage({
  hash,
  data,
  account = SIGNED_IN,
  onTab,
  onPick,
}: {
  hash: string;
  data: HelpData;
  account?: string | null;
  onTab?: (tab: HelpTab) => void;
  /** The picker's choice: a guide page's id, or a group's first rule's. */
  onPick?: (id: string) => void;
}) {
  const tabsId = useId();
  const view = viewOf(hash);
  return (
    <PageFrame screen="help" active={view.tab === "Rules" ? "rules" : undefined} account={account}>
      <HelpHead />
      <div className="help__bar">
        <Tabs id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={view.tab} onChoose={onTab} label={SCREEN_NAME.help} display />
        <div className="help__bar-rest">{view.tab === "Rules" && <JumpLinks />}</div>
      </div>
      <Picker view={view} onPick={onPick} />
      <TabPanel id={tabsId} className="help">
        {view.tab === "Help" ? <Guide page={view.page} data={data} /> : <RulesList key={view.open} open={view.open} data={data} />}
      </TabPanel>
    </PageFrame>
  );
}
