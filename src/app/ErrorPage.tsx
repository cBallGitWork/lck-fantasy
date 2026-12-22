import { SIGNED_IN } from "../fixtures/week3";
import { ErrorState, PAGE_FAILED, PageFrame, useSignIn } from "../parts";
import { PRODUCT } from "../paths";
import { ThemeStyle } from "../theme";

/** A fresh load, since a script that failed to load stays failed until one. */
const reload = () => window.location.reload();

/** In place of a page that broke or whose script didn't load: the normal frame, so every other page is a link away. */
export function ErrorPage() {
  const { signedOut } = useSignIn();
  return (
    <PageFrame screen="error" account={signedOut ? null : SIGNED_IN}>
      <ErrorState wholePage title={PAGE_FAILED.title} line={PAGE_FAILED.line} onRetry={reload} />
    </PageFrame>
  );
}

/** The same where the app's frame round every page broke, so its title and theme are gone too. */
export function RootErrorPage() {
  return (
    <>
      <title>{PRODUCT}</title>
      <ThemeStyle />
      <ErrorPage />
    </>
  );
}
