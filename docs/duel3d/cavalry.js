'use strict';
// Body heave is shared by the saddle and rider. The four feet plant at
// different phases; the hind hocks fold back while the front knees fold forward.
function saddleMotion(u){
 return .047*sin(u.step*2-.42)*u.drive+.026*cos(u.step)*u.drive;
}
function steed(r,s,u,near){
 // 一騎討：對手若是十四將之一（u.look），坐騎配色也照他的
 const {add,beam}=r,me=u===s.p,k=me?s.hero:(u.look??-1),hero=k>=0,cfg=me?s.config:u.cfg||heroes[k]||s.config;
 const f=u.step,speed=u.drive,t=s.time,fall=smooth(u.dying/.46);
 const mount=hero?smooth(u.ride):1;
 const m=frame(identity,u.x,0,u.z,u.yaw);
 const horse=frame(m,1.2*(1-mount),saddleMotion(u)+u.lift-.72*fall-max(0,u.dying-.72)*2,0,0,0,fall*1.5);
 const coat=hero?(cfg.coat??[0xd3c9af,0x8d4128,0x3b3636,0x3e3533,0xc28e52,0x989698][k]):[0x794432,0x634133,0x42302a,0x342d2d][u.id%4];
 const mane=k===0?0x87745e:0x201819;
 const leather=0x40221b,brass=hero?0xd5a157:0xa67e50;
 const cloth=hero?cfg.cloth:u.ally?0x106376:0x941d1c;
 const bulb=(...args)=>add(hero?'orb':'ball',...args);
 const centered=(m,a,b,w,h,c)=>beam(m,a,b,w,c,0,'sleeve',h);
 const heave=saddleMotion(u);
 add('disc',m,0,.02,0,1.15,1,2.36,0x20130d,-.35);
 // Barrel, flank and shoulders
 bulb(horse,0,1.156,.045,.812,.886,1.93,coat);
 bulb(horse,0,1.229,.646,.823,.85,.858,coat);
 bulb(horse,0,1.207,-.545,.747,.862,.838,coat);
 const neck=frame(horse,0,1.397,-.644,0,.071*sin(f)*speed+.036*sin(t*2+u.id)+.13*Number(me&&s.charge>0));
 centered(neck,[0,-.14,.04],[0,.623,-.404],.474,.539,coat);
 const head=frame(neck,0,.617,-.429,.033*sin(t*1.4+u.id),-.07+.06*speed*cos(f));
 bulb(head,0,0,0,.388,.472,.471,coat);
 centered(head,[0,.053,-.082],[0,-.304,-.508],.284,.32,coat);
 bulb(head,0,-.329,-.531,.297,.261,.268,mane);
 for(let side of [-1,1]){
   add('spike',frame(head,.119*side,.211,.037,0,.19,-side*.28),0,.072,0,.114,.284,.117,coat);
   if(near){
     bulb(head,.178*side,.01,-.105,.055,.058,.078,0x191410);
     bulb(head,.121*side,-.298,-.587,.053,.06,.091,0x231915);
     beam(head,[side*.166,.142,.002],[side*.147,-.301,-.479],.036,leather);
     bulb(head,side*.175,.102,-.039,.061,.062,.067,brass,1);
     beam(horse,pointLocal(horse,point(head,side*.15,-.295,-.43)),[side*.31,1.65,-.535],.018,leather);
     beam(horse,[side*.31,1.65,-.535],[side*.24,1.968,-.252],.018,leather);
   }
 }
 if(near){
   for(let k=0;k<11;k++){
     const a=k/10;
     centered(neck,[0,.615-a*.389,-.432+a*.584],[.05*sin(7*a+t*4),.751-a*.416,-.342+a*.655],.126,.155,mane);
   }
   for(let i=0;i<2;i++){
     const band=frame(head,0,-.22+i*.29,-.409+i*.338,0,.635);
     add('band',band,0,0,0,.359+i*.045,.054,.371+i*.116,leather);
   }
 }
 const phaseOffset=[0,.51,.49,.02],canter=[0,.14,.53,.68];
 for(let i=0;i<4;i++){
   const front=i<2,side=i%2?1:-1,x=side*.228,z=front?-.571:.611;
   const a=f+TAU*(speed>.85?canter[i]:phaseOffset[i]);
   const lift=max(0,sin(a))*speed;
   const contact=[x,.093+.34*lift-heave,z+speed*.51*cos(a)+(front?-.05:.065)];
   const ankle=[x,contact[1]+.15,contact[2]+.061+.11*lift];
   const knee=[x,.63+lift*.21,z+(front?-.071:.104)+speed*.21*cos(a)+(front?-.25:.19)*lift];
   const root=[x,1.202,z],hock=[x,.92+lift*.09,z+(front?.035:-.198)+.097*speed*cos(a)];
   centered(horse,root,hock,.341,front?.317:.419,coat);
   centered(horse,hock,knee,.185,.19,coat);
   centered(horse,knee,ankle,.103,.116,coat);
   centered(horse,ankle,contact,.094,.107,mane);
   add('flare',horse,...contact,.164,.154,.218,0x29201b);
   if(near){
     bulb(horse,...knee,.155,.184,.175,coat);
     bulb(horse,...ankle,.128,.146,.151,mane);
     bulb(horse,x,1.177,z,.337,.57,.476,coat);
   }
 }
 const saddle=frame(horse,0,1.578,.052);
 bulb(saddle,0,-.026,0,.868,.249,1.136,leather);
 for(let side of [-1,1]){
   const clothSide=frame(saddle,side*.391,-.236,.097,0,.052,side*.175);
   add('box',clothSide,0,0,0,.048,.568,1.022,cloth);
   add('box',clothSide,0,-.248,0,.058,.035,1.027,brass,1);
   if(near){
     for(let j of [-1,1])add('box',clothSide,0,0,j*.473,.062,.53,.039,brass,1);
     bulb(clothSide,.029*side,-.045,.22,.061,.25,.247,brass,8);
     beam(horse,[side*.36,1.382,-.412],[side*.302,1.124,-.845],.092,leather);
     beam(horse,[side*.302,1.124,-.845],[0,1.058,-.972],.089,leather);
     for(let j=0;j<5;j++)bulb(horse,side*.39,1.408-j*.072,.667,.035,.039,.039,brass,1);
   }
 }
 if(near)bulb(horse,0,1.09,-.946,.237,.262,.094,brass,8);
 for(let j=0;j<(hero?9:2);j++){
   let prev=[0,1.505,.946];
   for(let k=1;k<=6;k++){
     const h=k/6;
     const next=[.056*cos(j*2.1)+h*.116*sin(t*4-h*5+j*.18),
      1.51-h*(1.175-.374*speed)+sin(j)*.057, .94+.258*sin(h*2.73)+h*(.086+speed*.81+.038*cos(j))];
     centered(horse,prev,next,(hero?.096:.15)*(1-.51*h),.103,j%4?mane:coat);prev=next;
   }
 }
}
function pointLocal(m,p){
 const v=sub(p,m.slice(9));
 return [0,3,6].map(i=>dot(v,m.slice(i,i+3)));
}
// Distant silhouettes use the same simulation pose and team colors with fewer
// meshes. No second population is created when detail levels change.
function formation(r,s,u,far){
 const {add,beam}=r,step=u.step,gait=sin(step)*u.drive;
 const gear=u.ally?0x128ba1:0xa42a1c,steel=u.ally?0x596574:0x474144;
 const fall=smooth(u.dying/.46),rider=u.mounted;
 const base=frame(identity,u.x,u.lift-.79*fall-max(0,u.dying-.71)*2,u.z,u.yaw,fall*1.5);
 const y=(rider?1.74+saddleMotion(u):.93+.038*abs(gait));
 const body=frame(base,0,y,0,.21*sin(u.swing*8),-.14*u.drive+.26*u.flinch);
 if(rider&&!far)steed(r,s,u,false);
 else if(rider){
   add('ball',base,0,1.16,0,.83,.87,1.99,0x684432);
   beam(base,[0,1.19,-.6],[0,1.97,-1.06],.44,0x69412a,0,'sleeve');
   beam(base,[0,2.07,-1.01],[0,1.74,-1.55],.287,0x523426,0,'sleeve');
   add('ball',base,0,1.37,0,.93,.54,1.13,gear);
   beam(base,[0,1.38,.79],[.1*gait,.53,1.13+.28*u.drive],.177,0x231817,0,'sleeve');
   for(let z of [-.63,.63])for(let j of [-1,1]){
     const phase=step+(j<0?Math.PI:0)+(z<0?2.41:0);
     const lift=max(0,sin(phase))*u.drive,reach=cos(phase)*.47*u.drive;
     const joint=[j*.21,.61+lift*.14,z+reach*.51+z*lift*.39];
     beam(base,[j*.21,1.19,z],joint,.213,0x543727,0,'sleeve');
     beam(base,joint,[j*.22,.07+lift*.28,z+reach],.116,0x33221b);
   }
 }
 r.flash(u.flash*3);
 add('flare',body,0,-.092,0,.693,.49,.525,gear);
 add('cuirass',body,0,.331,0,.58,.55,.424,steel,far?0:7);
 if(!far){
   if(!rider)add('disc',identity,u.x,.019,u.z,1.03,1,.69,0x150e09,-.28);
   add('band',body,0,.066,0,.588,.109,.46,0x402321);
   for(let j of [-1,1])add('ball',body,j*.28,.468,0,.269,.276,.399,steel,7);
 }
 add('band',body,0,.565,0,.44,.133,.445,gear);
 add('gem',body,0,.694,-.036,.312,.333,.324,0xb18461);
 add('helm',body,0,.817,0,.395,.225,.396,steel,1);
 for(let j of [-1,1]){
   const x=j*(rider?.41:.169);
   beam(body,[j*.167,0,0],[x,-.402,rider?-.22:j*gait*.202],.188,steel);
   beam(body,[x,-.402,rider?-.22:j*gait*.202],[x,rider?-.696:-.9,rider?0:j*gait*.43],.151,0x352621);
   beam(body,[j*.299,.515,0],[j*.227,.198,-.273],.147,gear);
 }
 const pole=frame(body,.17,.25,-.3,.47,.87-.69*sin(u.swing*8));
 if(u.kind!=='archer'){
   beam(pole,[0,0,.57],[0,0,-1.68],.045,0x37231a);
   add('spike',frame(pole,0,0,-1.75,0,-.7),0,0,0,.097,.25,.09,0xccc4ac);
 }
 kit(r,u,body,gear);
 r.flash(0);
}
function kit(r,u,body,gear){
 const {add,beam}=r;
 if(u.kind==='shield'){
   const shield=frame(body,-.19,.161,-.461,.18,.127);
   add('box',shield,0,0,0,.641,.981,.103,gear);
   for(let i of [-1,1])add('box',shield,i*.29,0,-.047,.052,.99,.052,0xb78b51,1);
   add('ball',shield,0,0,-.058,.382,.374,.084,0xccac76,8);
 }else if(u.kind==='archer'){
   for(let j of [-1,1]){
     beam(body,[-.24,.32,-.48],[-.26,.32+j*.617,-.261],.049,0xb2864a);
     beam(body,[-.26,.32+j*.617,-.261],[.17,.31,-.218],.014,0xddd6ac);
   }
   beam(body,[-.144,.01,.233],[.23,.62,.23],.143,0x5a3220);
 }
 if(u.standard){
   beam(body,[.19,.13,.147],[.19,1.99,.148],.041,0x41271b);
   add('banner',body,.32,1.395,.162,.538,1.096,.52,gear,3);
 }
}
function volleys(r,s){
 for(const a of s.shots){
   const f=a.t/a.life;
   const pt=t=>[tween(a.x,a.tx,t),1.4*(1-t)+.24*t+15*t*(1-t),tween(a.z,a.tz,t)];
   r.beam(identity,pt(f),pt(f+.045),.036,a.ally?0x79ece5:0xffbd5a,6);
   if(a.target===s.p){
     r.add('ring',identity,a.tx,.065,a.tz,3,1,3,0xf04f20,-.89);
     r.add('disc',identity,a.tx,.054,a.tz,3*f+.01,1,3*f+.01,0xff752b,-.28);
   }
 }
}
