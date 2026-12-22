const assert=require('node:assert/strict');
const {battle,heroes,distance,bearing}=require('../battle.js');
function advance(s,n,input={}){
 for(let i=0;i<n;i++){s.tick(1/60,input);s.events.length=0}
}
const night=battle(0,1,false,300,true);
const first=night.objectives[0];
night.units=[];
Object.assign(night.p,{x:first.x,z:first.z+5});
night.tick(1/60,{action:'roll'});
advance(night,50);
assert.equal(first.hp,first.max-124);
assert.equal(night.points,0);
for(const c of night.objectives){
 Object.assign(night.p,{x:c.x,z:c.z+2,yaw:0});
 advance(night,140,{light:true});
 assert.ok(c.taken);
}
assert.equal(night.points,3);assert.equal(night.boss.name,'顏良');
const southern=battle(0,2,true,300,true);
southern.units=[];
advance(southern,1200);
assert.equal(southern.integrity,0);
assert.ok(southern.lost&&!southern.win);
const ford=battle(2,2),deck=battle(2,2);
for(const b of [ford,deck]){
 b.units=[];b.p.z=13;b.p.x=b===ford?20:0;
 advance(b,30,{mag:1,dir:0});
}
assert.ok(ford.p.z>deck.p.z+1);
for(let i=0;i<heroes.length;i++){
 const b=battle(i,0,false,300,true);
 b.tick(1/60,{action:'roll'});
 advance(b,49);assert.ok(b.ramHits);
 b.rage=100;b.p.hp=110;
 b.tick(1/60,{action:'ult'});
 assert.equal(b.rage,0);
 if(i===3)assert.equal(b.chargeCD,0);
 if(i===5)assert.equal(b.p.hp,158);
 let rain=false;
 for(let j=0;j<180;j++){
   b.tick(1/60,{});rain||=b.events.some(e=>e.kind==='volley');b.events=[];
 }
 assert.equal(rain,i===4);
 b.tick(1/60,{action:'mount'});advance(b,40);assert.equal(b.p.ride,0);
 b.tick(1/60,{action:'mount'});advance(b,40);assert.equal(b.p.ride,1);
}
console.log('Charge, skills, dismount and remount on all playable heroes, carts, southern breach and ford OK');
for(let i=0;i<heroes.length;i++)for(let stage=0;stage<3;stage++){
 const s=battle(i,stage,i>=3,[300,600,1000][(i+stage)%3],true);
 for(let j=0;j<7200&&!s.win&&!s.lost;j++){
   let c=s.goal();
   if(c.guard?.hp)c=c.guard;
   const d=distance(s.p,c);
   const rush=s.boss&&s.boss.wind>0&&s.boss.wind<.3&&d<5&&!s.chargeCD;
   const ult=s.rage===100&&d<6&&(s.boss||s.points<2);
   s.tick(1/60,{mag:rush||d>2.6,light:true,dir:bearing(s.p,c),action:ult?'ult':rush?'roll':s.combo===2?'heavy':''});
   s.events.length=0;
 }
 console.log(s.config.name,s.scale,stage,s.points,s.win,s.integrity,s.stopped);
 assert.ok(s.win&&!s.lost&&s.points===(stage?3:2));
 if(stage===2)assert.equal(s.stopped+(s.hard?6:8)-s.integrity,24);
}
