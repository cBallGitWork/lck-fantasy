import type { ReactNode } from "react";
import { PRODUCT, SCREEN_NAME, type ScreenKey } from "../../paths";
import { Loading } from "../display/States";
import { useFocusOnceLoaded } from "./AppFrame";
import { PageFrame } from "./PageFrame";
import { PageHead } from "./PageHead";
import { PAGES } from "./pages";
import type { TopBarItem } from "./TopBar";

interface LoadingPageProps {
  page: ScreenKey;
  /** The team's name in the top bar, where the page has read it. */
  account?: string | null;
  /** The top bar's item, where it follows the page that opened this one (the coach card). */
  active?: TopBarItem;
}

/** A page before its answers are here: its title over quiet bars (plate.md, States; Craig, 31 Dec 2026). */
export const LoadingPage = (props: LoadingPageProps) => (
  <BarePage {...props}>
    <Loading />
  </BarePage>
);

/** A page with only its title, over what stands in for the rest. */
export function BarePage({ page, account = null, children, ...lit }: LoadingPageProps & { children: ReactNode }) {
  useFocusOnceLoaded();
  return (
    <PageFrame {...PAGES[page]} {...lit} account={account}>
      <PageHead title={SCREEN_NAME[page]} />
      {children}
    </PageFrame>
  );
}

/** The same at an address with no page of its own, a visitor's landing page among them: the product's name. */
export function LoadingFlol({ account = null }: Pick<LoadingPageProps, "account">) {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="loading" account={account}>
      <PageHead title={PRODUCT} />
      <Loading />
    </PageFrame>
  );
}
