// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { expectDeadlinePart, expectInOrder, html, noop, text, trucksIn } from "../../testing/render";
import { accept, captainNote, decline, movesSummary, receiverLine, removeFollower, sendCheer, unfollow, weekRows, type DeadlineItem } from "./feed";
import { MANAGERS } from "../../fixtures/managers";
import { SIGNED_IN } from "../../fixtures/week3";
import { FOLLOWING, PICKER_AS_DRAWN } from "./fixtures";
import { FollowingScreen } from ".";
import { FollowingPage } from "./FollowingPage";
import { FollowingView } from "./FollowingView";
import { CheerPicker } from "./CheerPicker";
import { pickerOn } from "./useCheerPicker";

/** Chovy Was Right There's Double Captain, as the fixture's feed sends it: its name with its effect. */
const week3Buff = FOLLOWING.feed[0]!.items.find((item): item is DeadlineItem => item.kind === "deadline" && item.buff !== undefined)!.buff!;

const view = (data = FOLLOWING) => <FollowingView data={data} account={SIGNED_IN} onCheer={noop} onAccept={noop} onDecline={noop} onList={noop} />;

/** The page's text from `from` on. */
const after = (out: string, from: string) => out.slice(out.indexOf(from));

describe("the page (approved/following/1440.png)", () => {
  const out = text(view());
  const markup = html(view());

  test("the head shows the title, then the two counts, each a key that opens its list", () => {
    expectInOrder(out, ["Following", "Following 3 of 50 ›", "Followers 5 ›"]);
    expect(markup.match(/<button type="button" class="following__count key-bare">/g)).toHaveLength(2);
    expect(markup).toMatch(/<a class="following__back arrow-link[^>]*href="\/"/);
    expect(out).toContain("‹ Home");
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
      "GEN 2–1 HLE",
      "Ended Sat 10:20am",
      "Chovy Was Right There",
      "20 pts",
      "GEN Kiin 5",
      "GEN Canyon 7",
      "GEN Chovy 8",
      "Cheer / Jeer ›",
      "NS 0–2 KRX",
      "Ended Fri 1:00pm",
      "Deft Tomorrow",
      "9 pts",
      "KRX Rich 4",
      "KRX ucal C 2",
      "NS Lehends 3",
      "Cheer / Jeer ›",
      "T1 2–1 HLE",
      "Peanut Butter Gank",
      "34 pts",
      "T1 Oner 11",
      "T1 Faker C 18 (12 × 1.5)",
      "T1 Keria 5",
      "Cheer sent",
      "Deadline 13 Jan 7:45am",
      "5 transfers",
      "Double Captain",
      "−18 pts hit",
      "Chovy Was Right There",
      "Gain so far",
      "T1 Doran → GEN Kiin +9",
      "T1 Peyz → GEN Ruler +4",
      "NS Lehends → T1 Keria −1",
      "+ 2 more ›",
      "Cheer / Jeer ›",
      "2 transfers",
      "−6 pts hit",
      "Peanut Butter Gank",
      "DK Lucid → T1 Oner 0",
      "GEN Chovy → T1 Faker +24",
      "Cheer sent",
      "Week 2",
      "GEN 2–0 BRO",
      "Ended Sun 12:30pm",
      "Deft Tomorrow",
      "21 pts",
      "GEN Ruler C 21 (14 × 1.5)",
      "Big Captain",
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
    expectDeadlinePart(markup, "13 Jan 7:45am");
    expect(out.match(/Deadline/g)).toHaveLength(1);
  });

  test("a series' end time is words, in sans, as the picture's (plate.md, Type)", () => {
    expect(markup).toContain('Ended <span class="time">Sat 10:20am</span>');
  });

  test("a series leads with crest, code, score, crest, code", () => {
    expect(markup).toMatch(/<div class="following__series"><img class="crest"[^>]*alt="GEN crest"[^>]*\/><span>GEN<\/span> <span class="following__score num">2–1<\/span> /);
  });

  test("the Captain carries the gold C, said Captain, and his sum is written once by his total", () => {
    expect(markup).toMatch(/<span class="captain-mark captain-mark--fact" role="img" aria-label="Captain">C<\/span> <b class="num">18<\/b><span class="following__sum num"> \(12 × 1\.5\)<\/span>/);
    expect(out.match(/× 1\.5/g)).toHaveLength(2);
  });

  test("a gain is green, a loss red and 0 plain, each on its chip; the points taken are red", () => {
    expect(markup).toContain('<span class="following__chip num following__chip--up">+9</span>');
    expect(markup).toContain('<span class="following__chip num following__chip--down">−1</span>');
    expect(markup).toContain('<span class="following__chip num">0</span>');
    expect(markup).toContain('<span class="following__chip following__chip--down num">−6 pts</span>');
  });

  test("a played buff shows as its icon and name, the icon its effect's, never read from its name", () => {
    expect(week3Buff).toEqual({ name: "Double Captain", effect: "doubleCaptain" });
    const renamed = { ...FOLLOWING, feed: FOLLOWING.feed.map((w) => ({ ...w, items: w.items.map((i) => (i.kind === "deadline" && i.buff ? { ...i, buff: { ...i.buff, name: "Twin Captains" } } : i)) })) };
    expect(html(view(renamed))).toMatch(/<span class="following__buff-box"><svg class="buff-icon following__buff-icon"[^>]*>.*?<\/svg><\/span><b>Twin Captains<\/b>/);
    expect(markup).toMatch(/<span class="following__buff"><span class="following__buff-box"><svg class="buff-icon following__buff-icon"[^>]*>.*?<\/svg><\/span><b>Double Captain<\/b>/);
  });

  test("three swaps show and the rest fold behind + 2 more ›", () => {
    expect(out).not.toContain("T1 Oner → GEN Canyon");
    expect(out.match(/\+ 2 more ›/g)).toHaveLength(1);
  });

  test("each repeated key names its manager for a screen reader", () => {
    for (const name of ['aria-label="Accept Ruler of None"', 'aria-label="Decline Ruler of None"', 'aria-label="Cheer or jeer Chovy Was Right There"']) {
      expect(markup).toContain(name);
    }
  });

  test("the key is on the cheerable week's rows only, and no key on the page is filled", () => {
    expect(after(out, "Week 2")).not.toContain("Cheer / Jeer ›");
    expect(out.match(/Cheer \/ Jeer ›/g)).toHaveLength(3);
    expect(markup).not.toContain("main-action");
  });

  test("a sent cheer shows as the grey off key on every row of that manager", () => {
    expect(markup.match(/<button type="button" class="outlined-key key-outlined key-off following__key" disabled="">Cheer sent<\/button>/g)).toHaveLength(2);
  });

  test("a manager's team name opens their profile, and the page sits in its frame", () => {
    expect(markup).toContain('data-screen="following"');
    expect(markup).toMatch(/<a[^>]*href="\/manager\/minji"[^>]*><b>Chovy Was Right There<\/b><\/a>/);
    expect(markup).toContain('href="/manager/ella"');
  });

  test("a series row names each player as team bar, code, name (plate.md, Rules 4), and so does a swap", () => {
    expect(markup).toMatch(/<li><span class="player-name player-name--phone-small"><i class="team-bar team-bar--wide"[^>]*><\/i><span class="player-name__team">GEN<\/span> <span class="player-name__name">Kiin<\/span>/);
    expect(markup).toMatch(/<span class="player-name__team">T1<\/span> <span class="player-name__name">Doran<\/span><\/span> <span class="following__for" role="img" aria-label="for">→<\/span>/);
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
    expect(source).toMatch(/<SectionHead className="following__section following__requests-head">\s*<button type="button" className="following__requests-key key-bare" aria-expanded=\{open\}/);
    expect(source).not.toMatch(/className="[^"]*section-head/);
  });

  test("the screen renders on its fixture", () => {
    expect(text(<FollowingScreen />)).toContain("5 transfers");
  });
});

