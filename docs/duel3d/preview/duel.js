'use strict';
// 一騎討場：沿用烽火三國的戰場與操作，只留下兩位武將（沒有雜兵、據點、任務）。
// 網址參數：a＝我方武將、b＝對方武將、ride＝1 騎馬／0 步戰、field＝戰場（0～8，預設虎牢關）。
// 例：duel3d/?a=呂布&b=關羽
// 分出勝負時以 postMessage 通知外層（三國的戰場畫面）：{type:'duel3d-result', winner:'a'|'b', ...}
// 中途離開時送出 {type:'duel3d-quit'}。
// 觀戰模式：watch＝三國算好的每回合結果（例：a23.d0.a41!，a／d 出手方、數字傷害、! 會心），w＝勝方 a／d。
// 觀戰時玩家不操作，雙方照劇本輪流出手，體力以 100 為滿（與三國相同），演完自動送出 duel3d-close。
// 親自出戰：wa／wb＝雙方武力（三國的數值），對手強弱依武力差換算；對手用單挑專用 AI（連擊、重擊、衝鋒、閃避、絕技）。

// 手感數值（一騎討專用）
const DUEL_TUNING={
 hpMult:2.4,        // 對方體力＝武將體力 × 此值（主將吃傷害不打折，所以要比原本耐打）
 duelHp:2.9,        // 親自出戰時對方體力再乘此值（一場約 30～40 秒）
 baseHp:260,        // 對方不在十四將名單時的基本體力
 gap:14,            // 開場兩人相距（步）
 watchGap:7,        // 觀戰：開場兩人相距（步）
 boutPause:.75,     // 觀戰：每回合之間的停頓（秒）
 boutTimeout:2.6,   // 觀戰：一回合最多等多久沒打中就直接扣血（秒）
 heavyDmg:25,       // 觀戰：傷害達此值（或會心）時用重擊演出
 closeDelay:2200,   // 觀戰：分出勝負後多久自動關閉（毫秒）
 z:0,               // 對峙位置（戰場中央，離兩座本陣都遠）
 war:85,            // 沒給武力時的預設值
 // 對手 AI（親自出戰）
 ai:{
   warMult:.03,       // 對方每多 1 點武力，傷害 +3%
   multMin:.5,multMax:2.2,
   warHp:.015,        // 對方每多 1 點武力，體力 +1.5%
   hpMin:.55,hpMax:1.8,
   reactBase:.3,reactWar:.012,reactMin:.1,reactMax:.62, // 玩家出手時閃開的機率（武力 70 為基準）
   restBase:1.1,restWar:.015,restMin:.45,restMax:1.6,   // 兩招之間的空檔（秒）
   keep:3.8,          // 繞圈時保持的距離
   circleSpeed:3.2,walk:4.6,
   turn:3.2,          // 蓄力時轉向速度（越小越容易側閃躲開）
   lightWind:.46,lightRadius:3.5,comboWind:.3,lightDmg:14,
   heavyWind:.95,heavyRadius:4.8,heavyDmg:32,heavyChance:.32,
   chargeDist:7,chargeSpeed:11,chargeTime:1.1,chargeReach:2.6,chargeWind:.28,chargeRadius:3.2,chargeDmg:24,
   skillWind:1.35,skillRadius:6.4,skillDmg:48,
   rageHit:12,rageHurt:7,rageTime:2,   // 對手怒氣：打中、被打、每秒增加；滿 100 放絕技
   evadeTime:.36,evadeSpeed:9.5,
   breakStun:.55,     // 玩家重擊打斷對手蓄力時，對手僵直秒數
 },
};

