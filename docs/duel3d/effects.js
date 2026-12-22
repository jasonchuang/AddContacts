'use strict';
// Timelines use simulation seconds so the scene, debris and trails pause together.
function combatFX(r,s){
 const rnd=randomStream(9901),clouds=[],arrows=[],sparks=[],trail=[],waves=[],gusts=[];
 let last=-1,clip=null;
 function puff(x,y,z,w,life,dy=1){
   clouds.push({x,y,z,w,life,dy,t:s.time,angle:rnd()*6,vx:rnd()*1.8-1.5,vz:rnd()*1.6-.8});
 }
 function burst(e){
   const count=e.heavy?12:7;
   for(let j=0;j<count;j++){
     const yaw=e.angle+(rnd()-.5)*4.65,v=2+rnd()*7;
     sparks.push({x:e.x,y:e.y,z:e.z,t:s.time,life:.15+rnd()*.28,
        vx:sin(yaw)*v,vy:rnd()*7.5-2,vz:-cos(yaw)*v});
   }
 }
 function emit(e){
   if(e.kind==='gale')gusts.push({...e,t:s.time});
   if(e.kind==='volley')arrows.push({...e,t:s.time});
   if(e.kind==='hit')burst(e);
   if(e.kind==='mount'||e.kind==='charge'||e.kind==='step'||e.kind==='land'||e.kind==='dash'){
     const size=e.kind==='step'?e.hero?.85:.52:1.66;
     puff(e.x,.09,e.z,size,.52+rnd()*.27,.43);
   }
   if(e.kind==='slash'&&(e.finish||e.strong)){
     waves.push({...e,t:s.time});
     if(e.finish)for(let j=0;j<18;j++){
       const a=j*TAU/18,d=e.range*(.6+rnd()*.37);
       puff(e.x+sin(a)*d,.12,e.z-cos(a)*d,1.56,.6+rnd()*.4);
     }
   }
   if(clouds.length>105)clouds.shift();
   if(sparks.length>240)sparks.splice(0,sparks.length-240);
 }
 function paint(view){
   const p=s.p,m=p.move,t=s.time,I=identity;
   function haze(x,y,z,width,h,color,opacity,rot=0,glow=false){
     if(opacity<.005)return;
     const plane=frame(I,x,y,z,view.yaw,-view.pitch,rot);
     r.add('wisp',plane,0,0,0,width,h,1,color,-(glow?2:1)-min(opacity,.997));
   }
   for(let j=gusts.length-1;j>=0;j--){
     const e=gusts[j],f=(t-e.t)/.52;
     if(f>=1){gusts.splice(j,1);continue}
     for(let k=0;k<3;k++){
       const rad=1.3+sqrt(f)*(12.7-k*1.35);
       let prev;
       for(let i=0;i<=24;i++){
         const a=e.yaw+1.03*(i/12-1),h=.78+k*.48+.41*sin(a*4+t*7);
         const point=[e.x+sin(a)*rad,h,e.z-cos(a)*rad];
         if(prev)r.beam(I,prev,point,(.03+.14*sin(Math.PI*(i-.5)/24))*(1-f),k===1?0xf8ffff:0x72eaff,6,'box');
         if(i%3===0)haze(...point,1.8,.82,0x8cfbff,.68*(1-f),0,true);
         prev=point;
       }
     }
   }
   if(s.shield>0){
     const glow=min(1,s.shield*2);
     r.add('ring',I,p.x,.085,p.z,3.8,1,3.8,0x64ffd0,-.9*glow);
     for(let j=0;j<12;j++){
       const a=t*2+j*TAU/12,f=(j*.38+t*.8)%1;
       haze(p.x+1.6*sin(a),f*2.8,p.z+1.6*cos(a),.58,1.7,0x48ffc1,glow*(1-f),0,true);
     }
   }
   for(const c of s.blazes){
     const g=min(1,c.time*3),n=Math.ceil(c.radius*3.5);
     r.add('ring',I,c.x,.07,c.z,c.radius*2,1,c.radius*2,0xff8024,-.86*g);
     r.add('disc',I,c.x,.044,c.z,c.radius*2,1,c.radius*2,0xff5213,-.17*g);
     for(let j=0;j<n;j++){
       const a=j*2.4+t*.34,d=c.radius*(.46+.46*(j%3)/2);
       const x=c.x+cos(a)*d,z=c.z+sin(a)*d;
       if(hypot(x-p.x,z-p.z)<1.6)continue;
       r.add('flame',I,x,.08,z,.65*g,1.85,.65*g,0xff5512,19);
       haze(x,.59,z,2.5,2.3,0xff5a16,.66*g,0,true);
     }
   }
   if(s.ambush?.fireAt!=null)for(const side of [-1,1]){
     for(let j=0;j<22;j++){
       const elapsed=t-s.ambush.fireAt-j*.042;
       if(elapsed<=0)continue;
       const x=side*(14+sin(j*2.6)*2.8),z=10-j*1.4,f=(elapsed*.27+j*.34)%1;
       const g=min(1,elapsed*3);
       r.add('flame',I,x,0,z,1.7*g,3.7+sin(j*3.6),1.7*g,0xff5412,19);
       haze(x,1.5,z,5,6,0xff6317,g*.76,0,true);
       haze(x-5*f,3+f*11,z,4+5*f,6+6*f,0x432639,.53*g*(1-f),j+f);
     }
   }
   if(s.flood){
     const flood=s.flood;
     for(let i=0;i<196;i++){
       const x=p.x+(i*17.91)%36-18,z=p.z+(i*13.07)%31-20,y=(i*7.34-t*26%12+12)%12;
       r.beam(I,[x,y,z],[x+.18,y+.81,z],.016,0xdcf8ff,-.47);
     }
     for(const c of flood.gates)if(c.taken)for(let i=0;i<18;i++){
       const f=(t*1.2+i*.35)%1;
       haze(c.x+sin(i*4)*2.97,.45+f,13.5-f*4,3.5,2.2,0xe0fcff,.82*(1-f),i+f);
     }
     if(flood.start!=null){
       const crest=min(1,(t-flood.start)*2,max(0,5-(t-flood.start)));
       if(crest>0)for(let j=0;j<69;j++){
         const x=(j-34)*.9,z=flood.front+.44*sin(x*.71+t*5);
         const h=crest*(1.66+.52*cos(x*.65+t*8));
         r.add('ball',I,x,.04,z,2.35,h*1.75,2.78,0x429aba,14);
         r.add('ball',I,x,h*.73,z-.54,1.74,.53*crest,1.55,0xcbedf2,6);
         haze(x,h,z,3.3,3.4,0xe4fdff,.88*crest,j+t);
         const f=(j*.38+t*1.95)%1;
         r.add('gem',I,x,h+f*.97,z-f*1.51,.16,.42,.23,0xd4faff,6);
       }
     }
   }
   if(s.depot){
     for(const u of s.depot.attackers)if(u.hp){
       const x=u.x+.44*cos(u.yaw),z=u.z+.44*sin(u.yaw);
       r.beam(I,[x,1.14,z],[x,2.18,z],.084,0x5d3821);
       r.add('spike',I,x,2.41+.07*sin(t*23+u.id),z,.31,.83,.31,0xff8612,6);
       haze(x,2.3,z,1.45,1.45,0xff7a15,.98,0,true);
     }
     if(s.depot.burning)for(let j=0;j<14;j++){
       const x=(j%2?1:-1)*(6.1+j%3),z=s.depot.z+sin(j)*2;
       r.add('flame',I,x,.35,z,1.35,3.6,1.3,0xff4815,19);
       haze(x,2.3,z,4,5,0xff701b,.84,0,true);
     }
     for(let i=0;i<17;i++){
       const f=(t*.13+i*.19)%1;
       haze(27-f*54,1+.42*sin(i+t),i*7.25%63-25,10,2.1,0xf6c181,.32*sin(Math.PI*f),0);
     }
   }
   if(s.stage===0||s.stage===4){
     // A flock banks above the gate, each pair of wings at a different phase.
     for(let i=0;i<11;i++){
       const side=i%2?1:-1;
       const x=sin(t*.087-.61)*38-i*1.56,z=-41+i*side*1.82;
       const y=17.8+sin(t*.62+i*.38)*1.1+i*.22;
       const body=frame(I,x,y,z,.48+.36*cos(t*.1),0,sin(t*.73+i)*.21);
       r.add('gem',body,0,0,0,.66,.145,.2,0x152431);
       for(const a of [-1,1]){
         const lift=.22+.39*sin(6*t+i*4.1);
         r.beam(body,[0,0,0],[.06,lift,a*.54],.114,0x152431,0,'flare',.26);
         r.beam(body,[.06,lift,a*.54],[-.32,lift*1.72-.23,a*1.14],.114,0x152431,0,'spike',.21);
       }
     }
   }
   if(s.stage===4||s.stage===3){
     const fire=s.stage===3;
     for(let i=0;i<(fire?228:198);i++){
       const f=(i*.618+t*(fire?.23:.117))%1;
       const x=(i*17.37)%66-33-f*9+sin(t*2+i),y=fire?f*11:(1-f)*11;
       const z=(i*23.31)%58-25+cos(t*1.65+i)*1.27;
       if(hypot(x-p.x,z-p.z)>33)continue;
       const w=(fire?.086:.159)*min(1,6*f,6*(1-f));
       if(w<.002)continue;
       const m=frame(I,x,y,z,i+t*2,t*3+i,i+sin(t*3));
       r.add('gem',m,0,0,0,w,w*.27,w*1.51,fire?(i%2?0xff7029:0xffdb68):(i%3?0xffb0bc:0xffebda),6);
       if(fire&&i%4===0)haze(x,y,z,.55,.55,0xff5414,.8,0,true);
     }
   }
   if(s.stage===3)for(const side of [-1,1]){
     for(const [x,z] of [[14,-65],[29,-75],[87,9],[88,-26]]){
       for(let i=0;i<12;i++){
         const f=(i/12+t*.092)%1;
         haze(side*x-f*10+sin(4*i+f*4)*1.6,6+f*19,z+2,7+f*14,8+f*10,0x351f30,.7*(1-f),i+f);
       }
       haze(side*x,5,z+4.5,28,24,0xff5611,.67+.09*sin(t*6+x),0,true);
     }
   }
   // Columns rising behind the ramparts. Wind carries the ash to the west.
   if(s.stage===0){
     for(let side of [-1,1]){
       for(let j=0;j<12;j++){
         const life=(t*.062+j/12+.28*side+1)%1;
         const x=side*15-10*life+sin(j*53+life*6)*1.6;
         haze(x,7+life*18,-67,6+life*13,8+life*16,0x708a9a,.25*(1-life),j+life);
       }
       for(let j=0;j<7;j++){
         let f=(t*.27+j/7)%1;
         haze(side*8-f*2.2,2.27+f*6,-33,1.6+f*3,2.5+f*4,0x514132,.42*(1-f),j*1.31-f);
       }
       haze(side*8,2.34,-32.7,6.7,8,0xff791e,.65+sin(t*8+side)*.07,0,true);
     }
     for(let j=0;j<9;j++)haze(-28+7*j-2*sin(t*.58+j),.7+sin(t*.55+j)*.3,-13-j%2*8,17,3.5,0xfae7ad,.21,j*.04);
   }
   for(let i=arrows.length-1;i>=0;i--){
     const q=arrows[i],f=(t-q.t)/.27;
     if(f>=1){arrows.splice(i,1);continue}
     r.beam(I,[q.x,1+8*(1-f),q.z],[q.x+.45,3.2+8*(1-f),q.z+.15],.064,0xffdd75,6);
   }
   if(s.terrain===1){
     for(const [x,y,z] of s.lights){
       haze(x,y,z,5,5,0xff6826,.54+.065*cos(t*3+x),0,true);
     }
     if(s.stage===1)for(let i=0;i<260;i++){
       const x=p.x+(i*17.91)%36-18,z=p.z+(i*13.07)%31-20,y=(i*7.34-t*22%12+12)%12;
       r.beam(I,[x,y,z],[x+.07,y+.51,z],.013,0xbcd8eb,-.38);
     }
     for(const c of s.objectives)if(c.taken){
       haze(c.x,1.25,c.z,7,6,0xff6412,.85,0,true);
       for(let k=0;k<9;k++){
         const f=(t*.33+k/9)%1;
         haze(c.x-2*f,1+5*f,c.z,1.8+f*2,3.2+f,0x322f37,.67*(1-f),k+f);
       }
     }
   }
   if(s.terrain===2)for(let i=0;i<14;i++){
     haze(i*7-48+sin(t*.35+i)*4,3+i%4,-35-i%2*7,23,6+i%4,0xbfd3c8,.33,.05*sin(i));
   }
   if(s.stage===3){
     for(const c of s.objectives)if(c.taken){
       haze(c.x,3.8,c.z,10,10,0xff550a,.84,0,true);
       for(let j=0;j<10;j++){
         const f=(t*.17+j*.1)%1;
         haze(c.x-f*4,4+f*12,c.z,3+f*4,4+f*7,0x3e2c29,.66*(1-f),f+j);
       }
     }
     for(let i=0;i<35;i++){
       const x=i*2-34, f=(t*.49+i*.13)%1;
       haze(x,2+f*5,-65+sin(i)*5,6.1,7.5,0xff4b08,.84*(1-f),i,true);
     }
   }
   if(s.stage===5)for(let i=0;i<540;i++){
     const y=(i*6.714-t*2.2%14+14)%14;
     const x=p.x+(i*17.17)%44-22+sin(i+t*1.9)*.6+y*.38,z=p.z+(i*27.51)%41-26;
     r.add('ball',I,x,y,z,.059,.051,.054,0xeefaff,6);
   }
   if(s.stage===2||s.stage===6)for(let i=0;i<86;i++){
     const f=(t*.19+i*.048)%1;
     r.add('gem',frame(I,p.x+(i*21.17)%48-21-f*8,10*(1-f),p.z+(i*14.7)%35-27,t+i,t*4+i),0,0,0,.125,.027,.185,i%2?0xcd4924:0xf3a029);
   }
   if(!s.stage)for(let j=0;j<68;j++){
     let x=(j*53.17-t*1.53+5000)%50-25,y=(j*5.13+t*.65)%8,z=(j*27.71)%55-26;
     let a=.5+.5*sin(j*42+t*5);
     if(a>.1)r.add('gem',I,x,y,z,.02+.031*a,.013+.012*a,.022,0xffb74b,6);
   }
   for(let j=clouds.length-1;j>=0;j--){
     let q=clouds[j],f=(t-q.t)/q.life;
     if(f>=1){clouds.splice(j,1);continue}
     let scale=q.w*(.6+1.55*f);
     haze(q.x+q.vx*f,q.y+q.dy*f,q.z+q.vz*f,scale,scale*.72,0xdab188,.54*(1-f),q.angle+f*.4);
   }
   for(let j=waves.length-1;j>=0;j--){
     const a=waves[j],f=(t-a.t)/.32;
     if(f>=1){waves.splice(j,1);continue}
     let rad=a.range*2*(.22+.86*sqrt(f));
     r.add('ring',I,a.x,.06,a.z,rad,1,rad,a.ult&&s.config.accent||0xffd589,-.67*(1-f));
     if(a.finish)r.add('circle',I,a.x,.071,a.z,rad*.95,1,rad*.95,a.ult&&s.config.accent||0xffb044,-.23*(1-f));
   }
   for(let j=sparks.length-1;j>=0;j--){
     const q=sparks[j],dt=t-q.t,f=dt/q.life;
     if(f>=1){sparks.splice(j,1);continue}
     const at=d=>[q.x+q.vx*d,q.y+q.vy*d-10*d*d,q.z+q.vz*d];
     r.beam(I,at(dt),at(dt+.025),.019*(1-f)+.004,j%2?0xffda79:0xfffadd,6,'spike');
     if(j%3===0)haze(...at(dt),.61,.61,0xff8d19,.77*(1-f),0,true);
   }
   // Build the ribbon from successive world positions of the moving tip.
   if(t!==last){
     last=t;
     if(clip!==m&&m){trail.length=0;clip=m}
     if(m&&m.t/m.duration>.095&&m.t/m.duration<.87){
       const prev=trail.at(-1);
       if(!prev||hypot(...sub(prev.tip,p.tip))>.015)
         trail.push({tip:p.tip,hilt:[p.x,1.22,p.z],t,strong:m.spin||m.type==='heavy'});
     }
     while(trail.length&&t-trail[0].t>.153)trail.shift();
   }
   for(let j=1;j<trail.length;j++){
     const a=trail[j-1],b=trail[j],f=1-(t-a.t)/.153;
     const mid=(a,w)=>a.tip.map((x,i)=>tween(x,a.hilt[i],w));
     for(let [width,alpha] of [[.31,.11],[.14,.28],[.028,.81]]){
       let c=b.strong?width>.04?0xffab3f:0xffefb1:width>.04?0x4de5e6:0xd6fffe;
       if(m?.type==='ult'&&s.config.accent&&width>.04)c=s.config.accent;
       const x=mid(a,width*f),y=mid(b,width*f);
       r.ribbon(a.tip,b.tip,x,c,alpha*f);r.ribbon(x,b.tip,y,c,alpha*f);
     }
   }
 }
 return {emit,paint};
}
// Short filtered noise transients supply the scrape, air and low impact layers.
let noiseBuffer;
function rush(hz,end,duration,gain,Q=1){
 if(!sound||!audio)return;
 if(!noiseBuffer){
   noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
   const samples=noiseBuffer.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 const src=audio.createBufferSource(),eq=audio.createBiquadFilter(),amp=audio.createGain();
 const now=audio.currentTime;
 src.buffer=noiseBuffer;src.loop=duration>.85;eq.type='bandpass';eq.Q.value=Q;
 eq.frequency.setValueAtTime(hz,now);eq.frequency.exponentialRampToValueAtTime(end,now+duration);
 amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(gain,now+.016);
 amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
 src.connect(eq).connect(amp).connect(audio.destination);src.start(now,Math.random()*.14);src.stop(now+duration);
}
