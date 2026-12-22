const fs = require('node:fs');
const path = require('node:path');
const cache = path.join(process.env.HOME || '.', '.npm','_npx');
const paths = [__dirname];
if (fs.existsSync(cache)) for (const d of fs.readdirSync(cache)) paths.push(path.join(cache,d));
const {chromium} = require(require.resolve('playwright',{paths}));
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const page=await b.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await page.goto(pathToFileURL(__dirname+'/烽火三國.html').href);
 await page.waitForTimeout(750);
 await page.screenshot({path:'menu.jpg',quality:91});
 await page.click('#start');
 await page.waitForTimeout(700);
 console.log(await page.evaluate(()=>[mode,document.getElementById('bodytext').textContent,s?.time]));
 console.log('errors',errors);
 assert.equal(await page.evaluate(()=>mode),'play');
 await page.screenshot({path:'battle.jpg',quality:94});
 await page.keyboard.press('v');
 await page.waitForFunction(()=>mode==='photo');
 const frozen=await page.evaluate(()=>s.time);
 await page.keyboard.press('h');
 await page.evaluate(()=>Object.assign(photoView,{yaw:2.82,pitch:.02,zoom:1.62,center:1.58}));
 await page.waitForTimeout(260);
 await page.screenshot({path:'zhao.jpg',quality:94});
 const [photo]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('s')]);
 assert.match(photo.suggestedFilename(),/趙雲-虎牢關-.*\.png$/);
 assert.equal(await photo.failure(),null);
 assert.equal(await page.evaluate(()=>s.time),frozen);
 await page.keyboard.press('v');
 await page.waitForFunction(()=>mode==='play');
 await page.keyboard.down('w');await page.mouse.down();
 await page.waitForFunction(()=>s.kills>0,null,{timeout:14000});
 await page.screenshot({path:'combat.jpg',quality:92});
 await page.keyboard.up('w');await page.mouse.up();
 await page.mouse.down();
 await page.waitForFunction(()=>s.rage>=100,null,{timeout:14000});
 await page.mouse.up();
 await page.keyboard.press('q');
 await page.waitForFunction(()=>s.p.move?.type==='ult'&&s.p.move.hits>=2);
 await page.screenshot({path:'ult.jpg',quality:93});
 await page.keyboard.press('p');await page.waitForSelector('#options button');
 await page.click('#options button:first-child');
 await page.waitForFunction(()=>mode==='play');
 assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
 // Advance the same combat simulation between browser frames to reach the results screen.
 await page.evaluate(()=>{
   for(let frame=0;frame<6000&&!s.win&&!s.lost;frame++){
     const c=s.zones.find(c=>!c.taken);
     const goal=s.boss||(c.guard.hp>0?c.guard:c);
     const d=distance(s.p,goal);
     s.tick(1/60,{dir:bearing(s.p,goal),mag:d>2.5,light:true,
       action:s.rage===100&&d<6?'ult':s.combo===2?'heavy':''});
     s.events.length=0;
   }
 });
 await page.waitForFunction(()=>mode==='end');
 assert.equal(await page.locator('#headline').textContent(),'大獲全勝');
 await page.click('#options button:first-child');
 await page.waitForFunction(()=>mode==='play'&&s.stage===1);
 await page.keyboard.press('p');
 await page.getByText('返回選將',{exact:true}).click();
 await page.click('#roster button:last-child');
 await page.click('#next');
 await page.click('#hard');
 await page.click('#start');
 await page.waitForFunction(()=>mode==='play'&&s.stage===2&&s.hero===2&&s.hard);
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>s.dodge>0);
 console.log('Combat, victory, next battle, character and difficulty selection OK');
 await page.goto(pathToFileURL(__dirname+'/compare.html').href);
 assert.equal(await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth>0)),true);
 await page.locator('input').press('ArrowRight');
 assert.equal(await page.locator('figure').evaluate(el=>el.style.getPropertyValue('--x')),'51%');
 await page.click('header a');
 await page.waitForSelector('#start:enabled');
 console.log('Photo, ultimate, comparison slider and standalone link OK');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
