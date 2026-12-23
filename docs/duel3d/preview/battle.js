'use strict';
const TAU=Math.PI*2, {sin,cos,hypot,atan2,abs,min,max,sqrt}=Math;
const clamp=(x,l,h)=>min(h,max(l,x)), wrap=a=>atan2(sin(a),cos(a));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>atan2(b.x-a.x,a.z-b.z);
const heroes=[
 {name:'趙雲',style:'銀槍疾風',skill:'龍騰四海',speed:8.6,rate:1.23,reach:3.95,power:1,hp:235,cloth:0x007882,steel:0xb3bac1},
 {name:'關羽',style:'偃月橫掃',skill:'青龍破陣',speed:7.1,rate:.93,reach:4.75,power:1.23,hp:255,cloth:0x16734c,steel:0xb89b61},
 {name:'張飛',style:'蛇矛重擊',skill:'雷震長坂',speed:7.4,rate:.88,reach:4.15,power:1.5,hp:290,cloth:0x9c3321,steel:0x737888},
 {name:'馬超',style:'西涼鐵騎',skill:'疾風踏雪',speed:9,rate:1.12,reach:4.3,power:1.07,hp:245,cloth:0x164e9d,steel:0xdbac59},
 {name:'黃忠',style:'百步穿楊',skill:'千羽落霞',speed:7,rate:.99,reach:4.22,power:1.17,hp:250,cloth:0xc0611c,steel:0xad7148},
 {name:'姜維',style:'天水麒麟',skill:'星落九霄',speed:8.5,rate:1.31,reach:3.88,power:.96,hp:230,cloth:0x692e8e,steel:0x8294ab},
 {name:'袁紹',style:'河北雄主',skill:'四世三公',speed:7.6,rate:1.05,reach:4.55,power:1.14,hp:260,cloth:0xc98c26,steel:0xead299,
  talent:'絕技治療周圍友軍',weapon:'金鑾槊',size:1.12,coat:0xedd4a3,faceWidth:.297,accent:0xffdc69},
 {name:'曹操',style:'魏武揮鞭',skill:'倚天鎮軍',speed:8,rate:1.19,reach:3.92,power:1.13,hp:255,cloth:0x273978,steel:0x63759a,
  talent:'絕技重創敵將',weapon:'倚天劍',size:1.1,coat:0x302e37,faceWidth:.287,accent:0x85afff},
 {name:'孫權',style:'江東之主',skill:'江潮連破',speed:8.8,rate:1.27,reach:4.15,power:1.03,hp:240,cloth:0xe45119,steel:0xba783f,
  talent:'絕技後攻速提升六秒',weapon:'江東戰刀',size:1.09,coat:0xb16c35,faceWidth:.285,accent:0x53f0e3},
 {name:'董卓',style:'西涼霸主',skill:'崩山裂地',speed:6.6,rate:.84,reach:4.52,power:1.56,hp:320,cloth:0x562147,steel:0x8a6546,
  talent:'絕技命中吸取體力',weapon:'破山鉞',size:1.175,coat:0x534030,faceWidth:.333,accent:0xe594ff},
 {name:'呂布',style:'天下飛將',skill:'飛戟震天',speed:8.15,rate:1.02,reach:4.95,power:1.36,hp:275,cloth:0xad1825,steel:0x4a4146,
  talent:'大範圍絕技，末擊威力高',weapon:'方天畫戟',size:1.18,coat:0xad3f24,faceWidth:.3,accent:0xff5941},
 {name:'劉備',style:'仁德之主',skill:'桃園同心',speed:8.35,rate:1.24,reach:4.1,power:1.12,hp:265,cloth:0x167648,steel:0x8ba990,
  talent:'絕技護身，六秒內減傷',weapon:'雙股劍',size:1.11,coat:0xe8dec6,faceWidth:.296,accent:0x67ffc2},
 {name:'諸葛亮',style:'臥龍軍師',skill:'八陣長風',speed:7.8,rate:1.08,reach:5.2,power:1.05,hp:225,cloth:0x76a9c7,steel:0xd7e5ed,
  talent:'重擊扇出遠距離風刃',weapon:'白羽扇',size:1.1,coat:0xb2ada1,faceWidth:.278,accent:0xb0faff},
 {name:'周瑜',style:'江東都督',skill:'赤焰連營',speed:8.5,rate:1.18,reach:4.23,power:1.09,hp:245,cloth:0xb82719,steel:0xa0b0c4,
  talent:'重擊點火，絕技擴大火場',weapon:'赤霄劍',size:1.115,coat:0x664034,faceWidth:.281,accent:0xff8224}
];
function randomStream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// Twelve cross sections describe both the playable boundary and the maps.
// Each pair gives distances west/east from the road at 12-step intervals.
function battlefieldPlan(stage){
 const profiles=[
   [[25,25],[38,37],[57,42],[59,54],[74,67],[65,76],[50,59],[62,52],[72,66],[55,59],[40,47],[27,26]],
   [[23,24],[40,46],[66,45],[58,62],[67,73],[52,60],[68,46],[76,59],[59,68],[41,64],[36,44],[25,26]],
   [[20,27],[39,38],[52,63],[66,73],[57,58],[44,47],[49,44],[66,59],[74,56],[60,69],[35,49],[25,23]],
   [[24,26],[41,51],[62,68],[72,55],[56,46],[48,59],[63,76],[75,62],[64,49],[48,43],[38,50],[28,25]],
   [[21,29],[39,52],[48,68],[64,74],[55,59],[73,53],[78,62],[60,71],[47,65],[57,49],[41,37],[26,22]],
   [[28,20],[43,38],[69,54],[78,65],[61,72],[47,55],[45,46],[53,63],[67,77],[56,65],[44,37],[22,25]],
   [[24,22],[38,35],[62,49],[54,63],[46,52],[64,60],[68,58],[51,69],[57,62],[53,42],[39,36],[23,25]],
   [[24,25],[37,40],[54,57],[66,69],[75,65],[65,74],[56,62],[61,54],[59,64],[50,58],[42,38],[24,25]],
   [[23,22],[37,39],[57,53],[54,65],[45,50],[38,43],[52,47],[66,58],[57,60],[46,54],[38,46],[24,23]]
 ];
 const rows=profiles[stage],north=-56,south=76;
 const sides=[-1,1].map((sign,k)=>rows.map((row,i)=>({x:sign*row[k],z:north+i*12})));
 function edge(z,k){
   const t=clamp((z-north)/12,0,rows.length-1),i=min(rows.length-2,Math.floor(t));
   return (k?1:-1)*(rows[i][k]+(rows[i+1][k]-rows[i][k])*(t-i));
 }
 function confine(u){
   u.z=clamp(u.z,north,south);
   if(abs(u.x)>20)u.x=clamp(u.x,edge(u.z,0),edge(u.z,1));
 }
 const home={name:'我軍本陣',x:0,z:63,ally:true},enemy={name:'敵軍本陣',x:0,z:-43,ally:false};
 return {north,south,sides,edge,confine,home,enemy,bridges:[[-36,3.2],[0,8],[36,3.2]],bases:[enemy,home],radius:9};
}
const stages=[
 ['虎牢關','西涼先鋒','華雄','呂布'],
 ['官渡口','河北前軍','文醜','顏良'],
 ['長坂坡','虎豹騎','曹純','張遼'],
 ['赤壁','水師前軍','蔡瑁','曹操'],
 ['合肥','逍遙津','李典','張遼'],
 ['定軍山','漢中守軍','張郃','夏侯淵'],
 ['博望坡','夏侯前軍','李典','夏侯惇'],
 ['水淹七軍','樊城援軍','龐德','于禁'],
 ['街亭之戰','隴右前軍','郭淮','張郃']
];
const createMission=typeof module==='undefined'?mission:require('./missions.js');
const createArmies=typeof module==='undefined'?armies:require('./army.js').armies;
function enemyChief(stage,hero){
 const chief=stages[stage][3];
 if(chief!==heroes[hero].name)return chief;
 return stage===0?'董卓':'曹仁';
}
function battle(hero=0,stage=0,hard=false,scale=300,mounted=false) {
 const rand=randomStream(1325+stage), config=heroes[hero], factor=(hard?1.32:1)*[1,1.12,1.24,1.12,1.12,1.17,1.16,1.14,1.13][stage];
 let id=0;
 function soldier(x,z,rank,hp,name=''){
   return {x,z,rank,hp,name,id:id++,max:hp,yaw:Math.PI,pace:0,step:rand()*6,
   vx:0,vz:0,stun:0,flash:0,dying:0,cool:rand()*1.3+.6,wind:0,swing:0,move:null,
   lift:0,vy:0,flinch:0,lean:0,drive:0,stride:0,twist:0,ally:false,kind:"foot",mounted:false,ride:0,think:0,lane:2,slotX:0,slotZ:0};
 }
 const p=soldier(0,29,-1,config.hp,config.name);p.yaw=0;p.ally=true;p.mounted=mounted;p.ride=Number(mounted);
 const s={p,hero,stage,terrain:[0,1,2,1,0,2,0,2,0][stage],hard,config,scale,shots:[],losses:0,allyKills:0,
   orderId:0,command:'分兵進攻',charge:0,chargeCD:0,mountCD:0,shield:0,blazes:[],haste:0,stampede:0,ramHits:0,ramCount:0,units:[],zones:[],time:0,events:[],rage:35,chain:0,
   peak:0,combo:0,decay:0,kills:0,dodge:0,roll:0,safe:0,quake:0,red:0,freeze:0,points:0,
   boss:null,win:false,lost:false,order:'擊敗兩翼守將，奪取軍旗',notice:0,buffer:0,
   focus:0,riposte:0,impact:0,finisher:0,parries:0,beat:0};
 function spawn(x,z,rank=0,name=''){
   let u=soldier(x,z,rank,Math.round(([60,330,1230][rank]+rand()*10)*factor),name);
   s.units.push(u);return u;
 }
 function squad(x,z,w,h){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)spawn(x+(i-(w-1)/2)*1.45+rand()*.65,z-j*1.6+rand()*.6);
 }
 for(let side of [-1,1]){
   const x=side*(s.terrain===2?21:25), z=stage===1?side*7+3:stage===3?10:stage===4?-12:stage===5?-14:stage===6?6:stage===7?-9:stage===8?-15:-2;
   const guard=spawn(x,z,1,side===1?stages[stage][2]:['李肅','淳于瓊','夏侯恩','張允','樂進','徐晃','于禁','董衡','魏軍校尉'][stage]);
   guard.lane=s.zones.length;
   s.zones.push({x,z,guard,hold:0,contested:false,name:side===1?'東營':'西營',taken:false});

 }
 s.map=battlefieldPlan(stage);
 s.chief=enemyChief(stage,hero);
 const task=createMission(s,spawn,squad,announce,event);
 const army=createArmies(s,rand,spawn,event,travel,confine,factor);
 army.deploy();s.commandTroops=army.command;
 function announce(str){s.message=str;s.notice=2.8;s.events.push({kind:'gong'})}
 function capture(dt){
   for(const c of s.zones){
     let friends=0,foes=0;
     for(const u of s.units)if(u.hp&&(c.x-u.x)**2+(c.z-u.z)**2<36)u.ally?friends++:foes++;
     c.contested=foes>friends;
     const close=distance(c,p)<6;
     if(c.taken){
       if(close&&!c.contested)p.hp=min(p.max,p.hp+dt*3);
       continue;
     }
     if(c.guard.hp>0)continue;
     c.hold=close?1:clamp(c.hold+(friends>=3&&!c.contested?.25:-.15)*dt,0,1);
     if(c.hold<1)continue;
     army.reinforcements(c);
     c.taken=true;s.points++;task.reward();
     announce((close?'':'友軍奪下')+c.name+'　體力回復');
     if(s.points===2)task.boss();
     else squad(-Math.sign(c.x)*12,-9,5,2);
   }
 }
 function event(kind,u,extra={}){s.events.push({kind,x:u.x,z:u.z,...extra})}
 function travel(u,angle,speed,dt){
   if(s.terrain===2&&abs(u.z-10)<5&&!s.map.bridges.some(([x,w])=>abs(u.x-x)<=w))speed*=.54;
   u.x+=sin(angle)*speed*dt;u.z-=cos(angle)*speed*dt}
 function confine(u){s.map.confine(u)}
 function hurt(u,damage,force,heavy){
   // 觀戰：傷害照三國算好的劇本（每回合只算一次，其餘的命中不扣血）
   if(s.script){const d=s.script.take(u);if(d==null)return;damage=d}
   if(u.duelist&&!duelHurt(s,u,heavy))return;
   // 線上對戰：傷害送給對方扣血，這裡只演出被打中的樣子
   if(u.remote){
     const shown=duelNetHit(s,u,damage,heavy),ang=bearing(p,u);
     u.flash=.095;u.flinch=heavy?.32:.21;u.lean=sin(ang-u.yaw);
     s.chain++;s.peak=max(s.peak,s.chain);s.decay=2.6;
     if(p.move?.type!=='ult')s.rage=min(100,s.rage+5);
     event('hit',u,{damage:shown,heavy,rank:u.rank,angle:ang,y:u.lift+1.24});
     return;
   }
   const a=bearing(p,u);u.hp=max(0,u.hp-damage);u.flash=.095;
   const impulse=u.rank?force*.22:force;
   u.lean=sin(a-u.yaw+.63*u.id);
   u.flinch=heavy?.32:.21;
   if(!u.rank&&heavy&&force>=10)u.vy=5.7+rand()*1.7;
   u.vx=sin(a)*impulse;u.vz=-cos(a)*impulse;
   if(!u.rank||heavy&&u.rank===1){
     u.stun=heavy?.54:.29;u.wind=0;u.cool=max(u.cool,.35);
   }
   s.chain++;s.peak=max(s.peak,s.chain);s.decay=2.6;
   if(p.move?.type!=='ult')s.rage=min(100,s.rage+(u.rank?5:2.3));
   if(!u.hp){
     u.wind=0;u.swing=0;s.kills++;u.dying=.001;u.vx+=sin(a)*6;u.vz-=cos(a)*6;
     u.vy=max(u.vy,heavy?4.7:2.5);
     if(u===s.boss)s.win=true;
   }
   event('hit',u,{damage,heavy,rank:u.rank,angle:a,y:u.lift+1.24});
 }
 function attack(type,input){
   const ult=type==='ult',heavy=type==='heavy';
   if(ult){
     if(hero===11)s.shield=6;
     if(hero===3)s.chargeCD=0;
     if(hero===5)p.hp=min(p.hp+48,p.max);
     if(hero===6)for(const u of s.units){
       if(u.ally&&u.hp>0&&distance(p,u)<=18)u.hp=min(u.max,u.hp+45);
     }
     s.rage=0;s.safe=1.86;announce(s.config.skill);
   }
   if(input.mag)p.yaw=input.dir;
   let best=config.reach+1,target;
   for(const u of s.units)if(!u.ally&&u.hp>0){
     const d=distance(u,p)+abs(wrap(bearing(p,u)-p.yaw))*(input.mag?1.6:.78);
     if(d<best){best=d;target=u}
   }
   if(target&&!p.mounted)p.yaw=bearing(p,target);
   const n=s.combo,counter=heavy&&s.riposte>0;
   if(counter){s.riposte=0;s.safe=.68;s.message='回馬破陣';s.notice=.85}
   const spin=n===3||ult||(heavy&&n>=2)||counter;
   const duration=ult?1.86:(counter?.56:heavy?.76:spin?.64:[.4,.43,.48][n])/(config.rate*(s.haste?1.35:1));
   const impact=ult?.16:counter?.34:heavy?.5:spin?.44:[.36,.4,.43][n];
   p.move={type,n,spin,duration,t:0,hits:0,face:p.yaw,impact,counter,drained:0};
   s.combo=type==='light'?(n+1)%4:0;s.comboTime=duration+.52;
   event(type,p);
 }
 function advanceMove(dt){
   const m=p.move, ult=m.type==='ult',heavy=m.type==='heavy',strong=m.spin||heavy;
   m.t+=dt;
   const f=m.t/m.duration;
   const dash=clamp((f-m.impact+.18)/.32,0,1);
   travel(p,m.face,sin(Math.PI*dash)*(m.counter?14:ult?4:heavy?5.8:m.n===2?8:3.6),dt);
   if(m.hits<(ult?6:1)&&f>=m.impact+(ult?.14*m.hits:0)){
     m.hits++;
     let count=0;
     const gale=hero===12&&heavy&&!m.counter;
     const range=ult?(hero===4?16:hero===5?10:hero===10||hero===12?12:8.8):gale?14:m.counter?6.75:config.reach+(p.mounted?1.08:0)+(heavy?.85:m.spin?.52:0);
     task.strike?.(range,ult?59:heavy?96:56);
     if(gale)event('gale',p,{yaw:m.face});
     if(hero===13&&(heavy||ult&&m.hits===1)){
       const offset=ult?0:3.5;
       s.blazes.push({x:p.x+sin(m.face)*offset,z:p.z-cos(m.face)*offset,
         radius:ult?10:4.7,time:ult?4:2.5,next:0});
     }
     for(const u of s.units)if(!u.ally&&u.hp>0&&distance(u,p)<range){
       if(gale&&distance(u,p)>2.7&&abs(wrap(bearing(p,u)-m.face))>1.03)continue;
       if(ult&&hero===4)event('volley',u);
       if(!p.mounted&&!m.spin&&distance(u,p)>1.25&&abs(wrap(bearing(p,u)-m.face))>(heavy?2.2:1.78))continue;
       const burst=hero===10&&m.hits===6?225:m.hits===6?138:44;
       const dmg=ult?burst*(hero===7&&u.rank?1.6:1):Math.round((m.counter?165:heavy?74+13*m.n:m.spin?59:31+4*m.n)*config.power);
       hurt(u,Math.round(dmg*(u.kind==="shield"&&!strong?.58:1)),gale?24:ult&&m.hits<6?1:strong?12:3.2,strong);count++;
     }
     if(ult&&hero===9&&count){
       const heal=min(60-m.drained,count*4);
       m.drained+=heal;p.hp=min(p.max,p.hp+heal);
     }
     const finish=m.counter||ult&&m.hits===6||m.spin&&!ult;
     event('slash',p,{yaw:m.face,range,spin:m.spin,strong,flip:m.n%2,ult,count,finish});
     if(count){
       s.quake=finish?.17:strong?.09:.045;s.freeze=finish?.074:strong?.045:.027;
       s.impact=finish?1:strong?.6:.3;s.beat++;
       if(finish)s.finisher=.32;
     }
   }
   if(f>=1){
     if(ult&&hero===8)s.haste=6;
     p.move=null;
   }
 }
 function enemy(u,dt){
   u.pace=0;
   for(let k of ['stun','cool','flash','swing','flinch'])u[k]=max(0,u[k]-dt);
   if(u.lift>0||u.vy>0){
     u.vy-=21*dt;u.lift=max(0,u.lift+u.vy*dt);
     if(!u.lift){event('land',u);u.vy=0}
   }
   u.x+=u.vx*dt;u.z+=u.vz*dt;u.vx*=Math.exp(-6*dt);u.vz*=Math.exp(-6*dt);
   if(!u.hp){u.dying+=dt;return}
   if(u.stun>0||u.lift>0)return;
   army.think(u,dt);
 }
 function mount(){
   if(s.mountCD>0||s.roll||s.charge||p.move?.type==='ult')return;
   p.mounted=!p.mounted;s.mountCD=.58;s.combo=0;p.move=null;
   event('mount',p);s.message=p.mounted?'策馬出陣　空白鍵衝鋒':'下馬步戰　空白鍵閃避';s.notice=1.32;
 }
 function charge(dt){
   p.pace=1;
   travel(p,p.yaw,hero===3?28:23,dt);task.strike?.(2.3,hero===3?200:124,true);p.step+=dt*18;
   for(const u of s.units){
     if(!u.hp||u.ally||u.trampled===s.stampede)continue;
     if((u.x-p.x)**2+(u.z-p.z)**2>5.3)continue;
     u.trampled=s.stampede;s.ramHits++;s.ramCount++;
     hurt(u,hero===3?148:u.rank?83:96,17,true);s.impact=.63;s.quake=.08;
     event('ram',u);
   }
 }
 s.tick=(dt,i)=>{
   if(s.win||s.lost)return;
   if(i.command!=null)army.command(i.command);
   if(i.action==='heavy'&&task.interact?.())s.buffer=0;
   else if(i.action==='mount')mount();
   else if(i.action){s.pending=i.action;s.buffer=i.action==='ult'?.62:.36}
   s.impact*=Math.exp(-12*dt);
   s.focus=max(0,s.focus-dt);
   if(s.focus>0)dt*=.35;
   if(s.freeze>0){s.freeze-=dt;return}
   s.time+=dt;
   for(const k of ['shield','haste','charge','mountCD','chargeCD','roll','dodge','safe','notice','red','decay','buffer','comboTime','riposte','finisher'])if(s[k]>0)s[k]=max(0,s[k]-dt);
   p.flinch=max(0,p.flinch-dt);
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.vx*=Math.exp(-10*dt);p.vz*=Math.exp(-10*dt);
   s.quake*=Math.exp(-10*dt);
   if(!s.decay)s.chain=0;if(!s.comboTime)s.combo=0;
   p.ride=clamp(p.ride+(p.mounted?1:-1)*dt*3.3,0,1);
   const act=s.buffer?s.pending:i.light?'light':'';
   if(act==='roll'&&p.mounted&&p.move?.type!=='ult'){
     s.buffer=0;
     if(!s.chargeCD){
       s.charge=.76;s.chargeCD=hero===3?2.25:3.4;s.safe=.81;p.move=null;s.combo=0;
       s.stampede++;s.ramHits=0;
       if(Number.isFinite(i.dir))p.yaw=i.dir;
       event('charge',p);
     }
   }
   if(!p.mounted&&act==='roll'&&!s.dodge&&p.move?.type!=='ult'){
     const perfect=s.units.some(u=>!u.ally&&(!u.target||u.target===p)&&u.kind!=="archer"&&u.hp&&u.wind>0&&u.wind<=.22&&distance(u,p)<u.radius+.15);
     s.dodge=.81;s.roll=.33;s.safe=.41;s.buffer=0;p.move=null;s.combo=0;
     p.yaw=i.mag?i.dir:p.yaw;event('dash',p);
     if(perfect){
       s.focus=.46;s.riposte=1.65;s.parries++;s.rage=min(100,s.rage+18);
       s.message='極限閃避　按右鍵反擊';s.notice=1.52;
       event('perfect',p);
     }
   }
   p.pace=0;
   const cart=s.cart;
   if(cart){
     const follow=!!(i.follow&&s.points&&!cart.waiting&&!i.mag&&!s.charge&&!s.roll);
     if(follow&&!cart.following){
       const lateral=(p.x-cart.x)*cos(cart.yaw)+(p.z-cart.z)*sin(cart.yaw);
       cart.side=lateral<0?-3.6:3.6;
     }
     cart.following=follow;
   }
   if(s.charge>0)charge(dt);
   else if(s.roll>0)travel(p,p.yaw,8+17*sin(Math.PI*s.roll/.33)**2,dt);
   else{
     if(!p.move&&act&&act!=='roll'){
       s.buffer=0;
       if(act!=='ult'||s.rage>=100)attack(act,i);
       else {s.message='戰意未滿　連擊可蓄積戰意';s.notice=1.3}
     }
     if(cart?.following){
       // Steer to a flank slightly behind the cart. Keep movement bounded during turns.
       const x=cart.x+cart.side*cos(cart.yaw)-1.8*sin(cart.yaw)-p.x;
       const z=cart.z+cart.side*sin(cart.yaw)+1.8*cos(cart.yaw)-p.z;
       const speed=min(p.mounted?11:config.speed,hypot(x,z)*4);
       const dir=atan2(x,-z);
       if(!p.move||p.mounted)p.yaw+=wrap((speed>6?dir:cart.yaw)-p.yaw)*min(1,dt*9);
       travel(p,dir,speed,dt);p.step+=dt*speed*(p.mounted?1.12:2.18);p.pace=min(1,speed/5);
     }else if(i.mag){
       if(!p.move||p.mounted)p.yaw+=wrap(i.dir-p.yaw)*min(1,dt*(p.mounted?10:19));
       const speed=p.mounted?14.2*(p.move?.79:1):config.speed*(p.move?.type==='ult'?.67:p.move?.42:1);
       travel(p,p.mounted?p.yaw:i.dir,speed,dt);p.step+=dt*speed*(p.mounted?1.12:2.18);p.pace=1;
     }
     if(p.move)advanceMove(dt);
   }
   for(let j=s.blazes.length-1;j>=0;j--){
     const ember=s.blazes[j];ember.time-=dt;ember.next-=dt;
     if(ember.next<=0){
       ember.next+=.5;
       for(const u of s.units)if(!u.ally&&u.hp&&distance(u,ember)<ember.radius)hurt(u,17,0,false);
     }
     if(ember.time<=0)s.blazes.splice(j,1);
   }
   confine(p);
   s.atBase=distance(p,s.map.home)<=s.map.radius?s.map.home:
     distance(p,s.map.enemy)<=s.map.radius?s.map.enemy:null;
   s.resting=s.atBase===s.map.home&&!s.units.some(u=>!u.ally&&u.hp&&distance(u,s.map.home)<12);
   if(s.resting&&!s.duel)p.hp=min(p.max,p.hp+dt*9); // 一騎討不在本陣回血
   if(!s.win)army.flights(dt);
   if(!s.win&&!s.lost)for(const u of s.units){enemy(u,dt);if(s.lost||s.win)break}
   s.units=s.units.filter(u=>u.dying<1.16);
   for(const u of [p,...s.units]){
     u.drive+=(u.pace-u.drive)*(1-Math.exp(-17*dt));
     const stride=Math.floor((u.step+1.57)/Math.PI);
     if(u.drive>.6&&stride!==u.stride&&(u===p||distance(u,p)<10))event('step',u,{hero:u===p});
     u.stride=stride;
   }
   if(!stage&&!s.points&&s.time>16&&!s.pursuit){
     s.pursuit=true;
     for(let i=0;i<14;i++){
       const rider=spawn((i%2?1:-1)*(6+Math.floor(i/2)*1.9),-21);
       rider.kind='horse';rider.mounted=true;rider.ride=1;rider.pursuit=true;
     }
     announce('敵軍騎兵突入後方');
   }
   if(!s.lost&&!s.win)task.defend?.(dt,hurt);
   army.separate();if(!s.lost&&!stage)capture(dt);
 };
 return s;
}
if(typeof module!=='undefined')module.exports={battle,distance,bearing,heroes};
