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
.ftok .fmark { position: absolute; right: 2%; top: 20%; z-index: 2; width: 1.5em; font: bold calc(var(--fc) * .2)/1.5em Kai, Body; text-align: center; color: #fff; border-radius: 50%; box-shadow: 0 0 0 1.5px #fff3d6, 0 1px 4px rgba(0,0,0,.5); display: none; }
.ftok.stun .fmark { display: block; background: #7a4aa0; }
.ftok.cheer .fmark { display: block; background: #c98a10; }
.ffloat { position: absolute; z-index: 9; transform: translate(-50%, -50%); font: bold calc(var(--fc) * .25) Body; color: #ffe9d0; text-shadow: 0 0 3px #7a0d00, 0 0 3px #7a0d00, 0 2px 4px #000; animation: ffloat 1.1s ease-out forwards; pointer-events: none; white-space: nowrap; }
.ffloat.big { font: calc(var(--fc) * .42) Kai, Body; color: #ffd75a; }
.ffx { position: absolute; z-index: 7; width: calc(var(--fc) * 1.3); height: calc(var(--fc) * 1.3); transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none; animation: ffx 1s ease-out forwards; }
.ffx.fire { background: radial-gradient(circle at 50% 65%, #fff3a8 0 12%, #ffab2e 30%, rgba(214,58,16,.85) 52%, rgba(90,20,10,0) 72%); }
.ffx.flood { background: radial-gradient(circle, rgba(235,248,255,.95) 0 14%, rgba(92,160,205,.9) 42%, rgba(40,90,140,0) 72%); }
.ffx.confuse { background: radial-gradient(circle, rgba(244,232,255,.95) 0 12%, rgba(138,92,180,.8) 42%, rgba(70,40,110,0) 72%); }
.ffx.cheer { background: radial-gradient(circle, rgba(255,250,214,.95) 0 14%, rgba(240,182,40,.75) 42%, rgba(200,120,0,0) 72%); }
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
.fpanel button.order { background: #f4e3c2; border-color: #a9814b; }
.fpanel button.order b { color: #b23a2c; margin-left: .25em; }
.fpanel button.order.off { background: #efe8dc; border-color: #cfc3b0; color: #8a7f70; }
.fpanel .fopts { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 6px; margin-top: 4px; }
.fpanel .fopts button { display: flex; align-items: center; gap: 8px; text-align: left; padding: 5px 10px 5px 6px; min-height: 40px; }
.fpanel .fopts button .k { flex: none; min-width: 3.2em; padding: 1px 6px; border-radius: 4px; text-align: center; background: #8a6a3c; color: #fff; }
.fpanel .fopts button .k.fire { background: #c8501c; } .fpanel .fopts button .k.flood { background: #2f6c9c; } .fpanel .fopts button .k.confuse { background: #7a4aa0; } .fpanel .fopts button .k.cheer { background: #c98a10; } .fpanel .fopts button .k.duel { background: #b23a2c; }
.fpanel .fopts button .r { margin-left: auto; white-space: nowrap; color: #6d6252; }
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
body.mobile .fpanel .fopts { grid-template-columns: 1fr; gap: 4px; }
body.mobile .fpanel .fopts button { padding: 4px 8px 4px 4px; min-height: 40px; }
body.mobile .fpanel button { font-size: 15px; line-height: 20px; padding: 9px 2px; min-height: 40px; }
body.mobile .fieldwin .fstamp { font-size: 54px; line-height: 70px; padding: 8px 26px; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .ftok .men .u.march { animation: none; } }
`;
  // 有小兵群（fieldcrowd.js）時的版面：中間棋盤、兩側頭像卡、下方說明與按鈕
  const LIVELY = `
.win.fieldwin.lively { grid-template: "head head head" auto "la board ra" auto "side side side" 1fr / 1fr auto 1fr; gap: 8px 12px; }
.lively .fcrowd { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 3; pointer-events: none; }
.lively .ftok { z-index: 4; }
.lively .ftok .fname { top: -5%; }
.ftok.top .fname, .ftok.top .fnum { margin-top: calc(var(--fc) * .07); } /* 最上排的名牌不要被棋盤邊切掉 */
.lively .ftok .fnum { font-size: 0; line-height: 0; padding: 0; left: 50%; top: calc(-5% + var(--fc) * .165 * 1.45); bottom: auto; width: 50%; height: 5px; background: rgba(25,20,14,.6); }
.lively .ftok .fnum::before { height: 5px; border-radius: 3px; }
.lively .ftok.done .fname { filter: saturate(.35) brightness(.85); }
.lively .ftok.sel .fname { box-shadow: 0 0 0 2px #ffe27a, 0 0 10px #ffb400; }
.lively .ffloat { z-index: 9; font-size: calc(var(--fc) * .3); }
.lively .ffloat.big { font-size: calc(var(--fc) * .5); }
.lively .fboard.shake { animation: fshake .32s; }
.fcards { grid-area: la; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.fcards.r { grid-area: ra; }
.fcard { --pic: 96px; position: relative; flex: 0 0 calc((var(--fc) * var(--rows) + 4px - 8px * (var(--cards) - 1)) / var(--cards)); box-sizing: border-box; display: grid; grid-template-columns: var(--pic) 1fr; gap: 0 10px; padding: 0 10px 0 0; text-align: left; font: 16px/21px Body; color: #2f261c; background: linear-gradient(90deg, color-mix(in srgb, var(--col) 26%, #fffaf0), #fffaf0 75%); border: 1px solid #b79d78; border-left: 5px solid var(--col); border-radius: 6px; overflow: hidden; cursor: pointer; transition: transform .18s, box-shadow .18s; }
.fcards.r .fcard { grid-template-columns: 1fr var(--pic); padding: 0 0 0 10px; text-align: right; border-left-width: 1px; border-left-color: #b79d78; border-right: 5px solid var(--col); background: linear-gradient(270deg, color-mix(in srgb, var(--col) 26%, #fffaf0), #fffaf0 75%); }
.fcards.r .fcard .fpic { order: 2; }
.fcard .fpic { position: relative; height: 100%; min-height: 0; overflow: hidden; display: flex; align-items: flex-end; justify-content: center; background: color-mix(in srgb, var(--col) 30%, #e9dcc2); }
.fcard .fpic img.face { width: 100%; height: 100%; object-fit: cover; object-position: 50% 15%; display: block; margin: 0; border: 0; border-radius: 0; }
.fcard .fpic .u { position: static; height: 86%; width: auto; aspect-ratio: var(--pr, 1); margin: 0; animation: none; }
.fcard .fpic .u img { width: 100%; height: 100%; object-fit: contain; display: block; }
.fcard .fpic .u img.flip { transform: scaleX(-1); }
.fcard .fd { align-self: center; min-width: 0; }
.fcard .fd b { display: block; font: 22px/28px Kai, Body; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fcard .fd .n { font-variant-numeric: tabular-nums; font-size: 18px; }
.fcard .fd .n small { font-size: 13px; color: var(--dim, #6d6252); }
.fcard .fhp { height: 7px; margin: 3px 0; border-radius: 4px; background: rgba(59,51,42,.2); overflow: hidden; }
.fcard .fhp i { display: block; height: 100%; background: var(--col); transition: width .6s; }
.fcards.r .fcard .fhp i { margin-left: auto; }
.fcard .fnp { display: none; }
.fcard .fst { font-size: 14px; line-height: 18px; color: var(--dim, #6d6252); white-space: nowrap; overflow: hidden; }
.fcard.ready { box-shadow: 0 0 0 2px #e8b93a; }
.fcard.done { filter: saturate(.55); }
.fcard.sel, .fcard.say { transform: translateX(6px); box-shadow: 0 0 0 3px #ffcf3f, 0 4px 14px rgba(0,0,0,.3); z-index: 2; }
.fcards.r .fcard.sel, .fcards.r .fcard.say { transform: translateX(-6px); }
.fcard.hurt { animation: fcardhurt .4s; }
.fcard.out { cursor: default; box-shadow: none; }
.fcard.out .fpic, .fcard.out .fd { filter: grayscale(1) brightness(.72); opacity: .8; }
.fcard .fout { position: absolute; left: 50%; top: 50%; padding: 2px 12px; border-radius: 4px; transform: translate(-50%, -50%) rotate(-9deg); font: 30px/38px Kai, Body; letter-spacing: 4px; color: #fbf3df; background: #b23a2c; box-shadow: inset 0 0 0 2px #b23a2c, inset 0 0 0 4px rgba(251,243,223,.8); animation: fstampin .35s cubic-bezier(.2,1.6,.5,1); white-space: nowrap; }
.fsay { position: absolute; z-index: 10; max-width: calc(var(--fc) * 3.4); padding: 3px 12px 4px; border-radius: 9px; background: #fffaf0; border: 2px solid var(--col); color: #2b2118; font: 20px/27px Kai, Body; white-space: nowrap; box-shadow: 0 4px 12px rgba(0,0,0,.35); pointer-events: none; transform: translate(-50%, -100%); animation: fsay var(--ms, 1700ms) both; }
.fsay::after { content: ''; position: absolute; left: var(--tip, 50%); bottom: -8px; width: 11px; height: 11px; background: #fffaf0; border: solid var(--col); border-width: 0 2px 2px 0; transform: translateX(-50%) rotate(45deg); }
.fsay.low { transform: translate(-50%, 0); }
.fsay.low::after { bottom: auto; top: -8px; border-width: 2px 0 0 2px; }
.lively .fpanel { display: grid; grid-template-columns: 1.7fr 1fr; gap: 12px; }
.lively .fpanel .finfo { padding: 6px 12px; font-size: 16px; line-height: 22px; columns: 2; column-gap: 22px; column-fill: auto; }
.lively .fpanel .finfo h4 { font-size: 20px; line-height: 24px; }
.lively .fpanel .finfo .est { margin: 0 0 2px; padding: 1px 8px; break-inside: avoid; }
.lively .fpanel .finfo > div { break-inside: avoid; }
.lively .fpanel .facts { display: flex; flex-wrap: wrap; gap: 6px; align-content: stretch; }
.lively .fpanel .facts button { flex: 1 1 auto; padding: 4px 14px; min-height: 38px; }
.lively .fpanel .facts button.main { flex-grow: 3; }
.many .fcard { --pic: 72px; font-size: 15px; line-height: 19px; }
.many .fcard .fd b { font-size: 19px; line-height: 22px; }
.many .fcard .fd .n { font-size: 16px; }
.many .fcard .fhp { height: 6px; margin: 2px 0 0; }
.many .fcard .fst { display: none; }
.many .fcard .fout { font-size: 24px; line-height: 30px; }
@keyframes fsay { 0% { opacity: 0; scale: .6; } 9% { opacity: 1; scale: 1.06; } 14% { scale: 1; } 86% { opacity: 1; } 100% { opacity: 0; } }
@keyframes fshake { 20% { transform: translate(-5px, 2px); } 45% { transform: translate(5px, -2px); } 70% { transform: translate(-3px, 1px); } }
@keyframes fcardhurt { 25% { translate: -5px 0; } 60% { translate: 5px 0; } }
@keyframes fstampin { 0% { opacity: 0; scale: 2.2; } }
body.mobile #game .win.fieldwin.lively, body.mobile .win.fieldwin.lively { grid-template: "head head" auto "la ra" auto "board board" auto "side side" 1fr / 1fr 1fr; gap: 4px 6px; }
body.mobile .fcards { flex-direction: row; gap: 3px; }
body.mobile .fcards.r { flex-direction: row-reverse; }
body.mobile .fcards .fcard, body.mobile .fcards.r .fcard { flex: 0 1 calc(20% - 2.4px); height: 46px; display: block; padding: 0; border: 1px solid var(--col); border-radius: 4px; }
body.mobile .fcard .fpic { height: 39px; }
body.mobile .many .fcards { flex-wrap: wrap; align-content: flex-start; }
body.mobile .many .fcards .fcard, body.mobile .many .fcards.r .fcard { flex: 0 0 calc(25% - 2.3px); height: 37px; }
body.mobile .many .fcard .fpic { height: 30px; }
body.mobile .fcard .fd b, body.mobile .fcard .fd .n, body.mobile .fcard .fst { display: none; }
body.mobile .fcard .fnp { display: block; position: absolute; left: 0; right: 0; bottom: 5px; text-align: center; font: 12px/13px Body; color: #fff; background: rgba(25,20,14,.66); font-variant-numeric: tabular-nums; }
body.mobile .fcard .fhp { height: 5px; margin: 0; border-radius: 0; }
body.mobile .fcard.sel, body.mobile .fcard.say, body.mobile .fcards.r .fcard.sel, body.mobile .fcards.r .fcard.say { transform: translateY(3px); }
body.mobile .fcard .fout { font-size: 14px; line-height: 19px; padding: 0 3px; letter-spacing: 0; }
body.mobile .lively .ftok .fnum { font-size: 0; top: calc(-5% + var(--fc) * .2 * 1.45); height: 4px; }
body.mobile .fsay { font-size: 15px; line-height: 21px; padding: 1px 8px 2px; }
body.mobile .lively .fpanel { display: flex; }
body.mobile .lively .fpanel .finfo { padding: 4px 8px; font-size: 14px; line-height: 19px; columns: auto; }
body.mobile .lively .fpanel .finfo h4 { font-size: 17px; line-height: 21px; }
body.mobile .lively .fpanel .facts { gap: 4px; }
body.mobile .lively .fpanel .facts button { flex: 1 1 30%; padding: 8px 2px; min-height: 40px; }
body.mobile .lively .fpanel .facts button.wide { flex-basis: 100%; }
body.mobile .lively .fpanel .facts button.order, body.mobile .lively .fpanel .facts button.q4 { flex: 1 1 21%; }
@media (prefers-reduced-motion: reduce) { .lively .fboard.shake, .fcard.hurt { animation: none; } }
`;
  // 武將喊話：依情況挑一句（原創台詞）。各款可用 TK.FIELD.says 換成自己的用語
  const SAYS = Object.assign({
    brave: ['擋我者死！', '誰敢與我一戰！', '跟我衝進去！'], wise: ['依計行事。', '時機到了，進攻。', '不急，穩穩推上去。'],
    melee: ['殺！', '列陣，上前！', '一步也不許退！', '跟緊我的旗！'], charge: ['隨我衝！', '踏破敵陣！', '騎兵，突擊！'], volley: ['放箭！', '拉滿弓，射！', '用箭雨壓住他們！'],
    bullet: ['開火！', '瞄準了再打！', '齊射，放！'], shell: ['開砲！', '校正方位，放！', '把他們的陣地打爛！'], stone: ['放石！', '拉緊繩索，放！'], bomb: ['投彈！', '對準目標，俯衝！', '別讓他們抬頭！'], armor: ['戰車，突破！', '全速前進！', '從側翼穿過去！'],
    siege: ['撞開它！', '快把梯子架上！', '城破就在眼前！'], broken: ['破了！殺進去！', '缺口開了，上！'], ambush: ['等你們很久了！', '伏兵，出擊！'],
    fire: ['風向正好，點火！', '燒！一個也別放過！'], confuse: ['讓他們自己先亂起來。', '虛張聲勢，亂他陣腳！'], cheer: ['擂鼓！全軍振作！', '兄弟們，勝負在此一舉！'], flood: ['掘開堤防！', '讓大水替我們打仗！'], foiled: ['糟了，被看穿了……'], saw: ['這點小計，瞞不過我。'],
    hurt: ['穩住陣腳！', '別亂，補上缺口！', '撐住！援手就來！'], rout: ['撤……快撤！', '大勢已去……'], win: ['敵軍潰了！', '下一個是誰？'],
  }, (TK.FIELD || {}).says);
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
    const lively = !!TK.FieldCrowd; // 有小兵群就用新的版面；還沒接上的款式維持原樣（#77）
    if (lively && !document.getElementById('fieldlively-css')) document.head.append(el('style', { id: 'fieldlively-css' }, LIVELY));
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, show = TK.TUNING.field.show;
    const { s, ctx } = opt, Fd = TK.Field, E = TK.Engine, U = E.UNITS, K = opt.sound || {};
    const F = Fd.create(s, ctx, { terrain: opt.terrain }), W = Fd.TERRAIN, mine = opt.mine || 'a';
    const snd = (n) => { try { if (K[n]) K[n](); } catch (e) { /* 沒有聲音也照打 */ } };
    const phone = () => document.body.classList.contains('mobile');
    const tall = phone();
    const cols = tall ? F.H : F.W, rows = tall ? F.W : F.H;
    const pos = (x, y) => (tall ? [y, F.W - 1 - x] : [x, y]);
    const screen = tall ? { l: [0, -1], r: [0, 1], u: [1, 0], d: [-1, 0] } : { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
    const snow = opt.snow == null ? [11, 12].includes(s.month) : opt.snow;
    const fmt = (n) => Math.round(n).toLocaleString('en-US');
    // 相剋說明：只列這場仗裡有的兵種
    const kinds = [...new Set(F.squads.map((q) => q.type))], beats = kinds.flatMap((a) => kinds.filter((b) => E.matchup(a, b) > 1).map((b) => `${U[a].short}剋${U[b].short}`)).join('、') || '沒有相剋';

    return new Promise((resolve) => {
      // 這款有單挑、只是對方沒有武將時，仍顯示單挑並說明原因；不開放單挑的戰鬥（抗戰對日）不顯示
      const canDuel = !!opt.duel && (F.duels || (!STYLE.quietDuel && !(ctx.ahero && ctx.dhero)));
      let menu = null, note = ''; // 指令列：打開的清單（scheme 計略／duel 單挑）、不能用時的說明
      let sel = null, map = null, aim = null, before = null, busy = false, over = false, fast = false, auto = false;
      const most = Math.max(...['a', 'd'].map((z) => F.squads.filter((q) => q.side === z).length)); // 隊數多的一方，決定頭像卡大小
      const size = () => (tall ? Math.floor(Math.min((innerWidth - 16) / cols, (innerHeight - (lively ? (most > 5 ? 330 : 302) : 236)) / rows)) : lively ? 84 : 96);
      let hurry = false; // 點一下畫面：把這次演出加快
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
      const box = el('div', { class: 'win fieldwin' + (lively ? ' lively' : '') + (most > 5 ? ' many' : ''), style: lively ? `--rows:${rows};--fc:${size()}px;--cards:${Math.max(5, most)}` : null }, el('div', { class: 'fhead' }, HA.box, turnEl, HD.box), lively && el('div', { class: 'fcards' }), board, lively && el('div', { class: 'fcards r' }), el('div', { class: 'fpanel' }, info, acts));
      const shade = el('div', { class: 'shade' });
      const layer = document.getElementById('layer');
      layer.append(shade, box);
      const crowd = lively ? TK.FieldCrowd.create({ label: (q) => flagText(q), nation: (side) => nation(side), board, cols, rows, phone: tall, still, snow, wet: (cx, cy) => { const [x, y] = tall ? [F.W - 1 - cy, cx] : [cx, cy]; return x >= 0 && y >= 0 && x < F.W && y < F.H && Fd.cell(F, x, y).t === 'water'; } }) : null;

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
        if (crowd) crowd.sync(q);
        else if (q.troops > 0 && m !== now) { const k = men(q); t.men.replaceChildren(...k.list); t.n = k.n; t.list = k.list; }
        t.num.textContent = fmt(q.troops);
        t.num.style.setProperty('--hp', `${Math.max(0, 100 * q.troops / q.max)}%`);
        t.name.textContent = q.tag;
        t.name.classList.toggle('lead', !!q.gen);
        t.box.classList.toggle('done', q.side === F.phase && q.acted && !over);
        t.box.classList.toggle('ready', q.side === mine && F.phase === mine && !q.acted && !over);
        t.box.classList.toggle('sel', q === sel);
        t.box.classList.toggle('dead', q.troops <= 0);
        t.box.classList.toggle('stun', !!q.stun && q.troops > 0);
        t.box.classList.toggle('cheer', !!q.cheer && !q.stun && q.troops > 0);
        t.mark.textContent = q.stun ? '亂' : q.cheer ? '鼓' : '';
        if (crowd) refreshCard(q);
      };
      // ---------- 頭像卡（#77）：我軍在左、敵軍在右，點卡片等於點那支部隊 ----------
      const cards = new Map(), sides = box.querySelectorAll('.fcards');
      const picOf = (q) => (q.gid && q.gen && opt.face ? opt.face(q.gid) : TK.FieldArt.icon(q, opt.colors[q.side], q.side === 'd'));
      const flagText = (q) => (TK.surname ? TK.surname(q.gen || q.name) : String(q.gen || q.name).slice(0, 1)), nation = (side) => (opt.nation ? opt.nation(side) : null);
      const addCard = (q) => {
        const c = { pic: el('div', { class: 'fpic' }), name: el('b', {}), num: el('div', { class: 'n' }), hp: el('i', {}), st: el('div', { class: 'fst' }), np: el('div', { class: 'fnp' }) };
        c.box = el('div', { class: 'fcard', style: `--col:${opt.colors[q.side]}`, 'data-id': q.id, onclick: () => { if (q.troops > 0) tap(q.x, q.y); } }, c.pic, el('div', { class: 'fd' }, c.name, c.num, el('div', { class: 'fhp' }, c.hp), c.st), c.np);
        sides[q.side === mine ? 0 : 1].append(c.box); cards.set(q, c);
      };
      function refreshCard(q) {
        const c = cards.get(q), who = q.gen || '', out = q.troops <= 0;
        if (c.who !== who) { c.who = who; c.pic.replaceChildren(picOf(q)); }
        c.name.textContent = q.tag;
        c.num.replaceChildren(fmt(Math.max(0, q.troops)), el('small', {}, `／${fmt(q.max)}`));
        c.np.textContent = out ? '' : q.troops >= 9950 ? `${(q.troops / 10000).toFixed(1)}萬` : Math.round(q.troops); // 手機的小卡片
        c.hp.style.width = `${Math.max(0, 100 * q.troops / q.max)}%`;
        c.st.textContent = U[q.type].name + (out ? '' : q.stun ? '・混亂中' : q.side === F.phase && !over ? (q.acted ? '・已行動' : q.side === mine ? '・待命中' : '') : '');
        c.box.classList.toggle('ready', q.side === mine && F.phase === mine && !q.acted && !over && !out);
        c.box.classList.toggle('done', q.side === F.phase && q.acted && !over);
        c.box.classList.toggle('sel', q === sel);
        c.box.classList.toggle('out', out);
        if (out && !c.out) { c.out = el('span', { class: 'fout' }, '擊破'); c.box.append(c.out); }
      }
      // 武將喊話：棋盤上跳出對話泡泡，同時亮起那張頭像卡
      const lineOf = (q, kind) => {
        const k = TK.FieldArt.look(q);
        let list = ((kind === 'volley' || (kind === 'melee' && k.shot === 'bomb')) && SAYS[k.shot]) || (kind === 'charge' && k.cls === 'tank' && SAYS.armor) || SAYS[kind];
        if (kind === 'melee' && Math.random() < 0.5) list = q.war >= 88 ? SAYS.brave : q.int >= 82 && q.war < 75 ? SAYS.wise : list;
        return list[Math.floor(Math.random() * list.length)];
      };
      const say = (q, kind, low) => {
        if (!crowd || !q.gen || fast) return;
        const [cx, cy] = pos(q.x, q.y), at = Math.max(1.1, Math.min(cols - 1.1, cx + 0.5));
        board.querySelectorAll(`.fsay[data-id="${q.id}"]`).forEach((e) => e.remove());
        const top = low ? Math.min(cy + 1.14, rows - 0.5) : Math.max(cy - 0.12, tall ? 0.75 : 0.55), b = el('div', { class: 'fsay' + (low ? ' low' : ''), 'data-id': q.id, style: `--col:${opt.colors[q.side]};--ms:${show.sayMs}ms;left:calc(${at} * var(--fc));top:calc(${top} * var(--fc));--tip:calc(50% + ${(cx + 0.5 - at).toFixed(2)} * var(--fc))` }, lineOf(q, kind));
        board.append(b); cards.get(q).box.classList.add('say');
        setTimeout(() => { b.remove(); cards.get(q).box.classList.remove('say'); }, show.sayMs);
      };
      const jolt = (q) => { const c = cards.get(q); if (c) { c.box.classList.remove('hurt'); void c.box.offsetWidth; c.box.classList.add('hurt'); } };
      const shake = () => { board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake'); };
      const put = (q, x, y) => { const [cx, cy] = pos(x == null ? q.x : x, y == null ? q.y : y); toks.get(q).box.classList.toggle('top', cy === 0); toks.get(q).box.style.transform = `translate(calc(${cx} * var(--fc)), calc(${cy} * var(--fc)))`; if (crowd) crowd.go(q, cx, cy, hurry || fast); };
      for (const q of F.squads) {
        const k = crowd ? { n: 0, list: [] } : men(q);
        if (crowd) { crowd.add(q, ...pos(q.x, q.y), opt.colors[q.side]); addCard(q); }
        const t = { ...k, men: el('div', { class: 'men' }, k.list), name: el('span', { class: 'fname' }), num: el('span', { class: 'fnum' }), mark: el('i', { class: 'fmark' }) };
        t.box = el('div', { class: 'ftok' + (q.side === mine ? ' mine' : ''), style: `--col:${opt.colors[q.side]}` }, t.men, t.name, t.num, t.mark);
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
        if (menu) { for (const p of choices()) cellEl(p.squad.x, p.squad.y).classList.add('hit'); return; }
        for (const p of plans().values()) cellEl(p.t.x, p.t.y).classList.add('hit');
        if (aim) cellEl(aim.t.x, aim.t.y).classList.add('aim');
      };
      // 選中的部隊可以打到的目標；還沒移動時，會替玩家挑最好的出手位置（點敵軍就自動走過去打）
      const choices = () => { const o = Fd.orders(s, F, ctx, sel, map); return menu === 'duel' ? o.duels : o.schemes.filter((p, i) => i < 8); };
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
      const oddsText = (q, o) => `勝算約 ${Math.max(1, Math.min(99, Math.round(Fd.duelOdds(s, q, o) * 100)))}%`;
      const btn = (label, fn, cls, dis) => el('button', { class: cls || '', disabled: !!dis, onclick: (e) => { e.stopPropagation(); if (!busy) fn(); } }, label);
      const describe = (q) => [
        el('h4', { style: `--col:${opt.colors[q.side]}` }, el('i', {}), q.name, el('small', { class: 'dim' }, `${U[q.type].name}`)),
        el('div', {}, `兵 ${fmt(q.troops)}　統率 ${Math.round(q.lead)}　武力 ${Math.round(q.war)}　智略 ${Math.round(q.int)}`),
        el('div', { class: 'tip' }, `在${Fd.TERRAIN[Fd.cell(F, q.x, q.y).t]}${defText(q)}${q.rested && !q.moved && Fd.cell(F, q.x, q.y).t === 'wood' ? '・埋伏中：不移動直接出手可伏擊' : ''}${q.stun ? '・陷入混亂：不能行動、不會反擊' : q.cheer ? `・士氣大振：這回合攻擊＋${Math.round((TK.TUNING.field.cheer - 1) * 100)}%` : ''}`),
      ];
      const defText = (q) => { const m = Math.round((Fd.defMult(F, q) - 1) * 100); return m > 0 ? `（防禦＋${m}%）` : m < 0 ? `（容易受傷 ${m}%）` : ''; };
      const estText = (p) => {
        if (p.t.kind === 'wall') return [`攻打${Fd.TERRAIN[p.t.cell.t]}：耐久 ${Math.round(p.t.cell.hp)}，這一擊約 ${Math.round(Fd.siegeHit(sel))}`];
        const e = p.e, m = E.matchup(sel.type, p.t.squad.type);
        return [`攻擊${p.t.squad.name}：約殺敵 ${fmt(e.dealt)}${e.kill === 'sure' ? '（擊潰）' : e.kill ? '（有機會擊潰）' : ''}，${e.back && e.kill !== 'sure' ? `我損 ${fmt(e.back)}` : p.t.squad.stun ? '敵軍混亂，不會反擊' : '不會被反擊'}`,
          [m > 1 ? `${U[sel.type].name}剋${U[p.t.squad.type].name}` : m < 1 ? `${U[sel.type].name}被${U[p.t.squad.type].name}剋制` : '', e.charge === true ? '騎兵衝鋒' : e.charge === 'fail' ? '騎兵撞上槍陣，損失加重' : '', e.ambush ? '伏擊' : '', sel.cheer ? '士氣大振' : ''].filter(Boolean).join('・')];
      };
      const panel = () => {
        const kids = [], b = [];
        if (over) return;
        if (F.phase !== mine || auto) { info.replaceChildren(el('div', { class: 'tip' }, auto ? `${W.staff}指揮中……` : '敵軍行動中……'), ...lastLog()); acts.replaceChildren(el('button', { class: 'wide', onclick: () => { fast = true; } }, '快轉 ▶▶')); return; }
        if (sel && menu) {
          // 計略、單挑的清單：選了就自動走過去執行
          kids.push(el('h4', {}, menu === 'duel' ? '單挑誰？' : `用什麼${Fd.TERRAIN.scheme}？`, el('small', { class: 'dim' }, `${sel.name}　${menu === 'duel' ? `武力 ${Math.round(sel.war)}` : `智略 ${Math.round(sel.int)}`}`)),
            el('div', { class: 'fopts' }, choices().map((p) => (menu === 'duel'
              ? el('button', { class: 'fopt', disabled: p.state !== 'ok', onclick: () => { if (!busy) challenge(p); } }, el('span', { class: 'k duel' }, '單挑'), p.squad.gen, el('span', { class: 'r' }, p.state === 'ok' ? `武力 ${Math.round(p.squad.war)}・${oddsText(sel, p.squad)}` : '不敢應戰'))
              : el('button', { class: 'fopt ' + p.type, onclick: () => { if (!busy) cast(p); } }, el('span', { class: 'k ' + p.type }, Fd.TERRAIN[p.type]), p.allies ? `附近 ${p.allies.length} 隊攻擊＋${Math.round((TK.TUNING.field.cheer - 1) * 100)}%` : p.squad.name, el('span', { class: 'r' }, p.allies ? '必定成功' : `${p.type === 'confuse' ? '停一回合・' : ''}成功 ${Math.round(p.hit * 100)}%`))))));
          b.push(btn('◀ 返回', () => { menu = null; draw(); }, 'wide'));
        } else if (sel) {
          kids.push(...describe(sel));
          const od = Fd.orders(s, F, ctx, sel, map), list = [...plans().values()], order = (label, n, cls, fn, why) => el('button', { class: `order ${cls}${n ? '' : ' off'}`, onclick: (e) => { e.stopPropagation(); if (busy) return; if (n) fn(); else { note = why; aim = null; marks(); panel(); } } }, label, n ? el('b', {}, n) : '');
          if (aim) { kids.push(el('div', { class: 'est' }, estText(aim).filter(Boolean).map((t) => el('div', {}, t)))); b.push(btn(aim.t.kind === 'wall' ? '攻城' : '攻擊', () => strike(aim), 'main wide')); }
          else {
            kids.push(note ? el('div', { class: 'est' }, note) : el('div', { class: 'tip' }, sel.moved ? '點紅色目標攻擊，或按下面的指令。' : '點藍色格子移動；點紅色目標會自動走過去，再點一次就攻擊。'));
            b.push(order('攻擊', list.length, 'atk', () => { aim = list.sort((p, q) => (p.e ? p.e.dealt - p.e.back : -1) < (q.e ? q.e.dealt - q.e.back : -1) ? 1 : -1)[0]; note = ''; snd('tick'); marks(); panel(); }, `這回合走得到的範圍內沒有敵軍${sel.side === 'a' ? `或${W.wall}` : ''}可以打。先往前移動。`));
          }
          const open2 = (k) => { menu = k; aim = null; note = ''; snd('tick'); draw(); };
          b.push(order(Fd.TERRAIN.scheme, od.schemes.length, 'scheme', () => open2('scheme'), od.why.scheme));
          if (canDuel) b.push(order('單挑', od.duels.length, 'duel', () => open2('duel'), od.why.duel));
          b.push(btn('待命', () => { sel.acted = true; done(); }, 'order'));
          if (before) b.push(btn('退回原位', undo, 'order'));
        } else {
          const left = Fd.alive(F, mine).filter((q) => !q.acted).length;
          kids.push(el('h4', {}, `${F.city}之戰`), el('div', {}, mine === 'a' ? `打破${W.gate}或${W.wall}，佔領城中的${W.hq}，或擊潰守軍就獲勝。` : `守住${W.hq}，撐過回合就獲勝。`),
            el('div', { class: 'tip' }, `點發亮的部隊（還有 ${left} 隊可以行動），再點要去的地方，或用${Fd.TERRAIN.scheme}${canDuel ? '、單挑' : ''}。`),
            el('div', { class: 'tip' }, `${beats}。樹林和高地好防守，站在河裡容易受傷。樹林怕${W.fire}，河邊怕${W.flood}。`), ...lastLog());
          b.push(btn('結束回合', () => endTurn(), 'main wide'), ...(mine === 'a' ? [btn('全軍推進', () => marchAll(), 'q4')] : []), btn((tall ? '交給' : '這回合交給') + W.staff, () => autoTurn(), 'q4'), btn('快速結算', () => quick(), 'q4'), btn('撤退', () => askRetreat(), 'ret q4'));
        }
        info.replaceChildren(...kids); acts.replaceChildren(...b); info.scrollTop = 0;
      };
      const lastLog = () => F.log.slice(-3).map((t) => el('div', {}, `・${t}`));
      const draw = () => { if (!busy) hurry = false; head(); marks(); F.squads.forEach(refreshTok); panel(); };

      // ---------- 動畫 ----------
      const ms = async (n) => {
        for (const end = performance.now() + n; !fast && !hurry;) { const left = end - performance.now(); if (left <= 0) return; await wait(Math.min(left, 60)); }
        if (crowd) crowd.rush();
        await wait(Math.min(n, 25));
      };
      const float = (x, y, text, big) => { const [cx, cy] = pos(x, y); const f = el('div', { class: 'ffloat' + (big ? ' big' : ''), style: `left:calc(${cx + 0.5} * var(--fc));top:calc(${cy + (crowd ? 0.72 : 0.45)} * var(--fc))` }, text); board.append(f); setTimeout(() => f.remove(), 1150); };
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
      const walk = async (q, path) => { for (const p of path.slice(1)) { put(q, p.x, p.y); await ms(crowd ? show.stepMs : 170); } };
      // 小兵群的交戰演出：衝上去混戰、倒下、歸隊；只演，不改任何數值
      // 交戰特寫：「適中」＝我軍出手都播，敵軍（和交給部將時）只播衝鋒、伏擊、武將對決、擊破；攻城只播打破的那一擊
      const closeup = async (q, t, r, kind, far) => {
        const c = opt.closeup;
        if (!c || !TK.FieldClose || still || fast || hurry || c.mode() === 'off') return false;
        const heavy = ['bomb', 'shell', 'stone'].includes(TK.FieldArt.look(q).shot) && TK.FieldArt.look(q).cls !== 'tank';
        if (heavy) { far = true; if (kind === 'melee') kind = 'volley'; } // 飛機、火砲、軍艦貼著打也是轟擊
        const o = t.squad, key1 = r.wall ? r.broken : kind === 'charge' || kind === 'ambush' || r.dead || r.selfDead || !!(q.gen && o.gen);
        if (c.mode() !== 'all' && !(q.side === mine && !auto && !r.wall) && !key1) return false;
        const full = (z) => (z.gen ? `${z.gen}${STYLE.style === 'modern' ? '部' : '軍'}` : z.name), look = TK.FieldArt.look(q), shot = kind === 'volley' || (r.wall && far) ? look.shot : null;
        const info = (z, lost, kd) => ({ look: TK.FieldArt.look(z), label: flagText(z), nation: nation(z.side), col: opt.colors[z.side], name: z.tag, gen: z.gen, pic: picOf(z), from: z.troops + lost, to: z.troops, max: z.max, say: z.gen && kd ? lineOf(z, kd) : '' });
        const A = info(q, r.back || 0, r.broken ? 'siege' : kind), B = o && info(o, r.dealt, o.troops > 0 ? 'hurt' : 'rout');
        const wall = r.wall && q.side === 'a' ? Object.assign({ dealt: r.dealt, done: r.broken, far }, c.wall()) : null;
        const name = r.wall ? W[r.wall] : '', verb = { melee: '進攻', charge: '衝鋒', ambush: '發動伏擊', volley: { bullet: '開火', shell: '開砲', stone: '投石', bomb: '投彈' }[shot] || '放箭' }[kind];
        const play = TK.FieldClose.play({
          box, a: q.side === 'a' ? A : B, d: q.side === 'a' ? B : A, striker: A, kind, wall, bg: c.bg(snow), snow, phone: tall, snd,
          big: { melee: look.shot === 'bullet' ? '交火' : '混戰', charge: '衝鋒', ambush: '伏擊', volley: { bullet: '齊射', shell: '砲擊', stone: '投石', bomb: '空襲' }[shot] || '箭雨', siege: STYLE.style === 'modern' ? '攻堅' : '攻城' }[kind], title: r.wall ? `${full(q)}猛攻${F.city}的${name}！` : `${full(q)}向${full(o)}${verb}！`,
          mode: { label: c.label, next: c.next },
        });
        opt.setKey((e) => { if (['Enter', ' ', 'Escape'].includes(e.key)) { if (TK.FieldClose.play.skip) TK.FieldClose.play.skip(); return true; } return false; });
        await play;
        opt.setKey(key);
        return true;
      };
      const showClash = async (q, t, r) => {
        const o = t.squad, from = pos(q.x, q.y), to = pos(t.x, t.y), far = Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) > 1;
        const up = to[1] < from[1]; // 往上打：攻方說在下面，才不會擋住混戰；挨打的一方說在另一側，兩人同時喊話不會疊在一起
        const kind = r.wall ? 'siege' : r.ambush ? 'ambush' : r.charge === true ? 'charge' : far ? 'volley' : 'melee';
        if (await closeup(q, t, r, kind, far)) {
          // 特寫演過了，棋盤上只交代結果
          if (r.wall) { float(t.x, t.y, '破！', true); drawMap(); shake(); } else { float(t.x, t.y, `-${fmt(r.dealt)}`); crowd.sync(t.squad, 300); if (r.back) { float(q.x, q.y, `-${fmt(r.back)}`); crowd.sync(q, 300); } }
          draw(); await ms(450);
          return;
        }
        say(q, kind, up);
        if (r.wall) {
          snd(far ? 'volley' : 'clash');
          if (far) crowd.volley(q, { x: to[0], y: to[1] }, show.volleyMs); else crowd.storm(q, ...to, show.clashMs * 0.8);
          await ms(show.clashMs * 0.5); puff(t.x, t.y, 'dust'); shake(); snd('clash');
          float(t.x, t.y, r.broken ? '破！' : `-${r.dealt}`, r.broken);
          if (r.broken) { drawMap(); snd('drum'); await ms(350); say(q, 'broken', up); }
          draw(); await ms(show.clashMs * 0.5);
        } else {
          const falls = Math.max(1, Math.round(crowd.count(o) * 0.1));
          if (far) { snd('volley'); crowd.volley(q, o, show.volleyMs); await ms(show.volleyMs * 0.8); } else {
            snd(r.charge === true ? 'drum' : 'clash'); crowd.clash(q, o, show.clashMs); await ms(show.clashMs * 0.32);
            if (r.charge === true) shake();
          }
          if (r.ambush || r.charge === true) float(q.x, q.y, r.ambush ? '伏擊' : '衝鋒', true);
          snd('clash'); float(o.x, o.y, `-${fmt(r.dealt)}`); jolt(o);
          crowd.sync(o, show.clashMs * 0.4, falls); head(); refreshCard(o);
          if (o.troops > 0 && r.dealt > o.max * 0.15) setTimeout(() => say(o, 'hurt', !up), 250);
          await ms(show.clashMs * 0.3);
          if (r.back) { float(q.x, q.y, `-${fmt(r.back)}`); jolt(q); crowd.sync(q, show.clashMs * 0.25, 1); refreshCard(q); await ms(show.clashMs * 0.3); }
          if (o.troops <= 0) say(q, 'win', up);
          draw(); await ms(show.clashMs * 0.35);
        }
      };
      const showHit = async (q, t, r) => {
        if (crowd) return showClash(q, t, r);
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
        const foe = Fd.at(F, tx, ty);
        const up = pos(tx, ty)[1] < pos(q.x, q.y)[1]; // 目標在上面：用計的一方說在下面，兩個泡泡不會疊在一起
        say(q, r.ok ? r.type : 'foiled', up);
        if (!r.ok && foe) setTimeout(() => say(foe, 'saw', !up), 500);
        float(q.x, q.y, r.ok ? Fd.TERRAIN[r.type] : '被識破', true);
        await ms(350);
        if (r.ok) { puff(tx, ty, r.type); for (const x of r.hits) { puff(x.squad.x, x.squad.y, r.type); if (crowd) { crowd.sync(x.squad, 500, 2); jolt(x.squad); } } if (crowd) shake(); }
        for (const x of r.hits) if (x.lost) float(x.squad.x, x.squad.y, `-${fmt(x.lost)}`); else float(x.squad.x, x.squad.y, '混亂', true);
        for (const o of r.allies || []) { puff(o.x, o.y, 'cheer'); float(o.x, o.y, '士氣↑', true); }
        drawMap(); draw(); await ms(750);
      };

      // ---------- 玩家操作 ----------
      const pick = (q) => { sel = q; aim = null; before = null; menu = null; note = ''; map = Fd.reach(F, q); snd('tick'); draw(); };
      const done = () => {
        menu = null; note = ''; sel = null; aim = null; before = null; map = null;
        if (F.result) return finish();
        draw();
        if (!Fd.alive(F, mine).some((q) => !q.acted)) endTurn();
      };
      const undo = () => { sel.x = before.x; sel.y = before.y; sel.moved = 0; before = null; aim = null; menu = null; note = ''; map = Fd.reach(F, sel); put(sel); draw(); };
      const goTo = async (x, y) => {
        const from = { x: sel.x, y: sel.y }, path = Fd.move(F, sel, x, y);
        if (!path) return false;
        busy = true; marks(); await walk(sel, path); busy = false;
        before = from; aim = null; note = '';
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
        const q = sel;
        menu = null;
        if ((p.x !== q.x || p.y !== q.y) && !(await goTo(p.x, p.y))) return;
        const { x, y } = p.squad;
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
      const challenge = async (p) => {
        const q = sel, o = p.squad;
        menu = null;
        if ((p.x !== q.x || p.y !== q.y) && !(await goTo(p.x, p.y))) return;
        q.acted = true; await fight(q, o); busy = false; done();
      };
      // 全軍推進：碰不到敵軍的部隊一起往前走，其餘留給玩家
      const marchAll = async () => {
        const list = Fd.advance(s, F, ctx, mine);
        if (!list.length) { info.replaceChildren(el('div', { class: 'est' }, '每支部隊都已經碰得到敵軍或城牆，請分別下令。')); return; }
        busy = true; snd('drum'); marks();
        await Promise.all(list.map((m) => walk(m.squad, m.path)));
        busy = false; done();
      };
      const askRetreat = async () => { busy = true; const y = await ask('下令撤退？殿後部隊會有些損失。', [['撤退', true, true], ['繼續打', false]]); busy = false; if (y) { Fd.retreat(F); finish(); } };

      function tap(x, y) {
        if (busy && crowd && !over) { hurry = true; return; } // 演出中點一下：直接看結果
        if (busy || over || F.phase !== mine) return;
        const o = Fd.at(F, x, y);
        if (sel && menu) {
          const l = choices().filter((p) => p.squad === o && p.state !== 'refuse'); // 直接點棋盤上的對象；同一隊有兩種計可用時，還是從清單選
          if (l.length === 1) { if (menu === 'duel') challenge(l[0]); else cast(l[0]); } else if (!l.length) { menu = null; draw(); }
          return;
        }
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
        if (phone() || busy || over || !sel || menu || F.phase !== mine) return;
        const p = plans().get(y * F.W + x);
        if (p && (!aim || aim.t.x !== x || aim.t.y !== y)) { aim = p; marks(); panel(); }
      }

      // ---------- 回合 ----------
      const showPlay = async (r) => {
        hurry = false; // 點一下只加快一隊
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
              const yes = await ask(`${q.gen}（武力 ${q.war}）向${o.gen}（武力 ${o.war}）叫陣，要應戰嗎？${oddsText(o, q)}。`, [['應戰', true, true], ['不理會（士氣受挫）', false]]);
              if (yes) await fight(o, q);
              else { const lost = Math.round(o.troops * TK.TUNING.field.duelRefuse); o.troops -= lost; F.log.push(`${o.gen}拒絕了${q.gen}的叫陣`); float(o.x, o.y, `-${fmt(lost)}`); draw(); }
              fast = was;
            }
          }
        }
      };
      async function endTurn() {
        if (busy || over) return;
        sel = null; aim = null; before = null; menu = null; note = ''; busy = true;
        Fd.nextPhase(F); draw();
        if (!F.result) { await ms(350); await runSide(F.phase); }
        fast = false;
        if (!F.result) Fd.nextPhase(F);
        busy = false;
        if (F.result) return finish();
        snd('drum'); draw();
      }
      const autoTurn = async () => { busy = true; auto = true; sel = null; draw(); await runSide(mine); busy = false; auto = false; if (F.result) return finish(); return endTurn(); };
      const quick = () => { sel = null; Fd.autoPlay(s, F, ctx); F.squads.forEach((q) => { if (q.troops > 0) put(q); }); if (crowd) crowd.rush(); drawMap(); finish(); };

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
        closed = true; if (crowd) crowd.destroy(); opt.setKey(null); removeEventListener('resize', onSize); box.remove(); shade.remove(); resolve();
      }
      function key(e) {
        if (busy) return e.key === 'Enter' || e.key === ' ';
        if (menu && (e.key === 'Escape' || e.key === 'Enter')) { menu = null; draw(); return true; }
        if (e.key === 'Escape') { if (sel && !sel.moved) { sel = null; aim = null; draw(); } else if (sel && before) undo(); return true; }
        if (e.key === 'Enter') { if (sel && aim) strike(aim); else if (!sel) endTurn(); return true; }
        if (e.key === 'Tab') { const l = Fd.alive(F, mine).filter((q) => !q.acted); if (l.length && !(sel && sel.moved)) pick(l[(l.indexOf(sel) + 1) % l.length]); return true; }
        return e.key === ' ';
      }
      const onSize = () => { for (const e of [board, box]) e.style.setProperty('--fc', `${size()}px`); if (crowd) crowd.resize(); };
      addEventListener('resize', onSize);
      opt.setKey(key);
      drawMap(); draw();
      open.current = { F, ctx, tap, put, crowd, state: () => ({ sel, busy, over, aim }) }; // 測試用
    });
  }

  TK.FieldView = { open };
})(globalThis.TK = globalThis.TK || {});
