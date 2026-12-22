const assert=require('node:assert/strict');
module.exports=async page=>{
 const kb=page.keyboard;
 const shot=name=>page.screenshot({path:name+'.jpg',quality:92});
 await page.click('#start');
 await page.waitForFunction(()=>mode==='play'&&s.time>.35);
 await shot('front');
 await kb.down('Tab');await page.waitForTimeout(250);await shot('strategy');await kb.up('Tab');
 for(const [key,name] of [['t','home'],['y','enemy']]){
   await kb.press(key);await kb.down('w');
   await page.waitForFunction(n=>distance(s.p,s.map[n])<24,name);
   await kb.up('w');await shot(name+'-gate');
   await kb.press(key);await kb.down('w');
   if(name==='enemy')await kb.press('Space');
   await page.waitForFunction(n=>s.atBase===s.map[n]||s.lost,name);
   await kb.up('w');assert.equal(await page.evaluate(n=>s.atBase===s.map[n],name),true);
   console.log(name,await page.evaluate(()=>[s.p.x,s.p.z,s.p.hp,s.resting]));
   await shot(name+'-court');
 }
 assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
};
