// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test, vi } from "vitest";
import { SAMPLE_MANAGER, WEEK4_DEADLINE } from "../fixtures/week3";
import { cssFile, cssRule } from "../testing/css";
import { html, text } from "../testing/render";
import { given } from "../testing/steps";
import {
  Deadline,
  Empty,
  ErrorState,
  Field,
  ArrowLink,
  Loading,
  MainAction,
  Yours,
  FootBar,
  RegionBadge,
  Menu,
  Modal,
  OutlinedKey,
  PageFrame,
  PageHead,
  Placeholder,
  RIOT_NOTICE,
  SideSection,
  TabPanel,
  Tabs,
  Tag,
  Time,
  Toast,
  TopBar,
  ViewToggle,
} from ".";
import { Logo } from "./display/Logo";

describe("top bar", () => {
  test("opens with Flol's logo, drawn and unread, its name said once, linked to Home (approved/logo/)", () => {
    const out = html(<TopBar account={null} />);
    expect(out).toMatch(/<a class="top-bar__word[^>]*href="\/"[^>]*><span class="logo"><svg class="logo__drawn"[^>]*aria-hidden="true">[\s\S]*?<\/svg><span class="unseen">Flol<\/span><\/span><\/a>/);
  });

  test("its logo is the approved drawing, line for line (approved/logo/logo.svg)", () => {
    const drawn = readFileSync("docs/design/approved/logo/logo.svg", "utf8").match(/<path[^>]* d="([^"]+)"/)?.[1];
    expect(drawn).toBeDefined();
    expect(html(<Logo />)).toContain(`d="${drawn}"`);
  });

  test("names Flol, the eight pages in order, Rules and the account, with no sponsor and no folded menu; the league's page reads as its league, LCK (Craig, 24 Dec 2026)", () => {
    const out = text(<TopBar active="points" account={SAMPLE_MANAGER.team} />);
    expect(out).toBe("FlolHomePick TeamTransfersPointsLeaguesStatsLCKLiveRulesBaron Steal FC ▾");
  });

  test("marks the active item", () => {
    const out = html(<TopBar active="leagues" account={SAMPLE_MANAGER.team} />);
    expect(out).toMatch(/aria-current="page"[^>]*>Leagues/);
    expect(out).toContain('href="/leagues"');
  });

  test("Live carries its dot only while a series is live (UI-012)", () => {
    expect(html(<TopBar account={SAMPLE_MANAGER.team} seriesLive />)).toContain("top-bar__item--live");
    expect(html(<TopBar account={SAMPLE_MANAGER.team} />)).not.toContain("top-bar__item--live");
  });

  test("Rules opens Help's Rules tab, and is marked there and not on the guide (Craig, 24 Dec 2026)", () => {
    expect(html(<TopBar account={SAMPLE_MANAGER.team} />)).toMatch(/href="\/help#rules"[^>]*>Rules/);
    expect(html(<TopBar active="rules" account={SAMPLE_MANAGER.team} />)).toMatch(/aria-current="page"[^>]*>Rules/);
  });

  test("a visitor's bar: Stats, the league's page and Rules, then Log in (front door picture; spec/16; Craig, 24 Dec 2026)", () => {
    expect(text(<TopBar account={null} />)).toBe("FlolStatsLCKRulesLog in ›");
  });

  test("an admin has Admin last, with a team or without; nobody else has it (Craig, 24 Dec 2026)", () => {
    const out = html(<TopBar active="admin" account={SAMPLE_MANAGER.team} admin />);
    expect(out).toMatch(/href="\/admin"[^>]*aria-current="page"[^>]*>Admin|aria-current="page"[^>]*href="\/admin"[^>]*>Admin/);
    expect(text(<TopBar account={SAMPLE_MANAGER.team} admin />)).toContain("LiveRulesAdminBaron Steal FC");
    expect(text(<TopBar account={null} admin />)).toContain("LCKRulesAdminLog in");
    expect(text(<TopBar account={SAMPLE_MANAGER.team} />)).not.toContain("Admin");
  });

  test("opens the account menu when it has items", () => {
    const out = html(<TopBar account={SAMPLE_MANAGER.team} accountMenu={[{ label: "Settings", go: { to: "/settings" } }]} />);
    expect(out).toContain('aria-expanded="false"');
    expect(text(<TopBar account={SAMPLE_MANAGER.team} accountMenu={[{ label: "Settings", go: { to: "/settings" } }]} />)).toContain("Baron Steal FC ▾");
  });

  test("a long team name is cut and its ▾ is not: they are two pieces, and the name alone gives way (Craig, 31 Dec 2026)", () => {
    const out = html(<TopBar account="Fakerfaker plays top" />);
    expect(out).toMatch(/<span class="top-bar__name">Fakerfaker plays top<\/span> <span aria-hidden="true">▾<\/span>/);
    expect(cssRule(cssFile(import.meta.dirname, "frame/TopBar.css"), ".top-bar__name")).toContain("text-overflow: ellipsis;");
  });
});

