// @vitest-environment node
import { expect, test } from "vitest";
import { rememberedView, VIEW_KEYS } from "../../parts";
import { PATHS, pickTeamSwapping } from "../../paths";
import { cssFile, cssRule } from "../../testing/css";
import { expectInOrder, hovers, html, htmlAt, text } from "../../testing/render";
import { blockedStorage, chosenView, keptStorage, stubStorage } from "../../testing/storage";
import { PICK_TEAM_DATA, PICK_TEAM_STATES, SAVED_TEAM } from "./fixtures";
import { changeCount, pickNews, swapIds, type PickAction, type PickState } from "./model";
import { PickTeamView } from "./PickTeam";
import { keepView, keptView } from "./views";
import { NONE_TAPPED, playerOf, reduce, RIFT_NONE_TAPPED, run, SLOTS_SWAP, view } from "./pick-team.setup";

const roleOf = (id: string) => playerOf(id).role;

/** The buffs, each its name, state and key; what it does is its hover. */
const BUFFS = ["Buffs", "Bench Boost", "Available", "Play", "Double Captain", "Available", "Play"];

/** The week's series, a column a day: each day, then its series mirrored about their times. */
const SERIES = ["Week 4 series", "Wed", "HLE8:00amDK", "T110:30amKT", "Thu", "GEN8:00amBRO", "NS10:30amDNS", "Fri", "KRX8:00amBFX", "DK10:30amKT", "Sat", "T18:00amGEN", "HLE10:30amNS", "Sun", "BRO8:00amBFX", "KRX10:30amDNS"];

const FAKER_CARD = ["T1 Faker", "Mid", "₩18.5m", "₩0.5m", "Among 10 mids", "Form18.32nd", "Owned46%1st", "Season552nd", "Last 3 series", "BFX11", "HLE12", "DK5", "CCaptain", "Full card ›"];

/** How many slots wear each state after a tap. */
const slotStates = (markup: string) => ({
  tapped: markup.match(/starter-slot--tapped/g)?.length ?? 0,
  swap: markup.match(/starter-slot--swap/g)?.length ?? 0,
  lowered: markup.match(/starter-slot--lowered/g)?.length ?? 0,
});

/** How many of the Rift's and the bench's tiles wear each state after a tap. */
const tileStates = (markup: string) => ({
  selected: markup.match(/tile--selected/g)?.length ?? 0,
  fit: markup.match(/tile--fit/g)?.length ?? 0,
  dim: markup.match(/tile--dim/g)?.length ?? 0,
});

/** The page from the tapped player's card on: the card, the buffs and the save bar, the same in both views. */
const besideTheSquad = (markup: string) => markup.slice(markup.indexOf('class="pick-team__side"'));

