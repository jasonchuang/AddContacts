'use strict';
let troops=300,rideOut=true,mode='home',hero=0,stage=0,hard=false,s,r,scene,effects,photoView,last=0,action='',sound=true,audio,mouse=false;
const keys=new Set(),view={yaw:0,pitch:.205,zoom:5.95},roster=[...$('roster').children];
const key=()=>['fenghuo-v62',troops,stage,hero,Number(hard)].join('.');
function record(value){
 try{
   if(value)localStorage.setItem(key(),String(value));
   return Number(localStorage.getItem(key()));
 }catch{return 0}
}
const briefings=[
 '擊敗守將後入圈，奪取東西兩營',
 '以連擊、重擊或衝鋒破壞三處糧車',
 '攔住三波金標騎兵，守住南方防線',
 '依西、北、東順序，在金圈內各守兩秒',
 '接應後在藍圈內按住 G 隨車至南渡口',
 '擊敗首位守將後，限時攻下另一翼',
 '踏入東西兩林布伏，回中軍金圈按右鍵擊鼓',
 '在東西金圈各按一次右鍵或 K 開閘',
 '守住糧倉，擊退三波金標縱火兵'
];
const stories=[
 ['關前暮鼓','日影落到虎牢關的垛口，聯軍的兩支先鋒卻遲遲沒有會師。斥候回報，東西兩營仍替呂布守著關門。','兩面軍旗已在關前展開。暮鼓止息，聯軍終於等到開關的號令。'],
 ['月下斷糧','雨打船篷，渡口的糧船正等著起錨。袁軍將最後一批軍糧分裝在三輛車上，顏良親自坐鎮碼頭。','天色微亮，空船順流而去。河北前軍只得拔營回撤。'],
 ['一橋之隔','橋南還有一列百姓沒有走遠，橋北已響起馬蹄聲。守住這段路，給最後一輛牛車多爭一刻。','南岸升起平安的白煙，渡河的人一個也沒有落下。'],
 ['東風三烽','周瑜在江心等候岸上的火訊。三座烽臺必須依序點亮，船隊才能趁東風穿過曹軍水寨。','三道火光映紅江面，江心鼓聲齊起。曹軍的船陣終於散開。'],
 ['逍遙津歸路','合肥城外，渡船即將解纜。一輛載著傷兵的車還困在東北角，車夫只敢跟著你的軍旗前進。','最後一名傷兵被抬上船。車夫回頭望了一眼空車，鬆開了手中的韁繩。'],
 ['雪嶺決勝','雪掩山徑，徐晃、張郃分守兩翼。只要一處失守，夏侯淵的援軍便會循著鼓聲合圍。','晨光照上雪嶺，兩翼烽煙俱滅。通往漢中的道路重新打開。'],
 ['林深鼓急','夏侯惇的先鋒沿山路追進谷中。兩支伏兵藏在東西林間，只等你親自傳令。兩翼就位後，趕回中軍金圈，按右鍵或 K 擊鼓。','鼓聲穿過煙霧，兩翼騎兵截斷了追兵。山坡上，最後一面軍旗也退進了暮色。'],
 ['漢水破堤','連日大雨，漢水暴漲。于禁的七處營寨都扎在北岸低地，龐德正催兵過橋。搶在援軍渡河前開啟兩座水閘，趁洪峰衝散敵陣時反攻。','七面軍旗倒入急流。援軍失去了渡口，樊城外只剩船槳劃水的聲音。'],
 ['隴道危糧','馬謖引兵上山，山下糧道空虛。王平派人來報，張郃已遣縱火兵分路進逼。第一波從西口來，第二波走東口，最後兩路夾擊。','最後一支火把熄滅了。王平在山口擂鼓收兵，糧車趁夜穿過街亭。']
];
const ordinal=i=>'第'+'一二三四五六七八九'[i]+'戰';
const talents=['迅捷連擊','橫掃範圍大','重擊威力高','衝鋒更快，絕技重置衝鋒','絕技召喚大範圍箭雨','快速連擊，絕技恢復體力'];
function select(){
 roster.forEach((el,i)=>{
   el.classList.toggle('selected',hero===i);el.setAttribute('aria-pressed',hero===i);
   document.querySelectorAll('.art')[i].classList.toggle('current',hero===i);
 });
 $('brief').textContent=briefings[stage];
 $('orders').textContent=briefings[stage]+(stage===4?'，抵達即過關。':'，最後擊敗'+enemyChief(stage,hero)+'。');
 $('talent').textContent=heroes[hero].skill+'　│　'+(heroes[hero].talent||talents[hero]);
 $('size').textContent='兵力　'+troops+' 人';
 $('ride').textContent=rideOut?'騎馬出陣':'步行出陣';
 $('ride').setAttribute('aria-pressed',rideOut);
 $('ride').title='點選切換出陣方式，戰場上按 E 上下馬';
 $('name').textContent=heroes[hero].name;$('style').textContent=heroes[hero].style+(heroes[hero].weapon?'　'+heroes[hero].weapon:'');
 $('stage').textContent=ordinal(stage)+'　'+stages[stage][0]+'  ▾';
 $('hard').textContent=hard?'困難':'普通';
 $('record').textContent=record()?'最佳戰績　'+clock(record()):'';
}
roster.forEach((el,i)=>el.onclick=()=>{hero=i;select()});
$('size').onclick=()=>{troops=troops===300?600:troops===600?1000:300;select()};
$('ride').onclick=()=>{rideOut=!rideOut;select()};
$('prev').onclick=()=>{stage=(stage+stages.length-1)%stages.length;select()};
$('next').onclick=()=>{stage=(stage+1)%stages.length;select()};
$('stage').onclick=()=>{
 mode='story';
 dialog('選擇劇本','',[['出陣',start],['返回選將',home]]);
 $('chapters').hidden=false;showStory(stage);
};
function showStory(i){
 stage=i;select();
 $('subtitle').textContent='烽 火 三 國　◇　戰 役 卷';
 $('chapterTitle').textContent=stages[i][0]+'　・　'+stories[i][0];
 const intro=stories[i][1].replace(stages[i][3],enemyChief(i,hero));
 $('chapterText').textContent=hero===13&&i===3?intro.replace('周瑜在江心等候岸上的火訊','你親自上岸傳遞火訊'):intro;
 $('objective').textContent=$('orders').textContent;
 [...$('chapters').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
}
stages.forEach(([name],i)=>{
 const b=document.createElement('button');
 b.textContent=ordinal(i)+'　'+name;
 b.onclick=()=>showStory(i);$('chapters').append(b);
});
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
   effects.emit(e);
   if(e.kind==='hit'&&e.rank)fx.push({...e,age:0,life:.54});
   if(e.kind==='step'&&e.hero){
     if(s.p.mounted){beep(155,57,.128,.15);rush(540,141,.146,.31)}
     else rush(280,80,.17,.18);
   }
   if(e.kind==='sluice'){beep(225,48,.58,.29);rush(780,170,.83,.21)}
   if(e.kind==='torrent')rush(1300,220,4,.45);
   if(e.kind==='drum'){beep(157,48,.88,.54);beep(240,80,.5,.17,'triangle');rush(440,70,.48,.38)}
   if(e.kind==='gale')rush(1650,220,.62,.24);
   if(e.kind==='charge'){beep(182,76,.62,.24);rush(356,1600,.76,.27)}
   if(e.kind==='order'||e.kind==='mount'){beep(257,312,.61,.1);beep(386,465,.42,.084)}
   if(e.kind==='ram'&&s.ramHits%4===1){beep(190,41,.195,.081);rush(873,182,.2,.129)}
   if(e.kind==='perfect'){beep(750,1180,.45,.14);beep(1498,2240,.36,.055);rush(1800,140,.55,.23)}
   if(e.kind==='slash'&&e.count){
     rush(2300,170,.27,e.strong?.62:.36,.74);
     if(e.finish){beep(108,29,.51,.34);rush(420,68,.64,.52)}
     beep(1610+s.beat%3*155,1380,.28,.037);
   }
   if(e.kind==='slash'&&e.count){beep(150,37,.32,.22);beep(920,140,.115,.026,'triangle')}
   if(['heavy','light','dash'].includes(e.kind))rush(e.kind==='heavy'?830:1430,117,.32,.31);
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
 $('bodytext').textContent=text;$('subtitle').textContent=(DUEL.a||heroes[hero].name)+'　◇　'+placeName(stage);
 $('options').replaceChildren();
 for(const [label,cb] of options){
   const b=document.createElement('button');b.textContent=label;b.onclick=cb;
   if(!$('options').children.length)b.className='primary';
   $('options').append(b);
 }
}
function home(){$('chapters').hidden=true;mode='home';stop();$('home').hidden=false;$('overlay').hidden=true;select()}
$('help').onclick=()=>{mode='help';dialog('操作指南','',[['返回',home]],true)};
function lock(){
 if(TOUCH.on)return; // 觸控沒有滑鼠可鎖
 try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function savePhoto(){
 drawScene(photoView);
 const link=document.createElement('a');
 link.href=canvas.toDataURL('image/png');
 link.download='烽火三國-'+s.config.name+'-'+placeName(s.stage)+'-'+Date.now()+'.png';
 link.click();
}
function closeUp(){
 Object.assign(photoView,{portrait:true,yaw:s.p.headYaw+Math.PI-.18,pitch:.02,center:s.p.headPos[1],zoom:s.hero===10?1.63:s.hero>=6?1.36:1.22});
}
function photo(front=false){
 photoView={...view,center:s.p.mounted?1.79:1.25};mode='photo';stop();
 if(front&&s.p.headPos)closeUp();
 $('photo').hidden=false;
}
function pause(){
 if(mode==='photo'){$('photo').hidden=true;mode='play'}

 if(mode!=='play')return;mode='paused';
 if(s.duel&&DUEL.online){dialog('暫停（對戰仍在進行）',DUEL.a+' 對 '+DUEL.b+'　／　'+clock(s.time)+'\n線上對戰不會暫停，對手仍可攻擊。',[['繼續',resume],['認輸離開',duelQuit]],true);return}
 if(s.duel){dialog('暫停',DUEL.a+' 對 '+DUEL.b+'　／　'+clock(s.time),[['繼續單挑',resume],...(DUEL.embedded&&DUEL.play?[]:[['重新開始',start]]),[DUEL.embedded?'離開（改由電腦決定勝負）':'離開',duelQuit]],true);return}
 dialog('暫停',s.kills+' 擊破　／　'+clock(s.time),[['繼續戰鬥',resume],['重新出陣',start],['返回選將',home]],true);
}
function resume(){
 mode='play';$('overlay').hidden=true;last=performance.now();if(!DUEL.watch)lock();audio?.resume();
}
function start(){
 $('chapters').hidden=true;
 if($('start').disabled)return;
 try{
   if(!r)r=createRenderer(canvas);

   s=duelBattle(DUEL);fx.length=0; // 一騎討場：只留兩位武將
   Object.assign(view,{yaw:0,pitch:TOUCH.on?TOUCH_TUNING.pitch:s.depot?.39:s.flood?.29:.205,zoom:TOUCH.on?TOUCH_TUNING.zoom:s.depot?7.6:s.flood?6.9:5.95});
   if(DUEL.online){view.yaw=s.p.yaw;s.message='開戰！';s.notice=1.4}scene=battlefield(r,s);effects=combatFX(r,s);
   $('home').hidden=true;resume();beep(160,43,.74,.2);
   if(DUEL.watch)duelPost({type:'duel3d-ready'});
 }catch(e){mode='error';duelPost({type:'duel3d-error',message:e.message});dialog('無法出陣',e.message,[['返回',home]])} // 外層收到 error 會改用平面單挑
}
$('start').onclick=start;
function finish(){
 if(s.duel)return duelFinish();
 mode='end';let best=s.win&&(!record()||record()>s.time);
 if(best)record(s.time);
 const opts=[['再戰',start],['返回選將',home]];
 if(s.win&&stage<stages.length-1)opts.unshift(['下一戰',()=>{stage++;select();start()}]);
 dialog(s.win?'大獲全勝':s.reason||'兵敗沙場',(best?'新紀錄　':'')+clock(s.time)+'　／　'+s.kills+' 擊破　／　最高 '+s.peak+' 連擊　／　友軍擊破 '+s.allyKills+(s.win?'\n'+stories[stage][2]:''),opts);
 beep(s.win?330:110,s.win?660:48,1.1,.14);
}
function target(){
 const goal=s.goal();
 if(goal)view.yaw=bearing(s.p,goal);
}
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 let k=e.code;
 if(k==='KeyM'&&!e.repeat)toggleSound();
 // 觀戰：玩家不操作，Esc 或空白鍵跳過
 if(DUEL.watch){if(!e.repeat&&(k==='Escape'||k==='Space'||k==='Enter'))duelSkip();e.preventDefault();return}
 if(mode==='photo'){
   if(e.repeat)return;
   if(k==='KeyS')savePhoto();
   if(k==='KeyC'&&s.p.headPos)closeUp();
   if(k==='KeyH')$('photo').hidden=!$('photo').hidden;
   if(k==='Escape'||k==='KeyV'){$('photo').hidden=true;resume()}
   if(k==='ArrowUp'||k==='ArrowDown'){photoView.portrait=false;photoView.center=clamp(photoView.center+(k==='ArrowUp'?.12:-.12),.48,3.14)}
   return;
 }
 if(mode==='play'&&(k==='KeyV'||k==='KeyC')&&!e.repeat){photo(k==='KeyC');return}

 if(k==='KeyF'&&!e.repeat)full();
 if(mode!=='play'){
   if(e.repeat)return;
   if(mode==='paused'&&['KeyP','Escape'].includes(k))resume();
   else if(mode==='home'&&k==='Enter'&&document.activeElement.tagName!=='BUTTON')start();
   else if(mode==='home'&&['ArrowLeft','ArrowRight'].includes(k)){hero=(hero+heroes.length+(k==='ArrowRight'?1:-1))%heroes.length;select()}
   else if(k==='Escape'&&mode!=='home')home();
   return;
 }
 e.preventDefault();keys.add(k);
 if(e.repeat)return;
 if(k==='KeyP'||k==='Escape')pause();
 if(k==='KeyR'||(k==='KeyG'&&s.cart&&s.points&&!s.cart.waiting))target();
 if(k==='KeyT'||k==='KeyY'){
   const camp=k==='KeyT'?s.map.home:s.map.enemy;
   if(distance(s.p,camp)>.1)view.yaw=bearing(s.p,camp);
 }
 if(k==='KeyE')action='mount';
 if(/^Digit[0-3]$/.test(k)&&!s.duel)s.commandTroops(Number(k.slice(-1)));
 if(k==='KeyQ')action='ult';if(k==='KeyK')action='heavy';
 if(k==='KeyJ')action='light';if(k==='Space'||k==='ShiftLeft')action='roll';
});
addEventListener('keyup',e=>keys.delete(e.code));
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{
 if(DUEL.watch)return; // 觀戰不操作
 if(mode!=='play')return;
 if(!document.pointerLockElement)lock();
 if(e.button===0){mouse=true;action='light'}
 if(e.button===2)action='heavy';
};
addEventListener('mouseup',e=>{if(!e.button)mouse=false});
addEventListener('mousemove',e=>{
 if(mode==='photo'&&e.buttons){
   photoView.yaw+=e.movementX*.008;
   photoView.pitch=clamp(photoView.pitch+e.movementY*.005,-.17,1.15);return;
 }
 if(mode!=='play'||(!document.pointerLockElement&&!e.buttons))return;
 view.yaw+=e.movementX*.0034;view.pitch=clamp(view.pitch+e.movementY*.002,.105,.83);
});
canvas.onwheel=e=>{
 if(mode==='photo'){photoView.zoom=clamp(photoView.zoom+Math.sign(e.deltaY)*.27,1.08,11);return}
 view.zoom=clamp(view.zoom+Math.sign(e.deltaY)*.5,4.1,9)};