test("page head shows title, week, key figure, tags and up to three figures", () => {
  const head = (
    <PageHead
      title={SAMPLE_MANAGER.team}
      week={{ label: "Split 1 · Week 3", prev: { to: "/points" } }}
      figure={94}
      tags={<Tag kind="notFinal">Not final</Tag>}
      figures={[
        { label: "Average", value: 74 },
        { label: "Highest", value: 131, go: { to: "/leagues" } },
      ]}
    />
  );
  const out = text(head);
  for (const part of ["Baron Steal FC", "Split 1 · Week 3", "94", "Not final", "Average 74", "Highest 131›"]) {
    expect(out).toContain(part);
  }
  const four = [1, 2, 3, 4].map((n) => ({ label: `F${n}`, value: n }));
  expect(() => html(<PageHead title="Stats" figures={four} />)).toThrow("up to three");
});

test("a tag is plain, Live filled, or Not final dashed", () => {
  expect(html(<Tag>Bo3</Tag>)).toBe('<span class="tag">Bo3</span>');
  expect(html(<Tag kind="live">Live</Tag>)).toContain("tag--live");
  expect(html(<Tag kind="notFinal">Not final</Tag>)).toContain("tag--not-final");
});

test("view toggle and tabs mark the chosen one", () => {
  const toggle = html(<ViewToggle options={["Rift view", "Card view"]} chosen="Card view" />);
  expect(toggle).toContain('aria-pressed="true">Card view');
  expect(toggle).toContain('aria-pressed="false">Rift view');
});

test("tabs are a tab list whose chosen tab names the panel it controls", () => {
  const out = html(
    <>
      <Tabs id="t" tabs={["Players", "Coaches"]} chosen="Players" label="Players or coaches" />
      <TabPanel id="t">Table</TabPanel>
    </>,
  );
  expect(out).toContain('role="tablist" aria-label="Players or coaches"');
  expect(out).toContain('role="tab" id="t-tab" class="tabs__tab key-bare tabs__tab--on" aria-selected="true" aria-controls="t-panel">Players');
  expect(out).toContain('role="tab" class="tabs__tab key-bare" aria-selected="false" aria-controls="t-panel">Coaches');
  expect(out).toContain('<div role="tabpanel" id="t-panel" aria-labelledby="t-tab">Table</div>');
});

test("a page's own tabs can be in display capitals", () => {
  expect(html(<Tabs id="t" tabs={["History"]} chosen="History" display />)).toContain('class="tabs tabs--display"');
  expect(html(<Tabs id="t" tabs={["History"]} chosen="History" />)).toContain('class="tabs"');
});

test("a tab shows its name and is chosen by its id, so a word can change alone", () => {
  const onChoose = vi.fn();
  const tabs = Tabs({ id: "t", tabs: ["players", "coaches"], nameOf: (tab) => ({ players: "Pros", coaches: "Staff" })[tab], chosen: "coaches", onChoose });
  expect(html(tabs)).toMatch(/aria-selected="false"[^>]*>Pros<.*aria-selected="true"[^>]*>Staff</);
  given(tabs, "button").onClick?.({} as never);
  expect(onChoose).toHaveBeenCalledWith("players");
});

test("a toggle's key can show more than a word", () => {
  const out = html(<ViewToggle options={[{ value: "mid", label: <i>Mid</i> }, "All"]} chosen="mid" />);
  expect(out).toContain('aria-pressed="true"><i>Mid</i>');
});

test("a link ends with ›, and one leaving Flol with ↗", () => {
  expect(text(<ArrowLink go={{ to: "/stats" }}>Full stats</ArrowLink>)).toBe("Full stats ›");
  expect(html(<ArrowLink go={{ to: "/series/$seriesId", params: { seriesId: "w3 sat" } }}>Series</ArrowLink>)).toContain(
    'href="/series/w3%20sat"',
  );
  const out = html(<ArrowLink out="https://sheepesports.com">More on Sheep Esports</ArrowLink>);
  expect(out).toContain("↗");
  expect(out).toContain('target="_blank"');
});

