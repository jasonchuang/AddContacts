'use strict';
// 一騎討場：沿用烽火三國的戰場與操作，只留下兩位武將（沒有雜兵、據點、任務）。
// 網址參數：a＝我方武將、b＝對方武將、ride＝1 騎馬／0 步戰、field＝戰場（0～8，預設虎牢關）。
// 例：duel3d/?a=呂布&b=關羽
// 分出勝負時以 postMessage 通知外層（三國的戰場畫面）：{type:'duel3d-result', winner:'a'|'b', ...}
// 中途離開時送出 {type:'duel3d-quit'}。
// 觀戰模式：watch＝三國算好的每回合結果（例：a23.d0.a41!，a／d 出手方、數字傷害、! 會心），w＝勝方 a／d。
// 觀戰時玩家不操作，雙方照劇本輪流出手，體力以 100 為滿（與三國相同），演完自動送出 duel3d-close。
// 親自出戰：wa／wb＝雙方武力（三國的數值），對手強弱依武力差換算；對手用單挑專用 AI（連擊、重擊、衝鋒、閃避、絕技）。
// 觸控：touch＝1 顯示虛擬搖桿與按鈕（手機自動開啟，見 touch.js）、0 關閉。
// 線上對戰：online＝房號、side＝a／b、round＝第幾場。兩位玩家各自操作，透過 TK.Net（三國的連線模組）同步。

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
 // 線上對戰
 online:{
   sendMs:100,        // 每隔多久送出自己的位置與動作（毫秒）
   helloMs:1000,      // 等待對手時，每隔多久報到一次
   offlineMs:7000,    // 對手多久沒有消息就算離線（判勝）
   dmgScale:.15,      // 打中真人對手時傷害打折（和打電腦時對手的體力倍數相當，一場約 30 秒以上）
   lerp:12,           // 對手位置追上同步值的速度（越大越跟手、越會跳動）
   snap:6,            // 對手位置差超過此距離就直接瞬移過去
   finalMs:1500,      // 分出勝負後，最後一次同步要等多久才斷線（毫秒）
 },
};

const DUEL=(()=>{
 const q=new URLSearchParams(location.search);
 const pick=(name,fallback)=>(q.get(name)||fallback).trim();
 const a=pick('a','呂布'),b=pick('b','關羽');
 const field=Math.max(0,Math.min(8,Number(q.get('field'))||0));
 // 觀戰劇本：a23.d0.a41! → [{who:'a',dmg:23,crit:false},…]
 const watch=q.get('watch')?q.get('watch').split('.').filter(Boolean).map(t=>({who:t[0]==='d'?'d':'a',dmg:parseInt(t.slice(1))||0,crit:t.endsWith('!')})):null;
 const tint=k=>/^[0-9a-f]{6}$/i.test(q.get(k)||'')?parseInt(q.get(k),16):null;
 const war=(k)=>{const n=Number(q.get(k));return n>0?Math.min(120,n):DUEL_TUNING.war};
 return {a,b,ride:q.get('ride')!=='0',field,embedded:window.parent!==window,watch,winner:q.get('w')==='d'?'d':'a',
   wa:war('wa'),wb:war('wb'),play:q.get('play')==='1'||!!q.get('online'),
   // 觸控：外層（三國手機版）指定，或裝置只有手指可用
   touch:q.get('touch')==='1'||q.get('touch')!=='0'&&matchMedia('(hover:none) and (pointer:coarse)').matches,
   // 其他遊戲（#46）：theme＝遊戲代號、place＝場地名稱（實際的城）、ca／cb＝雙方勢力色（六位十六進位）
   theme:q.get('theme')||'',place:(q.get('place')||'').slice(0,6),ca:tint('ca'),cb:tint('cb'),
   online:q.get('online')||null,side:q.get('side')==='b'?'b':'a',round:q.get('round')||'1'};
})();

// 十四將的索引；不在名單時回傳 -1
function heroIndex(name){return heroes.findIndex(h=>h.name===name)}

// 旗號、頭像框用的姓（複姓兩個字）
const surname=name=>/^(諸葛|夏侯|司馬|鍾離|信陵|端木)/.test(name)?name.slice(0,2):name[0];
// 場地名稱：其他遊戲用實際攻打的城，三國用戰場名
function placeName(i){return DUEL.place||stages[i][0]}

