const {battle}=require('../battle.js');
const assert=require('node:assert/strict');
function advance(s,n){for(let i=0;i<n;i++)s.tick(1/60,{})}
function incoming(s,u){
 const hp=s.p.hp;
 Object.assign(u,{x:s.p.x,z:s.p.z-2,wind:.001,target:s.p,radius:3});
 s.units=[u];advance(s,1);s.units=[];
 return hp-s.p.hp;
}
for(const mounted of [false,true]){
 const liu=battle(11,0,false,300,mounted),guard=liu.units[0];
 liu.units=[];liu.rage=100;liu.tick(1/60,{action:'ult'});
 assert.ok(liu.shield>5.95);advance(liu,150);
 assert.equal(incoming(liu,guard),8);
 advance(liu,230);assert.equal(liu.shield,0);assert.equal(incoming(liu,guard),19);

 const fan=battle(12,0,false,300,mounted);
 fan.units=fan.units.slice(0,2);
 const [front,side]=fan.units;
 for(const u of fan.units)Object.assign(u,{x:0,z:18,stun:8,hp:1000,max:1000});
 Object.assign(side,{x:10,z:29});
 fan.tick(1/60,{action:'heavy'});advance(fan,45);
 assert.equal(fan.events.filter(e=>e.kind==='gale').length,1);
 assert.ok(front.hp<1000&&front.z<18);assert.equal(side.hp,1000);
 for(const action of ['ult','heavy']){
   const fire=battle(13,0,false,300,mounted);
   const foe=fire.units[0],friend=fire.units.find(u=>u.ally);
   fire.units=[];fire.rage=100;fire.tick(1/60,{action});advance(fire,32);
   assert.equal(fire.blazes.length,1);
   const area=fire.blazes[0];
   assert.equal(area.radius,action==='ult'?10:4.7);
   if(action==='heavy'){
     for(const u of [foe,friend])Object.assign(u,{x:area.x+(u.ally?2:-2),z:area.z,stun:6,hp:500,max:500});
     fire.units=[foe,friend];advance(fire,65);
     assert.equal(foe.hp,466);assert.equal(friend.hp,500);
   }
   advance(fire,260);assert.equal(fire.blazes.length,0);
 }
}
console.log('Shield damage and expiry, directional wind, fire pulses, ally safety and expiry OK');
