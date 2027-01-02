// The browser's Back on a phone's full-screen sheet over Pick your squad (F5); the step it takes is backCloses.test.ts's.
import { beforeEach, expect, test, vi } from "vitest";
import { NO_SIGN_IN, type SignIn } from "../../parts";
import { html } from "../../testing/render";
import { PART_SQUAD } from "./fixtures";
import { FrontDoor } from "./FrontDoor";
import { MADE_UP } from "./index";
import { useLogIn } from "./useLogIn";

const window = vi.hoisted(() => ({ phone: true, back: [] as [open: boolean, close: () => void][] }));
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => window.phone, useWrapped: () => window.phone }));
vi.mock("../../parts/util/backCloses", () => ({ useBackCloses: (...back: [boolean, () => void]) => void window.back.push(back) }));

beforeEach(() => {
  window.phone = true;
  window.back = [];
});

const onSigningUp = vi.fn();
const draw = (initialStep: 0 | 1 | 2 | "logIn") => html(<FrontDoor {...MADE_UP} countries={[]} country="" initialSquad={PART_SQUAD} initialStep={initialStep} onSigningUp={onSigningUp} />);

test("F5: on a phone Back closes each of Save team's sheets and Log in, and is the page's own with none open", () => {
  for (const step of [1, 2, "logIn", 0] as const) draw(step);
  expect(window.back.map(([open]) => open)).toEqual([true, true, true, false]);
  // Closed as ✕ closes it: no longer on its way to sign up.
  window.back[0]?.[1]();
  expect(onSigningUp).toHaveBeenCalledWith(false);
});

test("on a desk, where the sheet stands over the page, Back is the page's own", () => {
  window.phone = false;
  draw(1);
  expect(window.back.map(([open]) => open)).toEqual([false]);
});

test("on any other page a phone's Back closes Log in, open by itself after an unfinished sign-in; a desk's leaves the page", () => {
  const Page = () => useLogIn({ ...NO_SIGN_IN, unfinished: "google" } as SignIn).sheet;
  html(<Page />);
  window.phone = false;
  html(<Page />);
  expect(window.back.map(([open]) => open)).toEqual([true, false]);
});
