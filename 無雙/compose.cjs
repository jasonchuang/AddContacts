// Original score. Run node compose.cjs with FFmpeg installed to recreate the loops.
const {execFileSync}=require('node:child_process');
const rate=32000, {PI,sin,cos,exp,min,max,round}=Math, tau=2*PI;
let seed=401;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const home=[
 '69-- 74 76 78- 76','74--- 71- 69-','66- 69 71 74-- 76','69---- . 66 64',
 '62-- 66 69- 71-','74--- 76 74 71-','69- 66- 64 66 69-','62----- . .',
 '78-- 81 83- 81-','78- 76 74 71-- 74','76- 78- 69- 71-','74----- 69 71',
 '66- 69 71 74- 78-','76-- 74 71- 69-','66- 64- 62 64 69-','74----- . .'];
const ride=[
 '62- 69 69 74-- 76','77- 76- 74 72 69-','65- 69- 72- 74-','67-- 69 67 65 64-',
 '62 65 69- 74 76 77-','81--- 79 77 76-','74- 72 69 67 69 72-','69----- . .',
 '81-- 79 77- 74-','76- 77 76 72-- 69','70- 74- 77 76 74-','79--- 77- 76-',
 '74- 77 79 81-- 77','76 74 72- 67- 69-','70-- 69 67 65 64-','62----- . 69'];
const lake=[
 '69-- 67 64- 62-','60--- 62 64 67-','69- 72- 76-- 74','72---- 69 67-',
 '64- 67 69 72-- 74','76- 74- 72- 69-','67- 64- 62 64 67-','69----- . .',
 '72- 76- 79- 76-','74-- 72 69 67 69-','65- 69- 72-- 74','67---- 64 62-',
 '60- 64 67 69- 72-','74-- 72 69- 67-','64-- 62 60 62 64-','57----- . .'];
const storm=['62 62 69- 67 65 64-','62 65 69- 74---','70- 74- 77 76 74-','72 69 67- 69---',
 '74- 74 76 77- 79-','81-- 77 76 74 72-','70- 69- 67 65 64-','69--- . 69 67 65'];