test("deadline and time show your time alone, with no zone and no league time (Craig, 19 Nov 2026)", () => {
  expect(text(<Deadline {...WEEK4_DEADLINE} />)).toBe("Deadline Wed 20 Jan 7:45am 3d 19h 35m");
  expect(text(<Time local="Sat 10:00pm" />)).toBe("Sat 10:00pm");
});

test("the phone's foot bar is a named group of the page's keys", () => {
  expect(html(<FootBar label="Team">keys</FootBar>)).toBe('<div class="foot-bar" role="group" aria-label="Team">keys</div>');
});

test("a region's small badge is fixed artwork, never read out: the LCK's star, the LEC's shield", () => {
  const lck = html(<RegionBadge region="lck" />);
  const lec = html(<RegionBadge region="lec" />);
  for (const badge of [lck, lec]) expect(badge).toMatch(/^<svg class="region-badge" viewBox="0 0 120 120" aria-hidden="true">/);
  expect(lck.match(/<polygon /g)).toHaveLength(1);
  expect(lec).toContain("<path ");
});

test("yours is said to a screen reader and draws nothing itself: no dot", () => {
  expect(html(<Yours />)).toBe('<span class="unseen" role="img" aria-label="Your player"></span>');
});

test("a side section has its title and note", () => {
  expect(text(<SideSection title="Following" note="3 of 50">x</SideSection>)).toBe("Following3 of 50x");
});

test("a modal names itself, has ✕, and is a card or a sheet", () => {
  const out = html(
    <Modal kind="sheet" title="Create a league" onClose={() => {}}>
      <Field label="Name" defaultValue="Office Rift" aside="11 / 30" />
    </Modal>,
  );
  expect(out).toContain('role="dialog"');
  expect(out).toContain('aria-label="Create a league"');
  expect(out).toContain("modal__box--sheet");
  expect(out).toContain("✕");
});

test("a full modal is the full card's sheet: its top row holds the name it is given, then Close as a quiet key", () => {
  const onClose = vi.fn();
  const out = html(<Modal kind="full" title="T1 Faker" name={<b>T1 Faker</b>} onClose={onClose}>x</Modal>);
  expect(out).toContain('<div class="modal modal--full">');
  expect(out).toContain('<div class="modal__box modal__box--full" role="dialog" aria-modal="true" aria-label="T1 Faker">');
  expect(out).toContain('<div class="modal__top"><span class="modal__name"><b>T1 Faker</b></span><button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box">Close <span aria-hidden="true">✕</span></button></div>');
  expect(html(<Modal kind="sheet" title="Faker" onClose={onClose}>x</Modal>)).not.toMatch(/modal__top|modal--full/);
});

test("a wide full modal is Compare's sheet, with a key of its own before Close in the phone's top row", () => {
  const out = html(<Modal kind="full" wide title="T1 Faker v GEN Chovy" name="T1 Faker" act={<OutlinedKey low>Change</OutlinedKey>} onClose={() => {}}>x</Modal>);
  expect(out).toContain('class="modal__box modal__box--full modal__box--wide"');
  expect(out).toContain('<span class="modal__name">T1 Faker</span><span class="modal__act"><button type="button" class="outlined-key key-outlined outlined-key--low">Change</button></span><button');
  expect(html(<Modal kind="full" title="T1 Faker" onClose={() => {}}>x</Modal>)).not.toMatch(/modal__act|modal__box--wide/);
});

test("a quiet key is an outlined key on its tinted bar", () => {
  expect(html(<OutlinedKey quiet>Sell</OutlinedKey>)).toBe('<button type="button" class="outlined-key key-outlined outlined-key--quiet quiet-box">Sell</button>');
  expect(html(<OutlinedKey>Sell</OutlinedKey>)).not.toContain("outlined-key--quiet");
});

test("a sheet with a line under its title has both on the band's colour, in its own frame", () => {
  expect(html(<Modal kind="sheet" title="Confirm" onClose={() => {}} head="Week 4">x</Modal>)).toMatch(/modal__box--banded.*modal__head-title[^>]*>Confirm<.*modal__head-line[^>]*>Week 4</);
  expect(html(<Modal kind="sheet" title="Confirm" onClose={() => {}}>x</Modal>)).not.toMatch(/modal__box--banded|modal__head/);
});

