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
 await page.keyboard.down('w');await page.mouse.down();
 await page.waitForFunction(()=>s.kills>0,null,{timeout:14000});
 await page.screenshot({path:'combat.jpg',quality:92});
 await page.keyboard.up('w');await page.mouse.up();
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
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
