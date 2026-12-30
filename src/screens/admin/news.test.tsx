// @vitest-environment node
// spec/12, News: an admin writes, changes and clears a player's or a coach's line and his Not starting flag, set
// against one of his team's series still to come (Craig, 28 Dec 2026).
import { ConvexError } from "convex/values";
import type { ChangeEvent } from "react";
import { describe, expect, test } from "vitest";
import type { NewNews, StoredNews } from "../../../convex/world/news";
import { Field, Select } from "../../parts";
import { HOUR, SCHEDULE, START } from "../../server/card.fixture";
import { expectInOrder, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { newsFailure, NewsTab, type NewsDesk } from "./NewsTab";
import { JOBS, WORDS } from "./words";

const FAKER = { id: "Faker", teamId: "T1", role: "mid" } as const;
const COACH = { id: "T1", teamId: "T1", role: "coach" } as const;
const ROSTERS = [{ team: "T1", picks: [{ ...FAKER, won: 18_500_000, name: "Faker" }, { ...COACH, won: 6_000_000, name: "kkOma" }] }];
/** The sim's clock between T1 v DK, being played, and HLE v T1, to come on Wed 3 Feb. */
const NOW_SCHEDULE = { ...SCHEDULE, simNow: START + 337 * HOUR };
const HLE_T1 = START + 504 * HOUR;
const KEPT: StoredNews[] = [{ key: "coach:T1", pick: COACH, line: "Out for Wednesday's series", flag: { teams: ["HLE", "T1"], startsAt: HLE_T1 } }];

const unsaved = () => Promise.reject(new Error("unsaved"));
const desk = (more: Partial<NewsDesk> = {}): NewsDesk => ({ rosters: ROSTERS, schedule: NOW_SCHEDULE, news: KEPT, onSetNews: unsaved, onClearNews: unsaved, ...more });
const draw = (more: Partial<NewsDesk> = {}) => () => NewsTab({ ...desk(more), zone: "Europe/London" });

const choose = (label: string, value: string): Step => (page) => given(page, Select, (props) => props.label === label).onChange(value);
const type = (value: string): Step => (page) => given(page, Field).onChange!({ target: { value } } as ChangeEvent<HTMLInputElement>);
const save: Step = (page) => given(page, "button", (props) => props.children === WORDS.saveNews).onClick!({} as never);

describe("the News tab", () => {
  test("lists the news kept: who, his line and his flag's series, with Edit and Clear", () => {
    expectInOrder(text(<Stepped draw={draw()} steps={[]} />), [WORDS.saveNews, "T1 kkOma", "Out for Wednesday's series", "Not starting: Wed 3 Feb 8:00am HLE v T1", WORDS.edit, WORDS.clearNews]);
  });

  test("no news yet, and a failed read, each say so", () => {
    expect(text(<Stepped draw={draw({ news: [] })} steps={[]} />)).toContain(WORDS.noNews);
    expect(text(<Stepped draw={draw({ rosters: new Error("Server down") })} steps={[]} />)).toContain("Server down");
  });

  test("a player picked offers only his team's series still to come; Save sends his line and the flag's series", () => {
    const sent: NewNews[] = [];
    const onSetNews = (news: NewNews) => {
      sent.push(news);
      return new Promise<never>(() => {});
    };
    const out = text(<Stepped draw={draw({ onSetNews })} steps={[choose(JOBS.player, "player:Faker"), type("Benched for the Wednesday series"), choose(WORDS.newsFlag, String(HLE_T1)), save]} />);
    expect(out).toContain(WORDS.notStartingFor("Wed 3 Feb 8:00am HLE v T1"));
    expect(out).not.toContain("T1 v DK");
    expect(sent).toEqual([{ pick: FAKER, line: "Benched for the Wednesday series", flag: { teams: ["HLE", "T1"], startsAt: HLE_T1 } }]);
  });

  test("a series halted before now and moved to a later day is offered on that day (#1262)", () => {
    const [halted, resumes] = [START + 320 * HOUR, START + 370 * HOUR];
    const schedule = {
      ...NOW_SCHEDULE,
      series: [...SCHEDULE.series, { id: "s5", gameweek: 3, startsAt: halted, teams: ["T1", "GEN"] as [string, string], score: null, listedAs: "m5" }],
      listed: [...SCHEDULE.listed, { id: "m5", gameweek: 3, startsAt: resumes, teams: ["T1", "GEN"] as [string, string], bestOf: 3, over: false }],
    };
    const out = text(<Stepped draw={draw({ schedule })} steps={[choose(JOBS.player, "player:Faker"), choose(WORDS.newsFlag, String(resumes))]} />);
    expect(out).toContain(WORDS.notStartingFor("Thu 28 Jan 6:00pm T1 v GEN"));
  });

  test("picking someone with news fills the form with it, so Save keeps his flag", () => {
    const sent: NewNews[] = [];
    const onSetNews = (news: NewNews) => {
      sent.push(news);
      return new Promise<never>(() => {});
    };
    text(<Stepped draw={draw({ onSetNews })} steps={[choose(JOBS.player, "coach:T1"), save]} />);
    expect(sent).toEqual([{ pick: COACH, line: "Out for Wednesday's series", flag: { teams: ["HLE", "T1"], startsAt: HLE_T1 } }]);
  });

  test("a flag whose series moved an hour, or is no longer listed, is kept by Edit then Save", () => {
    const kept = (startsAt: number) => {
      const sent: NewNews[] = [];
      const onSetNews = (news: NewNews) => {
        sent.push(news);
        return new Promise<never>(() => {});
      };
      const news = [{ ...KEPT[0]!, flag: { teams: ["HLE", "T1"], startsAt } }];
      text(<Stepped draw={draw({ onSetNews, news })} steps={[choose(JOBS.player, "coach:T1"), type("Out on Wednesday"), save]} />);
      return sent[0]?.flag;
    };
    expect(kept(HLE_T1 - HOUR)).toEqual({ teams: ["HLE", "T1"], startsAt: HLE_T1 });
    expect(kept(HLE_T1 + 48 * HOUR)).toEqual({ teams: ["HLE", "T1"], startsAt: HLE_T1 + 48 * HOUR });
  });

  test("a refused save says the rule it broke, in words", () => {
    expect(newsFailure(new ConvexError({ rule: "noLine" })).message).toBe("Write his line: his card shows it.");
    expect(newsFailure(new ConvexError({ rule: "notHisSeries" })).message).toBe(WORDS.newsRefused({ rule: "notHisSeries" }));
    expect(newsFailure(new Error("Server down")).message).toBe("Server down");
  });
});