test("a toast shows its message, and leaves saying it to the page's one live region", () => {
  const out = html(<Toast message="Kingen added" n={1} onDone={() => {}} />);
  expect(out).not.toContain('role="status"');
  expect(out).toContain('aria-hidden="true"');
  expect(out).toContain("Kingen added");
});

test("a form field has its label above and an error under it", () => {
  const out = html(<Field label="Team name" error="Taken" />);
  expect(out.indexOf("Team name")).toBeLessThan(out.indexOf("<input"));
  expect(out).toContain('aria-invalid="true"');
  expect(text(<Field label="Team name" error="Taken" />)).toBe("Team nameTaken");
});

test("the main action is one filled key, disabled with its reason", () => {
  expect(text(<MainAction>Save team</MainAction>)).toBe("Save team");
  const off = html(<MainAction disabledReason="No changes">Save team</MainAction>);
  expect(off).toContain("No changes");
  expect(off).toContain('class="main-action__key key-off" disabled=""');
  expect(html(<MainAction>Save team</MainAction>)).not.toContain("key-off");
  expect(text(<OutlinedKey>Join a league</OutlinedKey>)).toBe("Join a league");
  const keyOff = html(<OutlinedKey disabledReason="League full">Join a league</OutlinedKey>);
  expect(keyOff).toContain('class="outlined-key key-outlined key-off" disabled=""');
  expect(text(<OutlinedKey disabledReason="League full">Join a league</OutlinedKey>)).toBe("Join a leagueLeague full");
});

test("a menu is a key that opens its list", () => {
  const out = html(<Menu label="Admin ▾" items={[{ label: "Rename", onChoose: () => {} }, { label: "Delete league…", onChoose: () => {}, apart: true }]} />);
  expect(out).toContain('aria-expanded="false"');
  expect(out).toContain("Admin ▾");
});

test("a menu's item that is off can't be chosen, as a stream not live under More ▾ (spec/12-pages.md:181, UI-085)", () => {
  const items = [{ label: "LCK · English", onChoose: () => {} }, { label: "Kameto · Français", onChoose: () => {}, off: true }];
  const out = html(<Menu label="More ▾" startOpen items={items} />);
  expect(out).toMatch(/menu__item--off" disabled="">Kameto · Français/);
  expect(out).not.toMatch(/disabled="">LCK · English/);
});

test("a menu's list ends level with its key's right, or starts level with its left for a key at the left of a phone", () => {
  const items = [{ label: "Points", onChoose: () => {} }];
  expect(html(<Menu label="Sort" startOpen items={items} />)).toContain('class="menu__list"');
  expect(html(<Menu label="Sort" startOpen fromLeft items={items} />)).toContain('class="menu__list menu__list--from-left"');
  const css = cssFile(import.meta.dirname, "controls/Menu.css");
  expect(cssRule(css, ".menu__list")).toContain("right: 0;");
  expect(cssRule(css, ".menu__list--from-left")).toMatch(/right: auto;\s*left: 0;/);
});

test("loading draws bars, empty a title and a line, error a title, a line and Try again", () => {
  expect(html(<Loading rows={2} />).match(/state-loading__bar/g)).toHaveLength(2);
  expect(text(<Empty title="No moves yet" />)).toBe("No moves yet");
  expect(text(<ErrorState title="Couldn't load" line="The server didn't answer." onRetry={() => {}} />)).toBe(
    "Couldn't loadThe server didn't answer.Try again ›",
  );
});

test("a placeholder is one word, at the theme's width when given one", () => {
  expect(text(<Placeholder word="Photo" />)).toBe("Photo");
  expect(html(<Placeholder word="Photo" width="cardPhoto" />)).toContain("width:var(--m-card-photo)");
});

test("the page frame puts the side column after the main", () => {
  const right = html(
    <PageFrame screen="points" active="points" account={SAMPLE_MANAGER.team} side={<p>side</p>}>
      <p>main</p>
    </PageFrame>,
  );
  expect(right.indexOf("main")).toBeLessThan(right.indexOf("side</p>"));
  expect(right).toContain("page-frame--two");
  expect(right).toContain('data-screen="points"');
});

test("every page's foot is Riot's Legal Jibber Jabber notice, then Help, Privacy and Terms, after the page (spec/13; plate.md, Frame)", () => {
  const out = text(
    <PageFrame screen="points" account={null}>
      <p>main</p>
    </PageFrame>,
  );
  expect(out.endsWith(`main${RIOT_NOTICE}HelpPrivacyTerms`)).toBe(true);
  expect(RIOT_NOTICE).toBe(
    `Flol was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.`,
  );
});
