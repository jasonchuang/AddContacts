const {battle,bearing,distance,heroes}=require('../battle.js');
const assert=require('node:assert/strict');
const idle=(s,n)=>{for(let i=0;i<n;i++){s.tick(1/60,{});s.events.length=0}};
for(const stage of [3,4,5]){
 const s=battle(0,stage);
 if(stage===5)s.zones[1].guard.hp=0;
 idle(s,1);assert.ok(s.deadline);
 s.time=s.deadline;idle(s,1);assert.ok(s.lost&&!s.win);
}
const signal=battle(2,3);
const [west,north]=signal.objectives;
Object.assign(signal.p,{x:north.x,z:north.z});idle(signal,130);
assert.equal(signal.points,0);
Object.assign(signal.p,{x:west.x,z:west.z});idle(signal,61);
assert.ok(west.hold>.4&&west.hold<.6);
const escort=battle(1,4);
Object.assign(escort.p,{x:escort.cart.x,z:escort.cart.z});idle(escort,30);
assert.ok(escort.cart.travelled>0);
escort.p.x=-30;const before=escort.cart.travelled;
idle(escort,60);assert.equal(escort.cart.travelled,before);
// Escort assistance requires contact, yields to input, and ends outside the ring.
for(const mounted of [false,true]){
 const run=battle(0,4,false,300,mounted);
 run.tick(1/60,{follow:true});assert.equal(run.cart.following,false);
 Object.assign(run.p,{x:run.cart.x-3,z:run.cart.z+2});idle(run,2);
 run.tick(1/60,{follow:true});assert.ok(run.cart.following);
 run.tick(1/60,{follow:true,mag:1,dir:0});assert.equal(run.cart.following,false);
 run.tick(1/60,{follow:true,action:'roll',dir:.75});assert.equal(run.cart.following,false);
 if(mounted)assert.equal(run.p.yaw,.75);
 run.p.x=-30;idle(run,65);
 run.tick(1/60,{follow:true});assert.ok(run.cart.waiting&&!run.cart.following);
}
for(const stage of [3,4,5])for(let i=0;i<heroes.length;i++){
 const hard=i>=3;
 const s=battle(i,stage,hard,300,i%2===0);
 for(let j=0;j<6600&&!s.win&&!s.lost;j++){
   const c=stage===4?s.cart:s.goal();
   const d=distance(s.p,c);
   const rush=s.boss&&s.boss.wind>0&&s.boss.wind<.3&&d<5&&!s.chargeCD;
   const ult=s.rage===100&&d<6&&(s.boss||stage===4||s.points<1);
   s.tick(1/60,{mag:rush||d>2.55,light:true,dir:bearing(s.p,c),action:ult?'ult':rush?'roll':s.combo===2?'heavy':''});
   s.events.length=0;
 }
 console.log(stage,s.config.name,s.win,s.reason,s.points,Math.round(s.time),Math.floor(s.p.hp));
 assert.ok(s.win&&!s.lost&&s.points===(stage===3?3:2));
}
