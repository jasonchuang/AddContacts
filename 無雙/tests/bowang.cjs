const assert=require('node:assert/strict');
const {battle,bearing,distance,heroes}=require('../battle.js');
for(const mounted of [false,true])for(const hard of [false,true])for(let id=0;id<heroes.length;id++){
 const s=battle(id,6,hard,300,mounted);
 for(let j=0;j<7200&&!s.win&&!s.lost;j++){
   const c=s.goal(),d=distance(s.p,c);
   const signal=s.points===2&&d<5.8;
   const evade=s.boss&&c.wind>0&&c.wind<.18&&d<5.3&&!(mounted?s.chargeCD:s.dodge);
   s.tick(1/60,{mag:d>2.2||evade,dir:bearing(s.p,c),light:true,action:signal?'heavy':evade?'roll':s.rage>=100&&d<7?'ult':s.combo===2?'heavy':''});
   s.events.length=0;
 }
 console.log(s.p.name,mounted,hard,s.win,s.points,s.reason,Math.round(s.time),s.p.hp);
 if(!s.win||s.points!==3||!s.ambush.fired)process.exitCode=1;
}
for(const trigger of [false,true]){
 const s=battle(12,6);
 s.units=[];s.tick(1/60,{action:'heavy'});assert.equal(s.points,0);
 if(trigger){
   for(const c of s.objectives.slice(0,2).reverse()){
     Object.assign(s.p,{x:c.x,z:c.z});s.tick(1/60,{});
   }
   assert.equal(s.points,2);assert.equal(s.units.length,18);
   s.tick(1/60,{action:'heavy'});assert.ok(!s.boss);
 }
 s.time=s.deadline;s.tick(1/60,{});assert.ok(s.lost&&!s.win);
}
console.log('Both deadlines, east first, signal out of reach OK');