function duelBattle(cfg){
 const la=duelLook(cfg.a,cfg.theme,cfg.ca),lb=duelLook(cfg.b,cfg.theme,cfg.cb),ia=la.i,ib=lb.i;
 // 我方不在十四將名單時暫用趙雲的身手（第 4 階段再依三國武力換算）
 const s=battle(ia>=0?ia:0,cfg.field,false,2,cfg.ride);
 s.duel=true;
 s.config=la.cfg||{...s.config,name:cfg.a};s.borrow=la.borrow; // borrow：借用外觀，不顯示原主的立繪
 s.p.name=cfg.a;
 // 借用一位營寨守將當對手，改成主將
 const foe=s.zones[0].guard;
 const ai=duelAI(cfg);
 const hp=Math.round((ib>=0?heroes[ib].hp:DUEL_TUNING.baseHp)*DUEL_TUNING.hpMult*(cfg.watch?1:DUEL_TUNING.duelHp*ai.hp));
 // 對手一律用主將的步戰 AI（騎兵 AI 傷害與攻擊距離都偏低），騎馬只影響外觀
 Object.assign(foe,{rank:2,name:cfg.b,hp,max:hp,lane:2,post:null,garrison:null,raid:null,
   x:0,z:DUEL_TUNING.z-DUEL_TUNING.gap/2,yaw:Math.PI,
   mounted:false,ride:Number(cfg.ride),kind:'foot',
   look:ib,cfg:lb.cfg,cool:1.2,think:0,target:null});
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
 if(!cfg.watch&&!cfg.online){foe.duelist=true;foe.ai=null;s.duelAI=ai}
 if(cfg.online){
   // 線上：對手由另一位玩家操作（位置、動作、體力都照同步資料）；a 方在 +z、b 方在 -z
   const sg=cfg.side==='b'?-1:1;
   Object.assign(foe,{remote:true,hp:100,max:100,cool:99,mounted:!!cfg.ride,ride:Number(cfg.ride),z:DUEL_TUNING.z-sg*gap/2,yaw:sg>0?Math.PI:0});
   Object.assign(s.p,{z:DUEL_TUNING.z+sg*gap/2,yaw:sg>0?0:Math.PI});
 }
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
   s.message=u.name+'　'+(u.cfg?u.cfg.skill:'施展絕技')+'！';s.notice=1.1;return;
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

// ---------- 線上對戰（兩位玩家各自操作） ----------
// 自己在自己的畫面上是 s.p，對手是 foe（remote）。座標兩邊共用。
// 同步：每 0.1 秒把自己的位置、動作、體力寫到 rooms/房號/duel/場次/a|b；
// 打中對手時把傷害送到對方的 hits 信箱，由被打的一方扣血（閃避的無敵時間以被打的一方為準）。
const DUEL_NET={state:null,seen:0,hits:[],got:{},started:false,offs:[],seq:0,sent:0,timer:0,lastMove:null,myMove:null,myMoveId:0,closed:false};
function duelNetPath(sub){return 'rooms/'+DUEL.online+'/duel/'+DUEL.round+'/'+sub}
function duelNetOther(){return DUEL.side==='a'?'b':'a'}
// 報到並等待對手；兩邊都到了就呼叫 go（開戰）
function duelOnlineJoin(go){
 const N=window.TK&&TK.Net,T=DUEL_TUNING.online;
 if(!N)return Promise.reject(new Error('找不到連線模組'));
 return Promise.resolve(N.resume?N.resume():null).then(()=>{
   const hello=()=>N.update(duelNetPath(DUEL.side),{hello:Date.now(),seq:++DUEL_NET.seq});
   hello();DUEL_NET.timer=setInterval(()=>{if(!DUEL_NET.started)hello()},T.helloMs);
   DUEL_NET.offs.push(N.on(duelNetPath(duelNetOther()),v=>{
     if(!v||DUEL_NET.closed)return;
     DUEL_NET.state=v;DUEL_NET.seen=Date.now();
     if(!DUEL_NET.started){DUEL_NET.started=true;go()}
   }));
   DUEL_NET.offs.push(N.on(duelNetPath('hits/'+DUEL.side),v=>{
     if(!v||DUEL_NET.closed)return;
     for(const [k,h] of Object.entries(v)){
       if(DUEL_NET.got[k])continue;
       DUEL_NET.got[k]=1;DUEL_NET.hits.push(h);
       N.remove(duelNetPath('hits/'+DUEL.side+'/'+k));
     }
   }));
 });
}
function duelNetStop(){
 DUEL_NET.closed=true;clearInterval(DUEL_NET.timer);
 for(const off of DUEL_NET.offs)try{off()}catch(e){}
 DUEL_NET.offs=[];
}
// 武力差換算的傷害倍率（攻擊方武力 − 被打方武力）
function duelNetMult(att,vic){
 const T=DUEL_TUNING.ai;
 return Math.max(T.multMin,Math.min(T.multMax,1+(att-vic)*T.warMult));
}
// 送出自己的狀態
function duelNetSend(s){
 const p=s.p,r2=v=>Math.round(v*100)/100;
 DUEL_NET.sent=Date.now();
 if(p.move!==DUEL_NET.myMove){DUEL_NET.myMove=p.move;if(p.move)DUEL_NET.myMoveId++}
 const m=p.move;
 TK.Net.set(duelNetPath(DUEL.side),{x:r2(p.x),z:r2(p.z),yaw:r2(p.yaw),hp:Math.round(p.hp),max:Math.round(p.max),m:p.mounted?1:0,
   mv:m?{id:DUEL_NET.myMoveId,type:m.type,n:m.n||0,spin:m.spin?1:0,duration:m.duration,impact:m.impact||0,t:r2(m.t)}:null,
   seq:++DUEL_NET.seq});
}
// 自己打中對手（battle.js 的 hurt 呼叫）：傷害送給對方扣；回傳畫面上顯示的傷害（對方實際扣的量）
function duelNetHit(s,u,damage,heavy){
 TK.Net.push(duelNetPath('hits/'+duelNetOther()),{d:Math.round(damage),h:heavy?1:0});
 return Math.max(1,Math.round(damage*DUEL_TUNING.online.dmgScale*duelNetMult(DUEL.wa,DUEL.wb)));
}
// 對手的每個畫格（army.think 呼叫）：先扣自己被打的血，再讓對手追上同步的位置與動作
function duelRemote(s,u,dt,damage){
 const st=DUEL_NET.state,T=DUEL_TUNING.online,p=s.p;
 while(DUEL_NET.hits.length&&!s.lost){
   const h=DUEL_NET.hits.shift();
   damage(p,Math.max(1,Math.round(h.d*T.dmgScale*duelNetMult(DUEL.wb,DUEL.wa))),bearing(u,p));
 }
 if(s.lost||!st||st.x==null)return;
 if(st.max){u.max=st.max;u.hp=Math.max(0,Math.min(st.max,st.hp))}
 if(!u.hp){u.dying=.001;u.wind=0;u.swing=0;u.move=null;s.win=true;return}
 const k=1-Math.exp(-T.lerp*dt),ox=u.x,oz=u.z,dx=st.x-u.x,dz=st.z-u.z;
 if(dx*dx+dz*dz>T.snap*T.snap){u.x=st.x;u.z=st.z}else{u.x+=dx*k;u.z+=dz*k}
 u.yaw+=wrap(st.yaw-u.yaw)*k;
 const sp=Math.hypot(u.x-ox,u.z-oz)/Math.max(dt,1e-4);
 u.pace=Math.min(1,sp/6);u.step+=dt*Math.min(18,sp*1.6);
 u.mounted=!!st.m;u.ride=Math.max(0,Math.min(1,u.ride+(st.m?1:-1)*dt*3.3));
 // 對方出新招：從同步到的進度開始播放（用那位武將自己的招式動作）
 const mv=st.mv;
 if(mv&&mv.id!==DUEL_NET.lastMove){
   DUEL_NET.lastMove=mv.id;
   u.move={type:mv.type,n:mv.n,spin:!!mv.spin,duration:mv.duration,impact:mv.impact,t:Math.min(mv.t||0,mv.duration*.8)};
 }
 if(u.move){u.move.t+=dt;if(u.move.t>=u.move.duration)u.move=null}
}
// 每個畫格（game.js 的 loop 呼叫）：送出狀態、判斷對手離線
function duelOnlineTick(s){
 const T=DUEL_TUNING.online;
 if(s.win||s.lost||!DUEL_NET.started)return;
 if(Date.now()-DUEL_NET.seen>T.offlineMs){
   const foe=s.boss;foe.hp=0;foe.dying=.001;foe.move=null;s.win=true;s.reason='對手離線';
   return;
 }
 if(Date.now()-DUEL_NET.sent>=T.sendMs)duelNetSend(s);
}
// 分出勝負：最後同步一次（讓對方看到自己倒下），稍後斷線
function duelOnlineEnd(s){
 if(DUEL_NET.closed)return;
 if(DUEL_NET.started)duelNetSend(s);
 setTimeout(duelNetStop,DUEL_TUNING.online.finalMs);
}
// 認輸離開
function duelOnlineForfeit(){
 if(s&&DUEL_NET.started&&!s.win&&!s.lost){s.p.hp=0;s.lost=true;s.reason='認輸';duelNetSend(s)}
 duelNetStop();
}
