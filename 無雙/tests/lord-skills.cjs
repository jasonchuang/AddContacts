const {battle,heroes}=require('../battle.js');
const assert=require('node:assert/strict');
assert.equal(heroes.length,14);
assert.equal(battle(10,0).chief,'董卓');
assert.equal(battle(7,3).chief,'曹仁');
for(const mounted of [false,true])for(let id=6;id<11;id++){
 const s=battle(id,0,false,300,mounted),guard=s.units[0],ally=s.units.find(u=>u.ally);
 const target={x:2,z:28,stun:10,wind:0,hp:1200,max:1200};
 Object.assign(guard,target);
 Object.assign(ally,{...target,x:-4,hp:12,max:100});
 s.units=[ally,guard];s.p.hp=100;s.rage=100;
 s.tick(1/60,{action:'ult'});
 assert.equal(s.p.move.type,'ult');assert.equal(s.rage,0);
 for(let j=0;j<170&&s.p.move;j++)s.tick(1/60,{});
 assert.ok(!s.p.move);
 const slash=s.events.filter(e=>e.kind==='slash');
 assert.equal(slash.length,6);
 assert.equal(ally.hp,id===6?57:12);
 assert.equal(guard.hp,1200-(id===7?571:id===10?445:358));
 assert.equal(s.haste,id===8?6:0);
 assert.equal(s.p.hp,id===9?124:100);
 if(id===10)assert.ok(slash.every(e=>e.range===12));
}
console.log('Five unique specials, on horseback and on foot, rival substitutions OK');
