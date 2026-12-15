// @vitest-environment node
import { expect, test } from "vitest";
import { html } from "../../testing/render";
import { HOME_IDLE, HOME_LIVE } from "./fixtures";
import { HomePage } from "./HomePage";

test("the hangul is a banner in the favourite team's colours, T1's, not grey text (spec/13-korean-touches.md:62-68; UI-350)", () => {
  for (const data of [HOME_IDLE, HOME_LIVE]) {
    const markup = html(<HomePage data={data} />);
    expect(markup).toContain('class="hangul-banner home__banner" lang="ko" style="background:#E2012D;color:#FFFFFF;border-bottom-color:#111111">바론 스틸 FC</span>');
    expect(markup).not.toContain("page-head__hangul");
  }
});
