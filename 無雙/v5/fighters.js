'use strict';
// Each rigid armor panel follows its underlying bone. Materials 7–11 are
// lamellar, sculpted relief, face, oak, and plume respectively.
function fighter(r,s,u){
 const {add,beam}=r,hero=u===s.p,officer=u.rank>0,rich=hero||officer,
  detail=rich||distance(u,s.p)<14,k=hero?s.hero:-1,t=s.time;
 const gold=rich?0xe5b36c:0x956b3b,leather=0x35221b,hair=k===4?0xded7c7:0x1c1716,skin=k===1?0xb66642:0xc08b66;
 const cloth=hero?s.config.cloth:u.ally?0x088ca2:officer?0x961611:[0x8b2823,0x621a19,0x80241a][u.id%3];
 const metal=hero?s.config.steel:officer?0xac844a:0x595961;
 const {hips,torso,neck,head,weapon,legs,arms,run,fall,dodge,size,twist}=skeleton(s,u);
 const plate=(...args)=>add('band',...args);
 const oval=(...args)=>add(hero?'orb':'ball',...args);
 const scale=k===3?0xffda90:k===5?0xb8c9ef:rich?0xe0d9cf:0x999495;
 if(u.ride>0)steed(r,s,u,detail);
 const shadow=1.12+u.lift*.6;
 if(u.dying<.9)add('disc',identity,u.x,.016,u.z,shadow,1,shadow*.66,0x150e09,-.32/(1+u.lift));
 r.flash(hero?u.flinch*.55:u.flash*4.2);
 for(const {hip,knee,ankle,foot} of legs){
   beam(identity,hip,knee,.199*size,0x292329,0,'sleeve');
   beam(identity,knee,ankle,.173*size,leather,0,'sleeve');
   oval(foot,0,-.036,-.067,.166,.157,.321,0x271c1a);
   if(detail){
     const shin=bone(knee,ankle),length=hypot(...sub(knee,ankle));
     add('flare',shin,0,-length*.5,0,.176*size,length*.72,.181*size,scale,7);
     for(let f of [.15,.81])plate(shin,0,-length*f,0,.18*size,.021,.191*size,gold,1);
     oval(shin,0,0,-.037,.186*size,.17*size,.148*size,metal,1);
     oval(foot,0,-.082,-.06,.18,.058,.334,0x171516);
     oval(foot,0,-.037,-.181,.17,.101,.122,metal,1);
   }
 }
 add('flare',hips,0,-.138,0,.729,.5,.565,cloth);
 add('skirt',hips,0,-.109,0,.703,.475,.516,scale,7);
 add('cuirass',torso,0,.048,0,k===2?.69:.592,.569,.424,scale,7);
 plate(hips,0,.092,0,.539,.138,.407,leather);
 oval(neck,0,-.043,0,.373,.127,.343,cloth);
 if(detail){
   for(let j of [-1,1]){
     plate(hips,0,.092+j*.056,0,.548,.014,.417,gold,1);
     beam(torso,[j*.222,.29,-.086],[0,-.084,-.199],.054,leather,0,'box',.033);
     if(rich){
       const lap=frame(hips,j*.18,-.155,-.204,-.27*j,.18,j*.11);
       add('skirt',lap,0,0,0,.293,.445,.085,0xf1ede4,7);
       beam(lap,[-.135,-.209,-.045],[.135,-.209,-.045],.019,gold,1);
       for(let a=0;a<4;a++)oval(torso,j*(.055+a*.041),.23,-.2+a*.013,.023,.023,.026,gold,1);
     }
   }
   oval(hips,0,.093,-.206,.169,.153,.054,gold,8);
   oval(torso,0,.136,-.212,.211,.209,.049,scale,8);
 }
 if(rich){
   // Collar stays on the spine, scarf ends lag behind the shoulders.
   const cape=frame(torso,0,.296,.16,sin(t*4)*.084-twist*.19,-.09-u.ride*.23-run*.31-.08*sin(t*4)-dodge*.19);
   add('cape',cape,0,0,0,.81,1,1,cloth,4);
   add('edge',cape,0,0,0,.81,1,1,gold,4);
   for(let j=0;j<4;j++){
     const a=frame(neck,0,-.071-j*.022,.01,0,.18*cos(j),.19*sin(j*2));
     oval(a,0,0,0,.451+.031*j,.098,.379+.013*j,cloth);
   }
   for(let i of [-1,1]){
     const clasp=frame(torso,i*.211,.274,.188);
     oval(clasp,0,0,0,.091,.09,.045,gold,8);
     beam(torso,[i*.197,.27,.193],[0,.161,.278],.012,gold,1);
     let start=[i*.129,.294,.191];
     for(let j=1;j<=10;j++){
       const f=j/10,end=[i*.129-f*(.53+.126*cos(t*4+f*6+i)),.29-.37*f+.09*f*sin(t*7-f*8+i),.213+f*(.65+i*.11+.3*run)];
       beam(torso,start,end,.077*(1-.46*f),cloth,0,'box',.021);start=end;
     }
   }
   oval(torso,0,.161,.276,.124,.124,.041,gold,8);
 }
 if(hero){u.headPos=point(head,0,0,0);u.headYaw=atan2(-head[6],head[8])}
 if(rich||detail&&distance(u,s.p)<5){
   const id=hero?k:[0,3,5,1,2][u.id%5];
   add('face',head,0,-.008,-.016,[.284,.302,.316,.284,.29,.272][id],.343,.321,0xffffff,20+id);
   for(const j of [-1,1])oval(head,j*.137,-.021,.006,.044,.104,.064,skin);
 }
 else{
   oval(head,0,-.016,0,.286,.346,.286,skin);
   if(detail){
     for(let side of [-1,1]){
       add('box',frame(head,side*.058,.018,-.132,0,0,side*.187),0,0,0,.077,.02,.016,hair);
     }
     oval(head,0,-.032,-.14,.049,.074,.042,skin);
     oval(head,0,-.093,-.119,.084,.011,.024,leather);
   }
 }
 if(k===1||k===2||k===4||k===5){
   if(k!==5){
     const length=k===2?.198:k===4?.37:.445;
     const tint=k===4?0xd1c8ba:0x2b201c;
     add('beard',head,0,-.129,-.004,.132,length,1,tint,17);
     oval(head,0,-.192,-.093,.211,.16,.119,tint);
     for(let i=-1;i<=1;i+=2){
       for(let j=0;j<8;j++){
         const x=i*(.117+j*.002);
         beam(head,[x,-.069,-.081],[x-.019*i,-.19-length*(.23+.01*j),-.161+j*.011],.021,tint,17,'spike');
       }
     }
   }
   if(k===4||k===5){
     oval(head,0,.024,.086,.3,.297,.236,hair);
     if(k===5)for(let j=-4;j<=4;j++)beam(head,[j*.02,.131,.107],[j*.021,-.33,.25+.14*run+.05*sin(j+t*4)],.052,hair,0,'sleeve');
   }
   oval(head,0,.144,.057,.355,.244,.35,k===1?cloth:hair);
   if(k===1){
     oval(head,0,.157,.016,.361,.183,.367,cloth);
     oval(head,0,.132,-.176,.079,.071,.031,gold,8);
   }
   plate(head,0,.101,0,.366,.058,.38,cloth);
   oval(head,0,.251,.047,.185,.19,.177,hair);
   plate(head,0,.207,.046,.193,.045,.193,gold,1);
   if(k===5)for(let j=-2;j<=2;j++)beam(head,[j*.027,.195,-.035],[j*.04,.44-.047*abs(j),.024],.049,0xecf4ff,1,'spike');
   if(k===4){
     const bow=frame(torso,.18,.093,.34,0,.1,-.59);
     for(let side of [-1,1]){
       beam(bow,[0,0,0],[.14,.68*side,.06],.051,0x512f1b);
       beam(bow,[.14,.68*side,.06],[.34,.89*side,.02],.041,gold,1);
     }
     beam(bow,[.34,-.89,.02],[.34,.89,.02],.011,0xeccfa5);
   }
 }else{
   add(rich?'crown':'helm',head,0,.158,.014,.37,.208,.398,metal,1);
   plate(head,0,.083,.008,.373,.027,.414,gold,1);
   for(let sign of [-1,1]){
     const side=frame(head,sign*.152,-.045,.038,0,.113,sign*.065);
     add('skirt',side,0,0,0,.075,.218,.248,scale,7);
     if(rich){
       oval(side,sign*.026,.045,0,.047,.126,.132,gold,8);
       for(let j=0;j<3;j++){
         const a=frame(head,0,.037,.009,sign*(j+1)*.77);
         beam(a,[0,0,.196],[0,.15,.111],.024,gold,1);
       }
     }
   }
   if(detail)add('skirt',head,0,-.047,.114,.341,.175,.199,scale,7);
   if(rich){
     oval(head,0,.154,-.164,.118,.155,.076,metal,8);
     for(let side of [-1,1])beam(head,[0,.178,-.16],[.163*side,.066,-.105],.021,gold,1);
     plate(head,0,.251,.012,.102,.125,.109,gold,1);
     if(k===3)for(const sign of [-1,1]){
       for(let j=0;j<5;j++)beam(head,[sign*.156,.044,.003],[sign*(.295-j*.021),.22+.043*j,.147-j*.039],.069,gold,1,'spike');
       for(let i=0;i<11;i++)oval(neck,sign*(.13+i*.021),-.094+.022*cos(i),.058,.157,.146,.336,0xefe0bc);
     }
     const plume=hero?0xf7efda:0xc41910;
     for(let i=0;i<(hero?28:8);i++){
       let start=[0,.27,0];
       for(let j=1;j<=14;j++){
         const f=j/14,z=f*(.599+.106*sin(i*7.7)),wave=sin(t*6+i*.037-5*f);
         const spread=sin(f*2.71);
         const end=[cos(i*2.4)*.071*spread+f*(wave*.088+.053*sin(i*.56)-.24),
           .28+(.75+.18*cos(i*1.7))*f-f*f*(1.06-run*.36)+.071*f*sin(t*4-f*6+i*.07),z];
         const dye=k===3?(i%3?0xa3161b:0x64161b):hero?[0xfff8e5,0xf1dfbc,0xeceae4,0xbcb6a7][i%4]:plume;
         beam(head,start,end,(.034+.013*spread)*(1-f*.86),dye,11,'sleeve');start=end;
       }
     }
   }
 }
 for(const {i,shoulder,elbow,hand} of arms){
   beam(identity,shoulder,elbow,.179*size,cloth,0,'sleeve');
   beam(identity,elbow,hand,.149*size,detail?scale:metal,detail?7:1,'sleeve');
   const pad=frame(torso,i*.306,.222,.006,0,0,i*(.29+.13*run));
   oval(pad,0,.001,0,.279,.23,.377,metal,1);
   if(detail){
     const wrist=bone(hand,elbow);
     plate(wrist,0,-.062,0,.149*size,.049,.163*size,leather);
     plate(wrist,0,-.081,0,.154*size,.011,.171*size,gold,1);
     add('skirt',pad,0,-.097,0,.305,.237,.402,scale,7);
     plate(pad,0,-.21,0,.308,.018,.408,gold,1);
     if(rich){
       for(let j=0;j<3;j++){
         const angle=i*(.55+j*.94);
         const disc=frame(pad,sin(angle)*.103,.017,cos(angle)*.163,-angle);
         oval(disc,0,0,0,.182,.163,.091,0xfff2da,8);
       }
       for(let j=0;j<6;j++){
         const a=j*1.01;
         oval(pad,.145*cos(a),-.174,.194*sin(a),.024,.025,.026,gold,1);
       }
     }
   }
   if(hero){
     const glove=frame(weapon,0,0,-.222*i+.044,0,0,i*.28);
     oval(glove,i*.031,.008,0,.087,.132,.141,leather);
     for(let j=0;j<4;j++){
       const finger=frame(glove,-i*.014,.024,.046-j*.033);
       oval(finger,0,0,0,.086,.067,.037,0x493225);
       oval(finger,-i*.021,-.022,0,.048,.066,.034,leather);
       oval(finger,i*.016,.028,0,.049,.021,.027,metal,1);
     }
     oval(frame(glove,i*.031,-.039,-.032,0,.61),0,0,0,.072,.062,.107,0x4f3225);
   }else oval(identity,...hand,.121*size,.134*size,.141*size,leather);
 }
 kit(r,u,torso,cloth);
 if(u.kind!=='archer'){
 const len=rich?2.35:1.62;
 beam(weapon,[0,0,rich?1.04:.66],[0,0,-len],rich?.046:.038,0x392522);
 beam(weapon,[0,0,-len+.2],[0,0,-len-.02],.068,gold,1);
 beam(weapon,[0,0,-len],[0,0,-len-(rich?.574:.33)],k===1?.279:.128,0xdee7ef,1,'spike',.056);
 if(k===1)beam(weapon,[0,.09,-len+.12],[0,.15,-len-.61],.058,0xcbd3da,1,'spike',.26);
 if(rich){
   for(const j of [-2.1,-1.96,-.46,.47,.96])beam(weapon,[0,0,j],[0,0,j+.065],.056,gold,1);
   for(let j=-2;j<=2;j++)beam(weapon,[0,0,-len+.17],[j*.041,-.24-.076*sin(t*7+j),-len+.58+.059*cos(j)],.059,0xc02317,0,'flare');
 }
 if(hero)u.tip=point(weapon,0,0,-len-.55);
 }
 r.flash(0);
 if(!u.ally&&u.wind>0&&u.kind!=='archer'&&u.target===s.p){
   const d=u.radius*2,wind=1-u.wind/u.full;
   add('ring',identity,u.x,.059,u.z,d,1,d,u.wind<.22?0xffdc81:0xff5127,-.84);
   add('disc',identity,u.x,.049,u.z,d*wind+.01,1,d*wind+.01,0xec361e,-.26);
 }
}
