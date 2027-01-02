// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { expectDeadlinePart, expectInOrder, html, noop, text, trucksIn } from "../../testing/render";
import { bigCaptainOf, captainNote, gainSoFar, keyedRows, movesSummary, receiverLine, weekRows, type DeadlineItem, type SeriesItem, type SeriesPlayer } from "./feed";
import { MANAGERS } from "../../fixtures/managers";
import { cardOf } from "../../fixtures/players";
import { SIGNED_IN } from "../../fixtures/week3";
import { FOLLOWING, PICKER_AS_DRAWN } from "./fixtures";
import { FollowingPage, FollowingScreen } from ".";
import { FollowingView } from "./FollowingView";
import { CheerPicker } from "./CheerPicker";
import { pickerOn } from "./useCheerPicker";

/** Chovy Was Right There's Double Captain, as the fixture's feed sends it: its name with its effect. */
const week3Buff = FOLLOWING.feed[0]!.items.find((item): item is DeadlineItem => item.kind === "deadline" && item.buff !== undefined)!.buff!;

const view = (data = FOLLOWING) => <FollowingView data={data} account={SIGNED_IN} onCheer={noop} onAccept={noop} onDecline={noop} onCancel={noop} onList={noop} />;

const player = (name: string, team: SeriesPlayer["team"], points: number, captain?: SeriesPlayer["captain"]): SeriesPlayer => ({ name, team, points, go: cardOf(name), ...(captain && { captain }) });

/** The page's text from `from` on. */
const after = (out: string, from: string) => out.slice(out.indexOf(from));

