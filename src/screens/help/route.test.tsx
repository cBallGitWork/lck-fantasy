// @vitest-environment node
// Help's route: where a tab and the narrow window's picker send the reader (approved/help/, Controls).
import { expect, test, vi } from "vitest";
import { PATHS, RULES_HASH } from "../../paths";
import { htmlOn, routerAt } from "../../testing/render";
import { GUIDE } from "./guide/words";
import type { HelpPage } from "./HelpPage";
import { HelpScreen } from "./index";
import { RULES } from "./rules/words";

/** What the route hands the page, kept as it draws. */
const page = vi.hoisted(() => ({ props: undefined as Parameters<typeof HelpPage>[0] | undefined }));
vi.mock("./HelpPage", async (actual) => ({
  ...(await actual<typeof import("./HelpPage")>()),
  HelpPage: (props: Parameters<typeof HelpPage>[0]) => {
    page.props = props;
    return null;
  },
}));

/** The route at an address, its page's props, and where it has sent the reader. */
function open(path: string) {
  const router = routerAt(path);
  const navigate = vi.spyOn(router, "navigate").mockResolvedValue();
  htmlOn(router, <HelpScreen />);
  if (!page.props) throw new Error("Help's route drew no page.");
  return { props: page.props, navigate };
}

test("picking a section lands on its hash, and a guide page on its own", () => {
  const { props, navigate } = open(`${PATHS.help}#${RULES_HASH}`);
  expect(props.hash).toBe(RULES_HASH);
  vi.stubGlobal("document", { getElementById: () => null });
  for (const id of [...RULES.map(({ id }) => id), ...GUIDE.map((item) => item.id)]) {
    props.onPick?.(id);
    expect(navigate).toHaveBeenLastCalledWith({ to: PATHS.help, hash: id });
  }
  vi.unstubAllGlobals();
});

test("the Rules tab opens /help#rules and the How to play tab /help", () => {
  const { props, navigate } = open(PATHS.help);
  props.onTab?.("Rules");
  expect(navigate).toHaveBeenLastCalledWith({ to: PATHS.help, hash: RULES_HASH });
  props.onTab?.("Help");
  expect(navigate).toHaveBeenLastCalledWith({ to: PATHS.help, hash: "" });
});
