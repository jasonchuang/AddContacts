'use strict';
// Audio starts inside a user gesture. One looping source and a short fade-out
// may overlap. Version tokens prevent a slow decode from reviving an old cue.
const music=(()=>{
 const button=$('music'),cache=new Map();
 let enabled=true,unlocked=false,active=null,requested='',revision=0,failed=false;
 let master,analyser,levelTarget;
 try{enabled=localStorage.getItem('fenghuo.music')!=='off'}catch{}
 const titles={home:'雲上初晴',ride:'風過關山',lake:'夜渡',storm:'雷動'};
 function label(){
   button.textContent=failed?'音樂　重試':!unlocked&&enabled?'♫ 播放音樂':enabled?'音樂　開':'音樂　關';
   button.title=(titles[requested]||'背景音樂')+'　B 開關音樂';
   button.setAttribute('aria-pressed',String(enabled&&unlocked&&!failed));
 }
 function unlock(){
   if(!window.AudioContext){failed=true;label();return}
   try{
     audio??=new AudioContext();
     if(!master){
       master=audio.createGain();analyser=audio.createAnalyser();
       master.connect(analyser);analyser.connect(audio.destination);
     }
     if(audio.state!=='running')audio.resume().catch(()=>{failed=true;label()});
     unlocked=true;failed=false;label();sync();
   }catch{failed=true;label()}
 }
 function track(){
   if(mode==='end'||mode==='home'||mode==='help'||mode==='story'||!s)return 'home';
   return s.boss?'storm':[1,4,5,6,7].includes(stage)?'lake':'ride';
 }
 function decode(name){
   if(!cache.has(name)){
     // 網頁版：配樂讀獨立的 mp3，不內嵌 base64
     cache.set(name,fetch('assets/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).catch(e=>{cache.delete(name);throw e}));
   }
   return cache.get(name);
 }
 function fadeOut(){
   if(!active)return;
   const t=audio.currentTime,{node,level}=active;
   level.gain.cancelScheduledValues(t);
   level.gain.setTargetAtTime(0,t,.082);
   node.stop(t+.52);active=null;
 }
 function sync(){
   if(!unlocked||!master)return;
   const name=enabled&&!failed?track():'';
   const volume=document.hidden||!enabled?0:mode==='paused'||mode==='photo'?.135:mode==='play'?.49:.57;
   if(levelTarget!==volume){
     levelTarget=volume;
     master.gain.setTargetAtTime(volume,audio.currentTime,.045);
   }
   if(name===requested)return;
   requested=name;const token=++revision;label();
   if(!name){fadeOut();return}
   decode(name).then(buffer=>{
     if(token!==revision)return;
     fadeOut();
     const node=audio.createBufferSource(),level=audio.createGain();
     node.buffer=buffer;node.loop=true;node.connect(level);level.connect(master);
     level.gain.value=0;level.gain.setTargetAtTime(1,audio.currentTime,.116);
     node.onended=()=>{node.disconnect();level.disconnect()};
     node.start();active={node,level,name};
   }).catch(()=>{
     if(token!==revision)return;
     failed=true;requested='';fadeOut();label();
   });
 }
 function toggle(){
   enabled=!unlocked||failed||!enabled;
   try{localStorage.setItem('fenghuo.music',enabled?'on':'off')}catch{}
   unlock();
   if(mode==='play'||mode==='paused'||mode==='photo'){
     const notice=$('musicNotice');
     notice.textContent=failed?'音樂暫時無法播放':enabled?'♫　'+titles[track()]:'音樂已關閉';
     notice.hidden=false;clearTimeout(toggle.hide);
     toggle.hide=setTimeout(()=>{notice.hidden=true},1550);
   }
 }
 button.onclick=toggle;
 addEventListener('click',e=>{
   if(e.target!==button&&(!unlocked||audio?.state==='suspended'))unlock();
 },true);
 addEventListener('keydown',e=>{
   if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return;
   if(e.code==='KeyB'){toggle();return}
   if(e.target===button&&['Enter','Space'].includes(e.code))return;
   if(!unlocked||audio?.state==='suspended')unlock();
 },true);
 document.addEventListener('visibilitychange',sync);
 label();
 return {sync,get name(){return active?.name},get analyser(){return analyser}};
})();