describe("the page (approved/following/1440.png)", () => {
  const out = text(view());
  const markup = html(view());

  test("the head shows the title, then the two counts, each a key that opens its list", () => {
    expectInOrder(out, ["Following", "Following 3 of 50 ›", "Followers 5 ›"]);
    expect(markup.match(/<button type="button" class="following__count key-bare">/g)).toHaveLength(2);
    expect(markup.match(/class="back-key arrow-link/g)).toHaveLength(1);
  });

  test("the lists are not on the page: no Unfollow, Remove or Block until a count opens one", () => {
    for (const key of ["Unfollow", "Remove", "Block"]) expect(out).not.toContain(key);
  });

  test("Requests and Cheers and jeers come before the feed, each with its count, a cheer as kind, line, then sender team name first", () => {
    expectInOrder(out, [
      "Requests2",
      "Ruler of None",
      "Accept",
      "Decline",
      "BeryL Backup Plan",
      "Cheers and jeers2",
      "Week 3",
      "Cheer Chovy CS. Ruler DPS. Your squad. Chovy Was Right There",
      "Jeer This jeer was funded by your −6. Peanut Butter Gank",
      "Week 3",
      "Not final",
    ]);
  });

  test("the feed shows a week's series rows newest first, then its deadline once over its deadline rows, under a head per gameweek", () => {
    expect(out).not.toContain("KST");
    expectInOrder(after(out, "Not final"), [
      "Chovy Was Right There",
      "GEN 2–1 HLE",
      "Ended Sat 16 Jan 10:20am",
      "20 pts",
      "Cheer / Jeer",
      "GEN Kiin 5",
      "GEN Canyon 7",
      "GEN Chovy 8",
      "Deft Tomorrow",
      "NS 0–2 KRX",
      "Ended Fri 15 Jan 1:00pm",
      "9 pts",
      "Cheer / Jeer",
      "KRX Rich 4",
      "KRX ucal C 2",
      "NS Lehends 3",
      "Peanut Butter Gank",
      "T1 2–1 HLE",
      "34 pts",
      "Cheer sent",
      "T1 Oner 11",
      "T1 Faker C 18 12 × 1.5",
      "T1 Keria 5",
      "Transfers Deadline Wed 13 Jan 7:45am",
      "Chovy Was Right There",
      "5 transfers",
      "Double Captain",
      "−18 pts hit",
      "+17 so far",
      "T1 Doran → GEN Kiin +9",
      "T1 Oner → GEN Canyon +2",
      "KT Bdd → GEN Chovy +3",
      "+ 2 more ›",
      "Peanut Butter Gank",
      "2 transfers",
      "−6 pts hit",
      "+24 so far",
      "DK Lucid → T1 Oner 0",
      "GEN Chovy → T1 Faker +24",
      "Week 2",
      "Deft Tomorrow",
      "GEN 2–0 BRO",
      "Ended Sun 10 Jan 12:30pm",
      "21 pts",
      "C Big Captain",
      "GEN Ruler",
      "21 14 × 1.5",
      "Chovy Was Right There",
      "GEN Chovy 21",
    ]);
  });

  test("a deadline with no transfers and no buff has no row, whatever the feed sends; a buff alone has one", () => {
    const week3 = FOLLOWING.feed[0]!;
    const jae = FOLLOWING.following.find((m) => m.id === "jae")!;
    const moves = (id: string, over: Partial<DeadlineItem>): DeadlineItem => ({ kind: "deadline", id, manager: jae, transfers: 0, swaps: [], ...over });
    const rowsOf = (items: DeadlineItem[]) => weekRows({ ...week3, items }).deadline.map((item) => item.id);
    expect(rowsOf([moves("none", {}), moves("buff", { buff: week3Buff }), moves("one", { transfers: 1 })])).toEqual(["buff", "one"]);

    const idle = { ...FOLLOWING, feed: [{ ...week3, items: [...week3.items, moves("none", {})] }] };
    const idleMarkup = html(view(idle));
    expect(text(view(idle))).not.toContain("0 transfers");
    expect(idleMarkup.match(/following__item--deadline/g)).toHaveLength(2);
    expect(markup.match(/following__item--deadline/g)).toHaveLength(2);

    // A week whose deadline rows are all dropped says no deadline either.
    const none = { ...FOLLOWING, feed: [{ ...week3, items: [moves("none", {})] }] };
    expect(text(view(none))).not.toContain("Deadline");
    expect(html(view(none))).not.toContain("following__week");
  });

  test("a week's deadline is the Deadline part, a date and a time, said once", () => {
    expectDeadlinePart(markup, "Wed 13 Jan 7:45am");
    expect(out.match(/Deadline/g)).toHaveLength(1);
  });

  test("a series' end time is words, in sans, as the picture's (plate.md, Type)", () => {
    expect(markup).toContain('Ended <span class="time">Sat 16 Jan 10:20am</span>');
  });

  test("a series reads crest, code, score, crest, code, under the manager it is about", () => {
    expect(markup).toMatch(/<div class="following__series"><a [^>]*class="following__sides[^>]*><img class="crest"[^>]*alt="GEN crest"[^>]*\/><span>GEN<\/span> <span class="following__score num">2–1<\/span> /);
  });

  test("the crest of the team a manager supports stands by their name, held to its end; none where there is none", () => {
    const rows = markup.slice(markup.indexOf("following__feed"));
    expect(rows.match(/href="\/manager\/minji"[^>]*>(.*?)<\/a>/)![1]).toMatch(/<span class="following__fan-end">There<span class="following__fan-crest"><img[^>]*alt="GEN crest"/);
    // In Requests and Cheers and jeers it stands before the name, outside the link.
    expect(markup).toMatch(/<div class="following__asker"><img[^>]*alt="T1 crest"[^>]*\/><span class="following__who">/);
    expect(markup).toMatch(/<div class="following__asker"><span class="following__who"><a[^>]*><b>BeryL Backup Plan/);
    const bare = { ...FOLLOWING, feed: FOLLOWING.feed.map((w) => ({ ...w, items: w.items.map((i) => ({ ...i, manager: { id: i.manager.id, team: i.manager.team } })) })) };
    expect(html(view(bare))).not.toContain("following__fan");
  });

  test("a long name breaks before the end its crest is held to, never inside a letter", () => {
    const long = { ...FOLLOWING, feed: FOLLOWING.feed.map((w) => ({ ...w, items: w.items.map((i) => ({ ...i, manager: { ...i.manager, team: "화이팅Unbreakables" } })) })) };
    expect(html(view(long))).toContain('화이팅Unbr<span class="following__fan-end">eakables<');
  });

  test("a cheer's tile is green with its thumb up, a jeer's red with its thumb down", () => {
    expect(markup).toMatch(/<span class="following__kind following__kind--cheer"><svg class="cheer-mark following__thumb".*?<\/svg>Cheer<\/span>/);
    expect(markup).toMatch(/<span class="following__kind following__kind--jeer"><svg class="cheer-mark cheer-mark--jeer following__thumb".*?<\/svg>Jeer<\/span>/);
  });

  test("the Captain carries the gold C, said Captain, and his sum is written once by his total", () => {
    expect(markup).toMatch(/<span class="captain-mark captain-mark--fact" role="img" aria-label="Captain">C<\/span> <b class="num">18<\/b><span class="following__sum num"> 12 × 1\.5<\/span>/);
    expect(out.match(/× 1\.5/g)).toHaveLength(2);
  });

  test("a gain is green, a loss red and 0 plain, each on its chip; the points taken are red", () => {
    expect(markup).toContain('<span class="following__chip num following__chip--up">+9</span>');
    const fell = { ...FOLLOWING, feed: FOLLOWING.feed.map((w) => ({ ...w, items: w.items.map((i) => (i.kind === "deadline" ? { ...i, swaps: i.swaps.map((s) => ({ ...s, soFar: -1 })) } : i)) })) };
    expect(html(view(fell))).toContain('<span class="following__chip num following__chip--down">−1</span>');
    expect(markup).toContain('<span class="following__chip num">0</span>');
    expect(markup).toContain('<span class="following__chip following__chip--down num">−6 pts hit</span>');
  });

  test("a played buff shows as its icon and name, the icon its effect's, never read from its name", () => {
    expect(week3Buff).toEqual({ name: "Double Captain", effect: "doubleCaptain" });
    const renamed = { ...FOLLOWING, feed: FOLLOWING.feed.map((w) => ({ ...w, items: w.items.map((i) => (i.kind === "deadline" && i.buff ? { ...i, buff: { ...i.buff, name: "Twin Captains" } } : i)) })) };
    expect(html(view(renamed))).toMatch(/<span class="buff-icon buff-icon--captain following__buff-icon"[^>]*>.*?<\/svg><\/span>Twin Captains<\/span>/);
    expect(markup).toMatch(/<span class="following__buff"><span class="buff-icon buff-icon--captain following__buff-icon"[^>]*>.*?<\/svg><\/span>Double Captain<\/span>/);
  });

  test("three swaps show and the rest fold behind + 2 more ›", () => {
    expect(out).not.toContain("T1 Peyz → GEN Ruler");
    expect(out.match(/\+ 2 more ›/g)).toHaveLength(1);
  });

  test("each repeated key names its manager for a screen reader", () => {
    for (const name of ['aria-label="Accept Ruler of None"', 'aria-label="Decline Ruler of None"', 'aria-label="Cheer or jeer Chovy Was Right There"']) {
      expect(markup).toContain(name);
    }
  });

  test("the key shows once for each manager, on their newest row of the cheerable week, and no key on the page is filled", () => {
    expect(after(out, "Week 2")).not.toContain("Cheer / Jeer");
    expect(out.match(/Cheer \/ Jeer/g)).toHaveLength(2);
    const [week3, week2] = FOLLOWING.feed as [(typeof FOLLOWING.feed)[number], (typeof FOLLOWING.feed)[number]];
    expect([...keyedRows(week3)]).toEqual(["f1", "f2", "f3"]);
    expect(keyedRows(week2).size).toBe(0);
    // With no series of theirs over yet, it is on their deadline row.
    const noSeries = { ...week3, items: week3.items.filter((item) => item.id !== "f1") };
    expect([...keyedRows(noSeries)]).toEqual(["f2", "f3", "f4"]);
    expect(text(view({ ...FOLLOWING, feed: [noSeries] })).match(/Cheer \/ Jeer/g)).toHaveLength(2);
    expect(markup).not.toContain("main-action");
  });

  test("a sent cheer shows as the grey off key, once", () => {
    expect(markup.match(/<button type="button" class="outlined-key key-outlined key-off following__key" disabled=""><svg class="cheer-mark"(?:(?!<\/button>).)*<\/svg> Cheer sent<\/button>/g)).toHaveLength(1);
  });

  test("a manager's team name opens their profile, and the page sits in its frame", () => {
    expect(markup).toContain('data-screen="following"');
    expect(markup).toMatch(/<a[^>]*href="\/manager\/minji"[^>]*><b>Chovy Was Right There<\/b><\/a>/); // In Cheers and jeers.
    expect(markup).toContain('href="/manager/ella"');
  });

  test("a series row stands each player on his team's shirt, named by code and name (plate.md, Rules 4), and so does a swap", () => {
    expect(markup).toMatch(/<li class="following__player"><span class="shirt-tile shirt-tile--row following__tile"(?:(?!<\/li>).)*<span class="player-name__team">GEN<\/span> <span class="player-name__name following__nick"><a [^>]*>Kiin<\/a><\/span>/);
    expect(markup).toMatch(/<li class="following__swap"><span class="following__swap-side"><span class="shirt-tile (?:(?!<\/li>).)*<span class="player-name__team">T1<\/span> <span class="player-name__name following__swap-nick"><a [^>]*>Doran<\/a><\/span><\/span><\/span> <span class="following__for" role="img" aria-label="for">→<\/span> <span class="following__swap-side"><span class="shirt-tile /);
  });

  test("everyone named in the feed opens his card and a series' score its page, as on Home (Craig, 2 Jan 2027)", () => {
    const items = FOLLOWING.feed.flatMap((week) => week.items);
    const series = items.filter((item): item is SeriesItem => item.kind === "series");
    for (const { players, seriesId } of series) {
      expect(markup).toMatch(new RegExp(`<a class="following__sides[^>]*href="/series/${seriesId}"`));
      for (const { name } of players) expect(markup).toMatch(new RegExp(`href="/player/${name.toLowerCase()}"[^>]*>${name}</a>`));
    }
    for (const name of ["Doran", "Kiin"]) expect(markup).toMatch(new RegExp(`following__swap-nick"><a [^>]*href="/player/${name.toLowerCase()}"`));
  });

  test("never says Truck, shows no hangul, no sponsor and no lit panel (spec/13, spec/14)", () => {
    expect(trucksIn(out)).toEqual([]);
    expect(out).not.toMatch(/[\u3131-\uD79D]/);
    // Riot's notice in the foot is the one place the word stands.
    expect(out.slice(0, out.indexOf("Flol was created"))).not.toMatch(/sponsor/i);
    expect(markup).not.toContain('class="led');
    expect(markup).not.toContain('class="placeholder');
  });

  test("no manager's own name is drawn, read or said on the page, its lists or its sheets: the team's name stands alone (spec/08, Leagues)", () => {
    const pages = [
      view(),
      <FollowingPage data={FOLLOWING} initialList="following" />,
      <FollowingPage data={FOLLOWING} initialList="followers" />,
      <FollowingPage data={FOLLOWING} initialList="followers" initialBlocking="tom" />,
      <FollowingPage data={FOLLOWING} initialPicking={PICKER_AS_DRAWN} />,
    ];
    const names = Object.values(MANAGERS).flatMap((m) => [m.name, m.name.split(" ")[0]!]);
    expect(names).toContain("Minji Park");
    for (const page of pages) {
      const drawn = html(page);
      expect(names.filter((name) => new RegExp(`\\b${name}\\b`).test(drawn))).toEqual([]);
    }
    // Each follower is still there, by their team's name.
    expect(html(pages[2]!)).toContain("Kiin Bean");
  });

  test("the phone's Requests head is the SectionHead part, a key that opens it; no head's classes are written by hand", () => {
    const source = readFileSync(new URL("./FollowingView.tsx", import.meta.url), "utf8");
    expect(source).toMatch(/<SectionHead band>\s*<button type="button" className="following__requests-key key-bare" aria-expanded=\{open\}/);
    expect(source).not.toMatch(/className="[^"]*section-head/);
  });

  test("the screen renders on its fixture", () => {
    expect(text(<FollowingScreen />)).toContain("5 transfers");
  });
});

describe("a big Captain's row", () => {
  const big = FOLLOWING.feed[1]!.items[0] as SeriesItem;
  test("is his alone, and the rest of the line-up's follow it", () => {
    expect(bigCaptainOf(big)?.name).toBe("Ruler");
    expect(bigCaptainOf({ ...big, bigCaptain: false })).toBeUndefined();
    const two = { ...FOLLOWING, feed: [{ ...FOLLOWING.feed[1]!, items: [{ ...big, players: [player("Chovy", "GEN", 4), ...big.players] }] }] };
    const markup = html(view(two));
    expect(markup.match(/class="following__player"/g)).toHaveLength(1);
    expectInOrder(text(view(two)), ["Big Captain", "GEN Ruler", "GEN Chovy 4"]);
  });
  test("with two Captains is the one with more", () => {
    const players = [player("Chovy", "GEN", 22, {}), player("Ruler", "GEN", 26, {}), player("Kiin", "GEN", 30)];
    expect(bigCaptainOf({ ...big, players })?.name).toBe("Ruler");
  });
});

describe("the cheer picker (approved/following/, Drawn before the reskin)", () => {
  const jae = FOLLOWING.following.find((m) => m.id === PICKER_AS_DRAWN.managerId)!;
  const picker = (
    <CheerPicker
      receiver={jae}
      line={receiverLine(FOLLOWING, jae)}
      lines={FOLLOWING.receivers.jae!.lines}
      kind={PICKER_AS_DRAWN.kind}
      picked={PICKER_AS_DRAWN.lineId}
      onKind={noop}
      onPick={noop}
      onSend={noop}
      onClose={noop}
    />
  );

  test("shows Deft Tomorrow's week, the kinds, the jeer lines that fit it, then Cancel and Send", () => {
    expectInOrder(text(picker), [
      "Cheer or jeer Deft Tomorrow",
      "Week 3 · 66 pts so far",
      "Cheer",
      "Jeer",
      "MANAGEMENT MUST EXPLAIN THIS CAPTAIN PICK. 2 PTS.",
      "NO TRANSFER AGAIN. IS ANYONE AT HEADQUARTERS?",
      "SET AND FORGET IS NOT A PHILOSOPHY. IT'S A NAP.",
      "66 POINTS. WE ARE NOT ANGRY. WE ARE GUTTED.",
      "THE TEMPLATE WAS RIGHT THERE, MATE.",
      "Cancel",
      "Send",
    ]);
    expect(trucksIn(text(picker))).toEqual([]);
    // The truck's other words are gone from every line a picker offers (approved/following/README.md).
    const lines = Object.values(FOLLOWING.receivers).flatMap((r) => r.lines.map((l) => l.text));
    expect(lines.filter((line) => /truck|coffee|protest|parked/i.test(line))).toEqual([]);
  });

  test("Jeer is chosen, its first line picked, no cheer line shows, and the line is said once: no preview panel", () => {
    const out = html(picker);
    expect(out).toMatch(/aria-pressed="true"[^>]*>Jeer/);
    expect(out.match(/checked=""/g)).toHaveLength(1);
    expect(out).not.toContain("AUTO-SUB SAVIOUR");
    expect(out.match(/MANAGEMENT MUST EXPLAIN THIS CAPTAIN PICK\. 2 PTS\./g)).toHaveLength(1);
    expect(out).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("Send waits for a line", () => {
    const off = html(<CheerPicker receiver={jae} line="" lines={[]} kind="cheer" onKind={noop} onPick={noop} onSend={noop} onClose={noop} />);
    expect(off).toMatch(/<button[^>]*disabled=""[^>]*>Send</);
  });

  test("opens on Cheer, its first line picked", () => {
    expect(pickerOn(FOLLOWING, "jae")).toEqual({ managerId: "jae", kind: "cheer", lineId: "c13" });
    expect(pickerOn(FOLLOWING, "jae", "jeer")).toEqual(PICKER_AS_DRAWN);
  });
});

test("what a deadline's swaps have gained is their sum, a loss taken off", () => {
  expect(FOLLOWING.feed[0]!.items.filter((i): i is DeadlineItem => i.kind === "deadline").map(gainSoFar)).toEqual([17, 24]);
});

test("summaries read as the picture writes them", () => {
  const moves = (over: Partial<DeadlineItem>): DeadlineItem => ({ kind: "deadline", id: "x", manager: FOLLOWING.following[0]!, transfers: 0, swaps: [], ...over });
  expect(movesSummary(moves({ transfers: 1 }))).toBe("1 transfer");
  expect(movesSummary(moves({ buff: week3Buff, transfers: 5, hit: 18 }))).toBe("Double Captain, 5 transfers, −18 pts");
  expect(captainNote(player("Faker", "T1", 18, { before: 12 }), 1.5)).toBe("12 × 1.5");
  expect(captainNote(player("ucal", "KRX", 2, {}), 1.5)).toBeUndefined();
  expect(captainNote(player("Keria", "T1", 5), 1.5)).toBeUndefined();
});
