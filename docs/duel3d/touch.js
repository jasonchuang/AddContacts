'use strict';
// ---------- 手機觸控操作（#45） ----------
// 左半邊：按住就出現虛擬搖桿，拖曳移動。右半邊：攻擊按鈕；空白處拖曳可轉鏡頭。
// 沒有轉鏡頭時，鏡頭自動對準對手（往上推＝衝向對手，左右推＝繞著對手跑），單手拇指就能打。
// 和鍵盤滑鼠走同一套輸入：game.js 的 loop 讀 TOUCH.x／z／light，單次動作寫進 action。
// off：鏡頭偏到側後方的角度，移動方向要扣掉它（往上推才會剛好衝向對手）
const TOUCH={on:DUEL.touch&&!DUEL.watch,x:0,z:0,off:0,light:false,looked:-1e9,q:1,slow:0,frames:0,shown:null};
// 手感數值
const TOUCH_TUNING={
 stick:52,          // 搖桿半徑（px）
 dead:.22,          // 推超過半徑的這個比例才開始移動
 aim:5,             // 鏡頭自動對準對手的速度（越大越快）
 side:.42,sideTall:.34, // 橫拿、直拿：靠近對手時鏡頭偏到側後方的角度，免得自己的背影擋住對手（弧度）
 sideNear:5,sideFar:14, // 距離小於 near 全偏、大於 far 不偏
 pitch:.36,         // 鏡頭俯角（比電腦高，看得到對手腳下的紅圈）
 aimDelay:1600,     // 自己轉過鏡頭後，隔多久恢復自動對準（毫秒）
 look:.0068,        // 拖曳轉鏡頭的靈敏度
 zoom:6.9,          // 手機鏡頭距離（比電腦遠一點，看得到對手的紅圈）
 slowMs:30,         // 每格平均超過這個時間就降低解析度
 sample:50,         // 每幾格檢查一次
 step:.8,minQ:.5,   // 每次降到原本的幾成、最低幾成
};
function touchInit(){
 if(!TOUCH.on)return;
 document.body.classList.add('touch');
 const T=TOUCH_TUNING,make=(cls,text)=>{const e=document.createElement('div');e.className=cls;if(text)e.textContent=text;return e};
 const root=make('t-root');root.id='touch';root.hidden=true;
 const look=make('t-look'),zone=make('t-zone'),stick=make('t-stick'),knob=make('t-knob');
 stick.append(knob);zone.append(stick);root.append(look,zone);
 const stop=e=>{e.preventDefault();e.stopPropagation()};
 // 搖桿：手指按下的地方就是中心
 let sid=null,cx=0,cy=0;
 const move=e=>{
   let dx=(e.clientX-cx)/T.stick,dy=(e.clientY-cy)/T.stick;const d=Math.hypot(dx,dy);
   if(d>1){dx/=d;dy/=d}
   knob.style.transform='translate('+dx*T.stick+'px,'+dy*T.stick+'px)';
   if(d<T.dead)TOUCH.x=TOUCH.z=0;else{TOUCH.x=dx;TOUCH.z=-dy}
 };
 const drop=()=>{sid=null;TOUCH.x=TOUCH.z=0;stick.classList.remove('on');stick.style.left=stick.style.top='';knob.style.transform=''};
 zone.addEventListener('pointerdown',e=>{stop(e);if(sid!==null)return;sid=e.pointerId;hold(zone,e);
   cx=e.clientX;cy=e.clientY;stick.style.left=cx+'px';stick.style.top=cy+'px';stick.classList.add('on');move(e)});
 zone.addEventListener('pointermove',e=>{if(e.pointerId===sid)move(e)});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(k,e=>{if(e.pointerId===sid)drop()});
 // 右半邊空白處拖曳：轉鏡頭
 let lid=null,lx=0,ly=0;
 look.addEventListener('pointerdown',e=>{stop(e);if(lid!==null)return;lid=e.pointerId;hold(look,e);lx=e.clientX;ly=e.clientY});
 look.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;
   view.yaw+=(e.clientX-lx)*T.look;view.pitch=clamp(view.pitch+(e.clientY-ly)*T.look*.5,.105,.83);
   lx=e.clientX;ly=e.clientY;TOUCH.looked=performance.now()});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(k,e=>{if(e.pointerId===lid)lid=null});
 // 攻擊按鈕
 const button=(cls,text,down,up)=>{
   const b=document.createElement('button');b.className='t-btn '+cls;b.textContent=text;b.setAttribute('aria-label',text);
   b.addEventListener('pointerdown',e=>{stop(e);hold(b,e);b.classList.add('on');down()});
   for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,()=>{b.classList.remove('on');up?.()});
   root.append(b);return b;
 };
 button('t-light','輕擊',()=>{TOUCH.light=true;action='light'},()=>{TOUCH.light=false});
 button('t-heavy','重擊',()=>{action='heavy'});
 TOUCH.roll=button('t-roll','閃避',()=>{action='roll'});
 TOUCH.ult=button('t-ult','絕技',()=>{action='ult'});
 TOUCH.ride=button('t-ride','下馬',()=>{action='mount'});
 button('t-pause','Ⅱ',()=>{pause()});
 document.body.append(root);TOUCH.root=root;TOUCH.drop=()=>{drop();lid=null;TOUCH.light=false};
 // 長按不要跳出選單、不要選取文字
 addEventListener('contextmenu',e=>e.preventDefault());
 $('how').innerHTML='<div><b>左邊</b>　按住拖曳＝移動</div><div><b>右邊</b>　輕擊（可長按連擊）、重擊、閃避／衝鋒、絕技、上下馬</div><p>鏡頭會自動對準對手：往上推衝過去，左右推繞著跑。<br>對手腳下出現紅圈＝要出招了，退開或按「閃避」。紅圈轉金的瞬間閃避，再按「重擊」可反擊。</p>';
}
// 抓住手指（滑出按鈕外也收得到放開）；有些瀏覽器或自動測試不支援時略過
function hold(el,e){try{el.setPointerCapture(e.pointerId)}catch{}}
// 畫面上的文字：把鍵盤滑鼠的說法換成按鈕名稱
function touchText(t){
 if(!TOUCH.on)return t;
 return t.replace(/　空白鍵.*/,'').replace('按右鍵','按重擊');
}
// 每個畫格（game.js 的 loop 呼叫）：顯示或隱藏按鈕、自動對準對手、太慢時降低解析度
function touchTick(dt,raw){
 if(!TOUCH.on)return;
 const show=mode==='play',T=TOUCH_TUNING;
 if(show!==TOUCH.shown){TOUCH.shown=show;TOUCH.root.hidden=!show;TOUCH.drop()}
 if(!show)return;
 const foe=s.boss,p=s.p;
 const auto=foe&&performance.now()-TOUCH.looked>T.aimDelay;
 // 自己轉鏡頭時不偏（往上推＝朝畫面前方）
 const near=foe?clamp((T.sideFar-distance(p,foe))/(T.sideFar-T.sideNear),0,1):0;
 TOUCH.off+=((auto?(innerWidth<innerHeight?T.sideTall:T.side)*near:0)-TOUCH.off)*Math.min(1,dt*T.aim);
 if(auto&&distance(p,foe)>1.2)view.yaw+=wrap(bearing(p,foe)+TOUCH.off-view.yaw)*Math.min(1,dt*T.aim);
 TOUCH.roll.textContent=p.mounted?'衝鋒':'閃避';
 TOUCH.roll.classList.toggle('wait',p.mounted?s.chargeCD>0:s.dodge>0);
 TOUCH.ult.classList.toggle('ready',s.rage>=100);
 TOUCH.ult.style.setProperty('--rage',Math.min(100,s.rage)+'%');
 TOUCH.ride.textContent=p.mounted?'下馬':'上馬';
 // 分頁切回來的第一格會很久，不列入計算
 if(raw<2){TOUCH.slow+=raw;if(++TOUCH.frames>=T.sample){
   if(TOUCH.slow/TOUCH.frames*1000>T.slowMs&&TOUCH.q>T.minQ){TOUCH.q=resize.q=Math.max(T.minQ,TOUCH.q*T.step);resize()}
   TOUCH.slow=TOUCH.frames=0;
 }}
}
// 手機的戰況顯示：上方左右兩條體力，中間時間；訊息在下面一行（座標是 CSS 像素）
function touchHUD(s,label,bar,w,h){
 const g=ctx,p=s.p,foe=s.boss,gold='#ffdc94',white='#fff4d5',jade='#72ead3',red='#ff7453';
 const m=12,half=Math.min(330,w/2-34),size=Math.min(18,Math.max(14,w/30));
 const veil=g.createLinearGradient(0,0,0,74);veil.addColorStop(0,'#060e13d9');veil.addColorStop(1,'#060e1300');g.fillStyle=veil;g.fillRect(0,0,w,74);
 label(p.name,m,24,size,white,'left');label(Math.ceil(p.hp),m+half,24,size-3,white,'right');
 bar(m,32,half,9,Math.max(0,p.hp/p.max),jade);bar(m,46,half*.7,5,Math.min(1,s.rage/100),gold);
 if(foe){
   const f=Math.max(0,foe.hp/foe.max);
   label(foe.name,w-m,24,size,white,'right');
   bar(w-m-half,32,half,9,1,'#3a2420');g.fillStyle=red;g.fillRect(w-m-half*f,32,half*f,9);
   // 對手在畫面外：左右箭頭
   const a=wrap(bearing(p,foe)-view.yaw),at=r&&r.project(foe.x,1.4,foe.z);
   if(!at||at[0]<0||at[0]>w)label(a>0?'❯':'❮',a>0?w-24:24,h*.42,32,gold);
 }
 label(clock(s.time),w/2,42,15,gold);
 if(s.notice>0)label(touchText(s.message),w/2,92,Math.min(24,w/17),gold);
 if(s.riposte>0){label('按重擊　回馬破陣',w/2,122,18,gold);bar(w/2-80,130,160,4,s.riposte/1.65,gold)}
 if(s.chain>1)label(s.chain+' 連擊',m,86,20,gold,'left');
}
