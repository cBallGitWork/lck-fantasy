// Country flags for the flags picture (spec/16, Flags; issue #375), drawn as data/flags/united-kingdom.svg is: a 60 by 40
// viewBox, flat colours. flag(code, w) gives a 3:2 flag `w` wide with a 1px keyline, so a white flag holds on a dark ground.
// The build holds each as data/flags/<country>.svg; these are the picture's copies.
(function () {
  const tri = (a, b, c, vertical = true) => vertical
    ? `<rect width="20" height="40" fill="${a}"/><rect x="20" width="20" height="40" fill="${b}"/><rect x="40" width="20" height="40" fill="${c}"/>`
    : `<rect width="60" height="13.4" fill="${a}"/><rect y="13.3" width="60" height="13.4" fill="${b}"/><rect y="26.6" width="60" height="13.4" fill="${c}"/>`;
  const nordic = (ground, cross, inner) => `<rect width="60" height="40" fill="${ground}"/><path d="M22 0v40M0 20h60" stroke="${cross}" stroke-width="${inner ? 10 : 7}"/>` + (inner ? `<path d="M22 0v40M0 20h60" stroke="${inner}" stroke-width="5"/>` : "");
  // Korea's at 20px: the taegeuk and the four trigrams as short black bars.
  const bars = (x, y, deg, broken) => `<g transform="rotate(${deg} ${x} ${y})">${[-3, 0, 3].map((d, i) => broken[i] ? `<rect x="${x - 5}" y="${y + d - 1}" width="4.2" height="2" fill="#111"/><rect x="${x + 0.8}" y="${y + d - 1}" width="4.2" height="2" fill="#111"/>` : `<rect x="${x - 5}" y="${y + d - 1}" width="10" height="2" fill="#111"/>`).join("")}</g>`;
  const F = {
    "united-kingdom": '<rect width="60" height="40" fill="#1F3A93"/><path d="M0 0 60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#E2012D" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="12"/><path d="M30 0v40M0 20h60" stroke="#E2012D" stroke-width="7"/>',
    "south-korea": `<rect width="60" height="40" fill="#fff"/><g transform="rotate(33.7 30 20)"><path d="M20 20a10 10 0 0 1 20 0z" fill="#CD2E3A"/><path d="M20 20a10 10 0 0 0 20 0z" fill="#0047A0"/><circle cx="25" cy="20" r="5" fill="#CD2E3A"/><circle cx="35" cy="20" r="5" fill="#0047A0"/></g>`
      + bars(11, 8, -56.3, [0, 0, 0]) + bars(49, 32, -56.3, [1, 1, 1]) + bars(49, 8, 56.3, [1, 0, 1]) + bars(11, 32, 56.3, [0, 1, 0]),
    germany: tri("#111", "#DD0000", "#FFCE00", false),
    france: tri("#002395", "#FFFFFF", "#ED2939"),
    italy: tri("#009246", "#FFFFFF", "#CE2B37"),
    belgium: tri("#111", "#FDDA24", "#EF3340"),
    spain: '<rect width="60" height="40" fill="#AA151B"/><rect y="10" width="60" height="20" fill="#F1BF00"/>',
    denmark: nordic("#C8102E", "#FFFFFF"),
    sweden: nordic("#006AA7", "#FECC02"),
    norway: nordic("#BA0C2F", "#FFFFFF", "#00205B"),
    poland: '<rect width="60" height="40" fill="#fff"/><rect y="20" width="60" height="20" fill="#DC143C"/>',
    "czech-republic": '<rect width="60" height="40" fill="#fff"/><rect y="20" width="60" height="20" fill="#D7141A"/><path d="M0 0 30 20 0 40z" fill="#11457E"/>',
    bulgaria: tri("#FFFFFF", "#00966E", "#D62612", false),
    netherlands: tri("#AE1C28", "#FFFFFF", "#21468B", false),
    greece: `<rect width="60" height="40" fill="#0D5EAF"/>${[1, 3, 5, 7].map((i) => `<rect y="${i * 4.44}" width="60" height="4.44" fill="#fff"/>`).join("")}<rect width="22.2" height="22.2" fill="#0D5EAF"/><path d="M11.1 0v22.2M0 11.1h22.2" stroke="#fff" stroke-width="4.44"/>`,
    turkey: '<rect width="60" height="40" fill="#E30A17"/><circle cx="22" cy="20" r="10" fill="#fff"/><circle cx="24.5" cy="20" r="8" fill="#E30A17"/><path d="M33 20l-5.2 1.7 3.2-4.4v5.4l-3.2-4.4z" fill="#fff"/>',
    japan: '<rect width="60" height="40" fill="#fff"/><circle cx="30" cy="20" r="12" fill="#BC002D"/>',
    ireland: tri("#169B62", "#FFFFFF", "#FF883E"),
    nigeria: tri("#008751", "#FFFFFF", "#008751"),
    portugal: '<rect width="60" height="40" fill="#FF0000"/><rect width="24" height="40" fill="#006600"/><circle cx="24" cy="20" r="7" fill="#FFCC00"/><circle cx="24" cy="20" r="4.6" fill="#fff"/><path d="M21.6 17h4.8v4.4a2.4 2.4 0 0 1-4.8 0z" fill="#C8102E"/>',
  };
  window.FLAG_NAME = { "united-kingdom": "United Kingdom", "south-korea": "South Korea", germany: "Germany", france: "France", italy: "Italy", belgium: "Belgium", spain: "Spain", denmark: "Denmark", sweden: "Sweden", norway: "Norway", poland: "Poland", "czech-republic": "Czechia", bulgaria: "Bulgaria", netherlands: "Netherlands", greece: "Greece", turkey: "Türkiye", japan: "Japan", ireland: "Ireland", nigeria: "Nigeria", portugal: "Portugal" };
  window.flag = (code, w = 20) => `<svg class="flag" viewBox="0 0 60 40" width="${w}" height="${(w * 2) / 3}" role="img" aria-label="${window.FLAG_NAME[code]}"><title>${window.FLAG_NAME[code]}</title>${F[code]}<rect x="0.75" y="0.75" width="58.5" height="38.5" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/></svg>`;
})();
