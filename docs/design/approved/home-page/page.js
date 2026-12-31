(function () {
  const Q = new URLSearchParams(location.search), B = Q.get("d") === "b", S = Q.get("s") || "";
  const K = window.KIT, back = S === "back", spring = S === "spring";
  const NAME = { top:"Top", jng:"Jungle", mid:"Mid", bot:"Bot", sup:"Support", flex:"Flex", coach:"Coach", b1:"Bench", b2:"Bench" };
  const field = (r, t) => `--tc:${K.colour[r][t]};--k:${t === "G2" ? "rgba(255,255,255,.62)" : "var(--key)"}`;
  const shirt = (r, t) => `<img class="keyed" src="${K.shirt[r][t]}" alt="">`;
  const crest = (r, t) => `<img${t === "DK" ? ' class="sink"' : ""} src="${K.crest[r][t]}" alt="">`;
  const role = (s, n) => K.role(s, n, "#fff");
  const pl = (r, t, n) => `<span class="pl"><i style="background:${K.colour[r][t]}"></i><b>${t}</b><em>${n}</em></span>`;
  // Week 3's top scorer in each role, his own points (no Captain): the reskin's made-up season (shared.js, landing/page.html).
  const BEST = {
    lck: [["top","GEN","Kiin",19],["jng","GEN","Canyon",12],["mid","T1","Faker",22],["bot","GEN","Ruler",17],["sup","T1","Keria",12]],
    lec: [["top","KC","Canna",13],["jng","TH","Razork",8],["mid","G2","Caps",23],["bot","KC","Caliste",21],["sup","G2","Mikyx",8]],
  };
  const KEPT = [["top","HLE","Zeus","14.0"],["jng","GEN","Canyon","15.5"],["mid","T1","Faker","18.5"],["bot","GEN","Ruler","16.0"],["sup","HLE","Delight","10.0"],["flex"],["coach","T1","kkOma","7.0"],["b1"],["b2"]];
  const TEAM = [["top","HLE","Zeus",14],["jng","GEN","Canyon",12],["mid","T1","Faker",33,1],["bot","GEN","Ruler",17],["sup","HLE","Delight",8],["flex","DK","Siwoo",9],["coach","T1","kkOma",16]];
  const slat = (r, x, kept) => x[1] ? `<div class="sl" style="${field(r, x[1])}"><span class="f">${shirt(r, x[1])}<span class="ro">${role(x[0], 22)}</span></span><span class="w"><b><i></i>${x[1]}</b><em>${x[2]}</em></span><span class="p"><b class="n${kept ? " m" : ""}">${kept ? "₩" + x[3] + "m" : x[3] + "<small>pts</small>"}</b></span></div>`
    : `<div class="sl no"><span class="f"><b>+</b><span class="ro">${x[0][0] === "b" ? `<b>${x[0][1]}</b>` : role(x[0], 22)}</span></span><span class="w"><em>${NAME[x[0]]}</em></span><span class="p"><b></b></span></div>`;
  const INFO = { lck: ["LCK", "Korea", "Wed 3 Feb 7:45am"], lec: ["LEC", "Europe", "Fri 5 Feb 4:45pm"] };
  const id = (r) => `<div class="id"><span class="bdg">${window.regionBadge(INFO[r][0], 76)}</span><div><h2 class="d">${INFO[r][0]}</h2><p>${back && r === "lck" ? "<b>6 of 9</b> picked" : spring && r === "lec" ? "Europe" : `<span class="ctry">${INFO[r][1]}</span><i style="font-style:normal">Deadline </i><b>${INFO[r][2]}</b>`}</p></div></div>`;
  const key = (r) => r === "lec" && spring ? `<a class="key out two" href="#">Opens in spring<small class="go">Schedule and stats</small></a>`
    : back && r === "lck" ? `<a class="key go" href="#">Finish your LCK squad</a>`
    : `<a class="key go${back ? " out" : ""}" href="#">${back ? "Pick a squad" : `Pick your ${INFO[r][0]} squad`}</a>`;
  const top = (l, r) => `<header class="top"><a href="#" aria-label="Flol" style="color:${l}">${K.logo}</a><a class="lnk go" href="#" style="color:${r}">Log in</a></header>`;
  const phone = innerWidth <= 700;
  const PT = "The free League of Legends fantasy game." + (B ? " No sign-up to start." : "");

  const SPOT = { top:[132,124], jng:[196,340], mid:[372,372], bot:[424,600], sup:[598,600], coach:[122,600], flex:[598,124] }, PH = { top:[53,50], flex:[337,50], jng:[96,176], mid:[212,190], coach:[53,338], bot:[229,338], sup:[337,338] };
  const rift = `<div class="rift lck">${window.RIFT_MAP("calm").replace('viewBox="0 0 720 720"', 'viewBox="36 36 648 648"')}${TEAM.map((x) => `<div class="rt" style="${field("lck", x[1])};--x:${(SPOT[x[0]][0]-36)/6.48}%;--y:${(SPOT[x[0]][1]-36)/6.48}%;--px:${PH[x[0]][0]/3.9}%;--py:${PH[x[0]][1]/3.9}%"><span class="f">${shirt("lck", x[1])}<span class="ro">${role(x[0], 21)}</span>${x[4] ? '<span class="cee">C</span>' : ""}</span><span class="w"><i></i><b>${x[1]}</b><em>${x[2]}</em></span><span class="p"><b class="n">${x[3]}</b>pts</span></div>`).join("")}</div>`;
  const nineT = ["HLE","GEN","T1","GEN","HLE","DK","T1","KT","KT"];
  const steps = `<div class="steps">
    <section class="st"><span class="d">1</span><div><h3 class="d">Pick nine</h3><p class="say2">One per role, a flex, a coach and two on the bench. Budget ₩100.0m.</p><div class="pic nine">${nineT.map((t) => `<span style="${field("lck", t)}">${shirt("lck", t)}</span>`).join("")}</div></div></section>
    <section class="st"><span class="d">2</span><div><h3 class="d">Score points</h3><p class="say2">Best two games of a series count. Captain scores ×1.5.</p><div class="pic gm">${pl("lck", "T1", "Faker")}<span class="o">v HLE</span><span class="g"><b>5</b></span><span class="g x"><b>2</b></span><span class="g"><b>7</b></span><span class="o">v DK</span><span class="g"><b>4</b></span><span class="g"><b>6</b></span><span class="x15"><span class="cee">C</span>×1.5</span><span class="sum d">33</span></div></div></section>
    <section class="st"><span class="d">3</span><div><h3 class="d">Private leagues</h3><p class="say2">Create one or join with a code.</p><div class="pic lg"><div><b>1</b>Kiin Bean<b class="n">312</b></div><div class="you"><b>2</b>Baron Steal FC<b class="n">296</b></div><div><b>3</b>Chovy Was Right There<b class="n">291</b></div></div></div></section>
    ${B ? "" : '<a class="lnk go rules" href="#">Full rules</a>'}</div>`;
  const SER = { lck: [["Wed 3 Feb","10:30am","T1","KT"],["Sat 6 Feb","8:00am","HLE","NS"],["Sun 7 Feb","10:30am","T1","GEN"]], lec: [["Fri 5 Feb","7:15pm","G2","FNC"],["Sun 7 Feb","5:00pm","FNC","KC"],["Sun 7 Feb","7:15pm","G2","MKOI"]] };
  const fx = (r, s) => `<div class="fx"><b>${s[2]}</b>${crest(r, s[2])}<span><small>${s[0]}</small>${s[1]}</span>${crest(r, s[3])}<b>${s[3]}</b></div>`;
  const half = (r) => `<section class="half ${r}"><div class="hh"><h2 class="d">${INFO[r][0]}</h2><p><b>Week 4</b><br>Best of 3</p></div>${SER[r].map((s) => fx(r, s)).join("")}<div class="end"><a class="lnk go" href="#">All ${INFO[r][0]} series</a>${key(r)}</div></section>`;
  const foot = `<footer class="foot lck"><div><p>${K.riot}</p><nav><a href="#">Help</a><a href="#">Privacy</a><a href="#">Terms</a></nav></div></footer>`;
  const bdL = `<div class="bd"><svg viewBox="0 0 704 232" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${K.strokes()}</svg></div>`;
  const bdR = `<div class="bd"><svg viewBox="0 0 704 232" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${K.cells(B ? 45 : 14)}</svg></div>`;

  if (!B) {
    const H1 = back ? "3 picks to go" : phone  ? "Fantasy<br>LoL<br>Esports" : "Fantasy LoL<br>Esports";
    const say = `<div class="say"><h1 class="d">${H1}</h1><p>${back ? "₩19.0m left. Deadline <b>Wed 3 Feb 7:45am</b>" : (spring ? PT.replace("the LCK or the LEC", "the LCK") : PT) + "<br>" + " No sign-up to start."}</p></div>`;
    // coming back, your league takes the room: nine slots, and the seam moves over
    const sd = back && !phone ? "--sd:210px" : "";
    document.body.innerHTML = `<div class="A${back ? " back" : ""}"><main>
      <section class="hero" style="${sd}"><div class="gr lck">${bdL}</div><div class="gr lec">${bdR}</div>
        <div class="in"><div class="lay lck">${say}</div><div class="lay lec" aria-hidden="true">${say}</div>
          <div class="side lck">${id("lck")}${key("lck")}</div><div class="side lec">${id("lec")}${key("lec")}</div>
          <div class="strip lck"><span class="cap lab">${back ? "Your squad" : "Week 3 top scorers"}</span>${(back ? KEPT : BEST.lck).map((x) => slat("lck", x, back)).join("")}</div>
          <div class="strip lec"><span class="cap lab">Week 3 top scorers</span>${BEST.lec.map((x) => slat("lec", x)).join("")}</div>
        </div>${top("#fff", phone ? "#fff" : "#0B1238")}</section>
      <section class="how lck"><div>${rift}${steps}</div></section>
      <section class="wk"><div class="gr lck"></div><div class="gr lec"></div><div class="in">${half("lck")}${half("lec")}</div></section></main>${foot}</div>`;
  } else {
    const door = (r) => `<div class="door ${r}">${id(r)}${key(r)}</div>`;
    const all = SER.lck.map((s) => ["lck", s]).concat(SER.lec.map((s) => ["lec", s])), ord = [0, 3, 1, 4, 2, 5].map((i) => all[i]);
    document.body.innerHTML = `<div class="B"><main><section class="hero"><div class="gr lck">${bdL}</div><div class="gr lec">${bdR}</div><div class="in">
      <div class="say"><h1 class="d">Fantasy<br>LoL<br>Esports</h1><p>${PT}</p></div><div class="doors">${door("lck")}${door("lec")}</div>
      <div class="stage"><div class="rh"><div class="seg"><span class="on">LCK</span><span>LEC</span></div><span class="lab">Week 3</span><span class="tot d">109<small>pts</small></span></div>${rift}</div></div>${top("#fff", phone ? "#fff" : "#0B1238")}</section>
      <section class="how lck"><div>${steps}<a class="lnk go rules" href="#">Full rules</a></div></section>
      <section class="all lck"><h2 class="d">Week 4</h2>${ord.map(([r, s]) => `<div class="row"><span class="lgk">${window.regionBadge(INFO[r][0], 32)}${INFO[r][0]}</span>${fx(r, s)}<span class="day">Best of 3</span></div>`).join("")}</section></main>${foot}</div>`;
  }
})();
