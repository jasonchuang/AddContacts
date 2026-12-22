'use strict';
function battlefield(r,s){
 const {add,beam}=r,R=randomStream(718+s.stage),I=identity;
 const wood=0x513124,brick=0x666264,tile=0x394349,red=0x872f1f,gold=0xd69a4d;
 const box=(m,x,y,z,w,h,d,c,t)=>add('box',m,x,y,z,w,h,d,c,t);
 const fires=[];
 function tower(x,y,z,yaw,size,levels){
   let m=frame(I,x,y,z,yaw,0,0,size);
   box(m,0,.15,0,8,.35,5,brick,5);
   for(let level=0;level<levels;level++){
     box(m,0,1.53,0,6.3,2.85,3.8,0x291e1d);
     for(let sign of [-1,1]){
       for(let i=-3;i<=3;i++){
         box(m,i,1.58,2*sign,.18,2.9,.22,red);
         if(i===3)continue;
         box(m,i+.5,1.64,1.94*sign,.76,1.36,.1,0x834529);
         for(let j=0;j<3;j++)box(m,i+.25+.25*j,1.64,2.02*sign,.07,1.5,.1,wood);
       }
       for(let k of [.5,2.55,2.85])box(m,0,k,sign*2.1,7,.13,.18,k===2.55?gold:red);
       // Swept eaves built from overlapping runs of glazed ridge tiles.
       for(let i=-24;i<=24;i++){
         let x=i*.194,a=abs(x)/4.66,lift=a**5;
         let top=[x,4.65+lift*.55,0],mid=[x,3.58+lift*.6,sign*1.66],end=[x,3.03+lift*.89,sign*3.3];
         beam(m,top,mid,.23,tile,0,'box');beam(m,mid,end,.23,tile,0,'box');
         add('ball',m,...end,.21,.21,.22,i%4?tile:gold);
       }
       for(let j=-4;j<=4;j++){
         box(m,j*.87,2.88,sign*2.42,.25,.31,.9,red);
         box(m,j*.87,3.08,sign*2.56,.55,.18,.95,wood);
       }
       beam(m,[sign*4.5,3.8,sign*3.3],[sign*4.9,4.54,sign*3.45],.21,gold,1,'spike');
     }
     beam(m,[-4.8,4.93,0],[4.8,4.93,0],.29,0x302e2b);
     m=frame(m,0,3.85,0,0,0,0,.82);
   }
 }
 function flag(m,h,c){
   add('rod',m,0,h*.5,0,.095,h,.095,wood);
   add('spike',m,0,h+.14,0,.15,.46,.15,gold,1);
   box(m,0,h-.18,0,1.75,.084,.085,gold);
   const cloth=frame(m,0,h-.19,0,0,.04);
   add('banner',cloth,0,-1.57,0,1.71,3.14,2,c,3);
 }
 function torch(x,z){
   let m=frame(I,x,0,z);
   for(let j=0;j<3;j++)beam(m,[cos(j*2.094)*.45,0,sin(j*2.094)*.45],[0,1.9,0],.12,wood);
   add('flare',frame(m,0,1.72,0,0,Math.PI),0,0,0,.87,.55,.87,tile,1);
   fires.push([x,z]);
 }
 function tent(x,z,yaw){
   let m=frame(I,x,0,z,yaw);
   box(m,0,.93,0,5.1,1.9,5,0xae8b59);
   for(let a of [-1,1]){
     const roof=frame(m,1.34*a,2.47,0,0,0,-a*.52);
     box(roof,0,0,0,3.31,.12,5.8,0xc4ab7f);
     box(roof,0,-.02,2.77,3.34,.16,.16,red);
     box(m,a*2.46,1.08,2.55,.15,2.17,.15,wood);
   }
   box(m,0,1.1,2.51,1.88,2.2,.08,0x2d2420);
 }
 add('box',I,0,-.2,0,190,.4,190,0xffffff,2);
 // North curtain wall, gatehouse and watch towers.
 const high=[8.5,5.6,6.5][s.stage];
 box(I,0,high*.5,-35,110,high,5,brick,5);
 box(I,0,high,-35,110,.5,5.5,0x46464a);
 for(let h of [.31,high-.34])box(I,0,h,-32.36,102,.32,.53,0x49423d);
 box(I,0,high+.04,-31.46,6.48,2.39,.39,wood);
 box(I,0,high+.04,-31.19,6.21,2.12,.165,0x383029,12);
 for(let side of [-1,1]){
   for(let j=0;j<3;j++){
     const x=side*(8.9+6.75*j);
     box(I,x,high*.52,-32.28,1.56,high*1.025,1.16,brick,5);
     box(I,x,high,-32.15,1.88,.62,1.35,0x494341);
     if(!s.stage)flag(frame(I,x,high,-31.38,side*-.08,0,0,1.65),1.05,0xa92e19);
   }
 }
 for(let j=-26;j<=26;j++)box(I,j*2,high+.7,-32.8,1.15,1.4,1.07,brick,5);
 for(let i of [-1,1]){
   box(I,i*6,high*.54,-32.35,3,high*1.08,3.2,0x6d6962,5);
   box(I,i*2.11,3.12,-32.25,4.2,6.24,.46,0x54201c,10);
   for(let k=0;k<9;k++){
     box(I,i*(.22+k*.46),3.15,-32,.06,6.3,.09,wood);
     for(let j=0;j<6;j++)add('ball',I,i*(.22+k*.46),.54+j,-31.91,.115,.126,.12,gold,1);
   }
   for(let h of [1.5,4.75,6.21])box(I,i*2.19,h,-31.92,4.33,.23,.17,0x2e2927);
   torch(5.4*i,-29);torch(44*i,-12);torch(44*i,14);
   for(let k=0;k<6;k++)flag(frame(I,i*(5+k*6),high,-32,.02),4.95,red);
   tower(i*23,high,-34,0,1.25,1);
   for(let j=0;j<8;j++)tent(i*(52+R()*2),j*11-26,-i*1.57);
   for(let z=-31;z<=52;z+=.75){
     let height=2.1+R()*.48;
     add('rod',I,46*i,height*.5,z,.49,height,.49,wood);
     add('spike',I,46*i,height+.31,z,.48,.65,.48,0x99734d);
   }
   for(let z=-23;z<53;z+=10)flag(frame(I,i*45,0,z,-i*.84),5.3,red);
   for(let z of [-21,5,33]){
     box(I,47*i,2.64,z,4,5.28,4,wood);
     tower(47*i,5.28,z,1.57,.73,1);
   }
   for(let x=3;x<=47;x+=7){tent(x*i,54,Math.PI);flag(frame(I,x*i,0,50),4.9,0x155159)}
 }
 tower(0,high,-34,0,1.48,s.stage===0?2:1);
 // Keep a view of the distant ridgelines through the gaps between the tents.
 for(let i=0;i<51;i++){
   const yaw=i*TAU/51,x=sin(yaw)*(62+R()*7),z=cos(yaw)*(62+R()*7);
   const m=frame(I,x,0,z,yaw,0,.18*R(),.7+R()*.92);
   let h=4.1+R()*3;
   beam(m,[0,0,0],[0,h,.24],.45,0x382b23,0,'flare');
   for(let j=0;j<7;j++){
     const a=j*2.4,y=h-.64+R()*2;
     const tip=[cos(a)*2.1,y,sin(a)*1.6];
     beam(m,[0,h*.57,0],tip,.168,wood,0,'flare');
     add('ball',m,...tip,3.72,1.58,2.44,[0x65512f,0x804225,0x573316,0x514524][i%4],13);
   }
 }
 for(let i=0;i<1550;i++){
   let x=R()*90-45,z=R()*79-30;
   let size=.036+R()**4*.17;
   add('gem',I,x,.005,z,size,size*.62,size*.8,[0x756252,0x554b40,0x978571][i%3]);
   if(abs(x)<6||abs(x)<23&&R()>.19)continue;
   for(let j=0;j<4;j++){
     let h=.08+R()*.39;
     beam(I,[x,-.03,z],[x+R()*.52-.12,h,z+R()*.32-.13],.042,j%2?0xb4975b:0x857040,0,'spike');
   }
 }
 for(let j=0;j<146;j++){
   const x=(j%2?-1:1)*(5+R()*40),z=R()*74-28;
   for(let i=0;i<9;i++){
     const y=R()*.44+.18,dx=R()*.86;
     beam(I,[x+dx,.01,z],[x+dx-.03+R()*.28,y,z+R()*.36],.025,0x95743c,0,'spike');
     if(i%3===0)beam(I,[x+dx,y*.77,z],[x+dx+.19,y+.16,z],.038,0xe2be7a,0,'flare');
   }
 }
 r.bake(s.stage);
 return ()=>{
   for(let c of s.zones){
     const col=c.taken?0x42e2c1:0xffb049;
     add('ring',I,c.x,.04,c.z,12,1,12,col,-.82);
     add('disc',I,c.x,.021,c.z,12,1,12,col,-.075);
     flag(frame(I,c.x,0,c.z-2),5.55,c.taken?0x136c71:red);
   }
   for(let [x,z] of fires)for(let j=0;j<6;j++){
     let t=s.time*10+j*7+x;
     add('spike',frame(I,x+.14*cos(t),2.22,z+.12*sin(t),0,.24*sin(t),cos(t)*.32),0,0,0,.42,.9+.52*cos(t),.4,j%2?0xffaa21:0xffee82,6);
   }
 }
}
