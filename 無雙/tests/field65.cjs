const assert=require('node:assert/strict');
module.exports=async page=>{
 const kb=page.keyboard;
 const shot=name=>page.screenshot({path:name+'.jpg',quality:93});
 const wait=fn=>page.waitForFunction(fn);
 await page.setViewportSize({width:1280,height:720});
 await page.waitForSelector('#start:enabled');
 await page.click('#roster button:nth-child(2)');
 for(const id of [8,9]){
   await page.click('#stage');await page.click('#chapters button:nth-child('+id+')');
   await page.waitForTimeout(300);
   assert.ok(await page.evaluate(()=>$('options').getBoundingClientRect().bottom<=innerHeight));
   await shot(id===8?'flood-story':'jieting-story');
   await page.click('#options button:first-child');
   await wait(()=>mode==='play'&&s.time>.35);
   if(id===8){
     for(let j=0;j<2;j++){
       await kb.press('r');await kb.down('w');
       await wait(()=>s.lost||distance(s.p,s.goal())<5);
       await kb.up('w');
       if(j===0){
         await shot('sluice');
         await kb.press('k');
       }else await page.mouse.click(640,360,{button:'right'});
       await page.waitForFunction(n=>s.points===n||s.lost,j+1);
       assert.equal(await page.evaluate(()=>s.lost),false);
     }
     await kb.press('r');await wait(()=>s.flood.broken>=2);
     await shot('torrent');
     await wait(()=>!!s.boss);
     assert.deepEqual(await page.evaluate(()=>[s.boss.name,s.flood.broken]),['于禁',7]);
   }else{
     await kb.press('r');await kb.down('w');
     await wait(()=>distance(s.p,s.depot)<4);
     await kb.up('w');await wait(()=>s.depot.wave===1);
     await kb.press('r');await shot('jieting-raid');
     await wait(()=>s.depot.burning>0||s.points>0);
     await shot('jieting-fire');
     await kb.down('j');await wait(()=>s.points>0||s.lost);
     await kb.up('j');assert.ok(await page.evaluate(()=>s.depot.hp>0));
   }
   console.log(await page.evaluate(()=>[s.stage,s.time,s.points,s.p.hp,s.depot?.hp]));
   assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
   await kb.press('p');await page.getByText('返回選將',{exact:true}).click();
   if(id===8)await page.click('#ride');
 }
};
