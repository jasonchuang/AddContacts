const {battle,bearing,distance}=require('../battle.js');
const assert=require('node:assert/strict');
const shapes=new Set();
for(let i=0;i<9;i++){
 const s=battle(0,i,false,300,true),m=s.map;
 let area=0;
 for(let z=m.north;z<m.south;z++)area+=m.edge(z+.5,1)-m.edge(z+.5,0);
 assert.ok(area>2*86*72);shapes.add(JSON.stringify(m.sides));
 for(const c of m.bases){
   const squad=s.units.filter(u=>u.post===c);assert.equal(squad.length,8);
   assert.ok(squad.every(u=>u.ally===c.ally&&distance(u,c)<13));
 }
 for(const u of [...s.units,...s.objectives,...m.bases])assert.ok(u.x>=m.edge(u.z,0)&&u.x<=m.edge(u.z,1)&&u.z>=m.north&&u.z<=m.south);
 for(const [k,side] of m.sides.entries()){
   for(let j=0;j<side.length;j++){
     const c=side[j],point={x:k?104:-104,z:c.z};
     m.confine(point);assert.deepEqual(point,c);
     Object.assign(s.p,c);
     Object.assign(s.units[j],c);
     s.tick(1/60,{dir:k?Math.PI/2:-Math.PI/2,mag:1});
     assert.ok(s.p.x>=m.edge(s.p.z,0)&&s.p.x<=m.edge(s.p.z,1));
   }
 }
 console.log(i,area);
}
assert.equal(shapes.size,9);
const s=battle(),c=s.map.home;
Object.assign(s.p,{x:0,z:c.z,hp:50});
s.tick(1/60,{});assert.ok(s.resting&&s.p.hp>50);
const hp=s.p.hp;
Object.assign(s.units[0],{x:6,z:c.z});s.tick(1/60,{});assert.ok(!s.resting&&s.p.hp===hp);
for(const stage of [2,5,7])for(const x of [-36,0,36,20]){
 const s=battle(0,stage,false,300,true);s.units=[];Object.assign(s.p,{x,z:14});
 for(let i=0;i<30;i++)s.tick(1/60,{mag:1,dir:0});
 assert.equal(s.p.z<8,x!==20);
}
console.log('Boundaries, garrisons, safe healing and bridges OK');
