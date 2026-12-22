const assert=require('node:assert/strict');
const {battle,bearing,distance}=require('../battle.js');
const steps=(s,n,input={})=>{
 for(let i=0;i<n;i++){s.tick(1/60,input);s.events.length=0}
};
const ride=battle(0,0,false,300,true);
assert.equal(ride.units.length,300);
assert.equal(ride.redCount,192);assert.equal(ride.blue,108);
for(let team of [true,false])for(let kind of ['foot','archer','shield','horse']){
 assert.ok(ride.units.some(u=>u.kind===kind&&u.ally===team));
}
ride.tick(1/60,{action:'roll'});
steps(ride,48);assert.ok(ride.ramHits>0);
assert.equal(ride.ramHits,ride.units.filter(u=>u.trampled===1).length);
assert.equal(ride.units.filter(u=>u.trampled&&u.ally).length,0);
ride.tick(1/60,{action:'roll'});assert.equal(ride.stampede,1);
ride.tick(1/60,{action:'mount'});steps(ride,36);assert.equal(ride.p.ride,0);
ride.tick(1/60,{action:'mount'});steps(ride,36);assert.equal(ride.p.ride,1);
console.log('No friendly fire on charge, one hit per target, cooldown, mounting OK');
const flank=battle();
const flankX=()=>flank.units.filter(u=>u.ally&&u.hp).reduce((a,b)=>a+b.x,0)/flank.blue;
const initial=flankX();flank.commandTroops(1);steps(flank,179);
assert.ok(flankX()<initial-2);
const x=flankX();flank.commandTroops(2);steps(flank,180);
assert.ok(flankX()>x+1);
flank.commandTroops(3);steps(flank,120);
assert.ok(flank.units.some(u=>u.ally&&distance(u,flank.p)<10));
flank.commandTroops(0);steps(flank,720);
assert.ok(flank.allyKills>0&&flank.losses>0);
console.log('AI orders, independent combat and losses OK',flank.allyKills,flank.losses);
// Isolate a flag to check hold timing, the guard requirement and reinforcement waves.
const camp=battle(),west=camp.zones[0];
camp.units=camp.units.filter(u=>u.ally&&!u.mounted).slice(0,3);
camp.commandTroops(1);
camp.units.forEach((u,i)=>Object.assign(u,{x:west.x+i-1,z:west.z,slotX:i-1,slotZ:0,think:.3}));
steps(camp,250);assert.equal(west.hold,0);
west.guard.hp=0;
steps(camp,120);assert.ok(Math.abs(west.hold-.5)<.01&&!west.taken);
steps(camp,123);assert.ok(west.taken&&camp.points===1);
assert.equal(camp.units.filter(u=>u.garrison===west).length,8);
assert.equal(camp.units.filter(u=>u.raid===west).length,13);
camp.p.x=west.x;camp.p.z=west.z;camp.p.hp=40;
steps(camp,30);assert.ok(camp.p.hp>41);
const raid=battle();
raid.time=16;steps(raid,3);
assert.equal(raid.units.filter(u=>u.pursuit).length,14);
console.log('Guard, allied capture, reinforcement waves, healing and pursuit OK');
for(const count of [300,600,1000]){
 const b=battle(0,0,false,count,true);
 assert.equal(b.units.length,count);
 const start=performance.now();
 let volleys=0,frames=0;
 for(;frames<7200&&!b.lost&&!b.win;frames++){
   const c=b.zones.find(a=>!a.taken);
   const obj=b.boss||(c.guard.hp>0?c.guard:c);
   const d=distance(b.p,obj);
   const action=b.rage===100&&d<6?'ult':b.combo===2?'heavy':'';
   b.tick(1/60,{mag:d>2.8,light:true,dir:bearing(b.p,obj),action});
   volleys=Math.max(volleys,b.shots.length);b.events.length=0;
 }
 console.log({count,won:b.win,frames,volleys,msPerTick:(performance.now()-start)/frames,
   allies:b.blue,enemies:b.redCount,kills:b.kills,allyKills:b.allyKills});
 assert.ok(b.win&&b.points===2&&volleys>0);
 assert.ok(b.units.some(u=>u.garrison));
 assert.ok(b.units.every(u=>Number.isFinite(u.x+u.z+u.hp)));
}
