/* 走動戰場（#76）的畫面：格子地圖、部隊、點選操作與動畫。規則全部在 field.js。
 * 用法：TK.FieldView.open({ s, ctx, mine, colors, icon, names, duel, sound, setKey, onEnd }) → Promise（玩家按「繼續」後完成）
 * 桌機橫向（我軍由左往右攻城），手機把棋盤轉成直向（我軍在下、城在上）。樣式寫在本檔，其他款遊戲也能共用。 */
(function (TK) {
  'use strict';
  const CSS = `
.win.fieldwin { left: 10px; top: 10px; width: 1260px; height: 780px; padding: 10px 14px; display: grid; grid-template: "head head" auto "board side" 1fr / auto 1fr; gap: 8px 14px; overflow: hidden; }
.fieldwin .fhead { grid-area: head; display: grid; grid-template-columns: 1fr auto 1fr; gap: 14px; align-items: center; }
.fieldwin .fside { display: flex; align-items: center; gap: 10px; min-width: 0; }
.fieldwin .fside.r { flex-direction: row-reverse; text-align: right; }
.fieldwin .fside b { font-size: 20px; font-weight: normal; white-space: nowrap; }
.fieldwin .fbar { flex: 1; height: 10px; background: rgba(59,51,42,.18); border-radius: 5px; overflow: hidden; }
.fieldwin .fbar i { display: block; height: 100%; transition: width .4s; }
.fieldwin .fside.r .fbar i { margin-left: auto; }
.fieldwin .fturn { text-align: center; font-family: Kai, Body; font-size: 24px; white-space: nowrap; }
.fieldwin .fturn small { display: block; font: 15px/18px Body; color: var(--dim, #6d6252); }
.fboard { grid-area: board; position: relative; align-self: center; width: calc(var(--cols) * var(--fc)); height: calc(var(--rows) * var(--fc)); border: 2px solid #4a3b28; border-radius: 4px; overflow: hidden; touch-action: manipulation; }
.fboard > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.fcell { position: absolute; width: var(--fc); height: var(--fc); box-sizing: border-box; cursor: pointer; }
.fcell.go { background: rgba(60,130,220,.30); box-shadow: inset 0 0 0 2px rgba(255,255,255,.65); }
.fcell.hit { background: rgba(200,50,35,.34); box-shadow: inset 0 0 0 3px rgba(255,225,190,.85); }
.fcell.aim { background: rgba(220,40,20,.5); box-shadow: inset 0 0 0 4px #fff2b8; }
.fcell.sel { box-shadow: inset 0 0 0 4px #ffd75a; }
.fcell .whp { position: absolute; left: 12%; right: 12%; bottom: 5%; height: 7%; background: rgba(0,0,0,.5); border-radius: 3px; overflow: hidden; }
.fcell .whp i { display: block; height: 100%; background: #e2b04a; }
.ftok { position: absolute; left: 0; top: 0; width: var(--fc); height: var(--fc); pointer-events: none; transition: transform .16s linear, opacity .5s; z-index: 3; }
.ftok .men { position: absolute; left: 0; right: 0; bottom: 17%; height: 62%; }
.ftok .men .u.pose, .ftok .men .u { --h: calc(var(--fc) * min(.62, 1.15 / var(--pr, 1))); position: absolute; bottom: 0; height: var(--h); width: calc(var(--h) * var(--pr, 1)); margin: 0; transform: translateX(-50%); }
.ftok .men .u.pose img { width: 100%; height: 100%; display: block; object-fit: contain; }
.ftok .men .u.pose img.flip { transform: scaleX(-1); }
.ftok .men .u.march { animation: fbob .8s ease-in-out infinite; }
.ftok.done .men { filter: grayscale(.75) brightness(.85); }
.ftok .fname { position: absolute; left: 50%; top: 1%; transform: translateX(-50%); padding: 0 .4em; border-radius: 3px; background: var(--col); color: #fff; font-size: calc(var(--fc) * .165); line-height: 1.45; white-space: nowrap; box-shadow: 0 1px 3px rgba(0,0,0,.4); }
.ftok .fname.lead { box-shadow: 0 0 0 1.5px #ffd75a, 0 1px 3px rgba(0,0,0,.5); }
.ftok .fnum { position: absolute; left: 50%; bottom: 1%; transform: translateX(-50%); font-size: calc(var(--fc) * .16); line-height: 1.25; padding: 0 .35em .18em; border-radius: 3px; background: rgba(25,20,14,.78); color: #fff; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ftok .fnum::before { content: ''; position: absolute; left: 0; bottom: 0; height: 2px; width: var(--hp); background: #ffd75a; }
.ftok.mine.ready .fname::after { content: ''; position: absolute; right: -.5em; top: -.35em; width: .6em; height: .6em; border-radius: 50%; background: #ffe27a; box-shadow: 0 0 5px #ffb400; }
.ftok.sel { z-index: 5; }
.ftok.sel .men { filter: drop-shadow(0 0 5px #ffe27a) drop-shadow(0 0 2px #ffb400); }
.ftok.hurt .men { animation: fhurt .35s; }
.ftok.dead { opacity: 0; }
.ffloat { position: absolute; z-index: 9; transform: translate(-50%, -50%); font: bold calc(var(--fc) * .25) Body; color: #ffe9d0; text-shadow: 0 0 3px #7a0d00, 0 0 3px #7a0d00, 0 2px 4px #000; animation: ffloat 1.1s ease-out forwards; pointer-events: none; white-space: nowrap; }
.ffloat.big { font: calc(var(--fc) * .42) Kai, Body; color: #ffd75a; }
.ffx { position: absolute; z-index: 7; width: calc(var(--fc) * 1.3); height: calc(var(--fc) * 1.3); transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none; animation: ffx 1s ease-out forwards; }
.ffx.fire { background: radial-gradient(circle at 50% 65%, #fff3a8 0 12%, #ffab2e 30%, rgba(214,58,16,.85) 52%, rgba(90,20,10,0) 72%); }
.ffx.flood { background: radial-gradient(circle, rgba(235,248,255,.95) 0 14%, rgba(92,160,205,.9) 42%, rgba(40,90,140,0) 72%); }
.ffx.dust { background: radial-gradient(circle, rgba(240,225,195,.95), rgba(140,110,75,.6) 45%, rgba(0,0,0,0) 70%); }
.farrow { position: absolute; z-index: 8; width: calc(var(--fc) * .34); height: 3px; background: linear-gradient(90deg, rgba(60,40,20,.2), #3a2815 75%, #eee 76%); pointer-events: none; transition: left .26s linear, top .26s linear; }
.fpanel { grid-area: side; display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
.fpanel .finfo { flex: 1; min-height: 0; overflow: auto; background: rgba(255,250,240,.75); border: 1px solid #dacbb4; border-radius: 6px; padding: 10px 12px; font-size: 17px; line-height: 26px; }
.fpanel .finfo h4 { margin: 0 0 2px; font: 24px/32px Kai, Body; display: flex; gap: 8px; align-items: center; }
.fpanel .finfo h4 i { width: 12px; height: 12px; border-radius: 2px; background: var(--col); }
.fpanel .finfo .est { margin: 6px 0; padding: 6px 10px; border-left: 4px solid #b23a2c; background: rgba(178,58,44,.08); }
.fpanel .finfo .tip { color: var(--dim, #6d6252); }
.fpanel .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.fpanel button { font: 18px/24px Body; padding: 9px 6px; border: 1px solid #b79d78; border-radius: 6px; background: #fffaf0; color: #2f261c; cursor: pointer; }
.fpanel button:disabled { opacity: .45; cursor: default; }
.fpanel button.main { background: var(--red, #b23a2c); border-color: var(--red, #b23a2c); color: #fff; }
.fpanel button.fire { background: #c8501c; border-color: #c8501c; color: #fff; }
.fpanel button.flood { background: #2f6c9c; border-color: #2f6c9c; color: #fff; }
.fpanel button.duel { background: #6b3f86; border-color: #6b3f86; color: #fff; }
.fpanel .wide, .fpanel .ret { grid-column: 1 / -1; }
.fieldwin .fstamp { position: absolute; z-index: 12; left: 50%; top: 46%; transform: translate(-50%, -50%) rotate(-8deg); padding: 6px 30px; border-radius: 6px; font: 88px/1.25 Kai, Body; color: #fbf3df; background: #b23a2c; box-shadow: inset 0 0 0 4px #b23a2c, inset 0 0 0 8px rgba(251,243,223,.85), 0 8px 24px rgba(0,0,0,.4); pointer-events: none; }
.fieldwin .fstamp.lose { background: #4a4038; box-shadow: inset 0 0 0 4px #4a4038, inset 0 0 0 8px rgba(251,243,223,.85), 0 8px 24px rgba(0,0,0,.4); }
.fieldwin .fask { position: absolute; z-index: 11; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(440px, 88%); padding: 16px 18px; border-radius: 8px; background: #fffaf0; border: 2px solid #6b3f86; box-shadow: 0 10px 40px rgba(0,0,0,.45); font-size: 19px; line-height: 29px; text-align: center; }
.fieldwin .fask div.b { display: grid; gap: 8px; margin-top: 12px; }
.fieldwin .fask button { font: 18px/24px Body; padding: 9px; border: 1px solid #b79d78; border-radius: 6px; background: #fff; cursor: pointer; }
.fieldwin .fask button.main { background: #6b3f86; border-color: #6b3f86; color: #fff; }
.win.fieldwin .battle.fduel { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 13; }
@keyframes fbob { 50% { transform: translateX(-50%) translateY(-3%); } }
@keyframes fhurt { 25% { transform: translateX(-6%); } 75% { transform: translateX(6%); } }
@keyframes ffloat { 0% { opacity: 0; margin-top: 0; } 15% { opacity: 1; } 100% { opacity: 0; margin-top: calc(var(--fc) * -.5); } }
@keyframes ffx { 0% { opacity: 0; scale: .3; } 25% { opacity: 1; scale: 1; } 100% { opacity: 0; scale: 1.25; } }
body.mobile #game .win.fieldwin, body.mobile .win.fieldwin { position: fixed; inset: 0; width: auto; height: auto; margin: 0; padding: 4px 6px calc(4px + env(safe-area-inset-bottom)); border-radius: 0; grid-template: "head" auto "board" auto "side" 1fr / 1fr; gap: 4px; }
body.mobile:has(.fieldwin) > div[style*="z-index:9999"] { display: none; } /* 預覽版標籤會蓋到按鈕 */
body.mobile .fieldwin .fhead { gap: 6px; }
body.mobile .fieldwin .fside { display: block; }
body.mobile .fieldwin .fside b { font-size: 15px; line-height: 19px; display: block; overflow: hidden; text-overflow: ellipsis; }
body.mobile .fieldwin .fside b.n { font-size: 17px; }
body.mobile .fieldwin .fbar { height: 6px; }
body.mobile .fieldwin .fturn { font-size: 17px; line-height: 20px; }
body.mobile .fieldwin .fturn small { font-size: 12px; line-height: 14px; }
body.mobile .fboard { justify-self: center; }
body.mobile .ftok .fname { font-size: calc(var(--fc) * .2); }
body.mobile .ftok .fnum { font-size: calc(var(--fc) * .19); }
body.mobile .fpanel { gap: 4px; }
body.mobile .fpanel .finfo { padding: 4px 8px; font-size: 14px; line-height: 19px; }
body.mobile .fpanel .finfo h4 { font-size: 17px; line-height: 21px; }
body.mobile .fpanel .finfo .est { margin: 2px 0; padding: 2px 8px; }
body.mobile .fpanel .facts { gap: 4px; }
body.mobile .fpanel .facts:has(.ret) { grid-template-columns: 1fr 1fr 1fr; }
body.mobile .fpanel .ret { grid-column: auto; }
body.mobile .fpanel button { font-size: 15px; line-height: 20px; padding: 9px 2px; min-height: 40px; }
body.mobile .fieldwin .fstamp { font-size: 54px; line-height: 70px; padding: 8px 26px; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .ftok .men .u.march { animation: none; } }
`;
  const el = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- 地形圖磚（每格 100×100，自己畫的） ----------
  function rnd(seed) { let n = (seed * 7919 + 17) >>> 0; return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; }
  const STYLE = Object.assign({ style: 'castle', house: 'east' }, TK.FIELD); // 各款的外觀：castle 城牆、fort 土壘要塞、modern 戰壕碉堡
  function tile(F, x, y, px, py, snow) {
    const c = TK.Field.cell(F, x, y), r = rnd(y * 31 + x + 5), R = (a, b) => a + r() * (b - a), t = c.t;
    const G = snow ? ['#dfe5e6', '#d3dbdd', '#b9c6c9'] : ['#b9bd84', '#afb57a', '#8f9a5c'];
    const inner = x > F.WALL_X;
    let o = `<rect width="101" height="101" fill="${inner ? (snow ? '#d9d4ca' : '#cdb994') : (x + y) % 2 ? G[0] : G[1]}"/>`;
    const grass = (n) => { for (let i = 0; i < n; i++) { const a = R(8, 90), b = R(14, 92); o += `<path d="M${a} ${b}l-3 -7M${a} ${b}l0 -9M${a} ${b}l3 -7" stroke="${G[2]}" stroke-width="1.6" fill="none"/>`; } };
    const at = (dx, dy) => (x + dx >= 0 && y + dy >= 0 && x + dx < F.W && y + dy < F.H ? TK.Field.cell(F, x + dx, y + dy).t : t);
    if (t === 'plain') grass(4);
    else if (t === 'wood') {
      grass(2);
      const trees = [[24, 46], [66, 40], [46, 62], [20, 84], [76, 82]];
      for (const [a, b] of trees) {
        const s = R(0.85, 1.15), d = snow ? '#7d918a' : '#4f6b3a', l = snow ? '#eef3f2' : '#6f8d4c';
        o += `<g transform="translate(${a} ${b}) scale(${s})"><ellipse cx="2" cy="11" rx="17" ry="5" fill="#000" opacity=".16"/><path d="M-2 12V-2h5v14z" fill="#5a4129"/><path d="M0 -38 L16 -12 L9 -13 L19 4 L-19 4 L-9 -13 L-16 -12 Z" fill="${d}"/><path d="M0 -38 L-16 -12 L-9 -13 L-19 4 L-4 4 L-3 -18 Z" fill="${l}"/></g>`;
      }
    } else if (t === 'hill') {
      o += `<path d="M4 88 Q20 30 50 26 Q82 30 97 88 Z" fill="${snow ? '#c3ccce' : '#a08f5e'}"/><path d="M4 88 Q20 30 50 26 Q40 52 36 88 Z" fill="${snow ? '#f2f5f5' : '#c0ae78'}"/><path d="M58 40q14 12 18 34M48 36q4 20 2 46" stroke="#6d5f3a" stroke-width="2" fill="none" opacity=".55"/>`;
      grass(2);
    } else if (t === 'cliff') {
      o += `<path d="M0 100 L6 46 L22 20 L36 42 L54 8 L72 38 L84 22 L100 56 L100 100 Z" fill="#6c6558"/><path d="M0 100 L6 46 L22 20 L26 60 L20 100 Z M36 42 L54 8 L56 58 L44 100 L34 100 Z M72 38 L84 22 L86 70 L78 100 L70 100 Z" fill="${snow ? '#eef1f0' : '#9a917e'}"/>`;
    } else if (t === 'sea') {
      o += '<rect width="101" height="101" fill="#3f7794"/>';
      const shore = !['sea'].includes(TK.Field.cell(F, x, 1).t);
      if (shore) { const k = Object.keys(px).find((d) => px[d][1] === 1 && px[d][0] === 0), bank = { l: 'M0 0h10q-6 25 1 50t-1 51h-10z', r: 'M101 0h-10q6 25 -1 50t1 51h10z', u: 'M0 0v10q25 -6 50 1t51 -1v-10z', d: 'M0 101v-10q25 6 50 -1t51 1v10z' }; o += `<path d="${bank[k]}" fill="${snow ? '#e8e6de' : '#dccb9c'}"/>`; }
      for (let i = 0; i < 5; i++) { const a = R(6, 66), b = 14 + i * 18; o += `<path d="M${a} ${b}q7 -8 14 0t14 0" stroke="#bfdbe4" stroke-width="2.2" fill="none" opacity=".7"/>`; }
    } else if (t === 'water' || t === 'bridge') {
      const w = (z) => z === 'water' || z === 'bridge';
      o += `<rect width="101" height="101" fill="${snow ? '#8fb0bd' : '#5f97ad'}"/>`;
      // 岸邊：鄰格不是水就畫一條沙岸（依畫面方向）
      const bank = { l: 'M0 0h9q-6 25 1 50t-1 51h-9z', r: 'M101 0h-9q6 25 -1 50t1 51h9z', u: 'M0 0v9q25 -6 50 1t51 -1v-9z', d: 'M0 101v-9q25 6 50 -1t51 1v9z' };
      for (const [k, [dx, dy]] of Object.entries(px)) if (!w(at(dx, dy))) o += `<path d="${bank[k]}" fill="${snow ? '#e8e6de' : '#d8c594'}"/>`;
      for (let i = 0; i < 4; i++) { const a = R(14, 62), b = 18 + i * 21; o += `<path d="M${a} ${b}q6 -6 12 0t12 0" stroke="#e6f2f5" stroke-width="2" fill="none" opacity=".75"/>`; }
      if (t === 'bridge') {
        const horiz = !w(at(...px.l)) || at(...px.l) === 'bridge' || !w(at(...px.r));
        let p = '<rect x="-1" y="22" width="103" height="56" fill="#8b6237"/><path d="M-1 22h103M-1 78h103" stroke="#4e3419" stroke-width="5"/>';
        for (let i = 0; i < 9; i++) p += `<path d="M${6 + i * 12} 24v52" stroke="#5f4122" stroke-width="2"/>`;
        o += horiz ? p : `<g transform="rotate(90 50 50)">${p}</g>`;
      }
    } else if (t === 'wall' || t === 'gate' || t === 'rubble') {
      if (STYLE.style !== 'castle' && t !== 'rubble') { o += works(t, py === 'side', snow, x + y * 9); return o; }
      const side = py === 'side'; // 桌機的城牆是直的、手機是橫的
      const st = snow ? '#9c9b98' : '#8d8069', lt = snow ? '#c4c3bf' : '#b0a184', dk = '#5d5240';
      if (t === 'rubble') {
        o += `<rect width="101" height="101" fill="#b09c76"/>`;
        for (let i = 0; i < 15; i++) { const a = R(6, 84), b = R(8, 84), z = R(7, 17); o += `<path d="M${a} ${b}l${z} ${-z * 0.3}l${z * 0.5} ${z * 0.6}l${-z * 0.6} ${z * 0.5}l${-z} ${-z * 0.2}z" fill="${i % 2 ? st : lt}" stroke="${dk}" stroke-width="1"/>`; }
      } else {
        let b = `<rect x="-1" y="18" width="103" height="66" fill="${st}"/><rect x="-1" y="18" width="103" height="16" fill="${lt}"/>`;
        for (let i = 0; i < 5; i++) b += `<rect x="${i * 20 + 2}" y="6" width="12" height="14" fill="${lt}" stroke="${dk}" stroke-width="1.5"/>`;
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) b += `<path d="M${i * 27 + (j % 2) * 13} ${38 + j * 15}h24" stroke="${dk}" stroke-width="1.5" opacity=".6"/>`;
        b += `<rect x="-1" y="82" width="103" height="5" fill="${dk}" opacity=".5"/>`;
        o += side ? `<g transform="rotate(-90 50 50)">${b}</g>` : b;
        if (t === 'gate') o += `<rect x="6" y="14" width="88" height="72" fill="${lt}" stroke="${dk}" stroke-width="2"/><path d="M-1 24L50 4L101 24L96 32H4Z" fill="#a03a28" stroke="#5c1d12" stroke-width="2"/><path d="M28 86V54Q50 36 72 54V86Z" fill="#5a2f1c" stroke="#33190d" stroke-width="3"/><path d="M50 46V86" stroke="#33190d" stroke-width="3"/><circle cx="44" cy="68" r="2.5" fill="#e2b04a"/><circle cx="56" cy="68" r="2.5" fill="#e2b04a"/>`;
      }
    } else if (t === 'city') {
      o += `<path d="M0 34h101M0 68h101M34 0v34M70 34v34M30 68v33" stroke="#a8946d" stroke-width="1.5" opacity=".7"/>`;
      if (r() < 0.75 && STYLE.house === 'west') { const a = R(6, 40), b = R(12, 30), red = r() < 0.6; o += `<g transform="translate(${a} ${b})"><rect x="6" y="20" width="40" height="32" fill="#e2d6bd" stroke="#6f604a" stroke-width="1.5"/><path d="M2 22L26 2L50 22Z" fill="${snow ? '#e6eaea' : red ? '#a4553c' : '#5d6b75'}" stroke="#4b3a30" stroke-width="1.5"/><rect x="36" y="2" width="6" height="12" fill="#8b5a44"/><rect x="21" y="36" width="10" height="16" fill="#6b4326"/><rect x="10" y="28" width="7" height="7" fill="#5f7f8f"/><rect x="35" y="28" width="7" height="7" fill="#5f7f8f"/></g>`; } else if (r() < 0.75) { const a = R(8, 34), b = R(14, 30); o += `<g transform="translate(${a} ${b})"><rect x="6" y="16" width="44" height="26" fill="#d9c9a6" stroke="#7b674a" stroke-width="1.5"/><path d="M0 18L12 2H44L56 18Z" fill="${snow ? '#e6eaea' : '#6d7a80'}" stroke="#414a4e" stroke-width="1.5"/><rect x="23" y="26" width="10" height="16" fill="#6b4326"/></g>`; }
    } else if (t === 'hq' && STYLE.style !== 'castle') {
      o += `<rect x="14" y="34" width="72" height="58" fill="${STYLE.style === 'modern' ? '#a5a396' : '#dccfb2'}" stroke="#4d4636" stroke-width="3"/><path d="${STYLE.style === 'modern' ? 'M10 34h80v-8h-80z' : 'M8 36L50 12L92 36Z'}" fill="${STYLE.style === 'modern' ? '#77756a' : '#7a4a3a'}" stroke="#3f382b" stroke-width="2.5"/>${[24, 42, 60].map((a) => `<rect x="${a}" y="46" width="11" height="13" fill="#4f6a78"/>`).join('')}<rect x="43" y="68" width="15" height="24" fill="#4a3423"/><path d="M84 30V2" stroke="#3f382b" stroke-width="3"/><path d="M84 3l-24 6l24 7z" fill="#b23a2c"/>`;
    } else if (t === 'hq') {
      o += `<rect x="8" y="30" width="84" height="62" fill="#c9a66a" stroke="#77572b" stroke-width="3"/><path d="M0 34L16 10H84L100 34Z" fill="#a03a28" stroke="#5c1d12" stroke-width="2.5"/><path d="M14 14H86" stroke="#e2b04a" stroke-width="4"/><path d="M24 36V92M50 36V92M76 36V92" stroke="#8c2f20" stroke-width="5"/>`;
    }
    return o;
  }

  // 土壘要塞（fort）與戰壕碉堡（modern）；side：桌機的防線是直的
  function works(t, side, snow, seed) {
    const r = rnd(seed), earth = snow ? '#cfd3d1' : '#9a8257', dark = '#5d4a2e', bag = snow ? '#d9d6c9' : '#c2ad7c';
    let b;
    if (STYLE.style === 'fort') {
      // 壕溝＋土坡＋尖木樁
      b = `<rect x="-1" y="30" width="103" height="52" fill="${earth}"/><path d="M-1 30h103M-1 82h103" stroke="${dark}" stroke-width="3"/><rect x="-1" y="6" width="103" height="18" fill="#6b5638" opacity=".75"/>`;
      for (let i = 0; i < 6; i++) b += `<path d="M${4 + i * 17} 36V16l5 -8l5 8V36Z" fill="#8b6237" stroke="#4e3419" stroke-width="1.5"/>`;
      for (let i = 0; i < 9; i++) { const a = 4 + r() * 88, c = 44 + r() * 32; b += `<path d="M${a} ${c}h${8 + r() * 10}" stroke="${dark}" stroke-width="1.5" opacity=".45"/>`; }
    } else {
      // 鐵絲網＋沙包＋戰壕
      b = `<rect x="-1" y="44" width="103" height="26" fill="#4d3f2a"/><path d="M-1 46h103M-1 68h103" stroke="#2f2617" stroke-width="2.5"/>`;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) b += `<rect x="${i * 18 - (j ? 9 : 0)}" y="${26 + j * 10}" width="17" height="10" rx="5" fill="${bag}" stroke="#7b6a43" stroke-width="1.2"/>`;
      for (let i = 0; i < 4; i++) b += `<path d="M${8 + i * 27} 20l10 -14M${18 + i * 27} 20l-10 -14" stroke="#4f4a42" stroke-width="2"/>`;
      b += '<path d="M-1 12q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="#55504a" stroke-width="1.6" fill="none"/>';
    }
    let o = side ? `<g transform="rotate(-90 50 50)">${b}</g>` : b;
    if (t === 'gate') {
      o += STYLE.style === 'fort'
        ? `<rect x="8" y="22" width="84" height="64" fill="#a8977a" stroke="${dark}" stroke-width="3"/><path d="M8 22h84l-6 -12h-72z" fill="#857459" stroke="${dark}" stroke-width="2"/><path d="M30 86V54Q50 38 70 54V86Z" fill="#4f3320" stroke="#2d1c10" stroke-width="3"/><path d="M50 46V86" stroke="#2d1c10" stroke-width="3"/>`
        : `<path d="M8 84V50Q10 24 50 22Q90 24 92 50V84Z" fill="${snow ? '#b9bab6' : '#928f84'}" stroke="#4a4840" stroke-width="3"/><rect x="24" y="46" width="52" height="11" fill="#23211d"/><path d="M50 51h34" stroke="#23211d" stroke-width="5"/><path d="M14 74h72" stroke="#4a4840" stroke-width="2" opacity=".5"/>`;
    }
    return o;
  }

  function open(opt) {
    if (!document.getElementById('fieldview-css')) document.head.append(el('style', { id: 'fieldview-css' }, CSS));
    const { s, ctx } = opt, Fd = TK.Field, E = TK.Engine, U = E.UNITS, K = opt.sound || {};
    const F = Fd.create(s, ctx, { terrain: opt.terrain }), W = Fd.TERRAIN, mine = opt.mine || 'a';
    const snd = (n) => { try { if (K[n]) K[n](); } catch (e) { /* 沒有聲音也照打 */ } };
    const phone = () => document.body.classList.contains('mobile');
    const tall = phone();
    const cols = tall ? F.H : F.W, rows = tall ? F.W : F.H;
    const pos = (x, y) => (tall ? [y, F.W - 1 - x] : [x, y]);
    const screen = tall ? { l: [0, -1], r: [0, 1], u: [1, 0], d: [-1, 0] } : { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
    const snow = [11, 12].includes(s.month);
    const fmt = (n) => Math.round(n).toLocaleString('en-US');
    // 相剋說明：只列這場仗裡有的兵種
    const kinds = [...new Set(F.squads.map((q) => q.type))], beats = kinds.flatMap((a) => kinds.filter((b) => E.matchup(a, b) > 1).map((b) => `${U[a].short}剋${U[b].short}`)).join('、') || '沒有相剋';

    return new Promise((resolve) => {
      let sel = null, map = null, aim = null, before = null, busy = false, over = false, fast = false, auto = false;
      const size = () => (tall ? Math.floor(Math.min((innerWidth - 16) / cols, (innerHeight - 236) / rows)) : 96);
      const svgBox = el('div', { style: 'position:absolute;inset:0' });
      const cells = [], toks = new Map();
      const board = el('div', { class: 'fboard', style: `--cols:${cols};--rows:${rows};--fc:${size()}px` }, svgBox);
      const sideBox = (side) => {
        const name = el('b', {}), num = el('b', { class: 'n' }), bar = el('i', { style: `background:${opt.colors[side]}` });
        return { name, num, bar, box: el('div', { class: 'fside' + (side === 'd' ? ' r' : '') }, name, num, el('div', { class: 'fbar' }, bar)) };
      };
      const HA = sideBox('a'), HD = sideBox('d');
      const turnEl = el('div', { class: 'fturn' });
      const info = el('div', { class: 'finfo' }), acts = el('div', { class: 'facts' });
      const box = el('div', { class: 'win fieldwin' }, el('div', { class: 'fhead' }, HA.box, turnEl, HD.box), board, el('div', { class: 'fpanel' }, info, acts));
      const shade = el('div', { class: 'shade' });
      const layer = document.getElementById('layer');
      layer.append(shade, box);

      const drawMap = () => {
        let g = '';
        for (let y = 0; y < F.H; y++) for (let x = 0; x < F.W; x++) { const [cx, cy] = pos(x, y); g += `<g transform="translate(${cx * 100} ${cy * 100})">${tile(F, x, y, screen, tall ? 'flat' : 'side', snow)}</g>`; }
        svgBox.innerHTML = `<svg viewBox="0 0 ${cols * 100} ${rows * 100}" width="100%" height="100%" style="display:block">${g}</svg>`;
      };
      for (let y = 0; y < F.H; y++) for (let x = 0; x < F.W; x++) {
        const [cx, cy] = pos(x, y);
        const c = el('div', { class: 'fcell', 'data-x': x, 'data-y': y, style: `left:calc(${cx} * var(--fc));top:calc(${cy} * var(--fc))`, onclick: () => tap(x, y), onmouseenter: () => hover(x, y) });
        cells.push(c); board.append(c);
      }
      const cellEl = (x, y) => cells[y * F.W + x];

      // ---------- 部隊 ----------
      // 一格畫幾個人：剩越少畫越少；車、船、飛機、大砲只畫一台
      const count = (q) => (['gun', 'air', 'navy'].includes(q.role) || q.type === 'tank' && STYLE.style === 'modern' ? 1 : q.troops > q.max * 0.66 ? 3 : q.troops > q.max * 0.33 ? 2 : 1);
      const men = (q) => {
        const col = opt.colors[q.side], flip = q.side === 'd', n = count(q);
        const spots = { 1: [[50, 0]], 2: [[34, 4], [64, 0]], 3: [[26, 7], [54, 9], [70, 0]] }[n];
        return { n, list: spots.map(([a, b]) => { const u = (TK.Sprite && TK.Sprite.make(q.type, col, flip)) || opt.icon(q.type, col, flip); u.style.left = a + '%'; u.style.bottom = b + '%'; return u; }) };
      };
      const refreshTok = (q) => {
        const t = toks.get(q);
        if (!t) return;
        const m = t.n, now = count(q);
        if (q.troops > 0 && m !== now) { const k = men(q); t.men.replaceChildren(...k.list); t.n = k.n; t.list = k.list; }
        t.num.textContent = fmt(q.troops);
        t.num.style.setProperty('--hp', `${Math.max(0, 100 * q.troops / q.max)}%`);
        t.name.textContent = q.tag;
        t.name.classList.toggle('lead', !!q.gen);
        t.box.classList.toggle('done', q.side === F.phase && q.acted && !over);
        t.box.classList.toggle('ready', q.side === mine && F.phase === mine && !q.acted && !over);
        t.box.classList.toggle('sel', q === sel);
        t.box.classList.toggle('dead', q.troops <= 0);
      };
      const put = (q, x, y) => { const [cx, cy] = pos(x == null ? q.x : x, y == null ? q.y : y); toks.get(q).box.style.transform = `translate(calc(${cx} * var(--fc)), calc(${cy} * var(--fc)))`; };
      for (const q of F.squads) {
        const k = men(q);
        const t = { ...k, men: el('div', { class: 'men' }, k.list), name: el('span', { class: 'fname' }), num: el('span', { class: 'fnum' }) };
        t.box = el('div', { class: 'ftok' + (q.side === mine ? ' mine' : ''), style: `--col:${opt.colors[q.side]}` }, t.men, t.name, t.num);
        toks.set(q, t); board.append(t.box); put(q); refreshTok(q);
      }

      const head = () => {
        const a = Fd.sum(F, 'a'), d = Fd.sum(F, 'd');
        HA.name.textContent = opt.names.a; HD.name.textContent = opt.names.d; HA.num.textContent = fmt(a); HD.num.textContent = fmt(d);
        HA.bar.style.width = `${100 * a / F.A0}%`; HD.bar.style.width = `${100 * d / F.D0}%`;
        turnEl.replaceChildren(over ? '戰鬥結束' : `第 ${Math.min(F.turn, TK.TUNING.field.maxTurns)} 回合`, el('small', {}, over ? F.city : F.phase === mine ? `我軍行動・共 ${TK.TUNING.field.maxTurns} 回合` : '敵軍行動中……'));
      };
      const marks = () => {
        for (const c of cells) { c.className = 'fcell'; c.replaceChildren(); }
        for (let y = 0; y < F.H; y++) { const c = Fd.cell(F, F.WALL_X, y); if (c.hp > 0 && c.hp < c.max) cellEl(F.WALL_X, y).append(el('div', { class: 'whp' }, el('i', { style: `width:${100 * c.hp / c.max}%` }))); }
        if (!sel || busy || over) return;
        cellEl(sel.x, sel.y).classList.add('sel');
        if (!sel.moved) for (const n of map.values()) if (!n.pass && (n.x !== sel.x || n.y !== sel.y)) cellEl(n.x, n.y).classList.add('go');
        for (const p of plans().values()) cellEl(p.t.x, p.t.y).classList.add('hit');
        if (aim) cellEl(aim.t.x, aim.t.y).classList.add('aim');
      };
      // 選中的部隊可以打到的目標；還沒移動時，會替玩家挑最好的出手位置（點敵軍就自動走過去打）
      const plans = () => {
        const out = new Map();
        if (!sel) return out;
        const spots = sel.moved ? [{ x: sel.x, y: sel.y }] : [...map.values()].filter((n) => !n.pass);
        for (const n of spots) {
          const steps = sel.moved || Fd.pathTo(map, n.x, n.y).length - 1;
          for (const t of Fd.targets(F, sel, n.x, n.y)) {
            const e = t.kind === 'squad' ? Fd.estimate(F, ctx, sel, t.squad, n, steps) : null;
            const score = e ? e.dealt - e.back : 0;
            const cover = Fd.defMult(F, Object.assign({}, sel, { x: n.x, y: n.y })) * 10 - steps;
            const old = out.get(t.y * F.W + t.x);
            if (!old || score > old.score + 1 || (Math.abs(score - old.score) <= 1 && cover > old.cover)) out.set(t.y * F.W + t.x, { t, e, score, cover, x: n.x, y: n.y });
          }
        }
        return out;
      };

      // ---------- 說明與按鈕 ----------
      const btn = (label, fn, cls, dis) => el('button', { class: cls || '', disabled: !!dis, onclick: (e) => { e.stopPropagation(); if (!busy) fn(); } }, label);
      const describe = (q) => [
        el('h4', { style: `--col:${opt.colors[q.side]}` }, el('i', {}), q.name, el('small', { class: 'dim' }, `${U[q.type].name}`)),
        el('div', {}, `兵 ${fmt(q.troops)}　統率 ${Math.round(q.lead)}　武力 ${Math.round(q.war)}　智略 ${Math.round(q.int)}`),
        el('div', { class: 'tip' }, `在${Fd.TERRAIN[Fd.cell(F, q.x, q.y).t]}${defText(q)}${q.rested && !q.moved && Fd.cell(F, q.x, q.y).t === 'wood' ? '・埋伏中：不移動直接出手可伏擊' : ''}`),
      ];
      const defText = (q) => { const m = Math.round((Fd.defMult(F, q) - 1) * 100); return m > 0 ? `（防禦＋${m}%）` : m < 0 ? `（容易受傷 ${m}%）` : ''; };
      const estText = (p) => {
        if (p.t.kind === 'wall') return [`攻打${Fd.TERRAIN[p.t.cell.t]}：耐久 ${Math.round(p.t.cell.hp)}，這一擊約 ${Math.round(Fd.siegeHit(sel))}`];
        const e = p.e, m = E.matchup(sel.type, p.t.squad.type);
        return [`攻擊${p.t.squad.name}：約殺敵 ${fmt(e.dealt)}，${e.back ? `我損 ${fmt(e.back)}` : '不會被反擊'}`,
          [m > 1 ? `${U[sel.type].name}剋${U[p.t.squad.type].name}` : m < 1 ? `${U[sel.type].name}被${U[p.t.squad.type].name}剋制` : '', e.charge === true ? '騎兵衝鋒' : e.charge === 'fail' ? '騎兵撞上槍陣，損失加重' : '', e.ambush ? '伏擊' : ''].filter(Boolean).join('・')];
      };
      const panel = () => {
        const kids = [], b = [];
        if (over) return;
        if (F.phase !== mine || auto) { info.replaceChildren(el('div', { class: 'tip' }, auto ? `${W.staff}指揮中……` : '敵軍行動中……'), ...lastLog()); acts.replaceChildren(el('button', { class: 'wide', onclick: () => { fast = true; } }, '快轉 ▶▶')); return; }
        if (sel) {
          kids.push(...describe(sel));
          if (aim) { kids.push(el('div', { class: 'est' }, estText(aim).filter(Boolean).map((t) => el('div', {}, t)))); b.push(btn(aim.t.kind === 'wall' ? '攻城' : '攻擊', () => strike(aim), 'main wide')); }
          else kids.push(el('div', { class: 'tip' }, sel.moved ? '點紅色目標攻擊，或按「待命」。' : '點藍色格子移動；點紅色目標會自動走過去，再點一次就攻擊。'));
          for (const p of Fd.schemes(s, F, ctx, sel, sel.x, sel.y)) b.push(btn(`${Fd.TERRAIN[p.type]}：${p.squad.name}（${Math.round(p.hit * 100)}%）`, () => cast(p), p.type));
          for (const o of Fd.alive(F, mine === 'a' ? 'd' : 'a')) { const d = Fd.duelState(sel, o, F); if (d) b.push(btn(d === 'ok' ? `單挑${o.gen}（武 ${o.war}）` : `${o.gen}不敢應戰`, () => challenge(sel, o), 'duel', d !== 'ok')); }
          if (before) b.push(btn('退回原位', undo));
          b.push(btn('待命', () => { sel.acted = true; done(); }));
        } else {
          const left = Fd.alive(F, mine).filter((q) => !q.acted).length;
          kids.push(el('h4', {}, `${F.city}之戰`), el('div', {}, mine === 'a' ? `打破${W.gate}或${W.wall}，佔領城中的${W.hq}，或擊潰守軍就獲勝。` : `守住${W.hq}，撐過回合就獲勝。`),
            el('div', { class: 'tip' }, `點發亮的部隊（還有 ${left} 隊可以行動），再點要去的地方。`),
            el('div', { class: 'tip' }, `${beats}。樹林和高地好防守，站在河裡容易受傷。樹林怕${W.fire}，河邊怕${W.flood}。`), ...lastLog());
          b.push(btn('結束回合', () => endTurn(), 'main wide'), btn((tall ? '交給' : '這回合交給') + W.staff, () => autoTurn()), btn('快速結算', () => quick()), btn('撤退', () => askRetreat(), 'ret'));
        }
        info.replaceChildren(...kids); acts.replaceChildren(...b); info.scrollTop = 0;
      };
      const lastLog = () => F.log.slice(-3).map((t) => el('div', {}, `・${t}`));
      const draw = () => { head(); marks(); F.squads.forEach(refreshTok); panel(); };

      // ---------- 動畫 ----------
      const ms = (n) => wait(fast ? Math.min(n, 25) : n);
      const float = (x, y, text, big) => { const [cx, cy] = pos(x, y); const f = el('div', { class: 'ffloat' + (big ? ' big' : ''), style: `left:calc(${cx + 0.5} * var(--fc));top:calc(${cy + 0.45} * var(--fc))` }, text); board.append(f); setTimeout(() => f.remove(), 1150); };
      const puff = (x, y, k) => { const [cx, cy] = pos(x, y); const f = el('div', { class: 'ffx ' + k, style: `left:calc(${cx + 0.5} * var(--fc));top:calc(${cy + 0.5} * var(--fc))` }); board.append(f); setTimeout(() => f.remove(), 1000); };
      const arrows = (a, b) => {
        const [ax, ay] = pos(a.x, a.y), [bx, by] = pos(b.x, b.y), ang = Math.atan2(by - ay, bx - ax);
        for (let i = 0; i < 5; i++) {
          const j = (i - 2) * 0.12;
          const f = el('i', { class: 'farrow', style: `left:calc(${ax + 0.5} * var(--fc));top:calc(${ay + 0.5 + j} * var(--fc));transform:rotate(${ang}rad);transition-delay:${i * 25}ms` });
          board.append(f); void f.offsetWidth;
          f.style.left = `calc(${bx + 0.3} * var(--fc))`; f.style.top = `calc(${by + 0.5 + j} * var(--fc))`;
          setTimeout(() => f.remove(), 460);
        }
      };
      const walk = async (q, path) => { for (const p of path.slice(1)) { put(q, p.x, p.y); await ms(170); } };
      const showHit = async (q, t, r) => {
        const tk = toks.get(q);
        if (TK.Sprite) tk.list.forEach((u, i) => TK.Sprite.attack(u, i * 60));
        if (q.role !== 'foot' && q.role !== 'horse') { snd('volley'); arrows(q, t); } else snd(r.charge === true ? 'drum' : 'clash');
        await ms(260);
        if (r.wall) { puff(t.x, t.y, 'dust'); float(t.x, t.y, r.broken ? '破！' : `-${r.dealt}`, r.broken); if (r.broken) { drawMap(); snd('drum'); } } else {
          const o = t.squad, ok = toks.get(o);
          ok.box.classList.add('hurt'); setTimeout(() => ok.box.classList.remove('hurt'), 400);
          float(o.x, o.y, `-${fmt(r.dealt)}`);
          if (r.ambush || r.charge === true) float(q.x, q.y, r.ambush ? '伏擊' : '衝鋒', true);
          if (r.back) { if (TK.Sprite) ok.list.forEach((u, i) => TK.Sprite.attack(u, i * 60)); await ms(200); float(q.x, q.y, `-${fmt(r.back)}`); }
        }
        draw(); await ms(420);
      };
      const showScheme = async (q, r, tx, ty) => {
        snd('volley');
        float(q.x, q.y, r.ok ? Fd.TERRAIN[r.type] : '被識破', true);
        await ms(350);
        if (r.ok) { puff(tx, ty, r.type); for (const x of r.hits) { puff(x.squad.x, x.squad.y, r.type); } }
        for (const x of r.hits) float(x.squad.x, x.squad.y, `-${fmt(x.lost)}`);
        drawMap(); draw(); await ms(750);
      };

      // ---------- 玩家操作 ----------
      const pick = (q) => { sel = q; aim = null; before = null; map = Fd.reach(F, q); snd('tick'); draw(); };
      const done = () => {
        sel = null; aim = null; before = null; map = null;
        if (F.result) return finish();
        draw();
        if (!Fd.alive(F, mine).some((q) => !q.acted)) endTurn();
      };
      const undo = () => { sel.x = before.x; sel.y = before.y; sel.moved = 0; before = null; aim = null; map = Fd.reach(F, sel); put(sel); draw(); };
      const goTo = async (x, y) => {
        const from = { x: sel.x, y: sel.y }, path = Fd.move(F, sel, x, y);
        if (!path) return false;
        busy = true; marks(); await walk(sel, path); busy = false;
        before = from; aim = null;
        if (F.result) { done(); return false; }
        return true;
      };
      const strike = async (p) => {
        const q = sel;
        if (!q || busy) return;
        if ((p.x !== q.x || p.y !== q.y) && !(await goTo(p.x, p.y))) return;
        busy = true; aim = null; marks();
        await showHit(q, p.t, Fd.attack(s, F, ctx, q, p.t));
        busy = false; done();
      };
      const cast = async (p) => {
        const q = sel, { x, y } = p.squad;
        busy = true; marks();
        await showScheme(q, Fd.scheme(s, F, ctx, q, p), x, y);
        busy = false; done();
      };
      const ask = (text, list) => new Promise((res) => {
        const a = el('div', { class: 'fask' }, text, el('div', { class: 'b' }, list.map(([label, v, main]) => el('button', { class: main ? 'main' : '', onclick: (e) => { e.stopPropagation(); a.remove(); res(v); } }, label))));
        box.append(a);
      });
      // 單挑：親自用 3D 打，或交給武將自己打
      const fight = async (me, foe) => {
        busy = true; marks();
        const side = await opt.duel(ctx, mine === 'a' ? me : foe, mine === 'a' ? foe : me, box, ask);
        opt.setKey(key);
        const [w, l] = (side === mine) ? [me, foe] : [foe, me];
        const lost = Fd.duelEnd(F, w, l);
        float(l.x, l.y, `-${fmt(lost)}`); float(w.x, w.y, '勝', true); snd('drum');
        draw(); await ms(900);
      };
      const challenge = async (q, o) => { q.acted = true; await fight(q, o); busy = false; done(); };
      const askRetreat = async () => { busy = true; const y = await ask('下令撤退？殿後部隊會有些損失。', [['撤退', true, true], ['繼續打', false]]); busy = false; if (y) { Fd.retreat(F); finish(); } };

      function tap(x, y) {
        if (busy || over || F.phase !== mine) return;
        const o = Fd.at(F, x, y);
        if (sel) {
          const p = plans().get(y * F.W + x);
          if (p) { if (aim && aim.t.x === x && aim.t.y === y) strike(aim); else { aim = p; snd('tick'); marks(); panel(); } return; }
          const n = !sel.moved && map.get(y * F.W + x);
          if (n && !n.pass && o !== sel) { goTo(x, y).then((ok) => { if (ok) draw(); }); return; }
          if (o && o.side === mine && !o.acted && o !== sel && !sel.moved) { pick(o); return; }
          if (!sel.moved) { sel = null; aim = null; draw(); return; }
          return;
        }
        if (o && o.side === mine && !o.acted) pick(o);
        else if (o) { info.replaceChildren(...describe(o)); } else { const c = Fd.cell(F, x, y); info.replaceChildren(el('h4', {}, Fd.TERRAIN[c.t]), el('div', { class: 'tip' }, TIPS[c.t] || ''), ...(c.hp ? [el('div', {}, `耐久 ${Math.round(c.hp)}／${c.max}`)] : [])); }
      }
      const TIPS = {
        plain: '沒有遮蔽，走得最快。', wood: `難走但好防守。在這裡等一回合再出手就是伏擊；小心${W.fire}。`, hill: '好防守；弓弩、火槍在這裡射得更遠。', water: `走得慢，站在水裡容易受傷，也怕${W.flood}。`, sea: '只有軍艦能走，可以砲擊岸上。',
        bridge: '過河的捷徑。', cliff: '不能通過。', wall: '打破後就成為缺口，可以走進去。', gate: `比${W.wall}容易打破。`, rubble: '打破的缺口，可以通過。', city: '城裡的街道。', hq: '守軍的指揮中心，攻方走進來就佔領這座城。',
      };
      function hover(x, y) {
        if (phone() || busy || over || !sel || F.phase !== mine) return;
        const p = plans().get(y * F.W + x);
        if (p && (!aim || aim.t.x !== x || aim.t.y !== y)) { aim = p; marks(); panel(); }
      }

      // ---------- 回合 ----------
      const showPlay = async (r) => {
        if (r.path.length > 1) await walk(r.squad, r.path);
        if (r.scheme) await showScheme(r.squad, r.scheme, r.plan.squad.x, r.plan.squad.y);
        else if (r.hit) await showHit(r.squad, r.target, r.hit);
      };
      const runSide = async (side) => {
        for (const q of Fd.orderOf(F, side)) {
          if (F.result) break;
          if (q.troops <= 0 || q.acted) continue;
          await showPlay(Fd.play(s, F, ctx, q));
          // 敵將來到我方武將旁邊：可能叫陣
          if (side !== mine && !F.result && q.troops > 0 && opt.duel) {
            const o = Fd.alive(F, mine).find((z) => Fd.duelState(q, z, F) === 'ok');
            if (o && !q.called && E.rand(s) < TK.TUNING.field.duelCall) {
              q.called = true;
              const was = fast; fast = false;
              const yes = await ask(`${q.gen}（武力 ${q.war}）向${o.gen}（武力 ${o.war}）叫陣，要應戰嗎？`, [['應戰', true, true], ['不理會（士氣受挫）', false]]);
              if (yes) await fight(o, q);
              else { const lost = Math.round(o.troops * TK.TUNING.field.duelRefuse); o.troops -= lost; F.log.push(`${o.gen}拒絕了${q.gen}的叫陣`); float(o.x, o.y, `-${fmt(lost)}`); draw(); }
              fast = was;
            }
          }
        }
      };
      async function endTurn() {
        if (busy || over) return;
        sel = null; aim = null; before = null; busy = true;
        Fd.nextPhase(F); draw();
        if (!F.result) { await ms(350); await runSide(F.phase); }
        fast = false;
        if (!F.result) Fd.nextPhase(F);
        busy = false;
        if (F.result) return finish();
        snd('drum'); draw();
      }
      const autoTurn = async () => { busy = true; auto = true; sel = null; draw(); await runSide(mine); busy = false; auto = false; if (F.result) return finish(); return endTurn(); };
      const quick = () => { sel = null; Fd.autoPlay(s, F, ctx); F.squads.forEach((q) => { if (q.troops > 0) put(q); }); drawMap(); finish(); };

      function finish() {
        if (over) return;
        over = true; busy = true; sel = null;
        Fd.finish(s, F, ctx);
        const r = opt.onEnd(ctx); // { text, good, summary, lines }
        draw();
        F.squads.forEach(refreshTok);
        box.append(el('div', { class: 'stamp fstamp ' + (r.good ? 'win' : 'lose') }, r.text));
        info.replaceChildren(el('h4', {}, r.text), el('div', {}, r.summary), ...(r.lines || []).map((t) => el('div', {}, `・${t}`)), ...lastLog());
        const go = el('button', { class: 'main wide fgo', onclick: close }, '繼續 ▶');
        acts.replaceChildren(go);
        opt.setKey((e) => { if (['Enter', ' ', 'Escape'].includes(e.key)) { close(); return true; } return false; });
      }
      let closed = false;
      function close() {
        if (closed) return;
        closed = true; opt.setKey(null); removeEventListener('resize', onSize); box.remove(); shade.remove(); resolve();
      }
      function key(e) {
        if (busy) return e.key === 'Enter' || e.key === ' ';
        if (e.key === 'Escape') { if (sel && !sel.moved) { sel = null; aim = null; draw(); } else if (sel && before) undo(); return true; }
        if (e.key === 'Enter') { if (sel && aim) strike(aim); else if (!sel) endTurn(); return true; }
        if (e.key === 'Tab') { const l = Fd.alive(F, mine).filter((q) => !q.acted); if (l.length && !(sel && sel.moved)) pick(l[(l.indexOf(sel) + 1) % l.length]); return true; }
        return e.key === ' ';
      }
      const onSize = () => board.style.setProperty('--fc', `${size()}px`);
      addEventListener('resize', onSize);
      opt.setKey(key);
      drawMap(); draw();
      open.current = { F, ctx, tap, state: () => ({ sel, busy, over, aim }) }; // 測試用
    });
  }

  TK.FieldView = { open };
})(globalThis.TK = globalThis.TK || {});