// Chord tones, relative to the root in MIDI.
const harmony={D:[38,45,50,54,57,64],Bm:[35,42,47,50,54,57],G:[31,38,43,47,50,57],A:[33,40,45,50,52,57],Dm:[38,45,50,53,57,62],C:[36,43,48,52,55,62],Bb:[34,41,46,50,53,57],Gm:[31,38,43,46,50,57],Am:[33,40,45,48,52,57],F:[29,36,41,45,48,55],Em:[28,35,40,43,47,52]};
function song(name,bpm,tune,progression,drive){
 const chords=progression.split(' '),beat=60/bpm,N=round(4*beat*tune.length*rate);
 const left=new Float32Array(N), right=new Float32Array(N);
 function voice(type,bar,note,beats,amp,pan=0){
   const start=round((bar*beat+rand()*.009)*rate),f=440*2**((note-69)/12),dur=beats*beat;
   const length=round((dur+(type==='pad'?.61:type==='flute'?.113:0))*rate);
   let noise=0,phase=rand()*6,angle=0;
   const l=amp*Math.sqrt(.5-.5*pan),r=amp*Math.sqrt(.5+.5*pan);
   for(let i=0;i<length;i++){
     const t=i/rate,u=t/dur,a=tau*f*t;
     noise=.77*noise+.23*(rand()*2-1);
     let v;
     if(type==='pad'){
       const p=a+.085*sin(t*28+phase);
       v=(sin(p)+.63*sin(a*1.004+phase)+.49*sin(a*.995)+.26*sin(p*2)+.11*sin(p*3)+.084*sin(p*4))*min(1,t/.32)*min(1,(length-i)/rate/.61)*(.89+.1*sin(t*4+phase));
     }else if(type==='flute'){
       angle+=tau*f/rate*(1-.036*exp(-48*t)+.0049*min(1,t*3)*sin(32.2*t+phase));
       v=(sin(angle)+.24*sin(2*angle)+.115*sin(3*angle)+.033*sin(4*angle)+.14*noise)*min(1,t/.038)*min(1,(length-i)/rate/.113)*(.89+.07*cos(28*t+phase));
     }else if(type==='pluck'){
       const p=a+.09*sin(31*t)*min(1,t*4);
       v=(sin(p)+.56*sin(p*2.001)*exp(-3*t)+.39*sin(p*3.005)*exp(-4*t)+.34*sin(p*5.02)*exp(-7*t)+.2*sin(p*7.04)*exp(-9*t)+noise*1.2*exp(-65*t))*min(1,t*380)*exp(-4.7*u);
     }else if(type==='bell'){
       v=(sin(a)+.63*sin(2.726*a)*exp(-t*3)+.18*sin(4.81*a))*min(1,t*220)*exp(-4.8*u);
     }else{
       const p=a+4*(1-exp(-41*t));
       v=(sin(p)+.48*sin(p*1.61)+.23*sin(p*2.35)+noise*2.3*exp(-35*t))*exp(-5.3*u)*min(1,t*620);
     }
     const j=(start+i)%N;
     v*=min(1,(length-i)/180);
     left[j]+=v*l;right[j]+=v*r;
   }
 }
 tune.forEach((phrase,k)=>{
   const base=k*4,c=harmony[chords[k]],B=drive>0;
   voice('pad',base,c[0],3.95,.117);
   [1,3,4].forEach((j,h)=>voice('pad',base+.025*h,c[j],3.85,.055,h*.48-.5));
   const arp=B?[0,2,1,3,0,4,1,3]:[0,1,2,4,3,2,5,4];
   arp.forEach((n,i)=>{
     if(!B&&i===5&&k%2===0)return;
     voice('pluck',base+i*.5,c[n]+(n===0?0:12),B?1.68:2.88,(i%2?.109:.167)*(1-rand()*.18),i%2?.38:-.42);
   });
   let offset=0;
   for(const word of phrase.split(' ')){
     const len=word.split('-').length*.5;
     if(word!=='.'){
       const pitch=Number(word.replaceAll('-',''));
       voice('flute',base+offset,pitch,len*.93,.158,-.13);
       if(B)voice('pluck',base+offset,pitch-12,1.4,.2,.16);
       if(k%4===0&&offset===0)voice('bell',base,pitch+12,3,.084,.54);
     }
     offset+=len;
   }
   if(offset!==4)throw Error(phrase);
   if(B){
     const hits=drive===2?[0,.75,1,1.5,2,2.75,3,3.5]:[0,1.5,2,3.5];
     hits.forEach((x,i)=>voice('drum',base+x,i%2?45:36,1.35,i%2?.22:.46,i%2?.25:-.09));
     if(k%4===3)for(let j=0;j<4;j++)voice('drum',base+3+j*.25,49-j,1,.14+j*.065,.28);
   }else if(name==='lake')voice('drum',base,36,1.85,.21);
 });
 // Fold the tails over the downbeat for continuous loops. Stereo room reflections.
 const mix=Buffer.alloc(N*8);
 for(let ch=0;ch<2;ch++){
   const a=ch?right:left,b=ch?left:right;
   const taps=Array.from({length:32},(_,i)=>[round(rate*(.038+i*.021+rand()*.02)),.095*exp(-i*.081)*(i%3?1:-1)]);
   for(let j=0;j<N;j++){
     let v=a[j]+.14*b[(j+N-round(beat*.75*rate))%N];
     for(const [delay,gain] of taps)v+=b[(j+N-delay)%N]*gain;
     mix.writeFloatLE(.82*Math.tanh(v*1.4),j*8+ch*4);
   }
 }
 execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0','-b:a','128k','assets/'+name+'.mp3'],{input:mix});
 console.log(name,N/rate);
}
song('home',80,home,'D Bm G A D Bm G D Bm G A D G Bm A D',0);
song('ride',120,ride,'Dm C Bb Gm Dm F C A Dm C Bb Gm Dm C Bb Dm',1);
song('lake',96,lake,'Am C F Am C Am G Am C Am F G C Am Em Am',0);
song('storm',144,storm,'Dm Dm Bb C Dm F Gm A',2);