// 觀戰不因失去焦點而暫停（嵌在三國畫面裡，焦點常在外層）
// 線上對戰也不因失去焦點而暫停（對戰不會停，跳出暫停選單反而擋住畫面）
document.addEventListener('pointerlockchange',()=>{if(mode==='play'&&!document.pointerLockElement&&!DUEL.watch&&!DUEL.online)pause()});
addEventListener('blur',()=>{if(!DUEL.watch&&!DUEL.online)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!DUEL.watch&&!DUEL.online)pause()});
function drawScene(camera){
 scene();
 const cs=cos(camera.yaw),sn=sin(camera.yaw);
 const sideLimit=innerWidth/innerHeight/lens();
 const range=camera.zoom+(camera.center==null?s.p.ride*1.81:0);
 const detailBudget=s.scale===1000?26:40;
 const nearby=[];
 for(let u of s.units){
   const dx=u.x-s.p.x,dz=u.z-s.p.z,z=dx*sn-dz*cs,x=dx*cs+dz*sn;
   const depth=z+range;
   if(camera.portrait&&dx*dx+dz*dz<5)continue;
   if(depth< -2||abs(x)>max(0,depth)*sideLimit+4)continue;
   if(camera.center==null&&depth<range-.9&&abs(x)<(s.depot&&u.mounted?2.45:1.05)&&z<-.95)continue;
   const d=dx*dx+dz*dz;
   const cameraDist=x*x+depth*depth;
   if(u.rank||u.target===s.p&&u.wind||camera.center!=null&&d<64)fighter(r,s,u);
   else if(d<144||cameraDist<144)nearby.push({u,score:cameraDist+.6*d});
   else formation(r,s,u,d>520);
 }
 nearby.sort((a,b)=>a.score-b.score);
 for(let i=0;i<nearby.length;i++){
   const u=nearby[i].u;
   if(i<detailBudget)fighter(r,s,u);
   else formation(r,s,u,false);
 }
 volleys(r,s);
 fighter(r,s,s.p);
 effects.paint(camera);r.render(s,camera);
}
function loop(now){
 const raw=(now-last)/1000,dt=min(.09,raw);last=now;
 touchTick(dt,raw);
 if(mode==='photo'){
   ctx.clearRect(0,0,innerWidth,innerHeight);
   drawScene(photoView);
 }
 // 線上對戰暫停時遊戲照跑（只是不接受操作）
 const onlinePaused=DUEL.online&&mode==='paused'&&s&&!s.win&&!s.lost;
 if(mode==='play'||onlinePaused){
   const held=k=>Number(!onlinePaused&&keys.has(k)),x=held('KeyD')-held('KeyA')+(onlinePaused?0:TOUCH.x),z=held('KeyW')-held('KeyS')+(onlinePaused?0:TOUCH.z);
   view.yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.8;
   if(onlinePaused){action='';mouse=false}
   const input=s.script?duelDirect(s,dt):{action,follow:held('KeyG'),light:mouse||TOUCH.light||held('KeyJ'),dir:view.yaw-TOUCH.off+atan2(x,z),mag:hypot(x,z)};
   action='';
   for(let remain=dt;remain>0;remain-=1/90){s.tick(min(1/90,remain),input);input.action=''}
   if(DUEL.online)duelOnlineTick(s);
   // 測試用：window.__noRender 時只跑遊戲邏輯不繪圖（GitHub 的機器用軟體繪圖很慢）
   if(!window.__noRender){events();drawScene(view);drawHUD(s,r,view,dt,held('Tab'))}
   if(s.win||s.lost)finish();
 }
 music.sync();
 requestAnimationFrame(loop);
}
Promise.all([$('earth').decode(),$('sky').decode(),$('brocade').decode(),$('materials').decode(),$('faces').decode(),$('lords').decode(),$('river').decode()]).then(()=>{$('start').disabled=false;duelIntro()}).catch(()=>{ $('record').textContent='材質載入失敗，請重新開啟離線版';duelPost({type:'duel3d-error',message:'材質載入失敗'}); });
touchInit();
requestAnimationFrame(loop);

