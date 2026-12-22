'use strict';
// All mission clocks advance in simulation seconds, including during hit-stop.
function mission(s,spawn,squad,announce,event){
 const p=s.p;
 s.objectives=s.zones;
 s.goal=()=>{
   if(s.boss)return s.boss;
   const targets=s.stage===2?s.units.filter(u=>u.raider&&u.hp):s.objectives.filter(c=>!c.taken);
   if(!targets.length)return s.bridge;
   const score=c=>Math.hypot(c.x-p.x,c.z-p.z)-(s.stage===2?c.z*.78:0);
   return targets.reduce((a,b)=>score(a)<=score(b)?a:b);
 };
 function boss(){
   s.boss=spawn(0,-23,2,s.chief);s.boss.yaw=Math.PI;
   squad(0,-18,8,3);s.order='擊敗主將・'+s.boss.name;
   announce(s.boss.name+' 出陣　迎擊主將');
 }
 function reward(){
   p.hp=Math.min(p.max,p.hp+65);s.rage=Math.min(100,s.rage+22);
 }
 if(s.stage===0)return {boss,reward};
 if(s.stage===1){
   s.order='擊破三處糧車';
   s.objectives=[...s.zones.map(({x,z})=>({x,z})),{x:0,z:-18}];
   for(const [i,c] of s.objectives.entries()){
     c.name=['西岸糧車','東岸糧車','碼頭糧車'][i];
     c.hp=c.max=s.hard?340:240;
   }
   function strike(range,damage,charge=false){
     for(const c of s.objectives){
       if(c.taken||Math.hypot(c.x-p.x,c.z-p.z)>range+1)continue;
       if(charge&&c.stamp===s.stampede)continue;
       if(charge)c.stamp=s.stampede;
       c.hp=Math.max(0,c.hp-damage);
       event('hit',c,{damage,heavy:true,angle:p.yaw,y:1.3,rank:1});
       if(c.hp)continue;
       c.taken=true;s.points++;reward();
       announce(c.name+' 已毀　體力回復');
       if(s.points===3)boss();
       else squad(c.x*.5,-23,5,2);
     }
   }
   return {strike};
 }
 // Chapters four to six use the same mission clock as the first three.
 function timedOut(reason){
   if(s.deadline==null||s.time<s.deadline)return false;
   s.lost=true;s.reason=reason;return true;
 }
 if(s.stage===3){
   s.objectives=[{x:-24,z:14,name:'西烽臺'},{x:1,z:-19,name:'北烽臺'},{x:26,z:8,name:'東烽臺'}];
   s.goal=()=>s.boss||s.objectives[s.points];
   s.order='依序守住金圈兩秒';s.deadline=s.hard?40:65;
   for(const c of s.objectives)c.hold=0;
   function defend(dt){
     if(s.boss||timedOut('東風已歇'))return;
     const c=s.goal();
     const inside=Math.hypot(c.x-p.x,c.z-p.z)<5;
     c.hold=Math.max(0,Math.min(1,c.hold+dt*(inside?.5:-.25)));
     if(c.hold<1)return;
     c.taken=true;s.points++;reward();
     if(s.points===3){s.deadline=null;boss();return}
     announce(c.name+' 已燃　馳援'+s.goal().name);
     squad(s.goal().x,s.goal().z-2,5,2);
   }
   return {defend};
 }
 if(s.stage===4){
   // The party waits when its escort is out of range. No damage timer during pause.
   const cart={x:19,z:-17,name:'傷兵車',yaw:0,travelled:0};
   const exit={x:-18,z:35,name:'南渡口'};
   s.cart=cart;s.exit=exit;s.objectives=[cart,exit];s.deadline=s.hard?57:85;
   s.order='先接應東北方傷兵車';
   s.goal=()=>s.points&&Math.hypot(cart.x-p.x,cart.z-p.z)<8?exit:cart;
   const route=[{x:2,z:3},{x:-10,z:19},exit];
   let leg=0;
   function defend(dt){
     if(timedOut('渡口已封'))return;
     const d=Math.hypot(cart.x-p.x,cart.z-p.z);
     if(!s.points){
       if(d>6)return;
       s.points=1;reward();announce('已接應傷兵　留在藍圈內');s.order='護送傷兵車抵達南渡口';
     }
     cart.waiting=d>9;
     if(cart.waiting)return;
     const dest=route[leg],x=dest.x-cart.x,z=dest.z-cart.z,len=Math.hypot(x,z);
     const pace=Math.min(len,dt*3.5);
     if(len>.01){cart.x+=x*pace/len;cart.z+=z*pace/len;cart.travelled+=pace;cart.yaw=Math.atan2(x,-z)}
     if(len>.1)return;
     if(++leg===route.length){s.points=2;s.win=true;return}
     const next=route[leg];
     for(let i=0;i<12;i++){
       const u=spawn(next.x-6+i,next.z-2+i%2);
       u.pursuit=true;u.kind='horse';u.mounted=true;u.ride=1;
     }
     reward();announce(leg===1?'伏騎截道　守住傷兵車':'渡口在望　援軍已至');
     if(leg===2)for(let i=0;i<9;i++){
       const u=spawn(exit.x-4+i,exit.z);u.ally=true;u.lane=i%2;
     }
   }
   return {defend};
 }
 if(s.stage===5){
   s.objectives=s.zones.map(c=>c.guard);
   s.order='擊敗兩翼守將';
   let reinforced=false;
   function defend(){
     if(s.boss){
       if(!s.win&&!reinforced&&s.boss.hp<s.boss.max*.5){
         reinforced=true;announce('山道伏兵出現　決戰夏侯淵');
         for(let i=0;i<14;i++){
           const u=spawn((i%2?1:-1)*17,-17+Math.floor(i/2)*2);u.pursuit=true;
         }
       }
       return;
     }
     if(timedOut('援軍合圍'))return;
     for(const u of s.objectives)if(!u.hp&&!u.taken){
       u.taken=true;s.points++;reward();
       if(s.points===2){s.deadline=null;boss();break}
       s.deadline=s.time+(s.hard?23:36);
       s.order='趕在援軍前擊敗另一守將';
       announce(u.name+' 已敗　轉攻另一翼');
     }
   }
   return {defend};
 }
 s.bridge={x:0,z:10,name:'長坂橋'};
 s.objectives=[s.bridge];
 s.order='攔截金標騎兵，守住南線';
 s.integrity=s.hard?6:8;
 s.waves=0;s.nextWave=0;s.stopped=0;
 function defend(){
   if(s.boss)return;
   if(s.waves<3&&s.waves===s.points&&s.time>=s.nextWave){
     s.waves++;s.nextWave=s.time+12;
     const n=4+s.waves*2;
     for(let i=0;i<n;i++){
       const x=(i-(n-1)*.5)*2.55;
       const u=spawn(x,-22-i%2*2);
       Object.assign(u,{mounted:true,ride:1,kind:'horse',raider:true,
         hp:95,max:95,name:'突陣騎兵',exit:{x:x*.42,z:46}});
     }
     announce('第 '+s.waves+' 波騎兵　攔在南線之前');
   }
   let active=0;
   for(const u of s.units)if(u.raider){
     if(!u.hp){u.raider=false;s.stopped++;continue}
     if(u.z<33){active++;continue}
     u.raider=false;u.hp=0;u.dying=1.16;
     s.integrity--;announce('騎兵突破　南線剩餘 '+s.integrity);
     if(s.integrity<=0){s.lost=true;s.reason='南線失守';return}
   }
   if(!active&&s.points<s.waves){
     s.points++;reward();
     if(s.waves===3)boss();
     else announce('守住第 '+s.waves+' 波　整隊迎敵');
   }
 }
 return {defend};
}
if(typeof module!=='undefined')module.exports=mission;
