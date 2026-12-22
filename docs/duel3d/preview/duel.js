'use strict';
// 一騎討場：沿用烽火三國的戰場與操作，只留下兩位武將（沒有雜兵、據點、任務）。
// 網址參數：a＝我方武將、b＝對方武將、ride＝1 騎馬／0 步戰、field＝戰場（0～8，預設虎牢關）。
// 例：duel3d/?a=呂布&b=關羽
// 分出勝負時以 postMessage 通知外層（三國的戰場畫面）：{type:'duel3d-result', winner:'a'|'b', ...}
// 中途離開時送出 {type:'duel3d-quit'}。

// 手感數值（一騎討專用）
const DUEL_TUNING={
 hpMult:2.4,        // 對方體力＝武將體力 × 此值（主將吃傷害不打折，所以要比原本耐打）
 baseHp:260,        // 對方不在十四將名單時的基本體力
 gap:14,            // 開場兩人相距（步）
 z:0,               // 對峙位置（戰場中央，離兩座本陣都遠）
};

const DUEL=(()=>{
 const q=new URLSearchParams(location.search);
 const pick=(name,fallback)=>(q.get(name)||fallback).trim();
 const a=pick('a','呂布'),b=pick('b','關羽');
 const field=Math.max(0,Math.min(8,Number(q.get('field'))||0));
 return {a,b,ride:q.get('ride')!=='0',field,embedded:window.parent!==window};
})();

// 十四將的索引；不在名單時回傳 -1
function heroIndex(name){return heroes.findIndex(h=>h.name===name)}

function duelBattle(cfg){
 const ia=heroIndex(cfg.a),ib=heroIndex(cfg.b);
 // 我方不在十四將名單時暫用趙雲的身手（第 4 階段再依三國武力換算）
 const s=battle(ia>=0?ia:0,cfg.field,false,2,cfg.ride);
 s.duel=true;
 if(ia<0)s.config={...s.config,name:cfg.a};
 s.p.name=cfg.a;
 // 借用一位營寨守將當對手，改成主將
 const foe=s.zones[0].guard;
 const hp=Math.round((ib>=0?heroes[ib].hp:DUEL_TUNING.baseHp)*DUEL_TUNING.hpMult);
 // 對手一律用主將的步戰 AI（騎兵 AI 傷害與攻擊距離都偏低），騎馬只影響外觀
 Object.assign(foe,{rank:2,name:cfg.b,hp,max:hp,lane:2,post:null,garrison:null,raid:null,
   x:0,z:DUEL_TUNING.z-DUEL_TUNING.gap/2,yaw:Math.PI,
   mounted:false,ride:Number(cfg.ride),kind:'foot',
   look:ib,cool:1.2,think:0,target:null});
 Object.assign(s.p,{x:0,z:DUEL_TUNING.z+DUEL_TUNING.gap/2,yaw:0});
 s.units=[foe];s.zones=[];s.objectives=[];s.shots=[];
 s.boss=foe;s.chief=cfg.b;s.pursuit=true;
 s.order='一騎討・'+cfg.b;s.message=cfg.a+' 對 '+cfg.b;s.notice=2.4;
 return s;
}

// 勝負結果（給外層與測試）
function duelResult(s){
 const foe=s.boss;
 return {type:'duel3d-result',winner:s.win?'a':'b',a:DUEL.a,b:DUEL.b,
   hpA:Math.round(100*s.p.hp/s.p.max),hpB:Math.round(100*Math.max(0,foe.hp)/foe.max),time:Math.round(s.time*10)/10};
}
function duelPost(msg){
 window.__duelMessages=(window.__duelMessages||[]).concat(msg);
 if(DUEL.embedded)window.parent.postMessage(msg,'*');
}
