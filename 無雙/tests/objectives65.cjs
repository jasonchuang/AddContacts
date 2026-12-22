const assert=require('node:assert/strict');
const {battle}=require('../battle.js');
const step=(s,action='')=>s.tick(1/60,{action});
for(const hard of [true,false]){
 const late=battle(0,7,hard);
 late.units=[];
 assert.equal(late.deadline,hard?23:40);
 step(late,'heavy');assert.equal(late.points,0);
 late.time=late.deadline;step(late);assert.equal(late.reason,'援軍已過河');
 const river=battle(1,7,hard),friend=river.units.find(u=>u.ally),foe=river.units[0];
 river.units=[friend,foe];
 Object.assign(friend,{x:4,z:0,stun:8});Object.assign(foe,{x:-4,z:0,stun:8});
 const before=[friend.hp,foe.hp];
 for(const g of [...river.objectives].reverse()){
   Object.assign(river.p,{x:g.x,z:g.z});
   step(river,'heavy');const n=river.points;
   step(river,'heavy');assert.equal(river.points,n);
 }
 assert.equal(river.points,2);assert.equal(river.deadline,null);
 for(let j=0;j<120;j++)step(river);
 assert.ok(river.flood.broken>0&&river.flood.broken<7);
 assert.equal(friend.hp,before[0]);assert.equal(foe.hp,before[1]-170);
 for(let j=0;j<140;j++)step(river);
 assert.equal(river.boss.name,'于禁');assert.equal(river.flood.broken,7);
 const siege=battle(3,8,hard);
 siege.units=[];
 for(let i=0;i<1200&&!siege.lost;i++)step(siege);
 assert.equal(siege.reason,'糧道斷絕');assert.equal(siege.depot.hp,0);
 const saved=battle(3,8,hard);
 saved.units=[];saved.time=1;step(saved);
 const [sapper]=saved.depot.attackers;
 Object.assign(sapper,{x:0,z:12});step(saved);
 assert.ok(saved.depot.hp<100);const hp=saved.depot.hp;
 sapper.stun=1;step(saved);assert.equal(saved.depot.hp,hp);
}
console.log('Deadline, reverse order, duplicate gate, wave, allies, burning, stun and defeat OK');
