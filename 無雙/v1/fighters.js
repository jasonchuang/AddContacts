'use strict';
function fighter(r,s,u){
 const {add,beam}=r,hero=u===s.p,officer=u.rank>0,rich=hero||officer,
  detail=rich||distance(u,s.p)<12,k=hero?s.hero:-1,t=s.time,run=u.pace,step=u.step;
 const gold=rich?0xe2af62:0x987440,leather=0x312425,hair=0x201819,skin=k===1?0xb66642:0xc08b66;
 const cloth=hero?s.config.cloth:officer?0xa51412:[0x972c28,0x691c21,0x802822][u.id%3];
 const metal=hero?s.config.steel:officer?0x997447:0x50505a;
 const fall=clamp(u.dying*3,0,1),dash=hero&&s.roll>0?sin(s.roll/.29*Math.PI):0;
 const m=u.move,f=m?m.t/m.duration:0,spin=m?.spin,ult=m?.type==='ult',heavy=m?.type==='heavy';
 const wind=u.wind?1-u.wind/u.full:0,attack=u.swing/.35,swipe=m?sin(Math.PI*f):0;
 const cut=m?clamp((f-(heavy?.32:.16))/.46,0,1):0;
 const sweep=m?(m.n%2?-1:1)*(1-2*cut)*swipe:wind-attack;
 const turn=spin?TAU*f*(ult?3:1):sweep*.8;
 let size=hero?[1.08,1.13,1.16][k]:officer?u.rank===2?1.38:1.16:.92+(u.id%6)*.013;
 let y=.935+abs(cos(step))*.051*run+sin(t*3+u.id)*.009-.21*dash-.1*swipe;
 y=y*(1-.74*fall)+sin(fall*Math.PI)*.35-max(0,u.dying-.62)*2.6;
 let base=frame(identity,u.x,y*size,u.z,u.yaw+turn*.35,fall*1.57,0,size);
 let body=frame(base,0,0,0,turn*.65,-.08-.16*run-.47*dash+(u.stun?.32:0)+wind*.2-.23*attack);
 const shape=(type,m,x,y,z,w,h,d,c,a)=>add(type,m,x,y,z,w,h,d,c,a);
 const piece=(...args)=>shape('flare',...args);
 const plate=(...args)=>shape('rod',...args);
 const oval=(...args)=>shape('ball',...args);
 const box=(...args)=>shape('box',...args);
 if(!fall)add('disc',identity,u.x,.018,u.z,1.25,1,.89,0x130d0a,-.32);
 r.flash(u.flash*6);
 for(let sign of [-1,1]){
   const walk=sin(step)*run*sign,wide=rich?.17:.13;
   let leg=frame(base,sign*wide,-.035,.035*sign,0,walk*.86+.19+.12*swipe,sign*(.135+.11*swipe));
   const shin=frame(leg,0,-.42,0,0,-.29-max(0,cos(step)*sign)*run*.87);
   plate(leg,0,-.2,0,.22,.46,.235,0x322c31);
   piece(shin,0,-.21,0,.147,.45,.177,leather);
   box(shin,0,-.418,-.057,.16,.139,.29,0x231e21);
   if(detail){
     plate(shin,0,-.13,0,.179,.255,.195,metal,1);
     for(let y of [-.03,-.24])plate(shin,0,y,0,.189,.02,.205,gold,1);
     oval(shin,0,0,-.063,.166,.18,.121,metal,1);
   }
 }
 piece(base,0,-.127,0,.74,.49,.57,cloth);
 piece(base,0,-.071,0,.702,.46,.544,metal,1);
 if(detail)for(let i=0;i<5;i++)plate(base,0,.062-i*.086,0,.539+i*.04,.018,.42+i*.031,i===4?gold:leather,1);
 const chest=frame(body,0,.34,0,0,Math.PI);
 piece(chest,0,0,0,k===2?.75:.624,.57,.432,metal,1);
 plate(body,0,.092,0,.545,.125,.392,leather);
 oval(body,0,.59,0,.54,.171,.457,cloth);
 if(detail){
   for(let j=0;j<4;j++)plate(body,0,.19+j*.066,0,.54+j*.021,.024,.385+j*.014,0x433735,1);
   box(body,0,.09,-.21,.165,.11,.039,gold,1);
   for(let side of [-1,1]){
     beam(body,[side*.24,.605,-.115],[0,.29,-.225],.066,leather,0,'box');
     if(rich)for(let j=0;j<5;j++)oval(body,side*(.03+j*.045),.477,-.233+j*j*.003,.023,.027,.023,gold,1);
   }
 }
 if(rich){
   const cape=frame(body,0,.574,.19,sin(t*4)*.08,-.13-run*.55-.14*sin(t*4)-dash*.34);
   shape('cape',cape,0,0,0,.88,1,1,cloth,4);
   shape('edge',cape,0,0,0,.88,1,1,gold,4);
   for(let i of [-1,1])beam(body,[i*.2,.595,.14],[i*.075,.48,.287],.041,gold,1);
   oval(body,0,.48,.3,.136,.131,.06,gold,1);
   oval(body,0,.48,.333,.071,.073,.03,0x3a655a,1);
 }
 const head=frame(body,0,.78,-.029,-turn*.4,.055+.12*run);
 oval(head,0,-.024,0,.302,.391,.309,skin);
 if(detail){
   for(let side of [-1,1]){
     box(head,side*.064,0,-.146,.054,.014,.012,hair);
     box(frame(head,side*.063,.026,-.147,0,0,side*.24),0,0,0,.085,.018,.015,hair);
   }
   oval(head,0,-.043,-.153,.044,.083,.044,skin);
   box(head,0,-.103,-.13,.089,.019,.029,leather);
 }
 if(k===1||k===2){
   oval(head,0,-.189,-.106,.29,.234,.21,hair);
   piece(frame(head,0,-.245,-.14,0,Math.PI+.26),0,k===1?.129:.025,0,.225,k===1?.49:.245,.15,hair);
   oval(head,0,.083,.043,.359,.3,.341,k===1?cloth:hair);
   plate(head,0,.09,0,.369,.066,.37,cloth);
   oval(head,0,.251,.047,.185,.19,.177,hair);
   plate(head,0,.207,.046,.193,.045,.193,gold,1);
 }else{
   shape('helm',head,0,.12,0,.406,.26,.411,metal,1);
   plate(head,0,.039,0,.415,.036,.428,gold,1);
   for(let sign of [-1,1])box(head,.156*sign,-.047,.027,.07,.214,.225,metal,1);
   if(rich){
     for(let j=0;j<3;j++)piece(head,0,.004-j*.063,.112,.351+j*.024,.084,.236,metal,1);
     for(let j=0;j<4;j++)plate(head,0,.061+j*.05,0,.407-j*.035,.014,.42-j*.032,gold,1);
     shape('spike',head,0,.19,-.179,.079,.257,.063,gold,1);
     plate(head,0,.25,0,.113,.146,.11,gold,1);
     for(let i=-3;i<=3;i++){
       let start=[0,.27,0];
       for(let j=1;j<=8;j++){
         let a=j/8,end=[i*.017+sin(a*4+t*5)*a*.1,.27+.69*a-.8*a*a+i*.018+sin(a*3+t*4)*a*.035,a*.78];
         beam(head,start,end,.079-.006*j,hero?0xf5f4e4:0xee2720,0,'flare');start=end;
       }
     }
   }
 }
 // Hands follow the shaft, with shoulders and bent elbows drawn between anchors.
 const tilt=rich?.54:.94;
 let weapon=frame(body,.12,.269+.226*wind+.13*swipe,-.363,
    (rich?.96:.49)*(1-swipe)+sweep*1.47,
    tilt*(1-swipe)+wind*.61-attack*.75+swipe*(heavy?.88*cos(cut*Math.PI):.07));
 const length=rich?2.33:1.65;
 const grip=(n)=>point(weapon,0,0,n);
 for(let sign of [-1,1]){
   const shoulder=frame(body,sign*.308,.48,.017,0,0,sign*.27);
   const elbow=[.429*sign,.183+.13*wind+.09*swipe,.048+sign*-.074];
   const hand=grip(sign<0?.29:-.24);
   beam(body,[sign*.28,.478,0],elbow,.187,cloth);
   beam(identity,point(body,...elbow),hand,.139*size,metal,1,'flare');
   oval(weapon,0,0,sign<0?.29:-.24,.129,.147,.147,leather);
   oval(shoulder,0,.01,0,.264,.223,.362,metal,1);
   if(detail){
     for(let j=0;j<3;j++){
       piece(shoulder,0,-j*.069,0,.277,.107,.386,metal,1);
       plate(shoulder,0,-j*.069-.049,0,.278,.019,.388,j===2?gold:leather,1);
     }
     oval(shoulder,sign*.119,-.044,0,.064,.123,.14,gold,1);
   }
 }
 beam(weapon,[0,0,rich?1.04:.66],[0,0,-length],rich?.049:.044,0x503625);
 beam(weapon,[0,0,-length+.2],[0,0,-length-.02],.079,gold,1);
 beam(weapon,[0,0,-length],[0,0,-length-(rich?.55:.33)],k===1?.279:.139,0xdee7ef,1,'spike',.075);
 if(k===1)beam(weapon,[0,.09,-length+.12],[0,.15,-length-.61],.058,0xcbd3da,1,'spike',.26);
 if(rich)beam(weapon,[0,0,-length+.17],[.06,-.235,-length+.66],.128,0xb41d13,0,'flare');
 r.flash(0);
 if(u.wind>0){
   let d=u.radius*2;
   add('ring',identity,u.x,.059,u.z,d,1,d,0xff5127,-.84);
   add('disc',identity,u.x,.049,u.z,d*wind+.01,1,d*wind+.01,0xec361e,-.28);
 }
}
