'use strict';
const $=id=>document.getElementById(id);
const hud=$('hud'),ctx=hud.getContext('2d'),canvas=$('field');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function resize(){
 const scale=min(1.75,devicePixelRatio),q=min(scale,1920/innerWidth,1200/innerHeight);
 canvas.width=innerWidth*q;canvas.height=innerHeight*q;
 hud.width=innerWidth*scale;hud.height=innerHeight*scale;
 ctx.setTransform(scale,0,0,scale,0,0);
}
resize();addEventListener('resize',resize);
const fx=[];
function drawHUD(s,r,view,dt){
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
 for(let c of s.zones){
   if(c.taken)continue;
   const d=distance(p,c),pos=r.project(c.x,5.9,c.z-2);
   if(pos&&pos[1]>26&&pos[1]<h*.7&&pos[0]>30&&pos[0]<w-30){
     if(pos[0]>w-254*unit&&pos[1]<245*unit)continue;
     label('◆ '+c.name+' '+Math.round(d)+' 步',pos[0],pos[1],16*unit,gold);
     if(!c.guard.hp){
       label(c.contested?'敵軍佔優':c.hold?'友軍奪營 '+Math.floor(100*c.hold)+'%':'進入旗圈',pos[0],pos[1]+19*unit,14*unit,c.contested?red:jade);
       if(c.hold)bar(pos[0]-44*unit,pos[1]+25*unit,88*unit,3*unit,c.hold,jade);
     }
   }
 }
 for(let u of s.units){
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
 g.save();g.scale(unit,unit);
 let W=w/unit,H=h/unit;
 function strip(y,height){
   let gr=g.createLinearGradient(0,0,424,0);gr.addColorStop(0,'#060e13d9');gr.addColorStop(1,'#060e1300');
   g.fillStyle=gr;g.fillRect(0,y,424,height);
 }
 strip(24,152);
 label('我軍 '+s.blue+'　／　敵軍 '+s.redCount,32,116,16,jade,'left');
 label('軍令　'+s.command,32,146,17,gold,'left');
 if(s.charge>0||s.chargeCD>2.25&&s.ramHits>0)
   label('鐵騎衝鋒　'+s.ramHits+' 人',W/2,H*.74,24,gold);

 label('◆  '+stages[s.stage][0]+'    '+clock(s.time),32,54,20,gold,'left');
 label(s.order+(s.points<2?'  '+s.points+' / 2':''),32,85,17,white,'left');
 if(s.boss){
   label('主將　'+s.boss.name,W/2,44,20,gold);
   bar(W/2-150,57,300,8,s.boss.hp/s.boss.max,red);
 }
 if(s.notice>0)label(s.message,W/2,128,28,gold);
 if(s.riposte>0){
   bar(W/2-108,H-103,216,4,s.riposte/1.65,gold);label('右鍵  回馬破陣',W/2,H-114,21,gold);
 }
 if(s.chain>1){label(s.chain,68,H*.43,48,gold);label('連 擊',67,H*.43+26,17)}
 // Rotating map. Gold diamonds indicate the current objectives.
 g.save();g.translate(W-110,112);
 circle(0,0,84,'#10181bca');g.strokeStyle='#d8b67c';g.lineWidth=1.4;g.stroke();
 g.beginPath();g.arc(0,0,79,0,TAU);g.clip();
 g.rotate(-view.yaw);
 g.strokeStyle='#c1ac8677';g.strokeRect(-58,-49,116,98);
 for(let u of s.units)if(u.hp)circle(u.x*1.34,(u.z-10)*1.34,u.rank?3.4:u.mounted?1.8:1.12,u.rank?gold:u.ally?jade:red);
 for(let c of s.zones){
   let x=c.x*1.34,y=(c.z-10)*1.34;
   g.strokeStyle=c.taken?jade:gold;g.lineWidth=2;g.beginPath();g.arc(x,y,10,0,TAU);g.stroke();
   if(c.hold&&!c.taken){
     g.strokeStyle=jade;g.lineWidth=3;g.beginPath();g.arc(x,y,10,-Math.PI/2,TAU*c.hold-Math.PI/2);g.stroke();
   }
 }
 g.translate(p.x*1.34,(p.z-10)*1.34);g.rotate(view.yaw);
 g.fillStyle=jade;g.beginPath();g.moveTo(0,-9);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.fill();g.restore();
 let goal=s.boss||s.zones.filter(c=>!c.taken).sort((a,b)=>distance(a,p)-distance(b,p))[0];
 if(goal){
   let angle=wrap(bearing(p,goal)-view.yaw);
   label('R  '+goal.name+'  '+Math.round(distance(goal,p))+' 步',W-110,224,16,gold);
   if(abs(angle)>.76)label(angle>0?'❯':'❮',angle>0?W-33:33,H*.55,34,gold);
 }
 strip(H-124,102);label(p.name+(p.mounted?'　騎戰':'　步戰'),32,H-92,21,white,'left');
 label(Math.ceil(p.hp)+' / '+p.max,338,H-92,15,white,'right');
 bar(32,H-78,305,10,p.hp/p.max,jade);
 bar(32,H-58,305,8,s.rage/100,gold);
 label(s.rage>=100?'Q　'+s.config.skill:'戰意　'+Math.floor(s.rage)+'%',32,H-28,15,gold,'left');
 if(p.mounted){
   label(s.chargeCD?'衝鋒　'+s.chargeCD.toFixed(1)+' 秒':'空白鍵　衝鋒',338,H-28,15,s.chargeCD?'#d2bca0':gold,'right');
   bar(230,H-21,107,3,1-s.chargeCD/3.4,gold);
 }else label(s.dodge?'閃避恢復中':'空白鍵　閃避',338,H-28,15,s.dodge?'#baae9c':white,'right');
 label(s.kills,W-96,H-69,50,gold);label('擊　破',W-96,H-37,18);
 if(W>1080){
   label('1 西營　2 東營　3 跟隨　0 分兵',W/2,H-57,15,gold);
   label('E 上下馬　左鍵 連擊　右鍵 重擊　Q 絕技　R 轉向　P 暫停',W/2,H-30,15);
 }else label('E 上下馬　1–3 軍令　P 暫停',W*.58,H-31,14);
 g.restore();
}
