'use strict';
function battlefield(r,s){
 const {add,beam}=r,R=randomStream(718+s.stage),I=identity;
 const wood=0x513124,brick=0x666264,tile=0x394349,red=0x872f1f,gold=0xd69a4d;
 const box=(m,x,y,z,w,h,d,c,t)=>add('box',m,x,y,z,w,h,d,c,t);
 const fires=[];s.lights=[];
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
 function lantern(m,x,y,z){
   if(s.terrain===1)s.lights.push(point(m,x,y,z));
   add('orb',m,x,y,z,.68,.82,.68,0xff7925,6);
   for(const i of [-1,1]){
     add('band',m,x,y+i*.38,z,.43,.093,.43,wood);
     add('band',m,x,y+i*.26,z,.575,.04,.575,0xffc555,6);
   }
   add('rod',m,x,y-.58,z,.065,.37,.065,0xbb3219);
 }
 function ship(x,z,yaw,size){
   const m=frame(I,x,0,z,yaw,0,0,size);
   // A curved hull, three stepped decks and ribbed cloth sails.
   for(let i=-12;i<=12;i++){
     const end=abs(i)/12,w=6.9-5.8*end**3,h=2.3+1.84*end**4;
     box(m,i,h/2-.6,0,1.04,h+1,w,wood);
     box(m,i,h,0,1.07,.19,w+.18,0xbc6334);
     for(let j of [-1,1]){
       box(m,i,h+.44,w*.47*j,.1,.98,.1,wood);
       box(m,i,h+.9,w*.47*j,1.16,.11,.14,red);
     }
   }
   box(m,-6,3.79,0,6,3,4,0x5b3026);
   box(m,-6,5.43,0,6.8,.41,5,tile);
   for(let j of [-1,1])for(let i=-8;i<=8;i+=4)lantern(m,i,3.34,j*3.09);
   for(const [a,h,w] of [[-6,16,6],[2,21,8],[8.5,13,4.4]]){
     add('rod',m,a,h*.5,0,.28,h,.28,wood);
     flag(frame(m,a,h-.32,0,0,0,0,.72),3.9,red);
     const bottom=a<0?6:4;
     for(let j=0;j<10;j++){
       const f=j/10,y=bottom+f*(h-bottom-.3),b=(h-bottom-.3)/10;
       const sail=frame(m,a+.9*f,y+b*.5,1.3*sin((f+.05)*Math.PI),0,.31*cos(Math.PI*f));
       box(sail,0,0,0,w*(1-.26*f),b*1.14,.115,a===2?0xd2b57c:0xa95032,15);
       box(sail,0,-b*.49,.09,w*(1-.26*f)+.4,.106,.131,0x37201b);
     }
   }
 }
 function quay(){
   box(I,0,-.21,10,90,.42,77,0xffffff,2);
   box(I,0,-.74,0,230,.22,220,0x214460,14);
   for(let side of [-1,1]){
     for(let i=0;i<6;i++)ship(side*(15+i*21),-48-i%3*22,side*.4+R()*.33,.86+R()*.31);
     for(let j=0;j<3;j++)ship(side*(58+R()*7),-14+j*31,1.46,.92);
     for(let i=0;i<10;i++){
       const x=(i*4.6+1)*side;
       box(I,x,.046,-28.1,4.57,.23,2,wood);
       add('rod',I,x,.47,-28,.47,2.95,.47,wood);
       if(i%2===0){lantern(I,x,2.39,-28);flag(frame(I,x,0,-29),5.3,red)}
     }
     for(let i=0;i<6;i++){
       const z=-22+12*i;
       box(I,side*45,.035,z,2.2,.27,11.94,wood);
       lantern(I,side*44.8,2.38,z);
       add('rod',I,side*44.8,.7,z,.37,3.06,.37,wood);
     }
     tower(38*side,0,-26,side*.28,1.38,2);
     for(let i=0;i<4;i++)tent(side*(6+10*i),46,Math.PI);
   }
   for(let i=-1;i<=1;i++)for(let j=0;j<32;j++){
     box(I,i*27,-.07,-29-j*.44,5.7,.24,.417,0x764029);
     if(j%6===0)for(let a of [-1,1])add('rod',I,i*27+a*2.8,-.1,-29-j*.44,.28,2.47,.28,wood);
   }
 }
 function cart(c){
   const m=frame(I,c.x,0,c.z,.47);
   const h=c.taken?.2:1;
   box(m,0,.84*h,0,3.1,.31,1.9,wood);
   for(const i of [-1,1]){
     for(let j=0;j<3;j++)box(m,0,(1.1+j*.21)*h,i*.88,3.12,.177,.11,c.taken?0x392018:0x925336);
     for(let j of [-1,1]){
       const w=frame(m,j*1.04,.66*h,i*1.04,0,c.taken?1.22:0);
       for(let k=0;k<12;k++){
         const a=k*TAU/12,b=a+TAU/12;
         beam(w,[cos(a)*.66,sin(a)*.66,0],[cos(b)*.66,sin(b)*.66,0],.123,wood);
         if(k%2===0)beam(w,[0,0,0],[cos(a)*.66,sin(a)*.66,0],.056,0xb27533);
       }
       add('ball',w,0,0,0,.36,.36,.36,gold,1);
     }
     if(!c.taken)for(let j=-1;j<=1;j++)for(let k=0;k<=1;k++){
       add('ball',m,j*.87,1.51+k*.54,i*(.38-k*.155),1.04,.772,.84,0xd8b574);
     }
   }
   if(c.taken){
     for(let i=0;i<12;i++)add('spike',m,cos(i*7),.89+.23*cos(i+s.time*8),.53*sin(i*6),.62,1.7+.68*sin(s.time*12+i),.55,i%3?0xff6220:0xffcf64,6);
   }else{
     add('orb',m,1.41,2.12,.81,.51,.66,.51,0xff9b37,6);
     flag(frame(m,0,0,-1.21),5.3,red);
     add('ring',I,c.x,.048,c.z,8,1,8,0xffbd4f,-.9);
   }
 }
 function valley(){
   for(const side of [-1,1]){
     box(I,0,-.21,10+side*49,190,.42,88,0xffffff,2);
     for(let k=0;k<36;k++){
       const x=(11+R()*54)*side;
       add('gem',I,x,.022,10+(k%2?1:-1)*(4.7+R()*.96),1.7*R()+.3,.86*R()+.21,1.41,0x69634e,13);
     }
     for(let k=0;k<30;k++){
       const angle=k*.106,x=side*(79+R()*20)*sin(angle),z=8+cos(angle)*(75+R()*22);
       const height=7+R()*25+abs(x)*.17;
       add('ridge',frame(I,x,-3,z,R()*3,.05,R()*.28-.14),0,0,0,20+R()*23,height*1.76,26,0x385243,16);
     }
     for(let k=0;k<27;k++){
       const x=side*(49+R()*4),z=-29+k*3;
       if(abs(z-10)<6)continue;
       add('gem',I,x,.17,z,4+R()*6,2+R()*5,7,0x535e41,13);
     }
     for(let i=0;i<8;i++)tent(side*(5+i*5.6),-34-R()*4,0);
     tower(side*21,0,-30,.21*side,.91,2);
     for(let i=0;i<=8;i++)flag(frame(I,side*(3+i*4.75),0,-29),5.8,red);
     for(const z of [3.97,16.03]){
       const m=frame(I,side*8.14,0,z);
       add('rod',m,0,2.15,0,.33,4.3,.33,wood);
       flag(frame(m,0,3.8,0),3.75,0x125769);
       lantern(m,0,4,0);
     }
     for(let i=0;i<8;i++){
       const x=side*(6+i*5);
       flag(frame(I,x,0,47),5.4,0x115561);
     }
   }
   box(I,0,-.167,10,158,.29,10.3,0x386d6d,14);
   for(let j=-15;j<=15;j++){
     box(I,0,-.109,10+j*.38,16,.227,.365,j%3?0x885333:0x99643c);
     for(let i of [-1,1])add('ball',I,i*7.62,.005,10+j*.38,.13,.052,.13,0x292528);
   }
 }
 if(s.terrain===1)quay();
 else if(s.terrain===2)valley();
 else{
 add('box',I,0,-.2,0,190,.4,190,0xffffff,2);
 // North curtain wall, gatehouse and watch towers.
 const high=[8.5,5.6,6.5][s.terrain];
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
     if(!s.terrain)flag(frame(I,x,high,-31.38,side*-.08,0,0,1.65),1.05,0xa92e19);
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
 tower(0,high,-34,0,1.48,s.terrain===0?2:1);
 }
 // Keep a view of the distant ridgelines through the gaps between the tents.
 for(let i=0;i<(s.terrain===1?0:s.terrain===2?87:51);i++){
   const yaw=i*TAU/(s.terrain?87:51),radius=s.terrain?45:62;
   const x=sin(yaw)*(radius+R()*7),z=cos(yaw)*(radius+R()*7);
   if(s.terrain&&abs(x)<43&&z>-31&&z<46)continue;
   const m=frame(I,x,0,z,yaw,0,.18*R(),.7+R()*.92);
   let h=4.1+R()*3;
   beam(m,[0,0,0],[0,h,.24],.45,0x382b23,0,'flare');
   for(let j=0;j<(s.terrain?16:7);j++){
     const a=j*2.4,y=h-.64+R()*2;
     const radius=s.terrain?1.25+R()*2.13:2.1;
     const tip=[cos(a)*radius,y+(s.terrain?R()*2:0),sin(a)*radius*.77];
     beam(m,[0,h*.57,0],tip,.168,wood,0,'flare');
     if(s.terrain){
       for(let n=0;n<4;n++)add('ball',m,tip[0]+R()-.5,tip[1]+R()-.5,tip[2]+R()-.5,
         1.15+R()*1.7,.51+R()*1.15,1.74,[0xb53718,0xcd6119,0x744617,0x818127,0xe68931][(i+n%2)%5],13);
     }else add('ball',m,...tip,3.72,1.58,2.44,[0x65512f,0x804225,0x573316,0x514524][i%4],13);
   }
 }
 for(let i=0;i<1550;i++){
   let x=R()*90-45,z=R()*79-30;
   if(s.terrain===2&&abs(z-10)<6)continue;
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
   if(s.terrain===2&&abs(z-10)<6)continue;
   for(let i=0;i<9;i++){
     const y=R()*.44+.18,dx=R()*.86;
     beam(I,[x+dx,.01,z],[x+dx-.03+R()*.28,y,z+R()*.36],.025,0x95743c,0,'spike');
     if(i%3===0)beam(I,[x+dx,y*.77,z],[x+dx+.19,y+.16,z],.038,0xe2be7a,0,'flare');
   }
 }
 r.bake(s.stage);
 return ()=>{
   if(s.stage===3)for(const c of s.objectives){
     const m=frame(I,c.x,0,c.z);
     const col=c.taken?0xff6e27:c===s.goal()?0xffd263:0xa2927f;
     add('ring',m,0,.049,0,10,1,10,col,-.94);
     add('disc',m,0,.04,0,10,1,10,col,-.13);
     for(let j=0;j<3;j++){
       const a=j*2.094;
       beam(m,[cos(a),0,sin(a)],[0,2.65,0],.23,wood);
     }
     add('skirt',m,0,2.51,0,1.8,.77,1.8,brick,1);
     flag(frame(m,0,0,-1.8),5.56,c.taken?0x005960:red);
     if(c.taken)for(let j=0;j<15;j++){
       const t=s.time*8+j;
       add('spike',m,cos(j)*.59,3.69+.23*cos(t),sin(j)*.59,.76,2.4+sin(t),.73,j%3?0xff7720:0xffe695,6);
     }
   }
   if(s.stage===4){
     const c=s.cart,m=frame(I,c.x,0,c.z,c.yaw);
     add('ring',m,0,.042,0,s.points?18:12,1,s.points?18:12,0x44eaff,-.95);
     add('disc',m,0,.035,0,s.points?18:12,1,s.points?18:12,0x35b8da,-.09);
     box(m,0,.91,0,2.15,.4,3.8,wood);
     for(const j of [-1,1]){
       box(m,j,1.24,0,.12,.46,3.9,red);
       for(const i of [-1,1]){
         const wheel=frame(m,1.17*j,.69,i*1.19,0,-c.travelled/.69);
         for(let k=0;k<12;k++){
           const a=k*TAU/12,b=(k+1)*TAU/12;
           beam(wheel,[0,.69*cos(a),.69*sin(a)],[0,.69*cos(b),.69*sin(b)],.13,wood);
           if(k%2===0)beam(wheel,[0,0,0],[0,.69*cos(a),.69*sin(a)],.074,gold);
         }
         box(m,j,1.74,i*1.67,.12,1.91,.12,wood);
       }
       box(frame(m,j*.591,2.74,0,0,0,-j*.47),0,0,0,1.44,.12,4.11,0xe1c790);
       add('ball',m,j*.47,1.39,0,.72,.57,2.82,0x165575);
       add('ball',m,j*.47,1.45,1.23,.51,.55,.56,0xb68b65);
     }
     flag(frame(m,0,0,1.7),5.8,0x186470);
     const gate=frame(I,s.exit.x,0,s.exit.z);
     add('ring',gate,0,.042,0,10,1,10,0xffdb74,-.95);
     for(let j of [-1,1])flag(frame(gate,j*4.8,0,0),5.6,0x196d76);
   }
   if(s.stage===1)for(const c of s.objectives)cart(c);
   if(s.stage===2&&!s.boss)for(let j=-21;j<=21;j++)box(I,j*2,.04,33,1.87,.029,.24,0xff7745,-.81);
   if(!s.stage)for(let c of s.zones){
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
