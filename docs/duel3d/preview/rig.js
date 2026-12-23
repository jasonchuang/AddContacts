'use strict';
// Motion clips are sampled on the combat clock. A hit stop therefore freezes both
// the forward kinematics and the grip/foot targets at the contact frame.
function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function tween(a,b,f){return a+(b-a)*f}
function clip(keys,f){
 let i=1;while(i<keys.length-1&&f>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],w=smooth((f-a[0])/(b[0]-a[0]));
 return a.slice(1).map((v,j)=>tween(v,b[j+1],w));
}
// time, waist turn, forward bend, grip yaw, grip pitch, grip height, reach, knee bend
const guard=[0,0,-.075,1.10,.47,.235,.34,0];
const recover=[1,...guard.slice(1)];
const moves=[
 [guard,[.19,.57,.04,1.43,.22,.28,.32,.12],[.36,.03,-.21,.04,.04,.33,.52,.15],
  [.59,-.83,-.14,-1.1,.18,.28,.36,.09],recover],
 [guard,[.18,-.64,-.2,-1.25,-.18,.15,.32,.14],[.4,-.08,-.1,.09,.06,.35,.5,.09],
  [.64,.74,.07,1.33,.42,.43,.3,.04],recover],
 [guard,[.26,.56,.14,.16,.1,.25,.21,.15],[.43,-.41,-.33,.18,.02,.34,.62,.18],
  [.61,-.38,-.29,.12,.04,.35,.56,.16],recover],
 [guard,[.2,.38,-.12,1.27,-.16,.18,.33,.18],[.44,-.32,-.2,.47,.02,.35,.43,.08],
  [.73,-.42,-.07,-.5,.25,.34,.35,.1],recover],
 [guard,[.31,.52,.21,.35,1.27,.6,.27,.1],[.5,-.11,-.36,.04,.08,.28,.48,.2],
  [.64,-.28,-.44,-.13,-.15,.22,.44,.24],recover]
];
function motion(u){
 const m=u.move;
 if(!m){
   const w=u.wind?1-u.wind/u.full:0,a=u.swing/.35;
   return [w*.36-a*.38,-.09+w*.27-a*.29,.61+w*.44-a*.54,.94+w*.29-a*.97,.25+w*.19,.33+a*.22,.07*w,0];
 }
 const f=m.t/m.duration,ult=m.type==='ult';
 const key=ult||m.spin?3:m.type==='heavy'?4:m.n;
 let phase=f;
 if(m.spin&&!ult)phase=f<m.impact?f*.44/m.impact:.44+.56*(f-m.impact)/(1-m.impact);
 let pose=clip(moves[key],phase);
 let spin=0;
 if(ult){
   const w=smooth(f/.13)*smooth((1-f)/.14);
   pose=[-.24*w,-.1-.16*w,1.1-.41*w,.46*(1-w)+.19*sin(f*TAU*3),.26+.15*w,.38,.09*w];
   spin=TAU*3*smooth((f-.02)/.94);
 }else if(m.spin){
   spin=TAU*smooth((phase-.13)/.71);
 }
 return [...pose,spin];
}
// Two-bone inverse kinematics. Choose the elbow/knee from the circle where
// the two bone-length spheres intersect, using a pole vector to orient the bend.
function joint(a,b,pole,len1,len2){
 const delta=sub(b,a),dir=norm(delta),d=clamp(hypot(...delta),.0001,len1+len2);
 const along=(len1*len1-len2*len2+d*d)/(2*d);
 const radius=sqrt(max(0,len1*len1-along*along));
 const perp=norm(cross(cross(dir,pole),dir));
 return a.map((x,i)=>x+dir[i]*along+perp[i]*radius);
}
function bone(a,b){
 const axis=norm(sub(a,b)),right=norm(cross(axis,abs(axis[2])<.95?[0,0,1]:[1,0,0]));
 return [...right,...axis,...cross(right,axis),...a];
}
function skeleton(s,u){
 // 一騎討：對手若是十四將之一（u.look），沿用他的體型；me 只用在玩家專屬的動作狀態
 const me=u===s.p,k=me?s.hero:(u.look??-1),hero=k>=0,cfg=me?s.config:u.cfg||heroes[k]||s.config,rank=u.rank,size=hero?(cfg.size??[1.085,1.13,1.16,1.12,1.09,1.07][k]):rank?rank===2?1.31:1.13:.915+(u.id%6)*.012;
 const run=u.drive,step=u.step,t=s.time,fall=smooth(u.dying/.48);
 const dodge=me&&s.roll?sin(Math.PI*s.roll/.33):0;
 let [twist,bend,yaw,pitch,height,reach,crouch,spin]=me&&!u.move?guard.slice(1).concat(0):motion(u);
 const ride=smooth(u.ride);
 // Keep the hips in the saddle through sweeping strikes; rotate the upper body.
 if(ride>0){
   twist+=ride*.65*sin(spin);
   yaw+=ride*.8*sin(spin);
   spin*=1-ride; pitch-=ride*(u.move?.31:.17);
   bend-=me&&s.charge?.23:0;
 }
 const recoil=sin(clamp(u.flinch/.32,0,1)*2.43);
 const breath=sin(t*3+u.id)*.009;
 const high=.973+breath-crouch-.028*run+.046*run*cos(step*2)-dodge*.36;
 const elev=tween(high,.22,fall)+u.lift-max(0,u.dying-.79)*1.7;
 const seat=1.758+saddleMotion(u)-.99*fall+u.lift-max(0,u.dying-.72)*2;
 const root=frame(identity,u.x,tween(elev*size,seat,ride)+sin(ride*Math.PI)*.29,u.z,u.yaw+spin,1.56*fall,fall*u.lean*.45,size);
 const hips=frame(root,0,0,0,twist*.31+sin(step)*.135*run,0,run*cos(step)*.057);
 const spine=frame(hips,0,.079,0,twist*.36-.1*run*sin(step),bend*.47-.11*run-.36*dodge+.21*recoil,recoil*u.lean*.23);
 const torso=frame(spine,0,.205,0,twist*.33-.16*sin(step)*run,bend*.53-.1*run-.29*dodge+.19*recoil);
 const neck=frame(torso,0,.355,0,-.39*twist,-.51*bend+.1*run+.17*dodge-.27*recoil);
 const head=frame(neck,0,hero||rank?.17:.14,-.037,-.27*twist,0,.08*recoil);
 const weapon=frame(torso,.055,height-.273,-reach,yaw,pitch+.22*run-.44*dodge);
 const arms=[],legs=[];
 for(let i of [-1,1]){
   const dual=k===11;
   const grip=dual?frame(torso,i*.33,height-.23+(i===1?.04:-.08),-reach*.85,
     i*.56+(yaw-1.1)*.68,pitch+.13*i+.22*run-.44*dodge):
     frame(weapon,0,0,-.222*i+.044,0,0,i*.28);
   const shoulder=point(torso,i*.267,.22,0),hand=point(grip,0,0,0);
   const elbow=joint(shoulder,hand,[i*.76,-1,.49],.33*size,.345*size);
   arms.push({i,shoulder,elbow,hand,grip});
   const cycle=(step/TAU+(i<0?.5:0))%1;
   const phase=cycle<.39?cycle/.39:(cycle-.39)/.61;
   const ground=cycle<.39;
   const stride=ground?phase-.5:.5-smooth(phase);
   const lift=ground?0:sin(Math.PI*phase)*(.29+.08*cos(Math.PI*phase));
   const strideLen=hero?1.08:.70;
   const hip=point(hips,.131*i,0,0);
   const ankle=point(root,i*tween(.19+crouch*.37+dodge*.19,.461/size,ride),
     tween(-high+.103+lift*run+.22*fall,-.713,ride),
     tween(run*stride*strideLen+i*(.106+crouch*.79)*(1-run)+.3*dodge*i,-.071,ride));
   const knee=joint(hip,ankle,vec(root,.25*i,.01,-1),.46*size,.457*size);
   if(ride){
     const seatKnee=point(root,i*.462/size,-.31,-.262);
     for(let j=0;j<3;j++)knee[j]=tween(knee[j],seatKnee[j],ride);
   }
   const foot=frame(identity,...ankle,u.yaw+spin+i*.13,-lift*run*(1-ride)+.93*fall,0,size);
   legs.push({i,hip,knee,ankle,foot});
 }
 return {hips,spine,torso,neck,head,weapon,arms,legs,run,fall,dodge,size,twist,spin};
}
