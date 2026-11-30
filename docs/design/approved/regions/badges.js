// Flol's own badge for each region, with none of Riot's or OGN's artwork (plate.md, The look). Each leans on its league's
// first mark (Craig, 29 Nov 2026: lean in more): the LCK's on OGN's Champions Korea, a white star with a bird's head cut
// into it over Roman capitals whose first letter is oversized, ours with a magpie, Korea's bird, and reading LCK over Flol and Korea; the
// LEC's on the EU LCS shield, an angular black shield with a white rim, Europe on its top band, white letters across it
// and a crimson ribbon at its foot, ours reading LEC, Fantasy and Flol.
// regionBadge("LCK" | "LEC", width) gives the SVG; at 120px and under each has its own small drawing with no lettering; at 24px and under the star is plain.
// Approved by Craig, 30 Nov 2026.
(function () {
  const pt = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const starPts = (cx, cy, R, r) => { const p = []; for (let i = 0; i < 10; i++) p.push(pt(cx, cy, i % 2 ? r : R, -90 + i * 36).map((n) => n.toFixed(2)).join(",")); return p.join(" "); };
  const ROMAN = 'font-family="Cinzel, Georgia, serif"', SANS = 'font-family="IBM Plex Sans, sans-serif" font-weight="700"';
  const INK = "#0A1226", WHITE = "#F4F6FA", GOLD = "#E0B04A";
  // The magpie, cut into the star as a bust: a flat forehead running straight into a stout, straight, pointed bill, a crown that peaks
  // behind the eye, a thick neck, and the white shoulder patch that tells a magpie from a crow. Its foot is a chevron that
  // follows the star's lower notch, and every edge keeps clear of the star's inner corners, so the five arms stay whole.
  // Drawn in a star centred (60, 44), radius 40, waist 17.
  const BUST = "M46.4 58.2 C46.8 52.5 48.6 47.5 49.6 42.5 C49.8 35.4 53.6 31 58.6 29.8 C62.8 29.4 66.2 31.4 68.4 34.6 C72.6 34.6 77.6 36.2 81.5 38.7 L70 42.4 L70.6 45 C70 49.6 71.2 54 73.8 58.6 L72 62.6 L60 54.8 L48 62.6Z";
  const PATCH = "M49.4 51.4 C52.6 49.8 56.6 50.8 58.8 52.9 L49 59.3 C48.7 56.6 48.9 54 49.4 51.4Z";
  const magpie = (plain) => `<path d="${BUST}" fill="${INK}"/>` + (plain ? "" : `<path d="${PATCH}" fill="${WHITE}"/>`) + `<circle cx="65.4" cy="37.6" r="${plain ? 2.1 : 1.25}" fill="${WHITE}"/>`;
  const lck = (small, tiny, micro) => small
    ? `<polygon points="${starPts(60, 63, 60, 25.5)}" fill="${WHITE}"/>${micro ? "" : `<g transform="translate(60 63) scale(${tiny ? 1.25 : 1.5}) translate(-60 -44)">${magpie(tiny)}</g>`}`
    : `<polygon points="${starPts(60, 44, 40, 17)}" fill="${WHITE}"/>${magpie(false)}
      <text ${ROMAN} fill="${WHITE}"><tspan x="23" y="108" font-size="40" font-weight="500">L</tspan><tspan x="50" y="101" font-size="26" font-weight="700" letter-spacing="6">CK</tspan></text>
      <text ${ROMAN} font-weight="700" x="25.5" y="116.5" font-size="7" textLength="71" fill="${WHITE}">FLOL · KOREA</text>`;
  // The shield: a flat top band, angled shoulders, sides falling to a point; its steel lit from the top left.
  const OUT = "24,6 96,6 112,22 110,80 60,117 10,80 8,22", LIT = "24,6 96,6 60,60 12,70 8,22", MID = "27,12 93,12 105,25 103.5,77 60,109 16.5,77 15,25", IN = "29,24 91,24 100,28 99,62 21,62 20,28", SMALL_IN = "19,32 101,32 100,76 60,104 20,76";
  // Flat, as the shield's last year (Craig's picture, 29 Nov 2026): black, a white rim and keyline, white letters, crimson.
  const CRIMSON = "#B5121B", BLOOD = "#7A0C12", BLACK = "#0B0B10";
  const lec = (small) => small
    ? `<polygon points="${OUT}" fill="${WHITE}"/><polygon points="${SMALL_IN}" fill="${BLACK}"/><path d="M1 56 H119 L112 68 L119 80 H1 L8 68Z" fill="${CRIMSON}"/>`
    : `<polygon points="${OUT}" fill="${WHITE}"/><polygon points="${MID}" fill="${BLACK}"/><polyline points="21,68 20,28 29,24 91,24 100,28 99,68" fill="none" stroke="${WHITE}" stroke-width="1.5"/>
      <text ${SANS} x="61.3" y="21.3" font-size="8" letter-spacing="2.6" fill="${WHITE}" text-anchor="middle">EUROPE</text>
      <text ${ROMAN} font-weight="900" x="60.5" y="55.5" font-size="32" letter-spacing="1" fill="${WHITE}" text-anchor="middle">LEC</text>
      <path d="M2 71 H16 V88 H2 L7 79.5Z" fill="${BLOOD}"/><path d="M118 71 H104 V88 H118 L113 79.5Z" fill="${BLOOD}"/>
      <path d="M9 84 L16 88 V84Z" fill="#4A070B"/><path d="M111 84 L104 88 V84Z" fill="#4A070B"/>
      <path d="M9 67 Q60 62 111 67 V84 Q60 79 9 84Z" fill="${CRIMSON}"/>
      <defs><path id="lecRib" d="M13.3 79.6 Q61.3 74.6 109.3 79.6"/></defs><text ${SANS} font-size="10" letter-spacing="2.6" fill="#FFFFFF" text-anchor="middle"><textPath href="#lecRib" startOffset="50%">FANTASY</textPath></text>
      <text ${SANS} x="61.3" y="93" font-size="8" letter-spacing="2.6" fill="${WHITE}" text-anchor="middle">FLOL</text>`;
  window.regionBadge = (region, w = 120) => `<svg class="badge" viewBox="0 0 120 120" width="${w}" height="${w}" aria-hidden="true">${region === "LEC" ? lec(w <= 120) : lck(w <= 120, w <= 32, w <= 24)}</svg>`;
})();
