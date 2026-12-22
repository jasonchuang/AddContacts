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
 function lantern(m,x,y,z,mat=6){
   const trim=mat===32?30:0;
   if(s.terrain===1)s.lights.push(point(m,x,y,z));
   add('orb',m,x,y,z,.68,.82,.68,0xff7925,mat);
   for(const i of [-1,1]){
     add('band',m,x,y+i*.38,z,.43,.093,.43,wood,trim);
     add('band',m,x,y+i*.26,z,.575,.04,.575,0xffc555,mat);
   }
   add('rod',m,x,y-.58,z,.065,.37,.065,0xbb3219,trim);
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
   // Triangulate the shore from the same cross sections that guide movement.
   box(I,0,-.74,10,260,.22,254,0x214460,14);
   function patch(a,b,c){
     add('shore',[b.x-a.x,0,b.z-a.z,0,1,0,c.x-a.x,0,c.z-a.z,a.x,0,a.z],0,0,0,1,1,1,0xffffff,2);
   }
   const [west,east]=s.map.sides;
   for(let j=1;j<west.length;j++){
     patch(west[j-1],east[j-1],west[j]);patch(east[j],west[j],east[j-1]);
   }
   for(const side of [-1,1]){
     for(let i=0;i<5;i++)ship(side*(15+i*21),-69-i%3*17,side*.4+R()*.33,.98+R()*.27);
     for(let j=0;j<4;j++)ship(side*(88+R()*8),-34+j*33,1.46,1.08);
     for(let x=0;x<23;x+=4){
       box(I,side*(x+2),.02,-56,4,.19,1.7,wood);
       if(x%8===0)lantern(I,side*(x+1),2.5,-56);
       add('rod',I,side*(x+1),.92,-56,.3,2.94,.3,wood);
     }
     tower(side*24,0,-55,.35*side,1.31,2);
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
       if(abs(abs(x)-36)<4.4)continue;
       add('gem',I,x,.022,10+(k%2?1:-1)*(4.7+R()*.96),1.7*R()+.3,.86*R()+.21,1.41,0x69634e,13);
     }
     for(let k=0;k<30;k++){
       const angle=k*.106,x=side*(100+R()*20)*sin(angle),z=8+cos(angle)*(98+R()*22);
       const height=7+R()*25+abs(x)*.17;
       add('ridge',frame(I,x,-3,z,R()*3,.05,R()*.28-.14),0,0,0,20+R()*23,height*1.76,26,0x385243,16);
     }
     tower(side*24,0,-58,.21*side,1.25,2);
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
   for(const [x,w] of s.map.bridges){
     for(let j=-15;j<=15;j++){
       box(I,x,-.109,10+j*.38,2*w,.227,.365,j%3?0x885333:0x99643c);
       for(let i of [-1,1])add('ball',I,x+i*(w-.38),.005,10+j*.38,.13,.052,.13,0x292528);
     }
     if(x)for(const side of [-1,1])for(const z of [4,16]){
       add('rod',I,x+side*w,.65,z,.32,1.5,.32,wood);
       lantern(I,x+side*w,1.79,z);
     }
   }
 }
 if(s.terrain===1)quay();
 else if(s.terrain===2)valley();
 else{
 add('box',I,0,-.2,0,190,.4,190,0xffffff,2);
 // North curtain wall, gatehouse and watch towers.
 const high=[8.5,5.6,6.5][s.terrain];
 box(I,0,high*.5,-63.0,110,high,5,brick,5);
 box(I,0,high,-63.0,110,.5,5.5,0x46464a);
 for(let h of [.31,high-.34])box(I,0,h,-60.36,102,.32,.53,0x49423d);
 box(I,0,high+.04,-59.46,6.48,2.39,.39,wood);
 box(I,0,high+.04,-59.19,6.21,2.12,.165,0x383029,12);
 for(let side of [-1,1]){
   for(let j=0;j<3;j++){
     const x=side*(8.9+6.75*j);
     box(I,x,high*.52,-60.28,1.56,high*1.025,1.16,brick,5);
     box(I,x,high,-60.15,1.88,.62,1.35,0x494341);
     if(!s.terrain)flag(frame(I,x,high,-59.38,side*-.08,0,0,1.65),1.05,0xa92e19);
   }
 }
 for(let j=-26;j<=26;j++)box(I,j*2,high+.7,-60.8,1.15,1.4,1.07,brick,5);
 for(let i of [-1,1]){
   box(I,i*6,high*.54,-60.35,3,high*1.08,3.2,0x6d6962,5);
   box(I,i*2.11,3.12,-60.25,4.2,6.24,.46,0x54201c,10);
   for(let k=0;k<9;k++){
     box(I,i*(.22+k*.46),3.15,-60.0,.06,6.3,.09,wood);
     for(let j=0;j<6;j++)add('ball',I,i*(.22+k*.46),.54+j,-59.91,.115,.126,.12,gold,1);
   }
   for(let h of [1.5,4.75,6.21])box(I,i*2.19,h,-59.92,4.33,.23,.17,0x2e2927);
   for(let k=0;k<6;k++)flag(frame(I,i*(5+k*6),high,-60.0,.02),4.95,red);
   tower(i*23,high,-62.0,0,1.25,1);
 }
 tower(0,high,-62.0,0,1.48,2);
 }
 // Keep a view of the distant ridgelines through the gaps between the tents.
 for(let i=0;i<(s.terrain===1?0:s.terrain===2?87:51);i++){
   const yaw=i*TAU/(s.terrain?87:51),radius=87;
   const x=sin(yaw)*(radius+R()*7),z=10+cos(yaw)*(radius+R()*7);
   if(s.terrain&&abs(x)<43&&z>-31&&z<46)continue;
   const m=frame(I,x,0,z,yaw,0,.18*R(),.7+R()*.92);
   let h=4.1+R()*3;
   beam(m,[0,0,0],[0,h,.24],.45,0x382b23,0,'flare');
   for(let j=0;j<(s.terrain?16:11);j++){
     const a=j*2.4,y=h-.64+R()*2;
     const radius=s.terrain?1.25+R()*2.13:2.1;
     const tip=[cos(a)*radius,y+(s.terrain?R()*2:0),sin(a)*radius*.77];
     beam(m,[0,h*.57,0],tip,.168,wood,0,'flare');
     if(s.terrain){
       for(let n=0;n<4;n++)add('ball',m,tip[0]+R()-.5,tip[1]+R()-.5,tip[2]+R()-.5,
         1.15+R()*1.7,.51+R()*1.15,1.74,[0xb53718,0xcd6119,0x744617,0x818127,0xe68931][(i+n%2)%5],13);
     }else{
       const foliage=[0x43734a,0x82a83e,0x246a51,0x62973f];
       add('ball',m,...tip,3.92,2.29,2.8,foliage[i%4],13);
       for(let l=0;l<3;l++)add('ball',m,tip[0]+cos(l*2+j),tip[1]+.75+.4*sin(l+j),tip[2]+sin(l*2+j),
         2,.95,1.94,[0x6d9842,0xacca48,0x4d9241,0x91ac35][i%4],13);
     }
   }
 }
 for(let i=0;i<1550;i++){
   let x=R()*102-51,z=R()*112-46;
   if(abs(x)>abs(s.map.edge(z,x>0?1:0))-2)continue;
   if(s.terrain===2&&abs(z-10)<6)continue;
   let size=.036+R()**4*.17;
   add('gem',I,x,.005,z,size,size*.62,size*.8,[0x756252,0x554b40,0x978571][i%3]);
   if(abs(x)<6||abs(x)<23&&R()>.19)continue;
   for(let j=0;j<4;j++){
     let h=.08+R()*.39;
     beam(I,[x,-.03,z],[x+R()*.52-.12,h,z+R()*.32-.13],.042,j%2?0xa7c24d:0x648b31,0,'spike');
   }
 }
 for(let j=0;j<146;j++){
   const x=(j%2?-1:1)*(5+R()*40),z=R()*74-28;
   if(abs(x)>abs(s.map.edge(z,x>0?1:0))-2)continue;
   if(s.terrain===2&&abs(z-10)<6)continue;
   for(let i=0;i<9;i++){
     const y=R()*.44+.18,dx=R()*.86;
     beam(I,[x+dx,.01,z],[x+dx-.03+R()*.28,y,z+R()*.36],.025,0x72a649,0,'spike');
     if(i%3===0)beam(I,[x+dx,y*.77,z],[x+dx+.19,y+.16,z],.038,0xe2be7a,0,'flare');
   }
 }
 // Windblown daisies beside the path.
 if(s.terrain!==1&&s.stage!==5)for(let i=0;i<230;i++){
   const x=(i%2?1:-1)*(7+R()*33),z=R()*69-25;
   if(s.terrain===2&&abs(z-10)<6)continue;
   for(let j=0;j<3;j++){
     const b=frame(I,x+R()*.82,.16+R()*.2,z+R()*.9,R()*TAU,R()*.6);
     beam(b,[0,-.51,0],[0,0,0],.021,0x759343);
     for(let k=0;k<5;k++)add('gem',b,.065*sin(k*TAU/5),0,.065*cos(k*TAU/5),.104,.063,.102,i%3?0xfff3d2:0xfacd52);
     add('gem',b,0,.04,0,.082,.071,.078,0xffb636);
   }
 }
 // Scenery uses its own seed so it never consumes the battle simulation's RNG.
 const garden=randomStream(191+s.stage);
 function orchard(x,z,size){
   const m=frame(I,x,0,z,garden()*TAU,0,0,size);
   const palette=s.stage===4?[0xa8415d,0xe77b8a,0xffacaa,0xffd6c0]:
     s.stage===2||s.stage===6?[0x913128,0xb93b1f,0xfa731e,0xffb32b]:
     [0x254e43,0x437636,0x84aa3f,0xc6cf55];
   beam(m,[0,0,0],[.39,3,0],.67,0x422832,30,'flare');
   for(let k=0;k<12;k++){
     const a=k*2.4,u=1.25+garden()*2.3,h=7.5-u*.8+garden()*1.4;
     const tip=[u*cos(a),h,u*sin(a)];
     const fork=[tip[0]*.71,3.3+garden(),tip[2]*.6];
     beam(m,[.35,2.6,0],fork,.27,0x482934,30,'flare');
     beam(m,fork,tip,.17,0x552f31,30,'flare');
     for(let j=0;j<9;j++){
       const b=j*2.4,w=1+garden()*1.2;
       add('ball',m,tip[0]+1.13*cos(b),h-.44+j*.149,tip[2]+1.07*sin(b),w*1.37,w*.72,w,palette[Math.floor(j*.436)],31);
     }
   }
 }
 for(const side of [-1,1]){
   if(s.terrain===0){
     for(let i=0;i<12;i++){
       const angle=i*.266;
       add('ridge',frame(I,side*86*sin(angle),-6,9+86*cos(angle),angle),0,0,0,44,36+garden()*53,39,0x365343,16);
     }
     for(const [x,z,size] of [[16,14,1.05],[34,-17,1.46],[37,32,1.3],[14,-26,1.26],[24,45,.95]])
       orchard(side*x,z+garden()*3,size);
   }
   if(s.stage===6){
     for(const [x,z] of [[33,9],[31,-6],[20,-9],[13,-14],[12,29],[42,20],[43,-6]])
       orchard(side*x,z+garden()*3,.85+garden()*.48);
   }
   if(s.stage===2)for(const [x,z] of [[17,15],[29,-8],[33,35]])orchard(x*side,z,1.25);
   if(s.stage===5)for(let i=0;i<22;i++){
     const z=i*3.45-28;
     if(abs(z-10)<7)continue;
     const m=frame(I,side*(i%4===0?18:38+garden()*7),0,z,0,0,0,.67+garden()*.84);
     add('rod',m,0,2.4,0,.53,4.9,.53,wood,30);
     // Broken fans of snow catch on the outer branches.
     add('spike',m,0,5,0,2.45,6.7,2.45,0x183945,30);
     for(let j=0;j<8;j++){
       const height=2.24+j*.79,span=2.36-j*.256;
       for(let k=0;k<7;k++){
         const a=k*TAU/7+j*2.4+garden()*.29;
         const length=span*(.79+garden()*.44);
         const limb=frame(m,0,height+garden()*.37,0,a,.24+garden()*.18);
         add('gem',limb,0,0,length*.55,length*.78+.26,.54,length*1.39,0x17454b,30);
         add('ball',limb,0,.215,length*.54,length*.72+.18,.35+garden()*.23,length*1.25,0xd8edf3,30);
       }
     }
     add('spike',m,0,8.31,0,.8,1.45,.83,0xdbedf4,30);
   }
   // A pair of forward standards frames the approach without blocking the road.
   for(let j=0;j<3;j++){
     const x=side*(8.35+j*7),z=25-j*15;
     if(s.terrain===2&&j===1)continue;
     let m=frame(I,x,0,z,-side*.43,0,0,1.12);
     add('rod',m,0,2.68,0,.15,5.36,.15,wood,30);
     add('spike',m,0,5.47,0,.24,.63,.24,gold,30);
     box(m,0,5,0,2.18,.12,.12,gold,30);
     add('banner',frame(m,0,5,.12,0,.04),0,-1.56,0,1.76,3.12,2,j===2?red:0x075568,3);
     for(const k of [.26,.48,1.47,4.73,5.06])add('band',m,0,k,0,.211,.083,.211,gold,30);
     if(s.terrain===1){
       box(m,side*1.46,4.11,0,3,.11,.11,wood,30);
       for(const a of [1.54,2.54]){
         const h=a===1.54?3.4:2.75;
         add('rod',m,side*a,(h+4.11)/2,0,.037,4.11-h,.037,gold,30);
         lantern(m,side*a,h,0,32);
       }
     }
   }
   if(s.stage===5||s.terrain===1)continue;
   for(let i=0;i<520;i++){
     const z=garden()*110-45,x=side*(4.5+garden()**1.55*(abs(s.map.edge(z,side>0?1:0))-8))-sin(z*.14);
     if(abs(z-10)>38&&abs(x)<18)continue;
     if(s.terrain===2&&abs(z-10)<6)continue;
     const color=[0x527c38,0x789c33,0xb1bc42,0x958f2b][i%4];
     for(let j=0;j<8;j++){
       const h=.16+garden()*.39;
       add('tuft',frame(I,x+garden()*1.7,0,z+garden(),garden()*TAU),0,0,0,.71,h,.63,color,18);
     }
     if(i%3===0)for(let k=0;k<10;k++){
       add('gem',I,x+garden()*1.6,.23+garden()*.22,z+garden(),.136,.089,.128,
         [0xfff7d5,0xffb32e,0xff8697,0xffdd42][i%4]);
     }
   }
 }
 // Flame fronts are drawn at deck height. Each tongue bends in the wind in the vertex shader.
 if(s.stage===3)for(const side of [-1,1]){
   for(const [x,z] of [[14,-65],[29,-75],[87,9],[88,-26]]){
     for(let k=0;k<44;k++){
       const h=2.7+garden()**2*8;
       add('flame',I,side*(x+garden()*13-6.5),2.2,z+garden()*4,1.2+h*.14,h,1.6,k%3?0xff4712:0xff8716,19);
     }
   }
 }
 // Follow each bend of the border with quay boards, rocky slopes or log fences.
 const border=randomStream(911+s.stage);
 for(const [k,side] of s.map.sides.entries()){
   const sign=k?1:-1;
   for(let j=1;j<side.length;j++){
     const a=side[j-1],b=side[j],n=Math.ceil(distance(a,b)/2.8);
     const at=f=>[a.x+sign*1.35+(b.x-a.x)*f,0,a.z+12*f];
     if(s.terrain===1){
       const v=at(0),w=at(1);
       beam(I,v,w,.18,0x82523a,0,'box',2.85);
       // Retaining wall extends below the surface.
       beam(I,[v[0],-.51,v[2]],[w[0],-.51,w[2]],.9,wood,0,'box',2.9);
     }
     for(let i=0;i<n;i++){
       const [x,,z]=at(i/n),[x1,,z1]=at((i+1)/n);
       if(s.terrain===2){
         if(abs(z-10)>5)add('gem',I,x+sign*1.8,.5,z,6,2+border()*5,6,0x59605a,13);
       }else{
         const h=s.terrain?1.32:2.05+border()*.36;
         add('rod',I,x,h/2-.23,z,.34,h+.6,.34,wood);
         if(!s.terrain)add('spike',I,x,h+.24,z,.37,.51,.37,0xb07948);
         for(const y of [.46,h*.8])beam(I,[x,y,z],[x1,y,z1],.19,wood,0,'box');
         if(!i&&j%2)flag(frame(I,x,0,z,-sign*.97),5.36,z<10?red:0x006d76);
         if(!i&&s.terrain===1)lantern(I,x,1.86,z);
       }
     }
   }
 }
 // Each camp has an open gateway, a clear court and a command pavilion at the rear.
 for(const camp of s.map.bases){
   const ally=camp.ally,dir=ally?-1:1,cloth=ally?0x047c85:0xb53022,trim=ally?0x39d7cf:0xff5937;
   const m=frame(I,0,0,camp.z,ally?Math.PI:0);
   const gate=frame(m,0,0,9.8);
   if(ally||s.terrain) tower(0,0,camp.z-12*dir,ally?Math.PI:0,1.52,2);
   for(const a of [-1,1]){
     const x=a*7.8;
     box(gate,x,3.31,0,.61,6.62,.62,wood);
     for(const y of [.36,.94,4.75,5.05,6.34])box(gate,x,y,0,.72,.19,.76,gold);
     box(gate,x,.51,0,1.17,1,1.21,brick,13);
     flag(frame(gate,x,5.46,0,0,0,0,1.56),4.31,cloth);
     lantern(gate,x-a*1.15,4.64,.14);
     torch(a*9.3,camp.z+10.8*dir);
     for(let k=0;k<3;k++){
       const z=camp.z+(6-k*7)*dir;
       tent(a*18,z,-a*1.57);
       flag(frame(I,a*14.6,0,z,-a*1.16),6.29,cloth);
       for(let j=-2;j<=2;j++)box(I,a*15.66,1.09,z+j*.87,.3,2.18,.52,wood);
     }
     flag(frame(m,a*6,0,-8.3,0,0,0,1.48),6.3,cloth);
     for(let j=0;j<7;j++)box(m,a*(10.5+j*2.1),1.21,-12,.67,2.42,.62,wood);
     box(m,a*16.8,1.88,-12,13.9,.32,.36,cloth);
     }
   for(let j=0;j<12;j++){
       const a0=(j+.15)*TAU/12,a1=(j+.85)*TAU/12;
       beam(m,[sin(a0)*9,.063,cos(a0)*9],[sin(a1)*9,.063,cos(a1)*9],.1,trim,6,'box');
   }
   box(gate,0,5.83,0,18.95,.93,.61,cloth);
   for(let y of [5.31,6.31])box(gate,0,y,0,19.5,.14,.75,gold);
   for(let j=-8;j<=8;j++)box(gate,j,5.13,0,.8,.35,.28,cloth);
   // An illuminated name board on both faces of the gate.
   for(const a of [-1,1]){
     const face=frame(gate,0,5.82,a*.4,a<0?Math.PI:0);
     box(face,0,0,0,5.1,1.69,.18,gold);
     box(face,0,0,.1,4.93,1.55,.08,cloth,ally?27:28);
   }
 }
 if(s.flood){
   for(const c of s.flood.gates){
     // Timber sluice on the bank, with the operating circle on dry ground.
     const m=frame(I,c.x,0,c.z-6.6);
     for(const side of [-1,1]){
       box(m,3.76*side,2.7,0,.74,5.85,1.15,wood,30);
       box(m,3.76*side,.68,0,1.43,1.36,1.7,brick,30);
       for(const y of [1.46,3.62,5])box(m,3.76*side,y,0,.86,.19,1.25,gold,30);
       lantern(m,side*3.75,4.42,.84,32);
       for(let j=0;j<5;j++)box(m,side*(4.88+j*1.48),.87,0,1.45,1.82,1.1,brick,30);
       box(m,side*8,1.9,0,8.16,.23,1.17,wood,30);
     }
     box(m,0,5.63,0,9.9,.57,1.7,0x842c26,30);
     box(m,0,6.01,0,10.5,.29,2.3,tile,30);
     flag(frame(m,0,5.93,0),4.25,0x006477);
   }
 }
 if(s.depot){
   // Dry mountain passes enclose the two approaches to the supply road.
   for(const side of [-1,1]){
     for(let i=0;i<14;i++){
       const z=i*6.3-30,x=side*(abs(s.map.edge(z,side>0?1:0))+6);
       add('ridge',frame(I,x,-2,z,garden()*4),0,0,0,29,38+garden()*42,28,0x745344,16);
     }
     const x=side*7.7,z=s.depot.z;
     cart({x,z:z+3});tent(x,z-4,-side*1.57);
     flag(frame(I,x,0,z),6.6,0x006477);
     for(let j=0;j<3;j++){
       const pile=frame(I,x+side*j*2.3,0,z-.94);
       add('flare',pile,0,1.24,0,2.4,2.45,2.4,0xd7a957,30);
       for(const y of [.35,1.25,2.24])add('band',pile,0,y,0,2.49-y*.32,.14,2.49-y*.32,wood,30);
       add('spike',pile,0,3.15,0,2.95,1.91,2.95,0xc89240,30);
     }
     for(const z of [4,24])tower(28*side,0,z,-side*.62,1.12,1);
   }
 }
 if(s.ambush){
   // Keep the centre of the signal area clear for a returning rider.
   const d=s.ambush.drum,stand=frame(I,d.x-7.8,0,d.z+.6,.35);
   const drum=frame(stand,0,1.72,0,0,Math.PI/2);
   add('band',drum,0,0,0,2.38,1.22,2.38,red);
   for(const side of [-1,1]){
     box(stand,side*1.25,1.04,0,.19,2.08,.26,wood);
     box(stand,side*1.25,.13,0,.39,.26,1.95,red);
     add('gem',stand,side*1.25,2.15,0,.31,.41,.31,gold);
     add('band',drum,0,side*.61,0,2.41,.12,2.41,gold);
     add('band',drum,0,side*.68,0,2.22,.04,2.22,0xffdf99);
     add('band',drum,0,side*.71,0,.78,.03,.78,red);
     for(let i=0;i<20;i++){
       const a=i*TAU/20;
       add('gem',drum,cos(a)*.98,side*.72,sin(a)*.98,.095,.09,.095,wood);
     }
   }
   box(stand,0,.55,0,2.74,.24,.43,red);
   flag(frame(stand,-1.74,0,-.5),5.5,0x006065);
 }
 const surname=name=>/^(諸葛|夏侯)/.test(name)?name.slice(0,2):name[0];
 r.bake(s.stage,surname(s.config.name),surname(s.chief));
 return ()=>{
   for(const camp of s.map.bases){
     const tint=camp.ally?0x29ddd6:0xff5235;
     add('disc',I,camp.x,.029,camp.z,18,1,18,tint,-.105);
     add('ring',I,camp.x,.052,camp.z,18,1,18,tint,-.84);
   }
   if(s.flood){
     const f=s.flood;
     for(const c of f.gates){
       const tint=c.taken?0x63ffe5:0xffce53,lift=c.taken?min(1,(s.time-c.at)*1.2):0;
       add('disc',I,c.x,.04,c.z,12,1,12,tint,-.14);
       add('ring',I,c.x,.052,c.z,12,1,12,tint,-.94);
       const gate=frame(I,c.x,2+lift*3.87,c.z-6.6);
       for(let j=-5;j<=5;j++)box(gate,.61*j,0,0,.59,4,.28,j%2?0x693e2c:0x96502c,30);
       for(const y of [-1.49,1.48])box(gate,0,y,.18,6.78,.25,.24,wood,30);
       for(const x of [-2,2])box(gate,x,0,.31,.21,4,.16,gold,30);
       if(lift>0)box(I,c.x,.06,11,6.7,.24,7.2,0x397c97,14);
     }
     for(const c of f.camps){
       const tilt=c.taken?min(1,(s.time-c.at)*1.6):0;
       if(tilt===1)continue;
       const camp=frame(I,c.x,-tilt*1.7,c.z,.2,tilt*1.52);
       flag(camp,6.25,red);
       box(camp,0,.7,0,3.5,1.4,2.9,0xa96042,30);
       add('skirt',camp,0,1.97,0,5.1,1.3,4.1,0xc68459,30);
     }
     if(f.start!=null){
       const len=15-f.front;
       if(len>.01)box(I,0,.025,15-len*.5,62,.18,len,0x366f83,14);
     }
   }
   if(s.depot){
     const d=s.depot,col=d.burning?0xff5619:0x48eddb;
     add('ring',I,d.x,.063,d.z,10,1,10,col,-.96);
     add('disc',I,d.x,.035,d.z,10,1,10,col,-.13);
   }
   if(s.ambush)for(const c of s.objectives){
     const drum=c===s.ambush.drum;
     if(drum&&s.points<2)continue;
     const col=c.taken?0x3afad1:0xffce53,d=drum?12:11;
     add('disc',I,c.x,.038,c.z,d,1,d,col,-.14);
     add('ring',I,c.x,.054,c.z,d,1,d,col,-.95);
     if(!drum)flag(frame(I,c.x+Math.sign(c.x)*3,0,c.z-3),6,c.taken?0x00766c:0x355782);
     if(!c.taken){
       const v=d*(.74+.24*(s.time%1));
       add('ring',I,c.x,.051,c.z,v,1,v,col,-.58*(1-s.time%1));
     }
   }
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
   if(s.stage===2&&!s.boss)for(let j=Math.ceil(s.map.edge(33,0)/2);j<=s.map.edge(33,1)/2;j++)box(I,j*2,.04,33,1.87,.029,.24,0xff7745,-.81);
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
