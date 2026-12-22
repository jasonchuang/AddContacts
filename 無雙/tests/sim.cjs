const {battle,distance,bearing,heroes}=require('../battle.js');
const assert=require('node:assert/strict');
for(let hard of [false,true])for(let stage=0;stage<3;stage++)for(let hero=0;hero<heroes.length;hero++){
 const s=battle(hero,stage,hard);
 for(let i=0;i<60*160&&!s.win&&!s.lost;i++){
   const p=s.p,c=s.zones.find(c=>!c.taken);
   const goal=stage?s.goal():s.boss||(c.guard.hp>0?c.guard:c),d=distance(p,goal);
   const threat=s.units.find(u=>u.wind>0&&u.wind<.18&&distance(u,p)<u.radius&&u.rank);
   const attack=s.rage===100&&d<6?'ult':threat&&!s.dodge?'roll':s.combo===2?'heavy':'';
   s.tick(1/60,{light:true,action:attack,mag:d>2.5,dir:bearing(p,goal)});
   s.events.length=0;
 }
 console.log(hard?'Hard':'Normal',stage,s.config.name,s.win?'win':'fail',Math.round(s.time),s.kills,s.points,s.p.hp);
 assert.ok(s.win);assert.equal(s.points,stage?3:2);
}
const idle=battle();
for(let i=0;i<3600;i++)idle.tick(1/60,{});
assert.ok(idle.lost);

// A gold warning circle allows the slow-motion dodge and a single riposte.
function dodgeWindow(wind){
 const s=battle(),foe=s.units[0];
 s.units=[foe];foe.x=0;foe.z=s.p.z-1.2;
 foe.wind=wind;foe.full=.8;foe.radius=4;
 s.tick(1/90,{action:'roll',mag:0});
 return s;
}
const late=dodgeWindow(.16);
assert.equal(late.parries,1);
assert.ok(late.focus>0&&late.riposte>1);
for(let j=0;j<90&&late.roll;j++)late.tick(1/90,{});
late.tick(1/90,{action:'heavy'});
assert.ok(late.p.move.counter);
assert.equal(late.riposte,0);
assert.equal(late.p.hp,late.p.max);
assert.equal(dodgeWindow(.29).parries,0);

// Step past the impact to ensure knock-up, gravity and landing all resolve.
const launch=battle();
const victim=launch.units.find(u=>u.kind==="foot"&&!u.rank&&!u.ally);
launch.units=[victim];
Object.assign(victim,{x:0,z:launch.p.z-2,cool:1});
launch.tick(1/90,{action:'heavy'});
let high=0;
for(let i=0;i<145;i++){
 launch.tick(1/90,{}); high=Math.max(high,victim.lift);
}
assert.ok(high>.55&&victim.hp===0);
assert.equal(victim.lift,0);
assert.ok(launch.events.some(e=>e.kind==='land'));
console.log('Defeat, dodge timing, riposte and landing OK');
