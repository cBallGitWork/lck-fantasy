// The playoffs pop-up, drawn over the running site. window.drawPopup({region, version})
window.drawPopup = ({ region, version }) => {
  const LEC = region === "lec";
  const money = LEC ? "€" : "₩";
  const teams = LEC ? [["G2","#17171C"],["KC","#9BE3D9"],["MKOI","#2F45D8"],["FNC","#FF5A00"],["VIT","#FFE500"],["GX","#1E4FE0"]] : [["GEN","#AA8A00"],["T1","#E2012D"],["HLE","#F3741B"],["DK","#F5F5F5"],["KT","#EC1B23"],["BFX","#FFC20E"]];
  const fav = LEC ? teams[1] : teams[1];
  const img = (kind, code) => `<img src="/data/${region}/${kind}/${code}.svg" alt="">`;
  const back = document.querySelector("svg.backdrop").outerHTML.replace(/home__backdrop/g, "po__brush").replaceAll("_r_", "_po_");
  const crests = `<div class="po__crests">${teams.map(([c]) => `<span>${img("crests", c)}<b>${c}</b></span>`).join("")}</div>`;
  const wall = `<div class="po__wall">${teams.map(([c, k]) => `<span style="background:${k}">${img("shirts", c)}<em>${img("crests", c)}<b>${c}</b></em></span>`).join("")}</div>`;
  const facts = `<div class="po__facts">
    <section><h3>Budget</h3><p class="po__big">${money}110m</p><p class="po__was"><span>Was <s>${money}100m</s></span><span class="po__more">+${money}10m to spend</span></p></section>
    <section><h3>Max from one team</h3><div class="po__three"><p class="po__big">3</p>${[0,1,2].map(() => `<span class="po__shirt" style="background:${fav[1]}">${img("shirts", fav[0])}</span>`).join("")}</div><p class="po__was"><span>Was <s>2</s></span><span class="po__more">Coach included</span></p></section></div>`;
  const row = `<dl class="po__row"><div><dt>Free transfers</dt><dd>1</dd></div><div><dt>Remake</dt><dd>Ready</dd></div><div><dt>Deadline</dt><dd>${LEC ? "Sat 3:45pm" : "Sat 8:45am"}</dd></div></dl>`;
  const keys = `<div class="po__keys"><button class="po__go">Transfers</button><button class="po__out">Rules</button></div>`;
  const title = `<div class="po__title"><p>${LEC ? "LEC" : "LCK"} · 6 teams left</p><h2>Playoffs</h2></div>`;
  const style = `<style>
  .po{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:var(--scrim);font-family:"Pretendard Variable",Pretendard,sans-serif;color:var(--ink)}
  .po *{box-sizing:border-box;margin:0}
  .po__box{position:relative;width:1040px;background:var(--ground) fixed;border:2px solid var(--ink);overflow:hidden}
  .po__x{position:absolute;right:16px;top:16px;z-index:5;width:44px;height:44px;border:0;background:var(--chip);color:var(--ink);font-size:18px}
  .po h2,.po__big,.po h3{font-family:"Unbounded Variable",Unbounded,sans-serif;font-weight:900}
  .po__head{position:relative;isolation:isolate;padding:32px 40px 24px}
  .po__brush{position:absolute;inset:-70px -60px auto -120px;width:1240px;height:420px;z-index:-1}
  .po__title p{font-size:16px;font-weight:800}
  .po__title h2{font-size:96px;line-height:1.05;text-transform:uppercase}
  .po__crests{display:flex;justify-content:space-between;margin-top:20px}
  .po__crests span{display:grid;justify-items:center;gap:6px;font-size:18px}.po__crests img{width:104px;height:104px}
  .po__wall{display:grid;grid-template-columns:repeat(6,1fr);height:230px}
  .po__wall span{display:flex;justify-content:center;align-items:flex-start;overflow:hidden;padding-top:18px}
  .po__wall img{width:176px;height:176px;filter:drop-shadow(0 0 1px #fff)}
  .po__slab{position:relative;isolation:isolate;margin-top:-46px;padding:14px 40px 16px;background:var(--band);color:var(--band-ink)}
  .po__slab h2{font-size:92px}.po__slab p{font-size:18px}.po__box--B .po__x{top:194px;right:24px;background:none;color:var(--band-ink)}
  .po__facts{display:grid;grid-template-columns:1fr 1fr;gap:0 40px;padding:24px 40px}
  .po__facts section+section{border-left:1px solid var(--rule);padding-left:40px}
  .po h3{font-size:18px;text-transform:uppercase}
  .po__big{font-size:76px;line-height:1.25}
  .po__three{display:flex;align-items:center;gap:8px}.po__three .po__big{margin-right:16px}
  .po__shirt{position:relative;width:92px;height:84px;display:flex;justify-content:center;align-items:center}.po__shirt img{width:78px;height:78px;filter:drop-shadow(0 0 1px #fff)}
  .po__shirt.is-new{outline:4px solid var(--frame);}
  .po__shirt b{position:absolute;right:-4px;top:-4px;padding:2px 8px;background:var(--frame);color:var(--frame-ink);font-size:16px;font-weight:800}
  .po__was{display:flex;gap:16px;font-size:18px;font-weight:600;align-items:center}.po__was s{color:var(--quiet)}.po__more{font-weight:800}
  .po__row{display:grid;grid-template-columns:repeat(3,1fr);background:var(--strip);padding:14px 40px}
  .po__row div{display:flex;gap:12px;align-items:baseline}.po__row dt{font-size:16px;font-weight:600}.po__row dd{font-size:22px;font-weight:800}
  .po__keys{display:flex;gap:16px;padding:20px 40px 28px}
  .po__keys button{height:60px;font:800 18px "Pretendard Variable",sans-serif}
  .po__go{flex:2;border:0;background:var(--act);color:var(--act-ink)}.po__out{flex:1;background:none;border:2px solid var(--ink);color:var(--ink)}
  .po__box--C .po__x{top:16px;right:16px;background:none;color:var(--ink)}
  .po__box--C .po__head{padding:24px 32px 16px}.po__box--C .po__brush{inset:-130px -60px auto -120px}
  .po__box--C .po__wall{height:216px}.po__box--C .po__wall span{position:relative;padding-top:8px}.po__box--C .po__wall>span>img{width:164px;height:164px}
  .po__wall em{position:absolute;left:0;right:0;bottom:0;height:48px;display:flex;align-items:center;justify-content:center;gap:8px;background:var(--plate);color:var(--plate-ink);font-style:normal;font-size:20px;font-weight:800}
  .po__wall em img{width:36px;height:36px;filter:none}
  .po__box--C .po__facts{padding:16px 32px;gap:0 32px}.po__box--C .po__facts section+section{padding-left:32px}
  .po__box--C .po__big{font-size:80px;line-height:1.2}.po__box--C .po__row{padding:12px 32px}.po__box--C .po__keys{padding:16px 32px 24px}
  @media(max-width:600px){.po{align-items:stretch}.po__box{width:100%;border:0;overflow:auto}
   .po__head{padding:52px 16px 16px}.po__box--A .po__x{top:4px;right:4px;background:none}.po__brush{inset:-40px auto auto -160px;width:760px;height:340px}.po__title h2{font-size:52px}
   .po__crests{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.po__crests img{width:84px;height:84px}.po__crests span{font-size:16px;gap:2px}
   .po__wall{grid-template-columns:repeat(3,1fr);height:auto}.po__wall span{height:112px;padding-top:8px}.po__wall img{width:104px;height:104px}
   .po__slab{margin-top:0;padding:10px 16px 12px}.po__slab h2{font-size:52px}.po__slab p{font-size:16px}.po__box--B .po__x{top:226px;right:8px}
   .po__facts{grid-template-columns:1fr;padding:16px;gap:14px}.po__facts section+section{border-left:0;border-top:1px solid var(--rule);padding:14px 0 0}
   .po__big{font-size:52px}.po__shirt{width:72px;height:68px}.po__shirt img{width:62px;height:62px}
   .po__row{padding:12px 16px}.po__row div{display:block}.po__row dt{font-size:14px}.po__row dd{font-size:18px}
   .po__box--C{display:flex;flex-direction:column}.po__box--C .po__x{top:4px;right:4px}.po__box--C .po__head{padding:16px 16px 12px}.po__box--C .po__brush{inset:-70px auto auto -160px}
   .po__box--C .po__wall{height:auto}.po__box--C .po__wall span{height:124px;padding-top:4px}.po__box--C .po__wall>span>img{width:88px;height:88px}.po__wall em{height:32px;font-size:16px}.po__wall em img{width:24px;height:24px}
   .po__box--C .po__facts{padding:12px 16px;gap:12px}.po__box--C .po__facts section+section{padding:12px 0 0}.po__box--C .po__big{font-size:52px}.po__box--C .po__row{padding:8px 16px}.po__box--C .po__keys{padding:16px;margin-top:auto}
   .po__keys{padding:16px}.po__keys button{height:52px}}
  </style>`;
  const head = version === "A" ? `<div class="po__head">${back}${title}${crests}</div>` : `<div class="po__head">${back}${title}</div>${wall}`;
  document.body.insertAdjacentHTML("beforeend", `${style}<div class="po"><div class="po__box po__box--${version}">${head}${facts}${row}${keys}<button class="po__x">✕</button></div></div>`);
};
