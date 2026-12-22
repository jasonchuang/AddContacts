// Run the offline build through actual browser inputs. Only read game state.
const assert=require('node:assert/strict');
module.exports=async page=>{
 const kb=page.keyboard, press=k=>kb.press(k);
 const wait=condition=>page.waitForFunction(condition,null,{timeout:45000});
 const shot=name=>page.screenshot({path:name+'.jpg',quality:89});
 const log=async label=>console.log(label,await page.evaluate(()=>[s.time,s.p.x,s.p.z,s.p.yaw,view.yaw,distance(s.p,s.goal()),s.cart?.travelled,s.points,s.p.hp,s.kills].map(x=>x?.toFixed(2))));
 async function start(n){
   await page.click('#stage');await page.click('#chapters button:nth-child('+n+')');
   await page.click('#options button:first-child');
   await wait(()=>mode==='play'&&s.time>.2);
 }
 await page.setViewportSize({width:1280,height:720});
 await start(4);
 await press('r');await log('West tower before charge');
 await press('Space');await wait(()=>s.stampede>0&&!s.charge);await log('After');
 assert.ok(await page.evaluate(()=>distance(s.p,s.goal())<12));
 await press('r');await kb.down('w');await wait(()=>distance(s.p,s.goal())<2.2);await kb.up('w');
 await wait(()=>s.goal().hold>.24||s.points);await shot('beacon-test');
 await wait(()=>s.points===1);await log('First lit');
 await press('p');await page.getByText('返回選將',{exact:true}).click();
 await start(5);
 await press('r');await kb.down('w');await wait(()=>s.points===1);await kb.up('w');await log('Cart contact');
 await press('r');await kb.down('w');await wait(()=>s.cart.waiting);await kb.up('w');await log('Cart stopped');
 await press('r');await kb.down('w');await wait(()=>distance(s.p,s.cart)<6);await kb.up('w');
 await kb.down('g');await wait(()=>s.cart.following&&s.cart.travelled>7);
 await shot('cart-test');
 await kb.up('g');await wait(()=>!s.cart.following);
 await kb.down('g');await page.mouse.down();
 await wait(()=>s.cart.travelled>31||mode==='end');await log('Ambush');
 if(await page.evaluate(()=>s.rage>=100&&mode==='play'))await press('q');
 await wait(()=>mode==='end');
 await page.mouse.up();await kb.up('g');await log('Dock');
 assert.equal(await page.locator('#headline').textContent(),'大獲全勝');
 await page.click('#options button:first-child');await wait(()=>mode==='play'&&s.stage===5);
 await press('p');assert.match(await page.locator('#orders').textContent(),/另一翼.*夏侯淵/);
 console.log('Charge, first beacon, escort stop, recovery, follow, combat, victory and next orders OK');
};
