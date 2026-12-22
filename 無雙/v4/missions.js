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
