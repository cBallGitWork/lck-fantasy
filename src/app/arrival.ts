/**
 * Says on the page itself once it is first drawn, past its loading bars. A switch of region loads the site anew, and until then
 * index.html keeps the page you were on in front (Craig, 1 Jan 2027: a blank Home showed between the two). A browser that
 * can't hold a page over a load shows the bars, as a first visit does.
 */
export function markOnceDrawn(page: Document): void {
  const check = () => {
    if (!page.querySelector(".top-bar") || page.querySelector(".state-loading")) return;
    seen.disconnect();
    page.documentElement.dataset.drawn = "";
  };
  const seen = new MutationObserver(check);
  seen.observe(page.documentElement, { childList: true, subtree: true });
  check();
}
