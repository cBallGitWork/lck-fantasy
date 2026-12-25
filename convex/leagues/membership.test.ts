import { describe, expect, test } from "vitest";
import { autoLeagues, canChangeFavouriteTeam, currentGameweek, joinCode, joinProblems, mayAct, normalCode, startGameweekChoices } from "./membership";

const FPL_LIKE = { privateLeagueCap: 25, privateLeagueSize: null }; // fixture values: the real ones are data

describe("autoLeagues", () => {
  test("a new manager joins Overall, their country's league and their team's", () => {
    expect(autoLeagues({ country: "United Kingdom", favouriteTeamId: "t1" })).toEqual([
      { kind: "overall" },
      { kind: "country", country: "United Kingdom" },
      { kind: "team", teamId: "t1" },
    ]);
  });
});

describe("canChangeFavouriteTeam", () => {
  test("open until the first gameweek's deadline, then fixed", () => {
    const deadline = Date.UTC(2027, 0, 14, 9);
    expect(canChangeFavouriteTeam(deadline, deadline - 1)).toBe(true);
    expect(canChangeFavouriteTeam(deadline, deadline)).toBe(false);
  });
});

describe("joinProblems", () => {
  test("up to 25 private leagues, and no size cap", () => {
    expect(joinProblems(24, 10_000, FPL_LIKE)).toEqual([]);
    expect(joinProblems(25, 3, FPL_LIKE)).toEqual([{ rule: "privateLeagueCap", cap: 25 }]);
  });

  test("both numbers are data", () => {
    expect(joinProblems(2, 50, { privateLeagueCap: 3, privateLeagueSize: 50 })).toEqual([{ rule: "leagueFull", size: 50 }]);
  });
});

describe("startGameweekChoices", () => {
  const gameweeks = [1, 2, 3, 4, 5, 6].map((number) => ({ number, deadline: number * 100 }));
  const choices = (now: number) => startGameweekChoices(gameweeks, now).map((gameweek) => gameweek.number);

  test("the first, before its deadline, or a later one", () => {
    expect(choices(50)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("LG-075: made after gameweek 4's deadline, it counts from gameweek 5 by default, or a later one", () => {
    expect(choices(400)).toEqual([5, 6]);
  });

  test("none once the season's last deadline has passed", () => {
    expect(choices(600)).toEqual([]);
  });
});

describe("mayAct", () => {
  test("the maker can rename, remove a manager and delete", () => {
    for (const action of ["rename", "remove", "delete"] as const) {
      expect(mayAct(action, "maker", "maker")).toBe(true);
      expect(mayAct(action, "member", "maker")).toBe(false);
    }
  });

  test("any other member can leave", () => {
    expect(mayAct("leave", "member", "maker")).toBe(true);
  });

  test("the maker can't leave without deleting the league", () => {
    expect(mayAct("leave", "maker", "maker")).toBe(false);
  });
});

describe("joinCode", () => {
  const first = () => 0; // always the first character, A
  test("up to four letters of the name's first word, then four random characters", () => {
    expect(joinCode("Gank squad", first)).toBe("GANK-AAAA");
    expect(joinCode(" Pub League", first)).toBe("PUB-AAAA");
  });

  test("two random parts for a name with no Latin letters at its start", () => {
    expect(joinCode("한강 리그", first)).toBe("AAAA-AAAA");
  });

  test("a typed code matches in any case, spaces trimmed", () => {
    expect(normalCode(" gank-4tq1 ")).toBe("GANK-4TQ1");
  });
});

describe("currentGameweek", () => {
  const gameweeks = [3, 1, 2].map((number) => ({ number, deadline: number * 100 }));

  test("the latest whose deadline has passed, as FPL counts it; the first before any has", () => {
    expect(currentGameweek(gameweeks, 50)).toBe(1);
    expect(currentGameweek(gameweeks, 200)).toBe(2);
    expect(currentGameweek(gameweeks, 1_000)).toBe(3);
  });
});