test("Rift view, Faker tapped, no changes: the seven starters on the Rift, one a lane, the bench beside it, on the new page", () => {
  const out = text(view(PICK_TEAM_STATES.pick));
  expectInOrder(out, [
    "Pick Team",
    "Week 4",
    "Rift view",
    "Slots view",
    "Deadline Wed 7:45am",
    "3d 19h 35m",
    "TopHLE Zeusv DK, NS",
    "JungleGEN Canyonv BRO, T1",
    "MidCT1 Fakerv KT, GEN",
    "BotGEN Rulerv BRO, T1",
    "SupportHLE Delightv DK, NS",
    "FlexDK Siwoov HLE, KT",
    "CoachT1 kkOmav KT, GEN",
    "Bench",
    "1. Mid",
    "KT Bddv T1, DK",
    "2. Jungle",
    "KT Cuzzv T1, DK",
    ...SERIES,
    ...FAKER_CARD,
    ...BUFFS,
    "No changes",
    "Save team",
    "Reset",
  ]);
  const markup = html(view(PICK_TEAM_STATES.pick));
  // The Rift's own drawing and tiles, each of the seven under his slot's strip, the bench's two under their order; no slot of the other view.
  expect(markup.match(/class="rift-map"/g)).toHaveLength(1);
  expect(markup.match(/class="tile__slot/g)).toHaveLength(7);
  expect(markup.match(/class="tile tile--bench/g)).toHaveLength(2);
  expect(markup).not.toMatch(/starter-slot|pick-team__slots|class="lineup/);
  // Faker tapped: Bdd, the bench mid, is lit to swap with him; the Flex plays Top, so isn't; the other six starters and Cuzz dim.
  expect(tileStates(markup)).toEqual({ selected: 1, fit: 1, dim: 7 });
  expect(markup.match(/tile--bench tile--fit/g)).toHaveLength(1);
  // One C, on the Captain's tile; his news a warning triangle on his slot's strip.
  expect(markup.match(/class="mark-badge /g)).toHaveLength(1);
  expect(markup.match(/class="tile__flag" role="img" aria-label="Not starting"/g)).toHaveLength(1);
  expect(out).not.toMatch(/[\uAC00-\uD7A3]/);
});

test("both views keep the new page round the squad: the head, the tapped player's short card, the buffs as rows, and the save bar pinned to the foot", () => {
  const rift = html(view(PICK_TEAM_STATES.pick));
  const slots = html(view(PICK_TEAM_STATES.slots));
  for (const markup of [rift, slots]) {
    expect(markup).toContain('<header class="deadline-head deadline-head--views"><h1 class="deadline-head__title">Pick Team</h1><span class="deadline-head__week">Week 4</span><span class="deadline-head__views">');
    expect(markup).toContain('<section class="short-card" aria-label="T1 Faker">');
    expect(markup).toContain('<section class="pick-team__buffs" aria-labelledby="pick-team-buffs">');
    expect(markup.match(/class="save-bar"/g)).toHaveLength(1);
    expect(markup).toContain('class="foot-player"');
    expect(markup).not.toMatch(/class="panel pick-team__save|player-panel|page-head/);
  }
  // Only the squad area changes: from the card on, the two views are the same page.
  expect(besideTheSquad(rift)).toBe(besideTheSquad(slots));
  // A change waiting: the same bar, live, in both.
  const changed = run(RIFT_NONE_TAPPED, { type: "makeCaptain", id: "ruler" });
  for (const state of [changed, { ...changed, view: "slots" as const }]) {
    expect(text(view(state))).toContain("1 changeSave teamReset");
    expect(html(view(state))).not.toMatch(/main-action__key[^"]*"[^>]*disabled/);
  }
});

test("the switch is the plate's filter, Rift view first; a key sets the view and keeps the tapped player, the draft and Saved", () => {
  const rift = html(view(PICK_TEAM_STATES.pick));
  expect(rift).toContain('<span class="view-toggle view-toggle--filled" role="group" aria-label="View"><button type="button" class="view-toggle__key view-toggle__key--on" aria-pressed="true">Rift view</button><button type="button" class="view-toggle__key" aria-pressed="false">Slots view</button></span>');
  expect(chosenView(html(view(PICK_TEAM_STATES.slots)))).toBe("Slots view");
  const changed = run(PICK_TEAM_STATES.pick, { type: "makeCaptain", id: "ruler" });
  const switched = run(changed, { type: "view", view: "slots" });
  expect([switched.view, switched.selected, switched.draft]).toEqual(["slots", "faker", changed.draft]);
  expect(run(switched, { type: "view", view: "rift" })).toEqual(changed);
  const saved = run(changed, { type: "save" });
  expect(run(saved, { type: "view", view: "slots" }).justSaved).toBe(true);
  // A save on its way holds the draft, never the view.
  expect(run(changed, { type: "sending" }, { type: "view", view: "slots" }).view).toBe("slots");
  expect(pickNews({ type: "view", view: "slots" }, changed, switched, (id) => playerOf(id).name)).toBeUndefined();
});

test("Rift view: a swap, the bench's order and the Captain work as in Slots view, tile by tile", () => {
  // Canyon, then Cuzz: Cuzz stands in the jungle, Canyon second on the bench.
  const swapped = run(RIFT_NONE_TAPPED, { type: "select", id: "canyon" }, { type: "select", id: "cuzz" });
  expectInOrder(text(view(swapped)), ["JungleKT Cuzzv T1, DK", "Bench", "1. Mid", "KT Bdd", "2. Jungle", "GEN Canyonv BRO, T1", "1 change"]);
  expect(tileStates(html(view(swapped)))).toEqual({ selected: 0, fit: 0, dim: 0 });
  // A bench player tapped lights the other, the starter of his role and the Flex; a tap on the other swaps their order.
  const cuzz = run(RIFT_NONE_TAPPED, { type: "select", id: "cuzz" });
  expect(tileStates(html(view(cuzz)))).toEqual({ selected: 1, fit: 3, dim: 5 });
  expectInOrder(text(view(run(cuzz, { type: "select", id: "bdd" }))), ["Bench", "1. Jungle", "KT Cuzz", "2. Mid", "KT Bdd", "1 change"]);
  // Mid-swap, as the dev state opens: Siwoo, the Flex, tapped; Zeus and both bench players lit.
  expect(tileStates(html(view(PICK_TEAM_STATES.swap)))).toEqual({ selected: 1, fit: 3, dim: 5 });
  expect(html(view(PICK_TEAM_STATES.swap)).match(/tile--bench tile--fit/g)).toHaveLength(2);
  // The coach swaps with nobody: he alone is outlined.
  expect(tileStates(html(view({ ...RIFT_NONE_TAPPED, selected: "kkoma" })))).toEqual({ selected: 1, fit: 0, dim: 0 });
  // Make Captain, on the card beside the Rift, moves the one C to Ruler's tile.
  const ruler = run({ ...RIFT_NONE_TAPPED, selected: "ruler" }, { type: "makeCaptain", id: "ruler" });
  expect(text(view({ ...RIFT_NONE_TAPPED, selected: "ruler" }))).toContain("Make Captain");
  expect(html(view(ruler)).match(/class="mark-badge /g)).toHaveLength(1);
  expect(text(view(ruler))).toContain("BotCGEN Rulerv BRO, T1");
  // Double Captain: two Cs on the Rift, each hovering ×2.
  const doubled = html(view(run(RIFT_NONE_TAPPED, { type: "playBuff", buff: "doubleCaptain" })));
  expect(doubled.match(/class="mark-badge /g)).toHaveLength(2);
  expect(hovers(doubled).filter(([word]) => word === "C")).toEqual([["C", "Scores ×2 this week"], ["C", "Scores ×2 this week"]]);
});

test("a Bot Captain's C is inside his tile's corner, so Support's tile beside him never covers it, on a desk's Rift and a phone's", () => {
  const markup = html(view(run(RIFT_NONE_TAPPED, { type: "makeCaptain", id: "ruler" })));
  expect(markup).toMatch(/tile__slot">(?:(?!class="tile[ "]).)*Bot(?:(?!class="tile[ "]).)*tile__mark tile__mark--inside(?:(?!class="tile[ "]).)*Ruler/);
  // Every C the Rift view draws is inside its card.
  expect(markup.match(/tile__mark"/g)).toBeNull();
  const css = cssFile(import.meta.dirname, "../../rift/Tile.css");
  // Past the corner it hangs out by a negative `right`; inside, it stands in from the card's edge, at a slot's C's size.
  expect(cssRule(css, ".tile__mark")).toContain("right: calc(var(--s-4) * -1);");
  expect(cssRule(css, ".tile__mark--inside")).toBe(cssRule(css, ".rift--phone .tile__mark--inside"));
  expect(cssRule(css, ".tile__mark--inside")).toContain("right: var(--s-1);");
  expect(cssRule(css, ".tile__mark--inside .mark-badge--tile")).toContain("width: var(--m-mark-short);");
  // The phone's rule comes after the phone's own place for a C past the corner, so it wins there.
  expect(css.indexOf(".rift--phone .tile__mark--inside")).toBeGreaterThan(css.indexOf(".rift--phone .tile__mark {"));
});

test("Slots view, Faker tapped, no changes: the picture's content in its order (approved/pick-team/1440.png)", () => {
  const out = text(view(PICK_TEAM_STATES.slots));
  expectInOrder(out, [
    "Pick Team",
    "Week 4",
    "Rift view",
    "Slots view",
    "Deadline Wed 7:45am",
    "3d 19h 35m",
    "TopHLE ZeusWed v DKSat v NSForm 14.7 ₩14.0m",
    "JungleGEN CanyonThu v BROSat v T1Form 14.3 ₩15.5m",
    "MidCT1 FakerWed v KTSat v GENForm 18.3 ₩18.5m",
    "BotGEN RulerThu v BROSat v T1Form 15.0 ₩16.0m",
    "SupportHLE DelightWed v DKSat v NSForm 9.0 ₩10.0m",
    "Flex · Top",
    "Not starting Wed",
    "DK SiwooWed v HLEFri v KTForm 9.0 ₩11.5m",
    "CoachT1 kkOmaWed v KTSat v GENForm 11.3 ₩7.0m",
    "Bench",
    "1 · MidKT BddWed v T1Fri v DKForm 7.3 ₩5.0m",
    "2 · JungleKT CuzzWed v T1Fri v DKForm 9.7 ₩4.0m",
    ...SERIES,
    ...FAKER_CARD,
    ...BUFFS,
    "No changes",
    "Save team",
    "Reset",
  ]);
  const markup = html(view(PICK_TEAM_STATES.slots));
  expect(markup).toContain('data-screen="pick-team"');
  // Slots view: seven starters in a row and two on the bench, every one the short slot, and no Rift, tile or lineup card; Card view is gone.
  expect(markup.match(/class="starter-slot starter-slot--short/g)).toHaveLength(9);
  expect(markup.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(markup).not.toMatch(/rift-map|class="tile|class="pcard|class="lineup|Card view/);
  // No hangul beside the page's name, and the week as the head says it, never the split's line.
  expect(out).not.toMatch(/[\uAC00-\uD7A3]/);
  expect(out).not.toContain("Split 1");
  // One C, on the Captain's tile, said Captain.
  expect(markup.match(/class="captain-mark captain-mark--short" role="img" aria-label="Captain">C/g)).toHaveLength(1);
  // Faker tapped: he alone is framed and pressed; Bdd, the bench mid, carries the swap mark; the Flex plays Top, so
  // he, the other five starters and Cuzz are lowered a step.
  expect(slotStates(markup)).toEqual({ tapped: 1, swap: 1, lowered: 7 });
  // Pressed: his slot, and the chosen view's key.
  expect(markup.match(/aria-pressed="true"/g)).toHaveLength(2);
  expect(markup).toMatch(/starter-slot--bench starter-slot--swap(?:(?!class="starter-slot ).)*Bdd(?:(?!class="starter-slot ).)*aria-label="Can swap"/);
  expect(markup.match(/aria-label="Can swap"/g)).toHaveLength(1);
  // His news: across his tile's foot on a desk, a tag on his role's line on a phone; the same words, each width hiding the other.
  expect(markup.match(/class="news-strip starter-slot__(strip|tag)"/g)).toHaveLength(2);
  // Each starter's slot shows his team's crest by its code and the other side's on each of his series; a bench row his team's bar alone.
  expect(markup.match(/starter-slot__who">(?:(?!starter-slot__names).)*alt="T1 crest"/g)).toHaveLength(2);
  expect(markup).not.toMatch(/starter-slot__who">(?:(?!starter-slot__names).)*alt="KT crest"/);
  // Nothing to save: Save is off, and Reset stands grey.
  expect(markup).toMatch(/main-action__key[^"]*"[^>]*disabled/);
  expect(markup).toContain('class="pick-team__reset key-bare hover-line pick-team__reset--idle"');
  // Both of Pick Team's buffs play here, each with its line as its hover and no count; none links to Transfers (spec/06).
  expect(markup.match(/aria-label="Play /g)).toHaveLength(2);
  expect(hovers(markup)).toContainEqual(["Bench Boost", "Your bench players score this week too"]);
  expect(out).not.toMatch(/\d left/);
  expect(markup).not.toMatch(/class="link-go[^"]*" href="\/transfers"/);
  expect(markup).toContain('href="/player/faker?from=pickTeam"');
  // Every series opens its own page.
  expect(markup.match(/class="series-mirror__go"/g)).toHaveLength(10);
});

test("the short card (What binds 9): his price's last move on the chip, his ranks among his role, his last three series each with the side he played, and Captain as a state, never a key", () => {
  const markup = html(view(PICK_TEAM_STATES.slots));
  const card = markup.slice(markup.indexOf('class="pick-team__card"'), markup.indexOf('class="pick-team__buffs"'));
  expect(card).toContain('<section class="short-card" aria-label="T1 Faker">');
  expect(card).toMatch(/class="rise short-card__move" role="img" aria-label="up ₩0.5m">₩0.5m/);
  expect(card).toContain('<p class="short-card__among">Among 10 mids</p>');
  expect(card.match(/class="short-card__series"/g)).toHaveLength(3);
  expect(card).toMatch(/short-card__series">v <img class="crest"[^>]*alt="BFX crest"[^>]*\/> BFX<b class="num">11<\/b>/);
  expect(card).toContain('<span class="captain-state"><span class="captain-mark captain-mark--state" aria-hidden="true">C</span>Captain</span>');
  expect(card).not.toContain("<button");
  expect(card).not.toContain("Make Captain");
});

test("the phone's foot row (What binds 19): the tapped player's bar, code and name, Captain as a state and his full card, in place of the card", () => {
  const markup = html(view(PICK_TEAM_STATES.slots));
  const row = markup.slice(markup.indexOf('class="save-bar__over"'), markup.indexOf('class="save-bar__row'));
  expect(text(view(PICK_TEAM_STATES.slots))).toContain("T1 FakerCCaptainFull card ›No changes");
  expect(row).toContain('class="foot-player"');
  expect(row).toContain('class="captain-state"');
  expect(row).toContain('href="/player/faker?from=pickTeam"');
  // The Captain's own row holds no Make Captain.
  expect(row).not.toContain("Make");
  // One row in the foot: with nothing to save the bar's own row gives way to his; once there is a change it is the save row alone.
  expect(markup).toContain('class="save-bar__row save-bar__row--yields"');
  expect(html(view(SLOTS_SWAP))).toContain('class="save-bar__row" role="group"');
  expect(html(view(SLOTS_SWAP))).not.toContain("save-bar__over");
  // Nobody tapped: no row over the bar.
  expect(html(view(NONE_TAPPED))).not.toContain("save-bar__over");
  const css = cssFile(import.meta.dirname, "pick-team.css");
  const [, phone = ""] = css.split("@media (max-width: 600px)");
  expect(cssRule(phone, ".pick-team__card")).toContain("display: none;");
  // The buffs' two cells keep the rule between them, over the part's own borderless last cell.
  expect(cssRule(phone, ".pick-team__buffs .pick-team__buff-list > * + *")).toContain("border-left: var(--m-rule) solid var(--rule);");
});

test("the save bar is pinned to the window's foot at every width, over the slots and under a menu, and the page's foot ends clear of it", () => {
  const other = (path: string) => cssFile(import.meta.dirname, path);
  const zIndex = (block: string) => Number(block.match(/z-index: (\d+);/)?.[1]);
  const bar = cssRule(other("../../parts/frame/SaveBar.css"), ".save-bar");
  expect(bar).toContain("position: fixed;");
  expect(bar).toContain("inset: auto 0 0;");
  expect(zIndex(bar)).toBeGreaterThan(zIndex(cssRule(other("../../parts/display/StarterSlot.css"), ".starter-slot--tapped")));
  expect(zIndex(bar)).toBeLessThan(zIndex(cssRule(other("../../parts/controls/Menu.css"), ".menu__list")));
  expect(cssRule(other("../../parts/frame/SaveBar.css"), ".page-frame:has(.save-bar) + .page-frame__foot")).toContain("margin-bottom: var(--m-save-bar);");
  expect(other("pick-team.css")).not.toContain("sticky");
  // In Rift view too, over the Rift's tiles, and the Rift stands clear of it on the first screen.
  expect(zIndex(bar)).toBeGreaterThan(zIndex(cssRule(other("../../rift/Tile.css"), ".tile")));
  expect(cssRule(other("pick-team.css"), ".pick-team__rift")).toContain("flex: 0 1 max(var(--m-pick-rift-least), calc(100svh - var(--m-pick-rift-top) - var(--m-save-bar)));");
  expect(other("pick-team.css")).toContain("flex-basis: max(var(--m-pick-rift-least), calc(100svh - var(--m-pick-rift-top-narrow) - var(--m-save-bar)));");
  for (const state of [PICK_TEAM_STATES.pick, PICK_TEAM_STATES.slots]) expect(html(view(state)).match(/class="save-bar"/g)).toHaveLength(1);
});

test("Siwoo, the Flex, tapped: Zeus and both bench players carry the swap mark, Bench Boost on and unsaved", () => {
  const out = text(view(SLOTS_SWAP));
  expectInOrder(out, [
    "DK Siwoo",
    "Bench",
    "Bdd",
    "Cuzz",
    "DK Siwoo",
    "Flex · Top",
    "₩11.5m",
    "Not starting Wed",
    "Among 10 tops",
    "Form9.04th",
    "Owned12%4th",
    "Season274th",
    "Last 3 series",
    "HLE6",
    "NS5",
    "T13",
    "Make Captain",
    "Full card ›",
    "Bench Boost",
    "On this week",
    "Cancel",
    "Double Captain",
    "Unavailable",
    "1 change",
    "Save team",
    "Reset",
  ]);
  // The buff's row says it is on, so the bar gives only the count; his series are on his slot, not his card.
  expect(out).toContain("1 changeSave team");
  expect(out).not.toContain("Bench Boost on");
  expect(out).not.toContain("Bo3");
  const markup = html(view(SLOTS_SWAP));
  expect(slotStates(markup)).toEqual({ tapped: 1, swap: 3, lowered: 5 });
  expect(markup.match(/starter-slot--bench starter-slot--swap/g)).toHaveLength(2);
  expect(markup.match(/aria-label="Can swap"/g)).toHaveLength(3);
  expect(markup).toContain("buff-card--on");
  expect(markup.match(/buff-card--unavailable/g)).toHaveLength(1);
  expect(markup).not.toContain('aria-label="Play ');
  expect(markup).toContain('aria-label="Cancel Bench Boost"');
  expect(markup).not.toMatch(/main-action__key[^"]*"[^>]*disabled/);
  expect(markup).toContain('class="pick-team__reset key-bare hover-line"');
});

test("the coach's card has no Captain or swap keys", () => {
  const coach = view({ ...PICK_TEAM_STATES.slots, selected: "kkoma" });
  const out = text(coach);
  expectInOrder(out, ["T1 kkOma", "Coach", "₩7.0m", "Among 10 coaches"]);
  expect(out).not.toContain("Make Captain");
  expect(out).not.toContain("CCaptainFull card");
  // He can swap with nobody, so he alone is framed: nothing carries the swap mark and nothing is lowered.
  expect(slotStates(html(coach))).toEqual({ tapped: 1, swap: 0, lowered: 0 });
  expect(html(coach)).toContain('href="/coach/kkoma?from=pickTeam"');
});

test("tap a player, then one lit up, and they swap: a role starter with the bench or a Flex of his role", () => {
  expect(swapIds(SAVED_TEAM, "faker", roleOf)).toEqual(new Set(["bdd"]));
  expect(swapIds(SAVED_TEAM, "canyon", roleOf)).toEqual(new Set(["cuzz"]));
  expect(swapIds(SAVED_TEAM, "zeus", roleOf)).toEqual(new Set(["siwoo"]));
  expect(swapIds(SAVED_TEAM, "siwoo", roleOf)).toEqual(new Set(["zeus", "bdd", "cuzz"]));
  expect(swapIds(SAVED_TEAM, "bdd", roleOf)).toEqual(new Set(["faker", "siwoo", "cuzz"]));
  expect(swapIds(SAVED_TEAM, "kkoma", roleOf)).toEqual(new Set());
  // One tap each: Canyon, then Cuzz.
  const done = run(PICK_TEAM_STATES.slots, { type: "select", id: "canyon" }, { type: "select", id: "cuzz" });
  expect([done.draft.slots.jng, done.draft.slots.bench2, done.selected]).toEqual(["cuzz", "canyon", undefined]);
  expect(changeCount(done.saved, done.draft)).toBe(1);
  // A tap on one not lit picks him instead; a second tap on the same lets go.
  const picked = run(PICK_TEAM_STATES.slots, { type: "select", id: "canyon" }, { type: "select", id: "faker" });
  expect([picked.draft, picked.selected]).toEqual([SAVED_TEAM, "faker"]);
  expect(run(picked, { type: "select", id: "faker" }).selected).toBeUndefined();
});

test("Zeus and the Flex swap places, the C staying with Zeus: the swap and the C counted once each", () => {
  const s = run(NONE_TAPPED, { type: "makeCaptain", id: "zeus" }, { type: "select", id: "zeus" }, { type: "select", id: "siwoo" });
  expect([s.draft.slots.top, s.draft.slots.flex, s.draft.captain]).toEqual(["siwoo", "zeus", "zeus"]);
  expect(changeCount(s.saved, s.draft)).toBe(2);
  expect(text(view({ ...s, selected: undefined }))).toContain("Flex · TopCHLE ZeusWed v DKSat v NS");
});

test("a new Captain who also takes the old one's place with no bench between them counts twice, in either order; put back, none", () => {
  const zeusCaptain = { ...NONE_TAPPED, saved: { ...SAVED_TEAM, captain: "zeus" }, draft: { ...SAVED_TEAM, captain: "zeus" } };
  const swap: PickAction[] = [{ type: "select", id: "zeus" }, { type: "select", id: "siwoo" }];
  const captain: PickAction = { type: "makeCaptain", id: "siwoo" };
  for (const order of [[...swap, captain], [captain, ...swap]]) {
    const s = run(zeusCaptain, ...order);
    expect([s.draft.slots.top, s.draft.slots.flex, s.draft.captain]).toEqual(["siwoo", "zeus", "siwoo"]);
    expect(changeCount(s.saved, s.draft)).toBe(2);
    expect(changeCount(s.saved, run(s, ...swap, { type: "makeCaptain", id: "zeus" }).draft)).toBe(0);
  }
});

test("a Captain benched, his C handed on, then brought back on at Flex is two swaps, never a new Captain too", () => {
  const s = run(PICK_TEAM_STATES.slots, { type: "select", id: "bdd" }, { type: "select", id: "faker" }, { type: "select", id: "siwoo" });
  expect([s.draft.slots.mid, s.draft.slots.flex, s.draft.slots.bench1, s.draft.captain]).toEqual(["bdd", "faker", "siwoo", "bdd"]);
  expect(changeCount(s.saved, s.draft)).toBe(2);
});

/** Faker, Captain, moved to Flex for `flex`, a mid there, then benched from Flex for `on`. */
const MID_AT_FLEX = { ...SAVED_TEAM, slots: { ...SAVED_TEAM.slots, flex: "bdd", bench1: "siwoo" } };
const midAtFlex: PickState = { ...NONE_TAPPED, saved: MID_AT_FLEX, draft: MID_AT_FLEX };
const tap = (...ids: string[]): PickAction[] => ids.map((id) => ({ type: "select", id }));

test("a Captain moved to Flex, then benched from there, hands his C on in the swap: two swaps, never a new Captain too (spec/04)", () => {
  const s = run(midAtFlex, ...tap("faker", "bdd", "faker", "siwoo"));
  expect([s.draft.slots.mid, s.draft.slots.flex, s.draft.slots.bench1, s.draft.captain]).toEqual(["bdd", "siwoo", "faker", "siwoo"]);
  expect(changeCount(s.saved, s.draft)).toBe(2);
  // Moved on by his key after, it is a third change.
  expect(changeCount(s.saved, run(s, { type: "makeCaptain", id: "ruler" }).draft)).toBe(3);
});

test("a C no swap of the trade could hand on was moved by its key, and counts, though its new wearer came off the bench", () => {
  // Bdd comes on for Faker and takes his C, Cuzz comes on for Canyon, the two on the bench swap, then Cuzz takes the C by its key.
  const s = run(NONE_TAPPED, ...tap("faker", "bdd", "canyon", "cuzz", "faker", "canyon"), { type: "makeCaptain", id: "cuzz" });
  expect([s.draft.slots.mid, s.draft.slots.jng, s.draft.captain]).toEqual(["bdd", "cuzz", "cuzz"]);
  expect(changeCount(s.saved, s.draft)).toBe(4);
});

test("the coach can't swap; a Captain going to the bench hands his C to the player coming on", () => {
  const s = run(PICK_TEAM_STATES.slots, { type: "select", id: "bdd" });
  expect([s.draft.slots.mid, s.draft.slots.bench1, s.draft.captain]).toEqual(["bdd", "faker", "bdd"]);
  expect(changeCount(s.saved, s.draft)).toBe(1);
  expect(run({ ...PICK_TEAM_STATES.slots, selected: "kkoma" }, { type: "select", id: "bdd" }).draft).toBe(SAVED_TEAM);
});

test("Make Captain moves the one C, never to the coach; the old Captain is left with no mark", () => {
  const s = run(PICK_TEAM_STATES.slots, { type: "makeCaptain", id: "ruler" });
  expect(s.draft).toEqual({ ...SAVED_TEAM, captain: "ruler" });
  expect(changeCount(s.saved, s.draft)).toBe(1);
  expect(html(view(s)).match(/class="captain-mark captain-mark--short"/g)).toHaveLength(1);
  expect(html(view(s))).toMatch(/starter-slot__role-name">Bot<(?:(?!class="starter-slot ).)*captain-mark--short/);
  expect(text(view({ ...s, selected: "ruler" }))).toContain("CCaptainFull card ›");
  // Every other starter's card has the key in the state's place.
  expect(html(view(s))).toContain('<button type="button" class="pick-team__key key-outlined">Make Captain</button>');
  expect(run(PICK_TEAM_STATES.slots, { type: "makeCaptain", id: "kkoma" }).draft.captain).toBe("faker");
});

test("the live region says Saved on a save and the new Captain on Make Captain; nothing else", () => {
  const nameOf = (id: string) => playerOf(id).name;
  const news = (action: PickAction, state = PICK_TEAM_STATES.slots) => pickNews(action, state, reduce(state, action), nameOf);
  expect(news({ type: "save" }, SLOTS_SWAP)).toBe("Saved");
  expect(news({ type: "save" })).toBeUndefined();
  expect(news({ type: "makeCaptain", id: "ruler" })).toBe("Ruler is your Captain");
  expect(news({ type: "makeCaptain", id: "faker" })).toBeUndefined();
  expect(news({ type: "select", id: "ruler" })).toBeUndefined();
});

test("each buff is a heading under the Buffs section's, and Play names its buff; one played in an earlier week says which", () => {
  const out = html(view(PICK_TEAM_STATES.slots));
  expect(out).toContain('<section class="pick-team__buffs" aria-labelledby="pick-team-buffs"><h2 class="pick-team__label" id="pick-team-buffs">Buffs</h2>');
  expect(out).toMatch(/<h3 class="buff-card__name"><span class="hint"[^>]*>Bench Boost/);
  expect(out).toContain('aria-label="Play Double Captain"');
  const played = { ...PICK_TEAM_DATA, buffs: PICK_TEAM_DATA.buffs.map((b) => (b.here === "benchBoost" ? { ...b, playedWeek: 2 } : b)) };
  const page = text(<PickTeamView data={played} state={PICK_TEAM_STATES.slots} dispatch={() => {}} />);
  expectInOrder(page, ["Bench Boost", "Played Week 2", "Double Captain", "Available", "Play"]);
  expect(page).not.toContain("Played Week 2Play");
});

test("tapping one bench player then the other swaps bench 1 and 2, as FPL; one buff a week; Reset drops the draft and Save keeps it", () => {
  const s = run(PICK_TEAM_STATES.slots, { type: "select", id: "faker" }, { type: "select", id: "bdd" }, { type: "select", id: "cuzz" }, { type: "playBuff", buff: "benchBoost" }, { type: "playBuff", buff: "doubleCaptain" });
  expect([s.draft.slots.bench1, s.draft.slots.bench2]).toEqual(["cuzz", "bdd"]);
  expect(s.draft.buff).toBe("benchBoost");
  expect(changeCount(s.saved, s.draft)).toBe(2);
  expect(run(s, { type: "reset" }).draft).toBe(SAVED_TEAM);
  const saved = run(s, { type: "save" });
  expect(changeCount(saved.saved, saved.draft)).toBe(0);
  expect(text(view(saved))).toContain("Bench BoostOn this weekCancel");
  expect(run(saved, { type: "cancelBuff" }).draft.buff).toBeUndefined();
});

test("letting go of the tapped player closes his card and ends the swap: no frame, no swap mark, nothing lowered", () => {
  for (const closed of [run(SLOTS_SWAP, { type: "close" }), run(SLOTS_SWAP, { type: "select", id: "siwoo" })]) {
    expect(closed.selected).toBeUndefined();
    expect(text(view(closed))).not.toContain("Last 3 series");
    expect(slotStates(html(view(closed)))).toEqual({ tapped: 0, swap: 0, lowered: 0 });
    expect(html(view(closed))).not.toContain("foot-player");
  }
});

test("arriving from a card's Swap with bench, the player is tapped and those he can swap with lit, in the view the browser keeps; anyone not in the squad is ignored", async () => {
  // A first visit: Rift view. Zeus swaps only with Siwoo, the Flex.
  const rift = await htmlAt(pickTeamSwapping("zeus"));
  expect(rift).toMatch(/class="tile tile--selected"(?:(?!class="tile[ "]).)*Zeus/);
  expect(tileStates(rift)).toEqual({ selected: 1, fit: 1, dim: 7 });
  expect(await htmlAt(pickTeamSwapping("nobody"))).toBe(await htmlAt(PATHS.pickTeam));
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Card view" }));
  const zeus = await htmlAt(pickTeamSwapping("zeus"));
  expect(zeus).toMatch(/starter-slot--tapped(?:(?!class="starter-slot ).)*Zeus/);
  expect(slotStates(zeus)).toEqual({ tapped: 1, swap: 1, lowered: 7 });
  expect(zeus).toMatch(/starter-slot--swap(?:(?!class="starter-slot ).)*Siwoo/);
  expect(await htmlAt(pickTeamSwapping("nobody"))).toBe(await htmlAt(PATHS.pickTeam));
});

test("Pick Team opens on Rift view the first time, then on the view the browser keeps, and on Rift view where storage is blocked or holds no such view (spec/12)", async () => {
  const first = await htmlAt(PATHS.pickTeam);
  expect(chosenView(first)).toBe("Rift view");
  expect(first).toContain('class="rift-map"');
  expect(first).not.toContain('class="pick-team__slots"');
  // Slots view took Card view's place and its kept value: whoever last chose Card view, here or on Points, lands on the slots.
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Card view", [VIEW_KEYS.transfers]: "List view" }));
  const slots = await htmlAt(PATHS.pickTeam);
  expect(chosenView(slots)).toBe("Slots view");
  expect(slots).toContain('class="pick-team__slots"');
  expect(slots).not.toMatch(/rift-map|class="lineup/);
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Rift view", [VIEW_KEYS.transfers]: "List view" }));
  expect(await htmlAt(PATHS.pickTeam)).toBe(first);
  stubStorage(keptStorage({ [VIEW_KEYS.board]: "Grid" }));
  expect(await htmlAt(PATHS.pickTeam)).toBe(first);
  stubStorage(blockedStorage);
  expect(await htmlAt(PATHS.pickTeam)).toBe(first);
});

test("the view chosen on Pick Team is remembered and shared with Points and Perfect game, and theirs with it (spec/12)", async () => {
  const storage = keptStorage();
  expect(keptView(storage)).toBe("rift");
  // Slots view chosen here: kept as Card view, which Points and Perfect game open on.
  keepView("slots", storage);
  expect(storage.getItem(VIEW_KEYS.board)).toBe("Card view");
  expect(keptView(storage)).toBe("slots");
  expect(rememberedView(VIEW_KEYS.board, ["Rift view", "Card view"], storage)).toBe("Card view");
  stubStorage(storage);
  expect(chosenView(await htmlAt(PATHS.pickTeam))).toBe("Slots view");
  expect(chosenView(await htmlAt(PATHS.points))).toBe("Card view");
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Card view");
  // Rift view chosen here again: all three open on the Rift.
  keepView("rift", storage);
  expect(storage.getItem(VIEW_KEYS.board)).toBe("Rift view");
  expect(chosenView(await htmlAt(PATHS.pickTeam))).toBe("Rift view");
  expect(chosenView(await htmlAt(PATHS.points))).toBe("Rift view");
  expect(chosenView(await htmlAt(PATHS.perfectGame))).toBe("Rift view");
  // Transfers keeps its own.
  expect(storage.getItem(VIEW_KEYS.transfers)).toBeNull();
  // Storage blocked: choosing a view is no error, and nothing is kept.
  expect(() => keepView("slots", blockedStorage)).not.toThrow();
  expect(keptView(blockedStorage)).toBe("rift");
});
