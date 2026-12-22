const assert=require('node:assert/strict');
module.exports=async page=>{
 const press=k=>page.keyboard.press(k);
 const wait=fn=>page.waitForFunction(fn);
 const shot=(name,clip)=>page.screenshot({path:name+'.jpg',clip,quality:92});
 await page.setViewportSize({width:1280,height:720});
 await page.waitForSelector('#start:enabled');
 assert.equal(await page.locator('#roster button').count(),14);
 for(const [index,id] of ['yuan','cao','sun','dong','lu','liu','liang','zhou'].entries()){
   await page.click('#roster button:nth-child('+(index+7)+')');
   await page.waitForTimeout(700);
   assert.equal(await page.evaluate(()=>hero),index+6);
   assert.ok(await page.evaluate(()=>portraits[hero].naturalWidth>0&&$('start').getBoundingClientRect().bottom<=innerHeight));
   await shot(id+'-menu');
   await page.click('#start');await wait(()=>mode==='play'&&s.p.headPos&&s.p.mounted);
   await press('v');await wait(()=>mode==='photo');
   await page.evaluate(()=>Object.assign(photoView,{yaw:2.64,pitch:.04,zoom:5.28,center:1.86}));
   await press('h');await page.waitForTimeout(350);await shot(id+'-ride');
   await press('c');await wait(()=>photoView.portrait);await page.waitForTimeout(250);
   await shot('face-'+(index+6),{x:360,y:36,width:560,height:640});
   await press('v');await wait(()=>mode==='play');
   await press('Space');await wait(()=>s.stampede===1&&!s.charge);
   await press('e');await wait(()=>!s.p.mounted&&s.p.ride===0&&s.mountCD===0);
   await press('j');await wait(()=>s.combo>0);
   await wait(()=>!s.p.move);
   await shot(id+'-foot');
   if(index>=5){
     await press('k');await wait(()=>s.p.move?.type==='heavy'&&s.p.move.hits>0);
     await shot(id+'-heavy');await wait(()=>!s.p.move);
   }
   await press('e');await wait(()=>s.p.ride===1&&s.mountCD===0);
   assert.ok(await page.evaluate(()=>[...s.p.headPos,...s.p.tip].every(Number.isFinite)));
   assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
   await press('p');await page.getByText('返回選將',{exact:true}).click();
   await page.click('#ride');await page.click('#start');await wait(()=>mode==='play'&&!s.p.mounted);
   await press('e');await wait(()=>s.p.ride===1&&s.mountCD===0);
   await press('e');await wait(()=>s.p.ride===0&&!s.p.mounted);
   await press('p');await page.getByText('返回選將',{exact:true}).click();
   await page.click('#ride');
   console.log(id,'mounted and on-foot deployments, charge, melee, E both ways, photo OK');
 }
};
