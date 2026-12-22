'use strict';
// The grid is rebuilt after movement. Targets are refreshed in staggered batches,
// while motion, attack clocks, impacts and collision use every simulation step.
function armies(s,rand,spawn,event,travel,confine,factor){
 const {abs,sin,cos,max,min,sqrt,atan2}=Math,TAU=Math.PI*2;
 const p=s.p,SIDE=54,CELL=4,bins=Array.from({length:SIDE*SIDE},()=>[]);
 const cell=u=>((u.x+108)/CELL|0)+SIDE*((u.z+98)/CELL|0);
 const offsets=[-SIDE-1,-SIDE,1-SIDE,-1,0,1,SIDE-1,SIDE,SIDE+1];
 const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
 const orders=s.stage>=3?[['支援烽臺','護送傷兵','分兵攻山','埋伏兩翼','搶攻水閘','守衛糧道'][s.stage-3],'西翼集結','東翼集結','跟隨主將']:s.stage===2?['守衛長坂橋','西岸集結','東岸集結','跟隨主將']:['分兵進攻','西營集結','東營集結','跟隨主將'];
 s.command=orders[0];
 function enlist(x,z,ally,kind,lane){
   const u=spawn(x,z);
   u.ally=ally;u.kind=kind;u.lane=lane;u.yaw=ally?0:Math.PI;
   u.mounted=kind==='horse';u.ride=Number(u.mounted);
   const power=ally?1.34/factor:1;
   u.hp=u.max=Math.round(u.hp*power*({shield:1.34,archer:.72,horse:1.47,foot:1})[kind]);
   u.think=rand()*.16;u.slotX=rand()*8-4;u.slotZ=rand()*6-3;
   u.standard=kind==='foot'&&u.id%12===0;
   return u;
 }
 function deploy(){
   const friends=Math.round(s.scale*.36),foes=s.scale-friends-2;
   // Leave the center aisle free for the player's initial charge.
   for(let i=0;i<foes;i++){
     const lane=i%3,j=Math.floor(i/3);
     const col=j%16,row=Math.floor(j/16),x=(col-7.5)*1.29;
     const base=lane===2?{x:0,z:14}:s.zones[lane];
     const flank=col<2||col>13;
     const kind=flank&&row%3===0?'horse':row%4===2?'archer':(col+row)%4===1?'shield':'foot';
     enlist(base.x+x+rand()*.3,base.z+(lane===2?0:6)-row*1.46+rand()*.36,false,kind,lane);
   }
   for(let i=0;i<friends;i++){
     const lane=i%2,j=Math.floor(i/2),col=j%19,row=Math.floor(j/19);
     const kind=col%9===0&&row%2===0?'horse':row%3===2?'archer':(col+row)%4===1?'shield':'foot';
     enlist((lane?1:-1)*(4.1+col*1.74)+rand()*.32,23.5+row*1.89+rand()*.54,true,kind,lane);
   }
   // Keep a formation inside each headquarters, drawn from the deployment budget.
   for(const camp of s.map.bases){
     const detail=s.units.filter(u=>u.ally===camp.ally&&!u.rank&&!u.mounted&&u.kind!=='archer').slice(-8);
     detail.forEach((u,i)=>{
       const slotX=(i%2?1:-1)*(i<4?5:9),slotZ=(camp.ally?-1:1)*(i%4<2?6:-3);
       Object.assign(u,{post:camp,x:slotX,z:camp.z+slotZ,slotX,slotZ,standard:i<2});
     });
   }
   reindex();
 }
 function reinforcements(c){
   // A captured banner supplies a garrison. Counterattacks draw them back to defend.
   const lane=s.zones.indexOf(c);
   for(let i=0;i<8;i++){
     const a=i*TAU/8;
     const u=enlist(c.x+3*sin(a),c.z+3*cos(a),true,i%3?'shield':'archer',lane);
     u.garrison=c;
   }
   for(let i=0;i<13;i++){
     const u=enlist(c.x+(i%7-3)*1.5,-24+Math.floor(i/7)*1.55,false,i%4?'foot':'horse',lane);
     u.raid=c;
   }
 }
 function command(order){
   if(!Number.isInteger(order)||order<0||order>=orders.length)return;
   s.orderId=order;s.command=order===0&&(s.ambush?.fired||s.boss&&(s.depot||s.flood))?'合擊主將':orders[order];s.notice=1.4;s.message='軍令　'+s.command;
   for(const u of s.units)if(u.ally&&!u.garrison){u.think=0;if(!u.wind)u.target=null}
   event('order',p);
 }
 function reindex(){
   for(const bin of bins)bin.length=0;
   let blue=0,red=0;
   for(const u of s.units)if(u.hp){
     bins[cell(u)].push(u);
     if(u.ally)blue++;else red++;
   }
   s.blue=blue;s.redCount=red;
 }
 function separate(){
   reindex();
   for(const a of s.units){
     if(!a.hp)continue;
     const id=cell(a);
     for(let k=-1;k<9;k++){
       const group=k<0?[p]:bins[id+offsets[k]];
       for(const b of group){
         if(k>=0&&b.id>=a.id||k<0&&(s.roll>0||s.charge>0))continue;
         let x=a.x-b.x,z=a.z-b.z;
         const gap=(a.mounted?.71:.41)+(b.mounted?.71:b===p?.63:.41);
         if(abs(x)>=gap||abs(z)>=gap)continue;
         let d=x*x+z*z;
         if(d>=gap*gap)continue;
         if(d<1e-6){x=.01;z=0;d=.0001}
         const push=(gap/sqrt(d)-1)*(k<0?1:.48);
         a.x+=x*push;a.z+=z*push;
         if(k>=0){b.x-=x*push;b.z-=z*push}
       }
     }
   }
   for(const u of s.units)confine(u);
 }
 function goal(u){
   if(u.post)return u.post;
   if(u.garrison)return u.garrison;
   if(u.ally){
     if(s.orderId===3)return p;
     if(s.orderId)return s.zones[s.orderId-1];
     if(s.depot)return s.boss||s.depot;
     if(s.flood)return s.boss||s.goal();
     if(s.stage===6)return s.boss||s.objectives[u.lane];
     if(s.stage===3)return s.goal();
     if(s.stage===4)return s.cart;
     if(s.stage===5)return s.boss||(s.zones[u.lane].guard.hp?s.zones[u.lane].guard:s.goal());
     if(s.stage===2)return s.boss||s.bridge;
     if(s.stage===1)return s.boss||(!s.objectives[u.lane].taken?s.objectives[u.lane]:s.objectives.find(c=>!c.taken));
     return s.boss||(!s.zones[u.lane].taken?s.zones[u.lane]:s.zones[1-u.lane]);
   }
   if(u.raid)return u.raid;
   if(u.rank===2||u.lane===2)return p;
   return s.zones[u.lane];
 }
 function acquire(u){
   if(u.post&&dist2(u,u.post)>225)return null;
   if(u.pursuit)return p;
   const dest=goal(u),ranged=u.kind==='archer';
   const rally=u.ally&&s.orderId&&!u.post&&dist2(u,dest)>121&&!u.garrison;
   let radius=ranged?19:u.mounted?13:9;
   if(rally)radius=3.5;
   if(u.garrison&&dist2(u,dest)>64)radius=2.3;
   if(u.raid&&dist2(u,dest)>49)radius=3.4;
   const dp=dist2(p,u),chase=u.rank===2||u.rank&&dp<196||dp<=(ranged?324:81);
   if(!u.ally&&chase&&(u.rank||!ranged&&dp<35))return p;
   let target=!u.ally&&chase?p:null,best=target?dp:radius*radius;
   const n=Math.ceil(radius/CELL),id=cell(u);
   for(let z=-n;z<=n;z++)for(let x=-n;x<=n;x++){
     const near=bins[id+x+z*SIDE];
     if(!near)continue;
     for(const v of near)if(u.ally!==v.ally&&v.hp>0){
       const d=dist2(u,v)*(v.sapper?.19:v.raider?.42:1);
       if(d<best){target=v;best=d}
     }
   }
   return target;
 }
 function damage(v,amount,a){
   if(!v.hp)return;
   if(v===p){
     // 觀戰：傷害照三國算好的劇本
     if(s.script){const d=s.script.take(p);if(d==null)return;amount=d}
     else if(s.safe>0)return;
     p.hp=max(0,p.hp-(s.shield?Math.ceil(amount*.4):amount));s.red=.38;s.safe=.49;s.quake=.115;p.flinch=.24;
     p.lean=sin(a-p.yaw);p.vx=sin(a)*5;p.vz=-cos(a)*5;
     s.rage=min(100,s.rage+7);event('ouch',p);
     if(!p.hp)s.lost=true;
     return;
   }
   const protection=v.rank===2?.08:v.rank===1?.35:v.kind==='shield'?.66:1;
   v.hp=max(0,v.hp-max(1,Math.round(amount*protection)));
   v.flash=.058;v.flinch=.15;
   if(!v.hp){
     v.dying=.001;v.wind=0;v.swing=0;
     if(v.ally)s.losses++;else s.allyKills++;
     if(v===s.boss)s.win=true;
   }
 }
 function missile(u,target){
   s.shots.push({x:u.x,z:u.z,tx:target.x,tz:target.z,t:0,life:.7+rand()*.32,
     ally:u.ally,target,angle:u.yaw});
 }
 function flights(dt){
   for(let j=s.shots.length-1;j>=0;j--){
     if(s.win||s.lost)break;
     const a=s.shots[j];a.t+=dt;
     if(a.t<a.life)continue;
     const v=a.target;
     if((a.tx-v.x)**2+(a.tz-v.z)**2<2.15)damage(v,v===p?Math.round(7*factor):19,a.angle);
     s.shots.splice(j,1);
   }
 }
 function think(u,dt){
   if(u.duelist)return duelThink(s,u,dt,travel,damage); // 一騎討：對手用單挑 AI（duel.js）
   if(u.remote)return duelRemote(s,u,dt,damage); // 線上對戰：對手由另一位玩家操作（duel.js）
   if(u.sapper){
     const a=atan2(s.depot.x-u.x,u.z-s.depot.z);
     u.yaw=a;
     if(dist2(u,s.depot)>16){
       travel(u,a,5.1,dt);u.step+=dt*11;u.pace=1;
     }
     return;
   }
   if(u.raider){
     const a=atan2(u.exit.x-u.x,u.z-u.exit.z);
     u.yaw=a;travel(u,a,4.85,dt);u.step+=dt*9;u.pace=1;return;
   }
   u.think-=dt;
   if(u.think<=0&&!u.wind){
     u.target=acquire(u);u.think=.18+.15*rand();
   }
   const v=u.target?.hp?u.target:null,aim=v||goal(u);
   const arch=u.kind==='archer',horse=u.mounted;
   let dx=aim.x-u.x,dz=aim.z-u.z;
   if(!v&&!u.rank){dx+=u.slotX;dz+=u.slotZ}
   const d=sqrt(dx*dx+dz*dz),a=atan2(dx,-dz);
   if(u.wind>0){
     u.wind=max(0,u.wind-dt);
     if(!u.wind){
       u.swing=.35;u.cool=arch?2.83:(u.rank===2?1.07:1.33+rand())/(u.ally?1.13:factor);
       if(v&&arch)missile(u,v);
       else if(v&&d<u.radius+.15&&(u.rank||cos(a-u.yaw)>-.03)){
         const amount=v===p?Math.round((horse?14:[8,19,34][u.rank])*factor)
             :u.rank?48:horse?34:u.ally?25:20;
         damage(v,amount,a);
       }
     }
     return;
   }
   if(u.swing)return;
   if(!v&&d<1.45)return;
   u.yaw=a;
   const reach=arch?18:horse?2.9:[1.94,3.1,4.5][u.rank];
   if(v&&!u.cool&&d<reach){
     u.radius=arch?0:horse?3.6:[2.5,4,5.25][u.rank];
     u.full=u.wind=arch?.55:horse?.5:[.65,.8,.94][u.rank];return;
   }
   if(v&&d<reach*.8)return;
   const speed=(horse?6.9:([2.9,3.15,4.65][u.rank]+u.id%5*.15))*min(1.22,factor);
   travel(u,a+sin(u.id*31)*.12,speed,dt);
   u.step+=speed*dt*(horse?1.7:3.45);u.pace=min(1,speed/3);
 }
 return {deploy,reinforcements,command,think,separate,flights};
}
if(typeof module!=='undefined')module.exports={armies};