// ---------- 一騎討場 ----------
// 開場：先顯示對陣與操作說明，按「開戰」（使用者操作）後才鎖定滑鼠、播放音樂
function duelIntro(){
 mode='intro';$('home').hidden=true;
 hero=Math.max(0,duelLook(DUEL.a,DUEL.theme).i);stage=DUEL.field;
 if(DUEL.watch){start();return} // 觀戰：直接開演（成功後送出 duel3d-ready）
 if(DUEL.online){
   // 線上對戰：報到後等對手，兩邊都到了自動開戰
   dialog(DUEL.a+'　對　'+DUEL.b,'線上對戰　第 '+DUEL.round+' 場\n等待對手進場……（對手是另一位玩家，不會暫停）'+(TOUCH.on?'':'\n滑鼠左鍵輕擊、右鍵重擊、空白鍵閃避、Q 絕技、E 上下馬。'),[['離開',duelQuit]],true);
   duelPost({type:'duel3d-ready'});
   $('subtitle').textContent='線上一騎討　◇　'+placeName(stage);
   duelOnlineJoin(()=>{start()}).catch(e=>{mode='error';duelPost({type:'duel3d-error',message:e.message});dialog('無法連線',e.message,[['返回',duelQuit]])});
   return;
 }
 const tip=TOUCH.on?'':DUEL.play?'對手會連擊、重擊、衝鋒與閃避，看到紅圈轉金時按空白鍵閃避，再按右鍵反擊。':'';
 dialog(DUEL.a+'　對　'+DUEL.b,'一騎討：擊倒對方武將即勝。'+(TOUCH.on?'':DUEL.ride?'騎馬出陣，按 E 可下馬步戰。':'步行出陣，按 E 可上馬。')+tip,[['開　戰',start]],true);
 duelPost({type:'duel3d-ready'});
 $('subtitle').textContent='一騎討　◇　'+placeName(stage);
}
function duelFinish(){
 mode='end';clearTimeout(duelTimer);
 if(DUEL.online)duelOnlineEnd(s);
 const res=duelResult(s);if(s.reason)res.reason=s.reason;duelPost(res);
 const win=res.winner==='a';
 if(DUEL.online){
   dialog(win?DUEL.a+' 勝！':DUEL.b+' 勝',(s.reason?s.reason+'　／　':'')+(win?'擊倒了 ':'敗給了 ')+DUEL.b+'　／　'+clock(s.time)+'　／　剩餘體力 '+res.hpA+'%',[[DUEL.embedded?'返回等候室':'結束',()=>duelPost({type:'duel3d-close'})]]);
   beep(win?330:110,win?660:48,1.1,.14);
   return;
 }
 const opts=[['再戰',start]];
 if(DUEL.embedded)opts.unshift(['返回戰場',()=>duelPost({type:'duel3d-close'})]);
 if(DUEL.embedded&&DUEL.play)opts.pop(); // 親自出戰：勝負算進三國的戰局，不能重打
 if(DUEL.watch){opts[opts.length-1]=['重看',start];if(DUEL.embedded)duelTimer=setTimeout(()=>duelPost({type:'duel3d-close'}),DUEL_TUNING.closeDelay)}
 dialog(win?DUEL.a+' 勝！':DUEL.b+' 勝',(win?'擊倒了 ':'敗給了 ')+DUEL.b+'　／　'+clock(s.time)+'　／　剩餘體力 '+res.hpA+'%',opts);
 $('subtitle').textContent='一騎討　◇　'+placeName(stage);
 beep(win?330:110,win?660:48,1.1,.14);
}
let duelTimer=0;
// 觀戰跳過：直接關閉（勝負三國早已算好）
function duelSkip(){
 clearTimeout(duelTimer);
 duelPost({type:'duel3d-close',skipped:mode!=='end'});
}
function duelQuit(){
 if(DUEL.online)duelOnlineForfeit();
 duelPost({type:'duel3d-quit',a:DUEL.a,b:DUEL.b});
 if(!DUEL.embedded&&!DUEL.online)duelIntro();
}
