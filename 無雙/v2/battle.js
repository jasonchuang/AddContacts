'use strict';
const TAU=Math.PI*2, {sin,cos,hypot,atan2,abs,min,max,sqrt}=Math;
const clamp=(x,l,h)=>min(h,max(l,x)), wrap=a=>atan2(sin(a),cos(a));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>atan2(b.x-a.x,a.z-b.z);
const heroes=[
 {name:'趙雲',style:'銀槍疾風',skill:'龍騰四海',speed:8.6,rate:1.23,reach:3.95,power:1,hp:235,cloth:0x007882,steel:0xb3bac1},
 {name:'關羽',style:'偃月橫掃',skill:'青龍破陣',speed:7.1,rate:.93,reach:4.75,power:1.23,hp:255,cloth:0x16734c,steel:0xb89b61},
 {name:'張飛',style:'蛇矛重擊',skill:'雷震長坂',speed:7.4,rate:.88,reach:4.15,power:1.5,hp:290,cloth:0x9c3321,steel:0x737888}
];
function randomStream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
const stages=[
 ['虎牢關','西涼先鋒','華雄','呂布'],
 ['官渡口','河北前軍','文醜','顏良'],
 ['長坂坡','虎豹騎','曹純','張遼']
];
function battle(hero=0,stage=0,hard=false) {
 const rand=randomStream(1325+stage), config=heroes[hero], factor=(hard?1.32:1)*(1+.12*stage);
 let id=0;
 function soldier(x,z,rank,hp,name=''){
   return {x,z,rank,hp,name,id:id++,max:hp,yaw:Math.PI,pace:0,step:rand()*6,
   vx:0,vz:0,stun:0,flash:0,dying:0,cool:rand()*1.3+.6,wind:0,swing:0,move:null,
   lift:0,vy:0,flinch:0,lean:0,drive:0,stride:0,twist:0};
 }
 const p=soldier(0,23,-1,config.hp,config.name);p.yaw=0;
 const s={p,hero,stage,hard,config,units:[],zones:[],time:0,events:[],rage:35,chain:0,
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
   const x=side*(stage===2?12:16), z=stage===1?side*7-3:-3;
   const guard=spawn(x,z,1,side===1?stages[stage][2]:['李肅','淳于瓊','夏侯恩'][stage]);
   s.zones.push({x,z,guard,name:side===1?'東營':'西營',taken:false});
   squad(x,z+5,6,4);
 }
 squad(0,14,8,3);
 function announce(str){s.message=str;s.notice=2.8;s.events.push({kind:'gong'})}
 function capture(){
   for(const c of s.zones)if(!c.taken&&c.guard.hp<=0&&distance(c,p)<6){
     c.taken=true;s.points++;p.hp=min(p.max,p.hp+65);s.rage=min(100,s.rage+22);
     announce(c.name+'已奪下　體力回復');
     if(s.points===2){
       s.boss=spawn(0,-23,2,stages[stage][3]);s.boss.yaw=Math.PI;
       squad(0,-18,8,3);s.order='擊敗主將・'+s.boss.name;
       announce(s.boss.name+' 出陣　迎擊主將');
     }else squad(-Math.sign(c.x)*7,-9,5,2);
   }
 }
 function event(kind,u,extra={}){s.events.push({kind,x:u.x,z:u.z,...extra})}
 function travel(u,angle,speed,dt){u.x+=sin(angle)*speed*dt;u.z-=cos(angle)*speed*dt}
 function confine(u){u.x=clamp(u.x,-28,28);u.z=clamp(u.z,-26,28)}
 function hurt(u,damage,force,heavy){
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
   if(p.move.type!=='ult')s.rage=min(100,s.rage+(u.rank?5:2.3));
   if(!u.hp){
     u.wind=0;u.swing=0;s.kills++;u.dying=.001;u.vx+=sin(a)*6;u.vz-=cos(a)*6;
     u.vy=max(u.vy,heavy?4.7:2.5);
     if(u===s.boss)s.win=true;
   }
   event('hit',u,{damage,heavy,rank:u.rank,angle:a,y:u.lift+1.24});
 }
 function attack(type,input){
   const ult=type==='ult',heavy=type==='heavy';
   if(ult){s.rage=0;s.safe=1.86;announce(config.skill)}
   if(input.mag)p.yaw=input.dir;
   let best=config.reach+1,target;
   for(const u of s.units)if(u.hp>0){
     const d=distance(u,p)+abs(wrap(bearing(p,u)-p.yaw))*(input.mag?1.6:.78);
     if(d<best){best=d;target=u}
   }
   if(target)p.yaw=bearing(p,target);
   const n=s.combo,counter=heavy&&s.riposte>0;
   if(counter){s.riposte=0;s.safe=.68;s.message='回馬破陣';s.notice=.85}
   const spin=n===3||ult||(heavy&&n>=2)||counter;
   const duration=ult?1.86:(counter?.56:heavy?.76:spin?.64:[.4,.43,.48][n])/config.rate;
   const impact=ult?.16:counter?.34:heavy?.5:spin?.44:[.36,.4,.43][n];
   p.move={type,n,spin,duration,t:0,hits:0,face:p.yaw,impact,counter};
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
     const range=ult?8.8:m.counter?6.75:config.reach+(heavy?.85:m.spin?.52:0);
     for(const u of s.units)if(u.hp>0&&distance(u,p)<range){
       if(!m.spin&&distance(u,p)>1.25&&abs(wrap(bearing(p,u)-m.face))>(heavy?2.2:1.78))continue;
       const dmg=ult?(m.hits===6?138:44):Math.round((m.counter?165:heavy?74+13*m.n:m.spin?59:31+4*m.n)*config.power);
       hurt(u,dmg,ult&&m.hits<6?1:strong?12:3.2,strong);count++;
     }
     const finish=m.counter||ult&&m.hits===6||m.spin&&!ult;
     event('slash',p,{yaw:m.face,range,spin:m.spin,strong,flip:m.n%2,ult,count,finish});
     if(count){
       s.quake=finish?.17:strong?.09:.045;s.freeze=finish?.074:strong?.045:.027;
       s.impact=finish?1:strong?.6:.3;s.beat++;
       if(finish)s.finisher=.32;
     }
   }
   if(f>=1)p.move=null;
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
   let d=distance(u,p),a=bearing(u,p);
   if(u.wind>0){
     u.wind=max(0,u.wind-dt);
     if(!u.wind){
       u.swing=.35;u.cool=(u.rank===2?1.1:1.65+rand())/factor;
       event('enemy',u,{range:u.radius,rank:u.rank});
       if(d<u.radius+.15&&s.safe<=0&&(u.rank||abs(wrap(a-u.yaw))<1.5)){
         const amount=Math.round([8,19,34][u.rank]*factor);
         p.hp=max(0,p.hp-amount);s.red=.38;s.safe=.47;s.quake=.115;p.flinch=.24;
         p.lean=sin(a-p.yaw);p.vx=sin(a)*5;p.vz=-cos(a)*5;
         s.rage=min(100,s.rage+7);event('ouch',p);
         if(!p.hp)s.lost=true;
       }
     }
     return;
   }
   if(u.swing)return;
   u.yaw=a;
   if(d>(u.rank===2?52:u.rank?10:14.5))return;
   if(!u.cool&&d<[1.94,3.1,4.5][u.rank]){
     u.radius=[2.5,4,5.25][u.rank];u.full=u.wind=[.65,.8,.94][u.rank];return;
   }
   let near=d<[1.5,2.35,2.9][u.rank];
   if(!near||u.cool>.3){
     const speed=near?1.15:([2.7,3.15,4.65][u.rank]+(u.id%5)*.15)*min(1.25,factor);
     travel(u,a+(near?(u.id%2?1:-1)*1.63:sin(u.id*31)*.24),speed,dt);
     u.step+=speed*dt*3.45;u.pace=min(1,speed/3);
   }
 }
 function separate(){
   const all=s.units;
   for(let i=0;i<all.length;i++){
     const a=all[i];if(!a.hp)continue;
     for(let j=-1;j<i;j++){
       const b=j<0?p:all[j];if(!b.hp||j<0&&s.roll>0)continue;
       let x=a.x-b.x,z=a.z-b.z,d=x*x+z*z;
       const space=j<0?1.02:.79;
       if(d>=space*space)continue;
       if(d<.00001){x=.01;d=.0001}
       const push=(space/sqrt(d)-1)*(j<0?1:.5);
       a.x+=x*push;a.z+=z*push;
       if(j>=0){b.x-=x*push;b.z-=z*push}
     }
     confine(a);
   }
 }
 s.tick=(dt,i)=>{
   if(s.win||s.lost)return;
   if(i.action){s.pending=i.action;s.buffer=i.action==='ult'?.62:.36}
   s.impact*=Math.exp(-12*dt);
   s.focus=max(0,s.focus-dt);
   if(s.focus>0)dt*=.35;
   if(s.freeze>0){s.freeze-=dt;return}
   s.time+=dt;
   for(const k of ['roll','dodge','safe','notice','red','decay','buffer','comboTime','riposte','finisher'])if(s[k]>0)s[k]=max(0,s[k]-dt);
   p.flinch=max(0,p.flinch-dt);
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.vx*=Math.exp(-10*dt);p.vz*=Math.exp(-10*dt);
   s.quake*=Math.exp(-10*dt);
   if(!s.decay)s.chain=0;if(!s.comboTime)s.combo=0;
   const act=s.buffer?s.pending:i.light?'light':'';
   if(act==='roll'&&!s.dodge&&p.move?.type!=='ult'){
     const perfect=s.units.some(u=>u.hp&&u.wind>0&&u.wind<=.22&&distance(u,p)<u.radius+.15);
     s.dodge=.81;s.roll=.33;s.safe=.41;s.buffer=0;p.move=null;s.combo=0;
     p.yaw=i.mag?i.dir:p.yaw;event('dash',p);
     if(perfect){
       s.focus=.46;s.riposte=1.65;s.parries++;s.rage=min(100,s.rage+18);
       s.message='極限閃避　按右鍵反擊';s.notice=1.52;
       event('perfect',p);
     }
   }
   p.pace=0;
   if(s.roll>0)travel(p,p.yaw,8+17*sin(Math.PI*s.roll/.33)**2,dt);
   else{
     if(!p.move&&act&&act!=='roll'){
       s.buffer=0;
       if(act!=='ult'||s.rage>=100)attack(act,i);
       else {s.message='戰意未滿　連擊可蓄積戰意';s.notice=1.3}
     }
     if(i.mag){
       if(!p.move)p.yaw+=wrap(i.dir-p.yaw)*min(1,dt*19);
       const speed=config.speed*(p.move?.type==='ult'?.67:p.move?.42:1);
       travel(p,i.dir,speed,dt);p.step+=dt*speed*2.18;p.pace=1;
     }
     if(p.move)advanceMove(dt);
   }
   confine(p);
   if(!s.win)for(const u of s.units){enemy(u,dt);if(s.lost)break}
   s.units=s.units.filter(u=>u.dying<1.16);
   for(const u of [p,...s.units]){
     u.drive+=(u.pace-u.drive)*(1-Math.exp(-17*dt));
     const stride=Math.floor((u.step+1.57)/Math.PI);
     if(u.drive>.6&&stride!==u.stride&&(u===p||distance(u,p)<10))event('step',u,{hero:u===p});
     u.stride=stride;
   }
   separate();if(!s.lost)capture();
 };
 return s;
}
if(typeof module!=='undefined')module.exports={battle,distance,bearing,heroes};