describe("the opened lists (approved/following/, Not drawn)", () => {
  test("Following's count opens who you follow, each with Unfollow, and how many you may", () => {
    const out = text(<FollowingPage data={FOLLOWING} initialList="following" />);
    expectInOrder(after(out, "GEN Chovy 21"), ["Following", "3 of 50", "Chovy Was Right There", "Unfollow", "Peanut Butter Gank", "Unfollow", "Deft Tomorrow", "Unfollow"]);
    expect(html(<FollowingPage data={FOLLOWING} initialList="following" />)).toContain('aria-label="Unfollow Chovy Was Right There"');
  });

  test("Followers' count opens who follows you, each with Remove, then Block last and apart", () => {
    const page = <FollowingPage data={FOLLOWING} initialList="followers" />;
    expectInOrder(after(text(page), "GEN Chovy 21"), ["Followers", "5", "Chovy Was Right There", "Remove", "Block", "Kiin Bean", "Guma Gang", "Zeus Juice", "Remove", "Block"]);
    expect(html(page)).toMatch(/aria-label="Remove Chovy Was Right There">Remove<\/button><span class="following__apart"><button[^>]*aria-label="Block Chovy Was Right There">Block</);
  });

  test("no list is open until a count is pressed", () => {
    expect(html(<FollowingPage data={FOLLOWING} />)).not.toContain('role="dialog"');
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

describe("the controls", () => {
  test("Accept makes the asker a follower; Decline drops the request", () => {
    const accepted = accept(FOLLOWING, "ella");
    expect(accepted.requests.map((m) => m.id)).toEqual(["joe"]);
    expect(accepted.followers.map((m) => m.id)).toContain("ella");
    expect(decline(FOLLOWING, "joe").requests.map((m) => m.id)).toEqual(["ella"]);
    expect(text(view(accepted))).toContain("Followers 6 ›");
  });

  test("Unfollow takes the manager out of Following and the feed", () => {
    const after = unfollow(FOLLOWING, "jae");
    expect(after.following.map((m) => m.id)).toEqual(["minji", "dan"]);
    expect(after.feed.flatMap((w) => w.items).some((i) => i.manager.id === "jae")).toBe(false);
    expect(text(view(after))).toContain("Following 2 of 50 ›");
  });

  test("Remove (and Block, which calls it) takes a follower off the list", () => {
    expect(removeFollower(FOLLOWING, "tom").followers.map((m) => m.id)).toEqual(["minji", "dan", "sam", "priya"]);
  });

  test("a sent jeer marks every row of that manager, and a second is refused", () => {
    const sent = sendCheer(FOLLOWING, "jae", "jeer");
    const out = text(view(sent));
    expect(out.match(/Jeer sent/g)).toHaveLength(1);
    expect(out.match(/Cheer \/ Jeer ›/g)).toHaveLength(2);
    expect(() => sendCheer(sent, "jae", "cheer")).toThrow("already");
  });
});

test("summaries read as the picture writes them", () => {
  const moves = (over: Partial<DeadlineItem>): DeadlineItem => ({ kind: "deadline", id: "x", manager: FOLLOWING.following[0]!, transfers: 0, swaps: [], ...over });
  expect(movesSummary(moves({ transfers: 1 }))).toBe("1 transfer");
  expect(movesSummary(moves({ buff: week3Buff, transfers: 5, hit: 18 }))).toBe("Double Captain, 5 transfers, −18 pts");
  expect(captainNote({ name: "Faker", team: "T1", points: 18, captain: { before: 12 } }, 1.5)).toBe("(12 × 1.5)");
  expect(captainNote({ name: "ucal", team: "KRX", points: 2, captain: {} }, 1.5)).toBeUndefined();
  expect(captainNote({ name: "Keria", team: "T1", points: 5 }, 1.5)).toBeUndefined();
});
