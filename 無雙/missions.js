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
   const base=s.map.enemy;
   s.boss=spawn(base.x,base.z,2,s.chief);s.boss.yaw=Math.PI;
   squad(base.x,base.z+5,8,3);s.order='擊敗主將・'+s.boss.name;
   if(!s.orderId&&(s.flood||s.depot))s.command='合擊主將';
   if(!s.ambush)announce(s.boss.name+' 自敵軍本陣出擊');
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
 // Later chapters use the same mission clock as the first three.
 function timedOut(reason){
   if(s.deadline==null||s.time<s.deadline)return false;
   s.lost=true;s.reason=reason;return true;
 }
 if(s.stage===7){
   const gates=[{x:-25,z:20,name:'西水閘'},{x:25,z:20,name:'東水閘'}];
   const camps=[-18,15,-8,22,-23,8,0].map((x,i)=>({x,z:1-i*3.6}));
   const flood=s.flood={gates,camps,front:15,broken:0};
   s.objectives=gates;s.deadline=s.hard?23:40;
   s.order='進入金圈按右鍵或 K 開閘';
   const path={x:0,z:-16,name:'七軍營地'};
   s.goal=()=>s.boss||gates.find(c=>!c.taken)||path;
   function interact(){
     if(s.points===2||s.time>=s.deadline)return false;
     const gate=gates.find(c=>!c.taken&&Math.hypot(c.x-p.x,c.z-p.z)<=6);
     if(!gate)return false;
     gate.taken=true;gate.at=s.time;s.points++;reward();
     event('sluice',gate);
     if(s.points===1)announce(gate.name+' 已開　轉往'+s.goal().name);
     else{
       s.deadline=null;flood.start=s.time;
       s.order='洪峰北上　趁勢渡河';s.rage=100;
       announce('雙閘齊開　洪水衝入七營');
       event('torrent',gate);
     }
     return true;
   }
   function defend(dt,hurt){
     if(s.boss||timedOut('援軍已過河'))return;
     if(s.points!==2)return;
     flood.front=Math.max(-25,15-(s.time-flood.start)*10);
     for(const c of camps)if(!c.taken&&c.z>=flood.front){
       c.taken=true;c.at=s.time;flood.broken++;
     }
     for(const u of s.units)if(!u.ally&&u.hp&&!u.swept&&Math.abs(u.x)<31&&u.z>=flood.front&&u.z<=15){
       u.swept=true;hurt(u,170,0,true);u.vz=-23;
     }
     if(flood.front<=-25)boss();
   }
   return {interact,defend};
 }
 if(s.stage===8){
   const depot=s.depot={x:0,z:12,name:'街亭糧倉',hp:100,max:100,wave:0,next:1,attackers:[]};
   s.objectives=[depot];s.order='攔截金標火兵　保衛糧倉';
   const sides=['西路','東路','兩路'];
   const distanceToStore=u=>Math.hypot(u.x-depot.x,u.z-depot.z);
   s.goal=()=>s.boss||depot.attackers.reduce((a,u)=>
     u.hp&&(!a||distanceToStore(u)<distanceToStore(a))?u:a,null)||depot;
   function defend(dt){
     if(s.boss)return;
     if(s.points===depot.wave&&s.time>=depot.next){
       const wave=depot.wave++;
       for(let i=0;i<4+wave*2;i++){
         const sign=wave===0?-1:wave===1?1:i%2?1:-1;
         const u=spawn(sign*(20+i%3*1.7),-5-Math.floor(i/2)*2);
         u.sapper=true;u.name='縱火兵';u.hp=u.max=s.hard?170:128;
         depot.attackers.push(u);
       }
       announce(sides[wave]+'火兵來襲　守住糧倉');
     }
     depot.burning=0;
     for(const u of depot.attackers)if(u.hp&&!u.stun&&!u.lift&&distanceToStore(u)<=5){
       depot.burning++;
     }
     depot.hp=Math.max(0,depot.hp-depot.burning*dt*(s.hard?6:5));
     if(!depot.hp){s.lost=true;s.reason='糧道斷絕';return}
     if(s.points<depot.wave&&depot.attackers.every(u=>!u.hp)){
       depot.attackers=[];s.points++;reward();
       if(s.points===3){depot.taken=true;boss();return}
       depot.next=s.time+3;
       announce('糧倉守住了　下波來自'+sides[s.points]);
     }
   }
   return {defend};
 }
 if(s.stage===6){
   const drum={x:0,z:18,name:'中軍戰鼓'};
   const wings=[{x:-24,z:6,name:'西林'},{x:25,z:1,name:'東林'}];
   s.objectives=[...wings,drum];s.deadline=s.hard?35:55;
   s.order='進入兩側林地布伏';
   s.goal=()=>s.boss||(s.points>=2?drum:wings.find(c=>!c.taken));
   s.ambush={drum,fireAt:null};
   function signal(){
     if(s.points!==2||s.time>=s.deadline||Math.hypot(p.x-drum.x,p.z-drum.z)>6)return false;
     s.points=3;drum.taken=true;s.deadline=null;s.ambush.fireAt=s.time;
     // Reserve cavalry ride out from the two ambush sites when the drum sounds.
     for(const c of wings)for(let j=0;j<9;j++){
       const u=spawn(c.x+j%3*1.6-1.6,c.z-3-Math.floor(j/3)*1.6);
       Object.assign(u,{ally:true,kind:'horse',ride:1,mounted:true,lane:c===wings[0]?0:1,hp:105,max:105});
     }
     reward();s.rage=100;boss();event('drum',p);announce('伏兵齊出　截擊夏侯惇');
     return true;
   }
   function defend(dt,hurt){
     if(s.boss){
       if(!s.ambush.fired){
         s.ambush.fired=true;
         if(!s.orderId)s.command='合擊主將';
         for(const u of s.units)if(u.hp&&!u.ally&&Math.abs(u.x)<16&&u.z>-15&&u.z<29)hurt(u,165,12,true);
       }
       return;
     }
     if(timedOut(s.points===2?'錯失戰機':'布伏不及'))return;
     for(const c of wings)if(!c.taken&&Math.hypot(p.x-c.x,p.z-c.z)<=5.5){
       c.taken=true;s.points++;reward();
       if(s.points===1){announce(c.name+' 已就位　轉往'+s.goal().name);continue}
       s.deadline=s.time+(s.hard?10:16);s.order='回金圈按右鍵或 K 擊鼓';
       for(let i=0;i<18;i++){
         const u=spawn((i%9-4)*1.86,-20-3*Math.floor(i/9));
         Object.assign(u,{pursuit:true,kind:'horse',mounted:true,ride:1});
       }
       announce('敵騎入谷　快回中軍擊鼓');
     }
   }
   return {defend,interact:signal};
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
   s.goal=()=>s.points&&!cart.waiting?exit:cart;
   const route=[{x:2,z:3},{x:-10,z:19},exit];
   cart.length=route.reduce((sum,b,i)=>{
     const a=i?route[i-1]:cart;
     return sum+Math.hypot(b.x-a.x,b.z-a.z);
   },0);
   let leg=0;
   function defend(dt){
     if(timedOut('渡口已封'))return;
     const d=Math.hypot(cart.x-p.x,cart.z-p.z);
     if(!s.points){
       if(d>6)return;
       s.points=1;reward();announce('已接應傷兵　按住 G 隨車');s.order='護送傷兵車抵達南渡口';
     }
     cart.waiting=d>9;
     if(cart.waiting){cart.following=false;return}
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
