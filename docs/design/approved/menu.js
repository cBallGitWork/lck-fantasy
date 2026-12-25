// The phone's one-row menu (plate.md, The phone): four pages, then More, which holds the rest.
// It reads the page's own `.nav`, so it is loaded after the page has drawn itself. `#more` or
// `?more` draws the menu open.
(function () {
  const PHONE = 700, IN_ROW = ["Home", "Pick Team", "Transfers", "Points"];
  const nav = document.querySelector(".top .nav") || document.querySelector(".nav");
  if (!nav || innerWidth > PHONE) return;
  const league = document.documentElement.classList.contains("lec") ? "LEC" : "LCK";
  const links = [...nav.querySelectorAll("a")];
  links.forEach((a) => { if (a.textContent === "Schedule") a.textContent = league; });
  const rest = links.filter((a) => !IN_ROW.includes(a.textContent));
  if (!rest.some((a) => a.textContent === "Rules")) rest.push(Object.assign(document.createElement("a"), { href: "#", textContent: "Rules" }));
  const open = new URLSearchParams(location.search).has("more");
  const more = document.createElement("button");
  more.type = "button";
  more.className = "more" + (rest.some((a) => a.classList.contains("on")) ? " on" : "");
  more.setAttribute("aria-expanded", open);
  more.innerHTML = 'More <svg width="10" height="7" viewBox="0 0 10 7" aria-hidden="true"><path d="M0 0h10L5 7z" fill="currentColor"/></svg>';
  const panel = document.createElement("div");
  panel.className = "more-pages";
  panel.hidden = !open;
  panel.append(...rest);
  nav.append(more, panel);
  more.addEventListener("click", () => { panel.hidden = !panel.hidden; more.setAttribute("aria-expanded", !panel.hidden); });
  const style = document.createElement("style");
  style.textContent = `
    html.lck { --band: #4338A8; --band-ink: #FFFFFF; } html.lec { --band: #0B1238; --band-ink: #FFFFFF; }
    .nav { position: relative; z-index: 20; grid-template-columns: 1fr 1.12fr 1.12fr 1fr 1fr !important; font-size: 14px !important; }
    .nav > a, .nav > .more { display: flex; align-items: center; justify-content: center; height: 44px; padding: 0 !important; border: 0 !important; white-space: nowrap; }
    .nav > .more { gap: 5px; background: none; color: inherit; font: inherit; }
    .nav > .on { font-weight: 800; box-shadow: inset 0 -3px 0 var(--ink); }
    .nav > .more[aria-expanded="true"] svg { transform: rotate(180deg); }
    .nav .more-pages { position: absolute; left: 0; right: 0; top: 100%; background: var(--band); color: var(--band-ink); }
    .nav .more-pages[hidden] { display: none; }
    .nav .more-pages a { display: flex; align-items: center; justify-content: flex-start; height: 48px; padding: 0 16px; border: 0; font-size: 16px; font-weight: 600; box-shadow: none; color: inherit; }
    .nav .more-pages a + a { border-top: 1px solid rgba(255, 255, 255, .22); }
    .nav .more-pages a.on { font-weight: 800; box-shadow: inset 4px 0 0 var(--band-ink); }
    .nav .more-pages a.live::before { background: currentColor; }`;
  document.head.append(style);
})();
