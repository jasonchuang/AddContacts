const assert=require('node:assert/strict');
module.exports=async page=>{
 const kb=page.keyboard;
 const shot=name=>page.screenshot({path:name+'.jpg',quality:94});
 await page.setViewportSize({width:1280,height:720});
 await page.waitForSelector('#start:enabled');
 await page.click('#roster button:nth-child(13)');
 await page.click('#stage');await page.click('#chapters button:nth-child(7)');
 await page.waitForTimeout(320);await shot('bowang-story');
 await page.click('#options button:first-child');
 await page.waitForFunction(()=>mode==='play'&&s.time>.25);
 for(let i=0;i<3;i++){
   await kb.press('r');await kb.down('w');
   await page.waitForFunction(i=>s.lost||(i<2?s.points>i:distance(s.p,s.ambush.drum)<5),i);
   await kb.up('w');
   console.log(await page.evaluate(()=>[s.points,s.p.x,s.p.z,s.time,s.p.hp,s.reason]));
   assert.equal(await page.evaluate(()=>s.lost),false);
 }
 await shot('bowang-drum');
 if(process.argv.includes('--mouse'))await page.mouse.click(640,360,{button:'right'});
 else await kb.press('k');
 await page.waitForFunction(()=>s.ambush.fired);
 await kb.press('r');
 await page.waitForFunction(()=>s.time-s.ambush.fireAt>1.45);
 await shot('bowang-fire');
 assert.equal(await page.evaluate(()=>s.points===3&&s.boss?.name==='夏侯惇'),true);
 assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
};
