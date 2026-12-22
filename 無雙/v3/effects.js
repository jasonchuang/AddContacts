'use strict';
// Timelines use simulation seconds so the scene, debris and trails pause together.
function combatFX(r,s){
 const rnd=randomStream(9901),clouds=[],sparks=[],trail=[],waves=[];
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
   // Columns rising behind the ramparts. Wind carries the ash to the west.
   if(s.stage===0){
     for(let side of [-1,1]){
       for(let j=0;j<12;j++){
         const life=(t*.062+j/12+.28*side+1)%1;
         const x=side*15-10*life+sin(j*53+life*6)*1.6;
         haze(x,7+life*18,-39,6+life*13,8+life*16,0x302c2a,.53*(1-life),j+life);
       }
       for(let j=0;j<7;j++){
         let f=(t*.27+j/7)%1;
         haze(side*5.4-f*2.2,2.27+f*6,-29,1.6+f*3,2.5+f*4,0x514132,.42*(1-f),j*1.31-f);
       }
       haze(side*5.4,2.34,-28.7,6.7,8,0xff791e,.65+sin(t*8+side)*.07,0,true);
     }
     for(let j=0;j<9;j++)haze(-28+7*j-2*sin(t*.58+j),.7+sin(t*.55+j)*.3,-13-j%2*8,17,3.5,0xfcc486,.3,j*.04);
   }
   for(let j=0;j<68;j++){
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
     r.add('ring',I,a.x,.06,a.z,rad,1,rad,0xffd589,-.67*(1-f));
     if(a.finish)r.add('circle',I,a.x,.071,a.z,rad*.95,1,rad*.95,0xffb044,-.23*(1-f));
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
 src.buffer=noiseBuffer;eq.type='bandpass';eq.Q.value=Q;
 eq.frequency.setValueAtTime(hz,now);eq.frequency.exponentialRampToValueAtTime(end,now+duration);
 amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(gain,now+.016);
 amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
 src.connect(eq).connect(amp).connect(audio.destination);src.start(now,Math.random()*.14);src.stop(now+duration);
}
