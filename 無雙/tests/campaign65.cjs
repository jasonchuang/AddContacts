const assert=require('node:assert/strict');
const {battle,bearing,distance,heroes}=require('../battle.js');
for(const stage of [7,8])for(const mounted of [false,true])for(const hard of [false,true])for(let id=0;id<heroes.length;id++){
 const s=battle(id,stage,hard,300,mounted);
 for(let j=0;j<7200&&!s.win&&!s.lost;j++){
   const c=s.goal(),d=distance(s.p,c);
   const open=s.flood&&s.points<2&&d<5.8;
   const evade=s.boss&&c.wind>0&&c.wind<.18&&d<5.3&&!(mounted?s.chargeCD:s.dodge);
   const ult=s.rage>=100&&d<7&&(!s.flood||s.boss);
   s.tick(1/60,{mag:d>2.2||evade,dir:bearing(s.p,c),light:true,action:open?'heavy':evade?'roll':ult?'ult':s.combo===2?'heavy':''});
   s.events.length=0;
 }
 const ok=s.win&&(s.flood?s.flood.broken===7:s.points===3&&s.depot.hp>0);
 console.log(ok?'OK':'FAIL',stage,s.p.name,mounted,hard,s.points,s.reason,Math.round(s.time),s.p.hp,s.depot?.hp);
 if(!ok)process.exitCode=1;
}
