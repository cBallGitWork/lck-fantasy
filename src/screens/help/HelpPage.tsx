import { useId, type MouseEvent } from "react";
import { COMPETITION_TITLE, SIGNED_IN } from "../../fixtures/week3";
import { Backdrop, cx, GoLink, PageFrame, SectionHead, TabPanel, Tabs } from "../../parts";
import { helpGo, RULES_HASH, SCREEN_NAME } from "../../paths";
import { BlockView } from "./Blocks";
import type { HelpData } from "./facts";
import { GUIDE, INTRO } from "./guide/words";
import { bringToView, useSectionInView } from "./inView";
import { RulesList } from "./rules/RulesList";
import { MOVED, RULES } from "./rules/words";
import { MENU_TITLE, PAGE_NAME, pageTitle, TAB_NAMES, TABS, type HelpTab, type Item } from "./words";

/** What a link's hash opens: a guide page on How to play, or Rules, at a section or a rule where it names one. Anything else is the guide's first page. */
type HelpView = { tab: "Help"; page: Item } | { tab: "Rules"; at: string | null };

const SECTION_IDS = RULES.map(({ id }) => id);
const RULES_PLACES = new Set(RULES.flatMap(({ id, columns }) => [id, ...columns.flat().map((rule) => rule.id)]));

export function viewOf(hash: string): HelpView {
  if (hash === RULES_HASH) return { tab: "Rules", at: null };
  const at = MOVED[hash] ?? hash;
  if (RULES_PLACES.has(at)) return { tab: "Rules", at };
  const page = GUIDE.find((item) => item.id === hash) ?? GUIDE[0];
  if (!page) throw new Error("Help's guide has no pages.");
  return { tab: "Help", page };
}

/** The head (What binds 1 and 16): the tab's page at the left, the competition's name at the right on the region's backdrop. No figure. */
function HelpHead({ tab }: { tab: HelpTab }) {
  return (
    <header className="help__head">
      <Backdrop className="help__backdrop" />
      <h1 className="help__title">{PAGE_NAME[tab]}</h1>
      <p className="help__comp display-face">{COMPETITION_TITLE}</p>
    </header>
  );
}

/** A plain click on a place the address already names moves nothing by itself, so the page goes there. A new tab's click is left alone. */
const goThere = (id: string) => (click: MouseEvent) => {
  if (!click.metaKey && !click.ctrlKey && !click.shiftKey) bringToView(id);
};

/** Rules' eight sections down the left (What binds 9), the one in view underlined with its rules under it. */
function SideList({ current }: { current: string }) {
  return (
    <nav className="help__side" aria-label={TAB_NAMES.Rules}>
      {RULES.map(({ id, title, columns }) => (
        <div key={id}>
          <GoLink go={helpGo(id)} onClick={goThere(id)} className={cx("help__side-section", id === current && "help__side-section--on")}>
            {title}
          </GoLink>
          {id === current &&
            columns.flat().map((rule) => (
              <GoLink key={rule.id} go={helpGo(rule.id)} onClick={goThere(rule.id)} className="help__side-rule hover-line">
                {rule.title}
              </GoLink>
            ))}
        </div>
      ))}
    </nav>
  );
}

/**
 * The narrow window's one picker under the tabs (What binds 16), which stays at the top of the screen as the page
 * scrolls: the guide's pages on How to play; on Rules its sections, showing the one in view.
 */
function Picker({ view, section, onPick }: { view: HelpView; section: string; onPick?: (id: string) => void }) {
  const lines = view.tab === "Help" ? GUIDE.map((item) => ({ id: item.id, label: item.title })) : RULES.map(({ id, title }) => ({ id, label: title }));
  return (
    <div className="help__pick">
      <label className="help__pick-key quiet-box">
        <select
          className="help__pick-select"
          aria-label={view.tab === "Help" ? MENU_TITLE : TAB_NAMES.Rules}
          value={view.tab === "Help" ? view.page.id : section}
          onChange={(change) => onPick?.(change.target.value)}
        >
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

/** How to play (What binds 3 and 4): the intro across both columns on the first page only, then one page of the guide beside the Help menu. */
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

/**
 * Help, as FPL's (spec/12, Help; docs/design/approved/help/): two tabs. Rules is every rule, open, in eight sections
 * beside a list of them; How to play is the guide, one page at a time beside its menu, with Back and Next. The hash
 * picks the page or the rule: `/help#prices` lands on Player prices. On a narrow window one picker stands in for the
 * list and the menu.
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
  /** The picker's choice: a guide page's id, or a section's. */
  onPick?: (id: string) => void;
}) {
  const tabsId = useId();
  const view = viewOf(hash);
  const section = useSectionInView(SECTION_IDS, view.tab === "Rules");
  return (
    <PageFrame screen="help" active={view.tab === "Rules" ? "rules" : undefined} account={account}>
      <HelpHead tab={view.tab} />
      <div className="help__bar">
        <Tabs id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={view.tab} onChoose={onTab} label={SCREEN_NAME.help} display />
        <div className="help__bar-rest" />
      </div>
      <Picker view={view} section={section} onPick={onPick} />
      <TabPanel id={tabsId} className="help">
        {view.tab === "Help" ? (
          <Guide page={view.page} data={data} />
        ) : (
          <div className="help__rules">
            <SideList current={section} />
            <RulesList data={data} />
          </div>
        )}
      </TabPanel>
    </PageFrame>
  );
}
