'use strict';
let mode='home',hero=0,stage=0,hard=false,s,r,scene,last=0,action='',sound=true,audio,mouse=false;
const keys=new Set(),view={yaw:0,pitch:.205,zoom:5.95},roster=[...$('roster').children];
const key=()=>['fenghuo',stage,hero,Number(hard)].join('.');
function record(value){
 try{
   if(value)localStorage.setItem(key(),String(value));
   return Number(localStorage.getItem(key()));
 }catch{return 0}
}
function select(){
 roster.forEach((el,i)=>{
   el.classList.toggle('selected',hero===i);el.setAttribute('aria-pressed',hero===i);
   document.querySelectorAll('.art')[i].classList.toggle('current',hero===i);
 });
 $('name').textContent=heroes[hero].name;$('style').textContent=heroes[hero].style;
 $('stage').textContent='第'+['一','二','三'][stage]+'戰　'+stages[stage][0];
 $('hard').textContent=hard?'困難':'普通';
 $('record').textContent=record()?'最佳戰績　'+clock(record()):'';
}
roster.forEach((el,i)=>el.onclick=()=>{hero=i;select()});
$('prev').onclick=()=>{stage=(stage+2)%3;select()};
$('next').onclick=$('stage').onclick=()=>{stage=(stage+1)%3;select()};
$('hard').onclick=()=>{hard=!hard;select()};
for(let i=0;i<44;i++){
 let a=document.createElement('i');a.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*145+'%;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(5+Math.random()*6)+'s';
 $('embers').append(a);
}
select();
function beep(freq,end,duration,gain=.055,wave='sine'){
 if(!sound||!audio)return;
 let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
 o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(v).connect(audio.destination);o.start(t);o.stop(t+duration);
}
function events(){
 for(let e of s.events){
   if(e.kind==='hit'||e.kind==='slash')fx.push({...e,age:0,life:e.kind==='hit'?.43:.23});
   if(e.kind==='slash'&&e.count){beep(150,37,.32,.22);beep(920,140,.115,.026,'triangle')}
   if(['heavy','light','dash'].includes(e.kind))beep(454,64,.25,.039,'triangle');
   if(e.kind==='ouch')beep(127,32,.36,.12,'triangle');
   if(e.kind==='gong'){beep(236,220,1.5,.12);beep(351,349,1.8,.072);beep(498,476,1.12)}
 }
 s.events.length=0;
}
function toggleSound(){sound=!sound;$('sound').textContent='音效　'+(sound?'開':'關');beep(510,680,.22)}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
$('full').onclick=full;$('sound').onclick=toggleSound;
function stop(){
 keys.clear();mouse=false;action='';
 if(document.pointerLockElement)document.exitPointerLock();
}
function dialog(title,text,options,how=false){
 stop();$('overlay').hidden=false;$('headline').textContent=title;$('how').hidden=!how;
 $('bodytext').textContent=text;$('subtitle').textContent=heroes[hero].name+'　◇　'+stages[stage][0];
 $('options').replaceChildren();
 for(const [label,cb] of options){
   const b=document.createElement('button');b.textContent=label;b.onclick=cb;
   if(!$('options').children.length)b.className='primary';
   $('options').append(b);
 }
}
function home(){mode='home';stop();$('home').hidden=false;$('overlay').hidden=true;select()}
$('help').onclick=()=>{mode='help';dialog('操作指南','',[['返回',home]],true)};
function lock(){
 try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function pause(){
 if(mode!=='play')return;mode='paused';
 dialog('暫停',s.kills+' 擊破　／　'+clock(s.time),[['繼續戰鬥',resume],['重新出陣',start],['返回選將',home]],true);
}
function resume(){
 mode='play';$('overlay').hidden=true;last=performance.now();lock();audio?.resume();
}
function start(){
 if($('start').disabled)return;
 try{
   if(!r)r=createRenderer(canvas);
   if(window.AudioContext&&!audio)audio=new AudioContext();
   s=battle(hero,stage,hard);fx.length=0;
   Object.assign(view,{yaw:0,pitch:.205,zoom:5.95});scene=battlefield(r,s);
   $('home').hidden=true;resume();beep(160,43,.74,.2);
 }catch(e){mode='error';dialog('無法出陣',e.message,[['返回',home]])}
}
$('start').onclick=start;
function finish(){
 mode='end';let best=s.win&&(!record()||record()>s.time);
 if(best)record(s.time);
 const opts=[['再戰',start],['返回選將',home]];
 if(s.win&&stage<2)opts.unshift(['下一戰',()=>{stage++;start()}]);
 dialog(s.win?'大獲全勝':'兵敗沙場',(best?'新紀錄　':'')+clock(s.time)+'　／　'+s.kills+' 擊破　／　最高 '+s.peak+' 連擊',opts);
 beep(s.win?330:110,s.win?660:48,1.1,.14);
}
function target(){
 const goal=s.boss||s.zones.filter(c=>!c.taken).sort((a,b)=>distance(a,s.p)-distance(b,s.p))[0];
 if(goal)view.yaw=bearing(s.p,goal);
}
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 let k=e.code;
 if(k==='KeyM'&&!e.repeat)toggleSound();
 if(k==='KeyF'&&!e.repeat)full();
 if(mode!=='play'){
   if(e.repeat)return;
   if(mode==='paused'&&['KeyP','Escape'].includes(k))resume();
   else if(mode==='home'&&k==='Enter'&&document.activeElement.tagName!=='BUTTON')start();
   else if(mode==='home'&&['ArrowLeft','ArrowRight'].includes(k)){hero=(hero+(k==='ArrowRight'?1:2))%3;select()}
   else if(k==='Escape'&&mode!=='home')home();
   return;
 }
 e.preventDefault();keys.add(k);
 if(e.repeat)return;
 if(k==='KeyP'||k==='Escape')pause();
 if(k==='KeyR')target();
 if(k==='KeyQ')action='ult';if(k==='KeyK')action='heavy';
 if(k==='KeyJ')action='light';if(k==='Space'||k==='ShiftLeft')action='roll';
});
addEventListener('keyup',e=>keys.delete(e.code));
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{
 if(mode!=='play')return;
 if(!document.pointerLockElement)lock();
 if(e.button===0){mouse=true;action='light'}
 if(e.button===2)action='heavy';
};
addEventListener('mouseup',e=>{if(!e.button)mouse=false});
addEventListener('mousemove',e=>{
 if(mode!=='play'||(!document.pointerLockElement&&!e.buttons))return;
 view.yaw+=e.movementX*.0034;view.pitch=clamp(view.pitch+e.movementY*.002,.105,.83);
});
canvas.onwheel=e=>{view.zoom=clamp(view.zoom+Math.sign(e.deltaY)*.5,4.1,9)};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause()});
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function loop(now){
 const dt=min(.09,(now-last)/1000);last=now;
 if(mode==='play'){
   const held=k=>Number(keys.has(k)),x=held('KeyD')-held('KeyA'),z=held('KeyW')-held('KeyS');
   view.yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.8;
   const input={action,light:mouse||held('KeyJ'),dir:view.yaw+atan2(x,z),mag:hypot(x,z)};
   action='';
   for(let remain=dt;remain>0;remain-=1/90){s.tick(min(1/90,remain),input);input.action=''}
   events();scene();
   for(let u of s.units)fighter(r,s,u);
   fighter(r,s,s.p);r.render(s,view);drawHUD(s,r,view,dt);
   if(s.win||s.lost)finish();
 }
 requestAnimationFrame(loop);
}
Promise.all([$('earth').decode(),$('sky').decode(),$('brocade').decode()]).then(()=>{$('start').disabled=false}).catch(()=>{ $('record').textContent='材質載入失敗，請重新開啟離線版'; });
requestAnimationFrame(loop);