const DUEL=(()=>{
 const q=new URLSearchParams(location.search);
 const pick=(name,fallback)=>(q.get(name)||fallback).trim();
 const a=pick('a','呂布'),b=pick('b','關羽');
 const field=Math.max(0,Math.min(8,Number(q.get('field'))||0));
 // 觀戰劇本：a23.d0.a41! → [{who:'a',dmg:23,crit:false},…]
 const watch=q.get('watch')?q.get('watch').split('.').filter(Boolean).map(t=>({who:t[0]==='d'?'d':'a',dmg:parseInt(t.slice(1))||0,crit:t.endsWith('!')})):null;
 const war=(k)=>{const n=Number(q.get(k));return n>0?Math.min(120,n):DUEL_TUNING.war};
 return {a,b,ride:q.get('ride')!=='0',field,embedded:window.parent!==window,watch,winner:q.get('w')==='d'?'d':'a',
   wa:war('wa'),wb:war('wb'),play:q.get('play')==='1'};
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
 const ai=duelAI(cfg);
 const hp=Math.round((ib>=0?heroes[ib].hp:DUEL_TUNING.baseHp)*DUEL_TUNING.hpMult*(cfg.watch?1:DUEL_TUNING.duelHp*ai.hp));
 // 對手一律用主將的步戰 AI（騎兵 AI 傷害與攻擊距離都偏低），騎馬只影響外觀
 Object.assign(foe,{rank:2,name:cfg.b,hp,max:hp,lane:2,post:null,garrison:null,raid:null,
   x:0,z:DUEL_TUNING.z-DUEL_TUNING.gap/2,yaw:Math.PI,
   mounted:false,ride:Number(cfg.ride),kind:'foot',
   look:ib,cool:1.2,think:0,target:null});
 const gap=cfg.watch?DUEL_TUNING.watchGap:DUEL_TUNING.gap;
 foe.z=DUEL_TUNING.z-gap/2;
 Object.assign(s.p,{x:0,z:DUEL_TUNING.z+gap/2,yaw:0});
 if(cfg.watch){
   // 觀戰：體力以 100 為滿，傷害照劇本
   s.p.hp=s.p.max=100;foe.hp=foe.max=100;foe.cool=99;s.rage=0;
   s.script=duelScript(s,cfg.watch,cfg.winner);
 }
 s.units=[foe];s.zones=[];s.objectives=[];s.shots=[];
 s.boss=foe;s.chief=cfg.b;s.pursuit=true;
 if(!cfg.watch){foe.duelist=true;foe.ai=null;s.duelAI=ai}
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

// ---------- 觀戰：照三國算好的劇本演出 ----------
function duelScript(s,bouts,winner){
 const sc={bouts,winner,i:-1,phase:'gap',t:.9,pending:null,acted:false,done:false,
   // 命中時由 hurt()／damage() 詢問這一下要扣多少；每回合只扣一次，沒打中（0）就不扣
   take(u){
     const pd=sc.pending;
     if(!pd||pd.used||pd.target!==u)return null;
     pd.used=true;pd.usedAt=s.time;
     if(!pd.dmg)return null;
     if(pd.crit){s.message='會心一擊！';s.notice=.9}
     return pd.dmg;
   }};
 return sc;
}
// 每個畫格決定玩家這一方的動作（回傳和鍵盤輸入相同格式），並控制對手何時出手
function duelDirect(s,dt){
 const sc=s.script,p=s.p,foe=s.boss,T=DUEL_TUNING;
 const input={action:'',light:false,follow:0,dir:p.yaw,mag:0};
 const d=distance(p,foe),face=bearing(p,foe);
 // 鏡頭從側後方看兩人
 view.yaw+=wrap(face+.55-view.yaw)*Math.min(1,dt*2.5);
 if(sc.done||s.win||s.lost)return input;
 const pd=sc.pending;
 if(sc.phase==='gap'){
   foe.cool=Math.max(foe.cool,9);
   if(!p.move&&d>5.5){input.mag=.6;input.dir=face}
   sc.t-=dt;
   if(sc.t>0)return input;
   sc.i++;
   if(sc.i>=sc.bouts.length){duelScriptEnd(s);return input}
   const b=sc.bouts[sc.i];
   sc.pending={...b,target:b.who==='a'?foe:p,used:false};
   sc.phase='act';sc.t=T.boutTimeout;sc.acted=false;
   return input;
 }
 // 出手
 sc.t-=dt;
 if(pd.who==='a'){
   const reach=s.config.reach+(p.mounted?1.08:0);
   if(!sc.acted){
     if(d>reach*.8){input.mag=1;input.dir=face}
     else if(!p.move){input.action=pd.crit||pd.dmg>=T.heavyDmg?'heavy':'light';input.dir=face;input.mag=0;sc.acted=true;sc.actAt=s.time}
   }
 }else{
   p.yaw+=wrap(face-p.yaw)*Math.min(1,dt*6);
   if(!sc.acted){foe.cool=0;sc.acted=true;sc.actAt=s.time}
 }
 const swung=sc.acted&&s.time-sc.actAt>1.05;
 if(pd.used||swung||sc.t<=0){
   if(!pd.used){
     pd.used=true;
     // 沒打到（距離或角度不對）：照劇本直接扣血，免得和三國的結果不同
     if(pd.dmg){pd.target.hp=Math.max(0,pd.target.hp-pd.dmg);pd.target.flash=.095;pd.target.flinch=.24;
       if(!pd.target.hp){if(pd.target===foe){foe.dying=.001;s.win=true}else s.lost=true}}
   }
   if(!pd.dmg){s.message=(pd.who==='a'?DUEL.b:DUEL.a)+' 閃開了';s.notice=.8}
   foe.cool=Math.max(foe.cool,9);
   sc.phase='gap';sc.t=T.boutPause;sc.pending=null;
 }
 return input;
}
// 十二回合沒人倒下：體力多的一方勝（與三國相同）
function duelScriptEnd(s){
 const sc=s.script;sc.done=true;
 if(sc.winner==='a')s.win=true;else s.lost=true;
}

// ---------- 親自出戰：對手的單挑 AI ----------
// 依雙方武力差換算：傷害倍率、體力倍率、閃避機率、出招空檔、連擊段數
function duelAI(cfg){
 const T=DUEL_TUNING.ai,lim=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const diff=cfg.wb-cfg.wa;
 return {
   mult:lim(1+diff*T.warMult,T.multMin,T.multMax),
   hp:lim(1+diff*T.warHp,T.hpMin,T.hpMax),
   react:lim(T.reactBase+(cfg.wb-70)*T.reactWar,T.reactMin,T.reactMax),
   rest:lim(T.restBase-(cfg.wb-70)*T.restWar,T.restMin,T.restMax),
   combo:cfg.wb>=90?3:cfg.wb>=70?2:1,
 };
}
// 每個畫格由 army.think 呼叫（取代原本主將「追上去揮一刀」的行為）
function duelThink(s,u,dt,travel,damage){
 const p=s.p,ai=s.duelAI,T=DUEL_TUNING.ai;
 const dx=p.x-u.x,dz=p.z-u.z,d=Math.hypot(dx,dz),a=Math.atan2(dx,-dz);
 const st=u.ai||(u.ai={move:null,rest:.9,side:1,rage:0,seen:null});
 st.rage=Math.min(100,st.rage+T.rageTime*dt);
 if(u.swing)return;
 // 閃避中：往側面跳開
 if(u.evade>0){u.evade=Math.max(0,u.evade-dt);u.yaw=a;travel(u,a+st.side*Math.PI/2,T.evadeSpeed,dt);u.step+=dt*14;u.pace=1;return}
 const m=st.move;
 if(m){
   if(m.type==='charge'&&!u.wind){
     m.t+=dt;u.yaw=a;travel(u,a,T.chargeSpeed,dt);u.step+=dt*16;u.pace=1;
     if(d<T.chargeReach||m.t>T.chargeTime){u.radius=T.chargeRadius;u.full=u.wind=T.chargeWind}
     return;
   }
   if(u.wind>0){
     // 蓄力時慢慢轉向：玩家側閃或後退就躲得開
     u.yaw+=wrap(a-u.yaw)*Math.min(1,dt*T.turn);
     u.wind=Math.max(0,u.wind-dt);
     if(!u.wind){
       u.swing=.35;
       const inCone=m.type==='skill'||Math.cos(a-u.yaw)>.2;
       if(d<u.radius+.15&&inCone&&!(s.safe>0)){damage(p,Math.round(T[m.type+'Dmg']*ai.mult),a);st.rage=Math.min(100,st.rage+T.rageHit)}
       if(m.type==='light'&&--m.left>0){u.radius=T.lightRadius;u.full=u.wind=T.comboWind;return}
       st.move=null;st.rest=ai.rest*(m.type==='heavy'||m.type==='skill'?1.5:1)*(.75+Math.random()*.5);
       if(Math.random()<.4)st.side=-st.side;
     }
     return;
   }
   st.move=null;
 }
 // 玩家剛出手：依武力有機會閃開
 if(p.move&&p.move!==st.seen){
   st.seen=p.move;
   if(d<6&&p.move.type!=='ult'&&Math.random()<ai.react){
     u.evade=T.evadeTime;st.side=Math.random()<.5?-1:1;s.message=u.name+' 閃開了';s.notice=.6;return;
   }
 }
 u.yaw=a;
 if(st.rest>0){
   // 空檔：繞著玩家走，保持距離
   st.rest-=dt;
   const lean=Math.max(-.8,Math.min(.8,(d-T.keep)*.5));
   travel(u,a+st.side*(Math.PI/2-lean),T.circleSpeed,dt);u.step+=dt*6;u.pace=.6;
   return;
 }
 // 出招
 if(st.rage>=100){
   st.rage=0;st.move={type:'skill',t:0};u.radius=T.skillRadius;u.full=u.wind=T.skillWind;
   s.message=u.name+'　施展絕技！';s.notice=1.1;return;
 }
 if(d>T.chargeDist){st.move={type:'charge',t:0};s.message=u.name+' 衝鋒！';s.notice=.7;return}
 if(d>T.lightRadius*.85){travel(u,a,T.walk,dt);u.step+=dt*9;u.pace=1;return}
 if(Math.random()<T.heavyChance){st.move={type:'heavy',t:0};u.radius=T.heavyRadius;u.full=u.wind=T.heavyWind}
 else{st.move={type:'light',t:0,left:ai.combo};u.radius=T.lightRadius;u.full=u.wind=T.lightWind}
}
// 玩家打中對手時呼叫：閃避中不受傷；重擊打斷蓄力；累積怒氣。回傳 false＝這一下沒打到
function duelHurt(s,u,heavy){
 if(u.evade>0)return false;
 const st=u.ai,T=DUEL_TUNING.ai;
 if(!st)return true;
 st.rage=Math.min(100,st.rage+T.rageHurt);
 if(heavy&&u.wind>0&&st.move&&st.move.type!=='skill'){
   u.wind=0;st.move=null;u.stun=T.breakStun;st.rest=.4;s.message='打斷了 '+u.name+' 的攻勢';s.notice=.8;
 }
 return true;
}
