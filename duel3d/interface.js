'use strict';
const $=id=>document.getElementById(id);
const hud=$('hud'),ctx=hud.getContext('2d'),canvas=$('field');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function resize(){
 const touch=typeof DUEL!=='undefined'&&DUEL.touch,scale=min(1.75,devicePixelRatio);
 // 手機：解析度上限較低，太慢時再降（touch.js 的 TOUCH.q）
 const q=min(touch?min(1.4,scale)*(resize.q||1):scale,1920/innerWidth,1200/innerHeight);
 canvas.width=innerWidth*q;canvas.height=innerHeight*q;
 hud.width=innerWidth*scale;hud.height=innerHeight*scale;
 ctx.setTransform(scale,0,0,scale,0,0);
}
resize();addEventListener('resize',resize);
const fx=[];
// 立繪用到時才下載（一騎討只需要我方武將一張）
const portraits=new Proxy([],{get(list,i){
 if(typeof i!=='string'||!/^\d+$/.test(i))return list[i];
 if(!list[i]){const el=document.querySelectorAll('.art')[i];if(!el)return undefined;const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);list[i]=img}
 return list[i];
}});
function drawHUD(s,r,view,dt,overview){
 const g=ctx,w=innerWidth,h=innerHeight,p=s.p,unit=clamp(min(w/1366,h/768),.7,1.5);
 g.clearRect(0,0,w,h);
 const gold='#ffdc94',white='#fff4d5',jade='#72ead3',red='#ff7453';
 function label(str,x,y,size=16,color=white,align='center'){
   g.font='bold '+size+'px "Songti TC","Noto Serif TC",serif';g.textAlign=align;g.fillStyle=color;
   g.shadowColor='#000';g.shadowBlur=5;g.shadowOffsetY=2;g.fillText(str,x,y);g.shadowBlur=g.shadowOffsetY=0;
 }
 function bar(x,y,width,bh,ratio,color){
   g.fillStyle='#0e1013df';g.fillRect(x-2,y-2,width+4,bh+4);
   g.fillStyle=color;g.fillRect(x,y,width*ratio,bh);g.fillStyle='#ffffff52';g.fillRect(x,y,width*ratio,2);
 }
 function circle(x,y,d,c){
   g.beginPath();g.arc(x,y,d,0,TAU);g.fillStyle=c;g.fill();
 }
 const v=g.createRadialGradient(w/2,h*.44,h*.22,w/2,h*.47,h*.99);
 v.addColorStop(0,'#0a0f1300');v.addColorStop(1,s.red?'rgba(200,27,8,'+s.red*2+')':'#02060b92');
 g.fillStyle=v;g.fillRect(0,0,w,h);
 // World-space navigation, damage numbers and arcing trails.
 for(let c of s.objectives){
   if(c.taken||s.ambush&&c===s.ambush.drum&&s.points<2||s.stage===2||s.stage===5||s.stage===3&&c!==s.goal())continue;
   const d=distance(p,c),pos=r.project(c.x,5.9,c.z-2);
   if(pos&&pos[1]>26&&pos[1]<h*.7&&pos[0]>30&&pos[0]<w-30){
     if(pos[0]>w-254*unit&&pos[1]<245*unit||pos[0]<342*unit&&pos[1]<245*unit)continue;
     label('◆ '+c.name+' '+Math.round(d)+' 步',pos[0],pos[1],16*unit,gold);
     if(s.depot)bar(pos[0]-55*unit,pos[1]+9*unit,110*unit,6*unit,c.hp/c.max,c.burning?red:jade);
     else if(s.stage===1)bar(pos[0]-55*unit,pos[1]+9*unit,110*unit,5*unit,c.hp/c.max,red);
     else if(s.stage===3)bar(pos[0]-55*unit,pos[1]+9*unit,110*unit,5*unit,c.hold,gold);
     else if(s.stage===0&&!c.guard.hp){
       label(c.contested?'敵軍佔優':c.hold?'友軍奪營 '+Math.floor(100*c.hold)+'%':'進入旗圈',pos[0],pos[1]+19*unit,14*unit,c.contested?red:jade);
       if(c.hold)bar(pos[0]-44*unit,pos[1]+25*unit,88*unit,3*unit,c.hold,jade);
     }
   }
 }
 for(let u of s.units){
   if((u.raider||u.sapper)&&u.hp){
     const pt=r.project(u.x,3.55,u.z);
     if(pt&&pt[2]>0){
       const color=u.sapper&&distance(u,s.depot)<=5?red:gold;
       label('◆',pt[0],pt[1],17*unit,color);bar(pt[0]-14,pt[1]+5,28,3,u.hp/u.max,color);
     }
     continue;
   }
   if(u.ally||!u.hp||!u.rank&&(!u.wind&&u.hp===u.max||distance(u,p)>5||u.target!==p))continue;
   const pos=r.project(u.x,u.rank===2?3.52:u.rank?2.95:u.mounted?3.04:2.2,u.z);
   if(!pos||pos[2]<2||pos[2]>32)continue;
   const [x,y]=pos,bw=unit*(u.rank?93:32);
   if(x>w-254*unit&&y<245*unit)continue;
   if(u.rank)label(u.name,x,y-8,16*unit,gold);
   bar(x-bw/2,y,bw,u.rank?6:3,u.hp/u.max,u.wind?gold:red);
 }
 for(let j=fx.length-1;j>=0;j--){
   const a=fx[j],f=(a.age+=dt)/a.life;
   if(f>1){fx.splice(j,1);continue}
   g.save();g.globalAlpha=1-f;
   let point=r.project(a.x,a.y+.74*f,a.z);
   if(point)label(a.damage,point[0],point[1]-28*f,22*unit,gold);
   g.restore();
 }
 if(TOUCH.on){touchHUD(s,label,bar,w,h);return} // 手機：簡化的戰況顯示
 g.save();g.scale(unit,unit);
 let W=w/unit,H=h/unit;
 function strip(y,height){
   let gr=g.createLinearGradient(0,0,424,0);gr.addColorStop(0,'#060e13d9');gr.addColorStop(1,'#060e1300');
   g.fillStyle=gr;g.fillRect(0,y,424,height);
 }
 const progress=s.deadline&&!s.boss&&(s.stage===3||s.cart&&s.points);
 strip(24,s.duel?92:progress?218:s.deadline||s.stage===2||s.depot||s.flood?174:152);
 // 一騎討沒有兵力與軍令
 if(!s.duel){
   label('我軍 '+s.blue+'　／　敵軍 '+s.redCount,32,116,16,jade,'left');
   label('軍令　'+s.command,32,146,17,gold,'left');
 }
 if(s.charge>0||s.chargeCD>2.25&&s.ramHits>0)
   label('鐵騎衝鋒　'+s.ramHits+' 人',W/2,H*.74,24,gold);

 label('◆  '+placeName(s.stage)+'    '+clock(s.time),32,54,20,gold,'left');
 label(s.order+(!s.boss&&s.stage!==4?'  '+s.points+' / '+[2,3,3,3,2,2,3,2,3][s.stage]:''),32,85,17,white,'left');
 if(s.deadline&&!s.boss){
   let left=Math.ceil(max(0,s.deadline-s.time));
   const hint=s.flood?'　'+(s.flood.gates.some(c=>!c.taken&&distance(c,p)<=6)?'右鍵或 K 開閘！':s.goal().name):s.ambush?'　'+(s.points===2&&distance(p,s.ambush.drum)<=6?'右鍵或 K 擊鼓！':s.goal().name):s.cart&&s.points?(s.cart.waiting?'　車已停，請回藍圈':s.cart.following?'　隨車中':'　按住 G 隨車'):s.stage===3?'　'+s.goal().name:'';
   label('剩餘 '+left+' 秒'+hint,32,177,17,left<10||s.cart?.waiting?red:gold,'left');
   if(progress){
     const c=s.goal(),cart=s.cart;
     const fraction=cart?cart.travelled/cart.length:c.hold;
     const active=cart?!cart.waiting:distance(p,c)<5;
     const caption=cart?'護送進度':active?'點火中':fraction?'回到金圈繼續點火':'進入金圈點火';
     const color=active?jade:fraction?red:white;
     label(caption,32,207,16,color,'left');
     label(Math.floor(100*fraction)+'%',258,207,16,color,'right');
     bar(32,219,226,6,fraction,color);
   }
 }
 if(s.flood&&s.points===2)label('洪水沖毀 '+s.flood.broken+' / 7 營',32,177,17,jade,'left');
 if(s.depot&&!s.boss){
   const d=s.depot,count=d.attackers.filter(u=>u.hp).length;
   const hint=d.burning?'起火！ '+d.burning+' 人縱火':count?'火兵剩 '+count+' 人':'下波 '+Math.ceil(max(0,d.next-s.time))+' 秒';
   const tint=d.burning||d.hp<30?red:jade;
   label('糧倉 '+Math.ceil(d.hp)+'%　'+hint,32,174,17,tint,'left');
   bar(32,186,210,6,d.hp/d.max,tint);
 }
 if(s.stage===2&&!s.boss){
   const wait=s.waves===s.points?'　下波 '+Math.ceil(max(0,s.nextWave-s.time))+' 秒':'';
   label('南線耐久 '+s.integrity+'　攔截 '+s.stopped+wait,32,177,17,s.integrity<3?red:gold,'left');
 }
 if(s.boss){
   label('主將　'+s.boss.name,W/2,44,20,gold);
   bar(W/2-150,57,300,8,s.boss.hp/s.boss.max,red);
 }
 if(s.notice>0)label(s.message,W/2,128,28,gold);
 if(s.riposte>0){
   bar(W/2-108,H-103,216,4,s.riposte/1.65,gold);label('右鍵  回馬破陣',W/2,H-114,21,gold);
 }
 if(s.shield>0)label('同心護身　'+Math.ceil(s.shield)+' 秒',32,H-139,18,jade,'left');
 if(s.haste>0)label('攻速提升　'+Math.ceil(s.haste)+' 秒',32,H-139,18,jade,'left');
 if(s.chain>1){label(s.chain,68,H*.43,48,gold);label('連 擊',67,H*.43+26,17)}
 // The compact map rotates with the camera. Hold Tab for a north-up overview.
 function drawMap(cx,cy,large){
   const size=large?min(W*.86,H*.88,760):200,scale=size/192,yaw=large?0:view.yaw;
   const map=s.map,outline=map.sides[0].concat([...map.sides[1]].reverse());
   g.save();g.translate(cx,cy);
   if(large){
     g.fillStyle='#050f17b0';g.fillRect(-cx,-cy,W,H);
     g.fillStyle='#0c1c23f5';g.fillRect(-size*.55,-size*.5,size*1.1,size);
     g.strokeStyle='#b59758';g.strokeRect(-size*.55,-size*.5,size*1.1,size);
     label(placeName(s.stage)+'　・　戰況圖',0,-size*.438,22,gold);
     label('北 ↑',size*.46,-size*.44,16,white);
     label('T 我軍本陣　　Y 敵軍本陣　　R 任務目標',0,size*.463,16,white);
   }else{
     circle(0,0,96,'#07171ef0');g.strokeStyle='#d8b67c';g.lineWidth=1.5;g.stroke();
   }
   g.rotate(-yaw);g.scale(scale,scale);g.translate(0,-10);
   const at=(u,fn)=>{g.save();g.translate(u.x,u.z);g.scale(1/scale,1/scale);g.rotate(yaw);fn();g.restore()};
   g.beginPath();for(const c of outline)g.lineTo(c.x,c.z);g.closePath();
   g.fillStyle=['#35493b','#3f4640','#404e45','#44383b','#3f5141','#53616b','#504934','#374f5b','#6a5336'][s.stage];g.fill();
   g.strokeStyle='#d0ba88';g.lineWidth=1.25/scale;g.stroke();
   g.save();g.clip();
   for(const a of [-1,0,1]){
     g.beginPath();g.moveTo(0,-43);g.quadraticCurveTo(a*72,10,0,63);
     g.lineWidth=a?2:4;g.strokeStyle='#dbc78b48';g.stroke();
   }
   if(s.terrain===2){
     g.fillStyle='#498bab';g.fillRect(-80,5,160,10);g.fillStyle='#b8894e';for(const [x,w] of map.bridges)g.fillRect(x-w,4,2*w,12);
     if(s.flood){
       g.fillStyle='#52d9ebaa';g.fillRect(-31,s.flood.front,62,15-s.flood.front);
       for(const c of s.flood.camps)if(!c.taken)circle(c.x,c.z,1.8,red);
     }
     if(s.stage===2&&!s.boss){g.fillStyle=red;g.fillRect(-80,32,160,1.5)}
   }
   for(let u of s.units)if(u.hp)circle(u.x,u.z,(u.rank||u.sapper?3:u.mounted?1.5:1)*(large?.75:1),u.sapper||u.rank||u.raider?gold:u.ally?jade:red);
   g.restore();
   const goal=s.goal();
   for(const c of s.objectives){
     const color=c.taken||s.cart===c?jade:(s.stage===3&&goal!==c||s.ambush&&c===s.ambush.drum&&s.points<2)?'#b1aa94':gold;
     g.strokeStyle=color;g.lineWidth=2/scale;g.beginPath();g.arc(c.x,c.z,6.5,0,TAU);g.stroke();
     if(c.hold&&!c.taken){
       g.strokeStyle=jade;g.lineWidth=3/scale;g.beginPath();g.arc(c.x,c.z,6.5,-Math.PI/2,TAU*c.hold-Math.PI/2);g.stroke();
     }
     if(large&&distance(p,c)>4)at(c,()=>label(c.name,0,-8*scale,16,color));
   }
   if(goal)at(goal,()=>{g.strokeStyle=gold;g.lineWidth=2;g.rotate(Math.PI/4);g.strokeRect(-6,-6,12,12)});
   for(const c of map.bases){
     const color=c.ally?jade:red;
     circle(c.x,c.z,9,c.ally?'#1a736eaa':'#9c3933aa');
     at(c,()=>{
       g.fillStyle=c.ally?'#0c454b':'#752128';g.strokeStyle=color;g.lineWidth=1.7;
       if(distance(p,c)<10)g.translate(0,(c.ally?1:-1)*(large?40:18));
       const half=large?62:10;
       g.fillRect(-half,-11,half*2,22);g.strokeRect(-half,-11,half*2,22);
       label(large?c.name+' '+Math.round(distance(p,c))+'步':c.ally?'我':'敵',0,5,large?16:14,color);
     });
   }
   at(p,()=>{
     if(large)label('你',0,27,15);
     g.rotate(view.yaw-yaw);g.fillStyle='#fffbe0';g.strokeStyle='#142029';g.lineWidth=2;
     g.beginPath();g.moveTo(0,-10);g.lineTo(7,7);g.lineTo(0,4);g.lineTo(-7,7);g.closePath();g.fill();g.stroke();
   });
   g.restore();
 }
 drawMap(W-120,117,false);
 label('Tab  戰況圖',W-120,261,15,white);
 for(const base of s.duel?[]:s.map.bases){ // 一騎討不標示本陣
   const d=distance(p,base),color=base.ally?jade:red;
   if(d<15){
     const status=base.ally&&s.atBase===base?(s.resting?'　休整中':'　敵軍接近'):'';
     label(base.name+status,W/2,s.boss?98:56,20,color);
     continue;
   }
   const pt=r.project(0,11,base.z);
   if(!pt||pt[2]<0||pt[0]<110*unit||pt[0]>w-110*unit)continue;
   const x=pt[0]/unit,y=clamp(pt[1]/unit-10,95,H*.45);
   if(x<330&&y<245||x>W-235&&y<265||abs(x-W/2)<216&&s.notice>0&&y<157)continue;
   g.fillStyle='#06131de8';g.fillRect(x-86,y-19,172,29);
   g.fillStyle=color;g.fillRect(x-86,y-19,3,29);
   label((base.ally?'T  ':'Y  ')+base.name+'  '+Math.round(d)+' 步',x,y+1,16,color);
 }
 let goal=s.goal();
 if(goal){
   let angle=wrap(bearing(p,goal)-view.yaw);
   label('R  '+goal.name+'  '+Math.round(distance(goal,p))+' 步',W-120,239,16,gold);
   if(abs(angle)>.76)label(angle>0?'❯':'❮',angle>0?W-33:33,H*.55,34,gold);
 }
 strip(H-124,102);
 const art=s.borrow?null:portraits[s.hero];
 if(s.borrow){ // 沒有自己立繪的武將：圓框裡寫姓
   circle(66,H-72,47,'#1a1713');g.lineWidth=1;g.strokeStyle=gold;g.stroke();
   label(surname(p.name),66,H-54,50,gold);
 }else if(art.naturalWidth){
   g.save();g.translate(66,H-72);
   circle(0,0,47,'#1a1713');g.lineWidth=1;g.strokeStyle=gold;g.stroke();
   circle(0,0,43,'#12141b');g.clip();
   const crop=art.height*.51,mid=[.735,.762,.782,.729,.708,.761,.764,.779,.744,.772,.785,.76,.76,.76][s.hero];
   g.drawImage(art,art.width*mid-crop*.5,art.height*.077,crop,crop,-43,-43,86,86);
   g.restore();
 }
 g.save();g.translate(94,0);
 label(p.name+(p.mounted?'　騎戰':'　步戰'),32,H-92,21,white,'left');
 label(Math.ceil(p.hp)+' / '+p.max,338,H-92,15,white,'right');
 bar(32,H-78,305,10,p.hp/p.max,jade);
 bar(32,H-58,305,8,s.rage/100,gold);
 label(s.rage>=100?'Q　'+s.config.skill:'戰意　'+Math.floor(s.rage)+'%',32,H-28,15,gold,'left');
 if(p.mounted){
   label(s.chargeCD?'衝鋒　'+s.chargeCD.toFixed(1)+' 秒':'空白鍵　衝鋒',338,H-28,15,s.chargeCD?'#d2bca0':gold,'right');
   bar(230,H-21,107,3,1-s.chargeCD/(s.hero===3?2.25:3.4),gold);
 }else label(s.dodge?'閃避恢復中':'空白鍵　閃避',338,H-28,15,s.dodge?'#baae9c':white,'right');
 g.restore();
 if(!s.duel){label(s.kills,W-96,H-69,50,gold);label('擊　破',W-96,H-37,18)} // 一騎討不計擊破
 if(W>1320){
   const veil=g.createLinearGradient(0,H-90,0,H);
   veil.addColorStop(0,'#0b151e00');veil.addColorStop(1,'#08131cbb');
   g.fillStyle=veil;g.fillRect(W/2-249,H-90,498,90);
   if(!s.duel)label('1 西翼　2 東翼　3 跟隨　0 自動',W/2,H-57,15,gold);
   else if(s.script)label('觀戰中　按 Esc 或空白鍵跳過',W/2,H-57,15,gold);
   else label('空白鍵 '+(p.mounted?'衝鋒':'閃避')+'　紅圈轉金時閃避，再按右鍵反擊',W/2,H-57,15,gold);
   if(!s.script)label('E 上下馬　左鍵 連擊　右鍵 重擊　Q 絕技　R 轉向　C 特寫　P 暫停',W/2,H-30,15);
 }else label(s.script?'觀戰中　按 Esc 或空白鍵跳過':s.duel?'E 上下馬　左鍵 連擊　右鍵 重擊　Q 絕技　P 暫停':'E 上下馬　1–3 軍令　P 暫停',W*.58,H-31,14);
 if(overview)drawMap(W/2,H/2,true);
 g.restore();
}
