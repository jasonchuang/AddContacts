const {battle,distance,bearing}=require('../battle.js');
const assert=require('node:assert/strict');
for(let hard of [false,true])for(let stage=0;stage<3;stage++)for(let hero=0;hero<3;hero++){
 const s=battle(hero,stage,hard);
 for(let i=0;i<60*160&&!s.win&&!s.lost;i++){
   const p=s.p,c=s.zones.find(c=>!c.taken);
   const goal=s.boss||(c.guard.hp>0?c.guard:c),d=distance(p,goal);
   const threat=s.units.find(u=>u.wind>0&&u.wind<.18&&distance(u,p)<u.radius&&u.rank);
   const attack=s.rage===100&&d<6?'ult':threat&&!s.dodge?'roll':s.combo===2?'heavy':'';
   s.tick(1/60,{light:true,action:attack,mag:d>2.5,dir:bearing(p,goal)});
   s.events.length=0;
 }
 console.log(hard?'Hard':'Normal',stage,s.config.name,s.win?'win':'fail',Math.round(s.time),s.kills,s.points,s.p.hp);
 assert.ok(s.win);assert.equal(s.points,2);
}
const idle=battle();
for(let i=0;i<3600;i++)idle.tick(1/60,{});
assert.ok(idle.lost);
