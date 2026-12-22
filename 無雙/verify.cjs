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
 if(process.argv.includes('--field65')){await require('./tests/field65.cjs')(page);assert.deepEqual(errors,[]);return}
 if(process.argv.includes('--ambush')){await require('./tests/ambush.cjs')(page);assert.deepEqual(errors,[]);return}
 if(process.argv.includes('--lords')){await require('./tests/lords.cjs')(page);assert.deepEqual(errors,[]);return}
 if(process.argv.includes('--bases')){await require('./tests/bases.cjs')(page);assert.deepEqual(errors,[]);return}
 if(process.argv.includes('--playtest')){await require('./tests/playtest.cjs')(page);assert.deepEqual(errors,[]);return}
 await page.waitForTimeout(750);
 await page.screenshot({path:'menu.jpg',quality:91});
 async function hear(name){
   await page.waitForFunction(name=>{
     if(music.name!==name||audio.state!=='running')return false;
     const data=new Float32Array(2048);
     music.analyser.getFloatTimeDomainData(data);
     return data.some(v=>Math.abs(v)>.005);
   },name,{timeout:6000});
   console.log('Music signal present',name);
 }
 await page.click('#music');await hear('home');
 await page.keyboard.press('m');await hear('home');
 assert.equal(await page.evaluate(()=>sound),false);
 await page.keyboard.press('b');await page.waitForTimeout(650);
 assert.equal(await page.evaluate(()=>{
   const a=new Float32Array(2048);music.analyser.getFloatTimeDomainData(a);
   return !music.name&&a.every(x=>Math.abs(x)<.001);
 }),true);
 await page.keyboard.press('b');await hear('home');await page.keyboard.press('m');
 await page.click('#start');
 await page.waitForTimeout(700);
 console.log(await page.evaluate(()=>[mode,document.getElementById('bodytext').textContent,s?.time]));
 console.log('errors',errors);
 assert.equal(await page.evaluate(()=>mode),'play');
 await hear('ride');
 await page.screenshot({path:'battle.jpg',quality:94});
 assert.deepEqual(await page.evaluate(()=>[s.scale,s.p.mounted,s.blue+s.redCount]),[300,true,300]);
 await page.keyboard.press('1');
 assert.equal(await page.evaluate(()=>s.orderId),1);
 await page.keyboard.press('v');
 await page.waitForFunction(()=>mode==='photo');
 const frozen=await page.evaluate(()=>s.time);
 await page.keyboard.press('h');
 await page.evaluate(()=>Object.assign(photoView,{yaw:2.17,pitch:.07,zoom:4.34,center:1.59}));
 await page.waitForTimeout(260);
 await page.screenshot({path:'horse.jpg',quality:95});
 await page.evaluate(()=>Object.assign(photoView,{yaw:2.82,pitch:.02,zoom:1.87,center:2.31}));
 await page.waitForTimeout(260);
 await page.screenshot({path:'zhao.jpg',quality:94});
 const [photo]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('s')]);
 assert.match(photo.suggestedFilename(),/趙雲-虎牢關-.*\.png$/);
 assert.equal(await photo.failure(),null);
 assert.equal(await page.evaluate(()=>s.time),frozen);
 await page.keyboard.press('v');
 await page.waitForFunction(()=>mode==='play');
 await page.keyboard.down('w');
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>s.chargeCD>0&&s.ramHits>0);
 await page.screenshot({path:'charge.jpg',quality:94});
 await page.keyboard.up('w');
 await page.waitForFunction(()=>!s.charge);
 await page.keyboard.press('e');
 await page.waitForFunction(()=>s.p.ride===0);
 await page.mouse.down();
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
       action:((s.stage===6&&s.points===2)||(s.flood&&s.points<2))&&d<5.7?'heavy':s.rage===100&&d<6?'ult':s.combo===2?'heavy':''});
     s.events.length=0;
   }
 });
 await page.waitForFunction(()=>mode==='end');
 assert.equal(await page.locator('#headline').textContent(),'大獲全勝');
 await page.click('#options button:first-child');
 await page.waitForFunction(()=>mode==='play'&&s.stage===1);
 await page.waitForTimeout(500);
 await hear('lake');
 await page.screenshot({path:'quay.jpg',quality:94});
 assert.equal(await page.evaluate(()=>s.objectives.length),3);
 await page.keyboard.press('p');
 assert.match(await page.locator('#orders').textContent(),/三處糧車.*顏良/);
 await page.getByText('返回選將',{exact:true}).click();
 await page.click('#roster button:nth-child(3)');
 await page.click('#next');
 await page.click('#hard');
 await page.click('#size');await page.click('#size');
 await page.click('#ride');
 await page.click('#start');
 await page.waitForFunction(()=>mode==='play'&&s.stage===2&&s.hero===2&&s.hard);
 assert.deepEqual(await page.evaluate(()=>[s.scale,s.p.mounted]),[1000,false]);
 await page.screenshot({path:'thousand.jpg',quality:94});
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>s.dodge>0);
 await page.keyboard.press('3');
 assert.equal(await page.evaluate(()=>s.orderId),3);
 await page.waitForFunction(()=>!s.roll);
 await page.keyboard.press('e');
 await page.waitForFunction(()=>s.p.ride===1);
 await page.keyboard.press('p');
 await page.getByText('返回選將',{exact:true}).click();
 await page.click('#size');await page.click('#ride');await page.click('#hard');
 for(const [i,name] of [[3,'ma'],[4,'huang'],[5,'jiang']]){
   await page.click('#roster button:nth-child('+(i+1)+')');
   await page.waitForTimeout(650);
   await page.screenshot({path:name+'-menu.jpg',quality:91});
   await page.click('#start');
   await page.waitForFunction(i=>mode==='play'&&s.hero===i&&s.p.mounted,i);
   await page.waitForTimeout(450);
   if(i===3)await page.screenshot({path:'bridge.jpg',quality:94});
   await page.keyboard.press('v');await page.waitForFunction(()=>mode==='photo');
   await page.evaluate(()=>Object.assign(photoView,{yaw:2.43,pitch:.045,zoom:4.3,center:1.68}));
   await page.keyboard.press('h');await page.waitForTimeout(320);
   await page.screenshot({path:name+'-ride.jpg',quality:94});
   await page.keyboard.press('v');await page.waitForFunction(()=>mode==='play');
   await page.keyboard.press('Space');await page.waitForFunction(()=>s.stampede===1&&!s.charge);
   await page.keyboard.down('j');await page.waitForFunction(()=>s.combo>0);await page.keyboard.up('j');
   await page.evaluate(()=>s.rage=100);
   await page.keyboard.press('q');await page.waitForFunction(()=>s.p.move?.type==='ult');
   await page.waitForFunction(()=>!s.p.move);
   await page.keyboard.press('e');await page.waitForFunction(()=>!s.p.mounted&&s.mountCD===0);
   await page.keyboard.press('e');await page.waitForFunction(()=>s.p.ride===1);
   assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
   await page.keyboard.press('p');await page.getByText('返回選將',{exact:true}).click();
   await page.click('#prev');
 }
 for(const [id,scene] of [[3,'redcliffs'],[4,'hefei'],[5,'snow'],[6,'bowang'],[7,'flood'],[8,'jieting']]){
   await page.click('#stage');await page.click('#chapters button:nth-child('+(id+1)+')');
   await page.waitForTimeout(300);
   assert.equal(await page.locator('#chapters [aria-pressed=true]').textContent(),['第四戰　赤壁','第五戰　合肥','第六戰　定軍山','第七戰　博望坡','第八戰　水淹七軍','第九戰　街亭之戰'][id-3]);
   if(id===3)await page.screenshot({path:'chapters.jpg',quality:94});
   await page.click('#options button:first-child');
   await page.waitForFunction(id=>mode==='play'&&s.stage===id&&s.p.headPos,id);
   await page.waitForTimeout(400);
   await page.screenshot({path:scene+'.jpg',quality:94});
   assert.equal(await page.evaluate(()=>canvas.getContext('webgl2').getError()),0);
   if(id===3){
     await page.evaluate(()=>{
       for(let frame=0;frame<5400&&!s.boss&&!s.lost;frame++){
         const c=s.goal(),d=distance(s.p,c);
         s.tick(1/60,{mag:d>2.55,light:true,dir:bearing(s.p,c),action:((s.stage===6&&s.points===2)||(s.flood&&s.points<2))&&d<5.7?'heavy':s.rage===100&&d<6?'ult':s.combo===2?'heavy':''});
         s.events.length=0;
       }
     });
     await hear('storm');
   }
   await page.evaluate(()=>{
     for(let frame=0;frame<6800&&!s.win&&!s.lost;frame++){
       const c=s.cart||s.goal(),d=distance(s.p,c);
       s.tick(1/60,{mag:d>2.55,light:true,dir:bearing(s.p,c),action:((s.stage===6&&s.points===2)||(s.flood&&s.points<2))&&d<5.7?'heavy':s.rage===100&&d<6?'ult':s.combo===2?'heavy':''});
       s.events.length=0;
     }
   });
   await page.waitForFunction(()=>mode==='end');
   assert.equal(await page.locator('#headline').textContent(),'大獲全勝');
   await page.getByText('返回選將',{exact:true}).click();
 }
 await page.click('#next');
 for(let k=0;k<14;k++){
   await page.click('#roster button:nth-child('+(k+1)+')');
   await page.click('#start');await page.waitForFunction(()=>mode==='play'&&s.p.headPos);
   await page.keyboard.press('c');await page.waitForFunction(()=>mode==='photo'&&photoView.portrait);
   await page.keyboard.press('h');await page.waitForTimeout(220);
   await page.screenshot({path:'face-'+k+'.jpg',quality:95,clip:{x:402,y:80,width:636,height:720}});
   await page.keyboard.press('v');await page.waitForFunction(()=>mode==='play');
   await page.keyboard.press('p');await page.getByText('返回選將',{exact:true}).click();
 }
 console.log('New heroes, missions and mounted skills OK');
 await page.goto(pathToFileURL(__dirname+'/gallery.html').href);
 assert.equal(await page.evaluate(()=>document.images.length===14&&[...document.images].every(i=>i.naturalWidth>0)),true);
 await page.screenshot({path:'portraits.jpg',quality:94,fullPage:true});
 for(const [mode,count] of [[1,8],[2,8],[0,14]]){
   await page.locator('nav button').nth(mode).click();
   await page.evaluate(()=>Promise.all([...document.querySelectorAll('section a:not([hidden]) img')].map(i=>i.decode())));
   assert.equal(await page.locator('section a:visible').count(),count);
 }
 console.log('Army, orders, charge, mount and dismount OK');
 console.log('Combat, victory, next battle, character and difficulty selection OK');
 await page.goto(pathToFileURL(__dirname+'/compare.html').href);
 assert.equal(await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth>0)),true);
 await page.locator('input').press('ArrowRight');
 assert.equal(await page.locator('figure').evaluate(el=>el.style.getPropertyValue('--x')),'51%');
 for(const version of ['5','6','61']){
   await page.selectOption('nav select',version);
   for(const button of await page.locator('nav button').all()){
     await button.click();
     await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
     assert.equal(await page.locator('figure img').first().getAttribute('src').then(src=>src.startsWith('v'+version+'/')),true);
   }
 }
 await page.click('header a');
 await page.waitForSelector('#start:enabled');
 console.log('Photo, ultimate, comparison slider and standalone link OK');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
