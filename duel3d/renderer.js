'use strict';
// Column bases followed by translation. Y is up, the camera looks along local -Z.
const identity=[1,0,0,0,1,0,0,0,1,0,0,0];
function vec(m,x,y,z){
 return [m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z];
}
function point(m,x,y,z){
 return [m[9]+m[0]*x+m[3]*y+m[6]*z,m[10]+m[1]*x+m[4]*y+m[7]*z,m[11]+m[2]*x+m[5]*y+m[8]*z];
}
function frame(m,x,y,z,yaw=0,pitch=0,roll=0,size=1){
 const c=cos(yaw),s=sin(yaw),u=cos(pitch),v=sin(pitch),a=cos(roll),b=sin(roll);
 let r=[...vec(m,c*a-s*v*b,u*b,s*a+c*v*b),...vec(m,-c*b-s*v*a,u*a,c*v*a-s*b),
 ...vec(m,-s*u,-v,c*u),...point(m,x,y,z)];
 if(size!==1)for(let i=0;i<9;i++)r[i]*=size;
 return r;
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function norm(a){let f=1/(hypot(...a)||1);return a.map(x=>x*f)}
function shapes(){
 const meshes={};
 let out;
 function tri(a,b,c,na,nb=na,nc=na){
   if(!na)na=nb=nc=norm(cross(sub(b,a),sub(c,a)));
   out.push(...a,...na,...b,...nb,...c,...nc);
 }
 function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
 // A single instanced fan of seven tapered blades, rooted at y=0.
 out=meshes.tuft=[];
 for(let i=0;i<7;i++){
   const a=i*2.4,x=sin(a)*.29,z=cos(a)*.29;
   tri([x-.065,0,z+.04],[x+.065,0,z-.04],[x*1.55,.55+.45*cos(i*7),z*1.44],[0,1,0]);
 }
 out=meshes.shore=[];
 tri([0,0,0],[0,0,1],[1,0,0],[0,1,0]);
 out=meshes.box=[];
 for(let j=0;j<3;j++)for(let i of [-.5,.5]){
   const p=(x,y)=>j===0?[i,x,y]:j===1?[y,i,x]:[x,y,i];
   quad(p(-.5,-i),p(.5,-i),p(.5,i),p(-.5,i));
 }
 function lathe(name,n,profile,smooth=true){
   out=meshes[name]=[];
   for(let i=0;i<n;i++){
     const a=i*TAU/n,b=(i+1)*TAU/n;
     for(let j=1;j<profile.length;j++){
       let [y,r]=profile[j-1],[h,q]=profile[j];
       const p=(a,y,r)=>[r*sin(a),y,r*cos(a)];
       let v=p(a,y,r),w=p(b,y,r),l=p(a,h,q),k=p(b,h,q);
       if(!smooth){quad(v,w,k,l);continue}
       const N=a=>norm([(h-y)*sin(a),r-q,(h-y)*cos(a)]);
       tri(v,w,k,N(a),N(b),N(b));tri(k,l,v,N(b),N(a),N(a));
     }
   }
 }
 const form=(r=.5)=>[[-.5,0],[-.5,.5],[.5,r],[.5,0]];
 lathe('rod',7,form());lathe('flare',9,form(.34));lathe('spike',6,[[-.5,0],[-.5,.5],[.5,0]],false);
 lathe('gem',7,[[-.5,0],[-.28,.47],[.18,.5],[.5,0]],false);
 lathe('helm',12,[[-.5,0],[-.48,.5],[.05,.46],[.38,.31],[.5,0]]);
 lathe('ball',8,[[-.5,0],[-.3,.4],[0,.5],[.3,.4],[.5,0]]);
 lathe('band',12,form());
 lathe('orb',20,Array.from({length:15},(_,i)=>[-.5*cos(i*Math.PI/14),.5*sin(i*Math.PI/14)]));
 lathe('sleeve',8,[[-.54,0],[-.47,.38],[-.13,.46],[.21,.51],[.49,.43],[.53,0]]);
 lathe('cuirass',14,[[-.5,0],[-.49,.405],[-.15,.439],[.21,.517],[.38,.5],[.5,.32],[.5,0]]);
 lathe('skirt',12,[[-.5,0],[-.49,.5],[-.12,.467],[.5,.384],[.5,0]]);
 lathe('crown',32,[[-.5,0],[-.44,.52],[-.25,.491],[.12,.445],[.33,.32],[.5,0]]);
 lathe('flame',7,[[0,.22],[.16,.5],[.44,.31],[.72,.17],[1,0]]);
 // Uneven ledges and vertical fluting along the river valley.
 out=meshes.ridge=[];
 function crag(i,j){
   const a=i*TAU/25,t=j/17;
   const profile=.51-.36*t+.048*sin(13*t+sin(a*4))-.11*t**10;
   const rib=.88+.11*cos(7*a+t)+.097*sin(5*a-2*t)+.06*sin(11*a+t*5);
   return [sin(a)*rib*profile+.12*t,
       t*.53-.035+t*(.022*cos(5*a)+.013*sin(9*a+t*5)),cos(a)*rib*profile+.075*sin(t*4)];
 }
 for(let i=0;i<25;i++){
   for(let j=0;j<17;j++)quad(crag(i,j),crag(i+1,j),crag(i+1,j+1),crag(i,j+1));
   tri(crag(i,17),crag(i+1,17),[.12,.51,-.057]);
 }
 // A contoured head with a projected, front-facing albedo. The back of
 // the skull and sideburns are under the helmet and cheek guards.
 out=meshes.face=[];
 function visage(i,j){
   const a=i*TAU/48,h=j/32,x=.5*sin(a),front=max(0,cos(a));
   const taper=.58+.42*smooth(h/.36)-.24*smooth((h-.81)/.19);
   const nose=.12*Math.exp(-x*x*115-((h-.373)**2)*70)+.035*Math.exp(-x*x*175-((h-.458)**2)*37);
   const brow=.025*Math.exp(-((h-.626)**2)*295);
   const cheeks=.026*Math.exp(-((abs(x)-.235)**2)*66-((h-.415)**2)*94);
   const lips=.044*Math.exp(-x*x*37-((h-.25)**2)*232);
   return [x*taper,h-.5,-.5*cos(a)*(.7+.3*smooth(h/.36))-front*(nose*.41+brow*.32+cheeks*.45+lips*.35)];
 }
 function faceNormal(i,j){
   return norm(cross(sub(visage(i,j+.5),visage(i,j-.5)),sub(visage(i+.5,j),visage(i-.5,j))));
 }
 for(let i=0;i<48;i++)for(let j=0;j<32;j++){
   const vs=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];
   for(const k of [0,1,2,2,3,0])out.push(...visage(...vs[k]),...faceNormal(...vs[k]));
 }
 // Continuous curtain of hair under the cheeks, tapering into fine locks.
 out=meshes.beard=[];
 function lock(i,j){
   const a=i/60-1,f=j/18,q=Math.abs(a);
   const len=(1-.44*q*q+.055*sin(i*12.4)+.021*cos(i*5.3));
   return [a*(1+.055*sin(f*5)-.29*f*f)+f*.018*sin(a*16+f*3),
    .087*q*q-f*len,-.158+.087*q*q-f*(.123-.04*q)+.0028*sin(i*3.3+f*4)];
 }
 for(let i=0;i<120;i++)for(let j=0;j<18;j++)
   quad(lock(i,j),lock(i+1,j),lock(i+1,j+1),lock(i,j+1));
 out=meshes.banner=[];
 const cloth=(i,j)=>[i/16-.5,.5-j/28+(j===28?.031*cos(i*19.5):0),.017*sin(i*1.24)];
 for(let i=0;i<16;i++)for(let j=0;j<28;j++)
   quad(cloth(i,j),cloth(i,j+1),cloth(i+1,j+1),cloth(i+1,j));
 out=meshes.wisp=[];
 quad([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]);
 out=meshes.ribbon=[];
 tri([0,0,0],[1,0,0],[0,1,0]);
 for(const [name,r] of [['ring',.49],['disc',0],['circle',.455]]){
   out=meshes[name]=[];
   const p=(i,w)=>[w*sin(TAU*i/64),0,w*cos(TAU*i/64)];
   for(let j=0;j<64;j++)quad(p(j,r),p(j,.5),p(j+1,.5),p(j+1,r));
 }
 // Tapered cloth folds and their thin embroidered hem.
 for(let trim of [false,true]){
   out=meshes[trim?'edge':'cape']=[];
   function at(i,j){
     const x=i/16-.5,h=j/10;
     return [x*(.58+h*.73)+h*h*.11,-h*1.27+sin(i*2.75)*h*.035,
       .05+.39*h+sin(i*1.54)*(.03+h*.04)-x*x*.35];
   }
   for(let i=0;i<16;i++)for(let j=0;j<10;j++){
     let a=trim?9.4:j,b=trim?9.64:j+1;
     quad(at(i,a),at(i,b),at(i+1,b),at(i+1,a));
     if(trim)break;
   }
   if(trim)for(let i=2;i<out.length;i+=6)out[i]+=.006;
 }
 return meshes;
}
// 鏡頭焦距：直式手機畫面窄，放寬視野才看得到左右
function lens(){const a=innerWidth/innerHeight;return a<1?1.82*Math.max(.62,a):1.82}
function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('請啟用硬體加速，並以支援 WebGL 2 的瀏覽器開啟。');
 function program(v,f){
   const p=gl.createProgram();
   for(let [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
     const sh=gl.createShader(kind);
     gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);
     gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     gl.attachShader(p,sh);
   }
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   return p;
 }
 const uniforms=`
 uniform vec3 eye,lightCenter;
 uniform mat3 camera,sun;
 uniform vec2 proj;
 uniform float time,stage,chapter;
 `;
 const common=uniforms+`
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 normal;
 layout(location=2)in mat3 model;
 layout(location=5)in vec3 offset;
 layout(location=6)in vec4 ink;
 vec3 world(){
   vec3 p=model*pos+offset;
   if(ink.a==18.){
     float gust=sin(p.x*.69+p.z*.48+time*2.3);
     p.x-=pos.y*pos.y*(.13+.1*gust+.04*sin(p.z*5.+time*4.));
   }
   if(ink.a==19.){
     float a=offset.x*32.+time*5.+offset.z;
     p.x+=pos.y*pos.y*(-1.65+sin(a+pos.y*5.));
     p.y+=pos.y*(sin(a)*.92+.44*cos(a*1.7));
   }
   if(ink.a==17.)p.x+=.023*pos.y*pos.y*sin(time*4.+pos.y*1.7);
   if(ink.a==3.||ink.a==4.){
     float k=ink.a==3.?.5-pos.y:max(0.,-pos.y);
     float wave=time*4.+p.y*3.+p.x;
     p.x+=k*(ink.a==3.?-.55:-.09)+k*.12*sin(wave);
     p.z+=k*(ink.a==3.?.28:.084)*cos(time*5.+p.x*4.+p.y);
     if(ink.a==3.)p.y+=k*.13*sin(wave+.8);
   }
   return p;
 }
 vec3 shadowPos(vec3 p){return ((p-lightCenter)*sun)/vec3(24.,24.,-60.);}
 `;
 const shadow=program(common+`void main(){gl_Position=vec4(shadowPos(world()),1.);}`,`void main(){}`);
 const main=program(common+`
 out vec3 P,N,S,local;
 flat out vec4 paint;
 void main(){
   P=world();N=normalize(model*(normal/vec3(dot(model[0],model[0]),dot(model[1],model[1]),dot(model[2],model[2]))));
   vec3 p=(P-eye)*camera;
   S=shadowPos(P+N*.015)*.5+.5;
   paint=ink;local=pos;
   gl_Position=vec4(p.xy*proj,-p.z*1.001-.16,-p.z);
 }`,uniforms+`
 in vec3 P,N,S,local;
 flat in vec4 paint;
 uniform bool scenery;
 uniform highp sampler2DShadow sm;
 uniform sampler2D ground,embroidery,atlas,visage,lords,river,calligraphy,plaque;
 out vec4 color;
 float visibility(){
   if(any(greaterThan(abs(S.xy-.5),vec2(.498))))return 1.;
   float total=0.;
   for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)
     total+=texture(sm,vec3(S.xy+vec2(x,y)*.00034,S.z-.00045));
   return mix(total*.25,1.,smoothstep(.41,.495,max(abs(S.x-.5),abs(S.y-.5))));
 }
 void main(){
   vec3 n=normalize(N),V=normalize(eye-P),L=sun[2],c=paint.rgb;
   float m=paint.a,d=length(eye-P);
   // Cut out foreground obstructions if the chase camera backs through the fence.
   float rangeToHero=length(eye-lightCenter-vec3(0.,1.08,0.));
   if(m!=2.&&m!=14.&&m>=0.&&d<rangeToHero-.68&&(scenery||m==3.))discard;
   if(m>=30.&&m<=32.){
     if(d<rangeToHero-.25||distance(P.xz,lightCenter.xz)<1.42)discard;
     m=m==31.?13.:m==32.?6.:0.;
   }
   if(m==19.){
     color=vec4(mix(vec3(1.,.98,.48),c,smoothstep(.09,.64,local.y)),1.);return;
   }
   if((m==6.||m< -1.)&&d<1.4)discard;
   if(m< -1.){
     vec2 xy=local.xy;
     float r=length(xy)*2.;
     float opacity=fract(-m);
     if(m> -2.){
       vec2 st=xy*.72+P.xy*.031+vec2(.042*time,.016*time);
       float n1=texture(ground,st).r;
       float n2=texture(ground,st*.33).r;
       float f=clamp((1.-r)*1.4+n1*.4+n2*.61-.72,0.,1.);
       color=vec4(c*(.58+.72*n2),f*opacity);
     }else{
       color=vec4(c,pow(max(0.,1.-r),2.6)*opacity);
     }
     return;
   }
   if(m<0.){color=vec4(c,-m);return;}
   float steel=(m==1.||m==7.||m==8.)?1.:0.;
   if(m==14.){
     vec2 q=P.xz*vec2(.074,.29);
     float ripple=texture(ground,q+time*vec2(.011,.051)).r+texture(ground,q*.63-vec2(.013,.1)*time).r-1.;
     float glint=pow(max(0.,dot(reflect(-V,normalize(vec3(.05*ripple,1.,.31*ripple))),normalize(vec3(.32,.2,-1.)))),60.);
     vec3 water=stage==1.?vec3(.027,.133,.201):vec3(.14,.397,.398);
     water+=vec3(.28,.45,.53)*(ripple*.62+.15)+glint*.8;
     if(chapter==3.)water+=vec3(1.,.39,.06)*(.25+smoothstep(.05,.42,ripple))*(.65+.32*cos(P.x*.41));
     color=vec4(water*(.64+.36*visibility()),1.);return;
   }
   if(m==2.){
     float grain=texture(ground,P.zx*.046).r;
     float wash=texture(ground,P.xz*.024).r;
     float grass=smoothstep(5.,17.,abs(P.x+sin(.35*P.z)*3.)+(wash-.5)*14.);
     c=mix(vec3(.94,.765,.496),vec3(.577,.744,.323),grass);
     if(stage==1.)c=mix(vec3(.49,.56,.62),vec3(.275,.496,.396),grass);
     c*=.862+.11*smoothstep(.35,.55,grain)+.12*wash;
     c*=.955+.079*texture(ground,P.xz*.15).r;
     // Twin ruts, irregular verges and shifting pools of light.
     float path=P.x+1.12*sin(P.z*.14)+.5*(grain-.5);
     float rut=abs(abs(path)-1.21);
     float groove=1.-smoothstep(.04,.19+.13*wash,rut);
     if(stage==0.){
       float shade=texture(ground,P.xz*.013+vec2(time*.004,0.)).r;
       float meadow=smoothstep(3.,7.,abs(path)+4.*(wash-.5)+.86*sin(P.z));
       vec3 leaf=mix(vec3(.23,.51,.28),vec3(.7,.8,.29),smoothstep(.28,.74,grain));
       c=mix(c,leaf,meadow*.83);
       c*=.82+.20*smoothstep(.31,.54,shade);
       c*=1.-groove*(.12+.26*grain)-.105*(1.-smoothstep(.18,.47,rut));
     }
     if(stage==1.){
       float puddle=smoothstep(.54,.61,wash*.7+grain*.3);
       float streak=texture(ground,P.xz*vec2(.08,.74)+vec2(0.,.08*time)).r;
       c*=1.-.32*puddle;
       c+=vec3(.26,.41,.55)*puddle*streak;
     }
     n=vec3(0.,1.,0.);
   }else{
     vec2 uv=vec2(P.x+.47*P.z,P.y+.32*P.z);
     float g=texture(ground,uv*.55).r;
     c*=.97+.06*g;
     if(m==3.){
       vec2 st=local.xy*vec2(1.,-1.)+.5;
       float fringe=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
       float line=abs(fringe-.038);
       c*=.88+.2*g;
       vec2 stamp=(st-vec2(.5,.43))*vec2(1.33,2.46)+.5;
       if(!gl_FrontFacing)stamp.x=1.-stamp.x;
       stamp=clamp(stamp,.006,.994);
       stamp.x=stamp.x*.5+(paint.r>paint.b?.5:0.);
       float crest=texture(calligraphy,stamp).r;
       if(fringe<.014||line<.006||abs(fringe-.063)<.0025)crest=1.;
       c=mix(c,vec3(1.,.77,.36),crest);
       n=normalize(cross(dFdx(P),dFdy(P)));
     }
     if(m==4.){
       float h=-local.y/1.27;
       float x=(local.x-.11*h*h)/(.58+.73*h);
       vec2 q=vec2(x*1.1,(h-.465)*1.7)+.5;
       vec3 thread=texture(embroidery,clamp(q,.001,.999)).rgb;
       c=c*(.76+.18*g)*(1.-thread.r)+thread*1.35;
       if(abs(abs(x)-.459)<.006||abs(abs(x)-.438)<.0025)c=vec3(.81,.56,.24);
       n=normalize(cross(dFdx(P),dFdy(P)));
     }
     if(m==5.){
       vec2 brick=vec2(P.x+P.z,-P.y)*.175;
       c=vec3(.583,.623,.673)*(.83+.28*texture(atlas,fract(brick)*.491+vec2(.004,.504)).r);
       c*=.68+.32*smoothstep(.1,4.,P.y);
     }
     if(m==7.){
       vec2 st=vec2(atan(local.x,local.z)*.63662,.5-local.y);
       float row=fract(st.y*5.);
       float seam=1.-smoothstep(.04,.075,row);
       c=mix(c*vec3(.49,.585,.682),c*vec3(.35,.428,.535),seam);
       c+=.055*smoothstep(.865,.91,row);
     }
     if(m==8.){
       vec2 st=clamp(local.xy*vec2(.94,-.94)+.5,.01,.99);
       float stamp=textureLod(atlas,st*.49+vec2(.505,.005),3.).r;
       float ornament=smoothstep(.43,.52,stamp);
       c*=vec3(1.,.82,.54)*(.82+.19*ornament);
     }
     if((m>=20.&&m<26.)||(m>=40.&&m<48.)){
       float id=m>=45.?m-45.:m>=40.?m-40.:m-20.;
       vec2 tile=vec2(mod(id,3.),floor(id/3.));
       vec2 st=vec2(.5-local.x*1.17,.384-local.y*1.48);
       vec2 uvFace=(tile+clamp(st,.012,.988))/vec2(3.,2.);
       c=m>=45.?texture(river,uvFace).rgb:m>=40.?texture(lords,uvFace).rgb:texture(visage,uvFace).rgb;
       // Keep the cropped edges of each cell from stretching around the ears.
       vec3 skin=m==21.?vec3(.804,.402,.29):vec3(.98,.689,.463);
       float side=smoothstep(.455,.493,abs(st.x-.5));
       c=mix(c,skin,max(side,smoothstep(.384,.45,-local.y)));
       float hairline=max(smoothstep(.23,.27,local.y),smoothstep(-.19,-.05,local.z));
       c=mix(c,m==24.?vec3(.81,.77,.72):vec3(.136,.107,.1),hairline);
     }
     if(m==27.||m==28.){
       vec2 st=clamp(local.xy*vec2(1.,-1.)+.5,.01,.99);
       if(local.z<0.)st.x=1.-st.x;
       st.y=(st.y+(m==27.?1.:2.))/3.;
       color=vec4(mix(paint.rgb*.53,vec3(1.,.91,.59),texture(plaque,st).r),1.);return;
     }
     if(m==12.){
       vec2 st=clamp(local.xy*vec2(1.,-1.)+.5,.01,.99);
       c=mix(vec3(.055,.065,.06),vec3(1.,.81,.4),texture(plaque,vec2(st.x,st.y/3.)).r);
     }
     if(m==13.){
       float stone=texture(ground,P.xy*.047+P.zz*.02).r;
       c*=.83+.17*smoothstep(.48,.56,stone);
     }
     if(m==16.){
       float stone=texture(ground,vec2(P.x+P.z,P.y*.48)*.097).r;
       float moss=smoothstep(.14,.65,n.y+stone*.36);
       c=mix(vec3(.36,.365,.338),vec3(.11,.24,.12),moss)*(.43+stone);
     }
     if(m==10.){
       c=vec3(.539,.24,.154)*(.75+.37*g);
     }
   }
   float vis=visibility(),lit=max(dot(n,L),0.)*vis;
   // Large areas of cool shadow and warm light with a narrow highlight.
   float band=.69+.24*smoothstep(.08,.14,lit)+.12*smoothstep(.56,.62,lit);
   vec3 rgb=c*mix(vec3(.67,.76,.93),vec3(1.11,1.04,.92),smoothstep(.08,.16,lit));
   rgb=rgb*.76+c*band*.24+vec3(.037,.052,.082);
   float rim=smoothstep(.89,.95,1.-abs(dot(n,V)))*max(0.,dot(L,-V)+.28);
   rgb+=vec3(1.,.89,.64)*(.22*rim+.228*steel*vis*smoothstep(.965,.982,dot(n,normalize(L+V))));
   if(m==2.)rgb=c*mix(vec3(.62,.73,.86),vec3(1.,1.,.97),smoothstep(.12,.48,lit));
   if(m==6.)rgb=paint.rgb;
   if(m==11.)rgb=mix(rgb,c,.48)+rim*.22;

   if(m==12.)rgb=mix(rgb,c,.5);
   vec2 fire=vec2(abs(P.x)-8.,P.z+33.);
   rgb+=vec3(1.,.35,.07)*(.78+.14*sin(time*9.))*exp(-.073*dot(fire,fire)-.072*(P.y-2.)*(P.y-2.));
   rgb*=mix(vec3(1.),vec3(.8,.89,1.),stage*.06);
   float fog=1.-exp(-pow(max(d-5.,0.)*.0091,1.6));
   vec3 mist=mix(vec3(.51,.738,.868),vec3(.85,.923,.93),pow(max(0.,dot(-V,L)),2.));
   float glare=max(0.,dot(-V,normalize(vec3(.53,.21,-.85))));
   vec3 haze=vec3(1.,.92,.69)*(.06*pow(glare,6.)+.07*pow(glare,32.));
   if(stage==1.){
     mist=vec3(.125,.236,.318);haze=vec3(.051,.08,.13)*pow(glare,8.);
     rgb=rgb*vec3(.50,.68,.89)+c*vec3(.036,.071,.12);
     if(m==2.)rgb=rgb*.71+vec3(.21,.36,.48)*pow(max(0.,dot(reflect(-V,n),normalize(vec3(.31,.21,-1.)))),20.);
     if(m==6.)rgb=paint.rgb*1.4;
     if(m==15.)rgb+=c*vec3(.34,.16,.057)*(1.35-.68*smoothstep(4.,16.,P.y));
     if(m==6.)fog*=.33;
     if(m!=2.&&m!=15.)rgb+=c*.09;
     fog*=.84;
   }
   if(stage==2.){
     haze=vec3(1.,.9,.7)*pow(glare,24.)*.116;
     mist=vec3(.653,.773,.803);rgb*=vec3(.97,1.01,1.055);
     fog=1.-exp(-pow(max(d-9.,0.)*.013,1.43));
   }
   if(chapter==3.){
     float fire=exp(-abs(P.z+54.)*.025);
     rgb+=vec3(.46,.112,.017)*fire*(.83+.085*sin(time*6.+P.x));
     mist=vec3(.63,.213,.104);haze*=.2;
   }
   if(chapter==6.){
     mist=vec3(.68,.38,.24);fog=min(.94,fog*1.25);
     rgb=rgb*vec3(.93,.76,.78)+vec3(.075,.024,.03);
     if(m==2.)rgb=mix(rgb,vec3(.51,.29,.12),.29);
     if(m==6.)rgb=paint.rgb;
   }
   if(chapter==7.){
     mist=vec3(.52,.69,.76);fog=min(.95,fog*1.52);haze*=.39;
     rgb=rgb*vec3(.71,.84,.93)+vec3(.01,.035,.056);
     if(m==2.)rgb=mix(rgb,vec3(.19,.31,.34),.28);
   }
   if(chapter==8.){
     mist=vec3(.93,.71,.46);fog=min(.95,fog*1.42);
     if(m==2.)rgb=mix(rgb,vec3(.78,.51,.27),.42);
     if(m==16.||m==13.||m==18.)rgb=mix(rgb,vec3(.54,.36,.18),.36);
   }
   if(chapter==4.){mist=vec3(.9,.8,.59);fog=min(.94,fog*1.3);haze*=1.12;}
   if(chapter==5.){
     if(m==2.)rgb=vec3(.87,.93,1.)*(.53+.39*lit+.32*texture(ground,P.xz*.17).r);
     if(m==2.)rgb*=1.-.16*(1.-smoothstep(.04,.26,abs(abs(P.x+1.12*sin(P.z*.14))-1.21)));
     if(m==13.||m==16.)rgb=mix(rgb*vec3(.59,.73,.82),vec3(.91,.95,.98),smoothstep(.25,.66,n.y)*.9);
     mist=vec3(.76,.84,.91);haze=vec3(.06,.09,.11);fog=min(fog*1.23,.93);
   }
   if(chapter==3.&&m==2.){
     float wet=texture(ground,P.xz*vec2(.035,.21)).r;
     float glimmer=texture(ground,P.zx*vec2(.76,.09)+vec2(time*.04,0.)).r;
     float band=pow(max(0.,dot(reflect(-V,n),normalize(vec3(-.18,.24,-1.)))),12.);
     rgb+=vec3(1.,.38,.068)*smoothstep(.43,.66,wet+.22*(glimmer-.5))*(.049+.52*band);
   }
   if(m==2.&&abs(P.z-10.)<53.){
     float t=(P.z-10.)/53.;
     float dTrail=abs(abs(P.x)-36.*(1.-t*t));
     float footpath=1.-smoothstep(1.25,3.5,dTrail+texture(ground,P.xz*.085).r-.5);
     vec3 trail=stage==1.?vec3(.28,.28,.32):chapter==5.?vec3(.55,.65,.72):vec3(.88,.68,.43);
     rgb=mix(rgb,trail*(.59+.42*lit),.66*footpath);
   }
   if(m==18.)rgb*=.64+local.y*.65;
   if(m==17.)rgb=paint.rgb*(.78+.22*smoothstep(.4,.52,dot(n,V)))+.035;
   if((m>=20.&&m<26.)||(m>=40.&&m<48.))rgb=mix(rgb,c,.81);
   rgb=mix(rgb,mist,fog)+haze;
   color=vec4(max(vec3(.0),rgb*1.065-.035),1.);
 }`);
 const sky=program(`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,1.,1.);}`,uniforms+`
 in vec2 uv;out vec4 color;uniform sampler2D clouds;
 void main(){
   vec3 v=normalize(camera*vec3(uv/proj,-1.));
   float x=fract(atan(v.x,-v.z)/6.2831853+.691+.003*sin(time*.05));
   float y=clamp(.707-asin(v.y)*1.65,.003,.997);
   vec3 rgb=texture(clouds,vec2(x,y)).rgb;
   float seam=smoothstep(.464,.5,abs(x-.5));
   rgb=mix(rgb,texture(clouds,vec2(1.-x,y)).rgb,seam*.5);
   rgb=mix(rgb,vec3(.45,.38,.31),.33*smoothstep(.72,.91,y));
   if(chapter==6.){
     float sunDisk=length(v-normalize(vec3(-.34,.19,-1.)));
     vec3 dusk=mix(vec3(1.,.58,.24),vec3(.26,.24,.47),smoothstep(.01,.51,v.y));
     color=vec4(mix(dusk,rgb*vec3(1.,.59,.37),.36)+vec3(1.,.83,.43)*(exp(-sunDisk*9.)+.7*(1.-smoothstep(.031,.033,sunDisk))),1.);
     return;
   }
   if(chapter==8.)rgb=mix(rgb,vec3(.97,.74,.47),.29);
   if(stage>0.){
     float cloud=dot(rgb,vec3(.36,.49,.15));
     float moon=length(v-normalize(vec3(.39,.213,-1.)));
     if(stage==1.)rgb=vec3(.036,.104,.184)+vec3(.19,.34,.42)*cloud+
       vec3(.26,.38,.41)*exp(-moon*7.)+vec3(.72,.82,.87)*(.69+cloud*.7)*(1.-smoothstep(.034,.036,moon));
     else rgb=mix(rgb,vec3(1.,.87,.66),.15);
     if(chapter==3.)rgb=mix(rgb,vec3(.98,.316,.074)*(cloud+.47),.94*exp(-abs(v.y)*3.2));
     if(chapter==7.)rgb=mix(vec3(.095,.18,.285),vec3(.71,.8,.84),cloud);
     if(chapter==5.)rgb=mix(vec3(.55,.68,.77),vec3(.91,.94,.98),cloud);
     color=vec4(rgb,1.);return;
   }
   color=vec4(rgb+vec3(.08,.071,.056)*pow(max(0.,dot(v,normalize(vec3(.53,.21,-.85)))),21.),1.);
 }`);
 // Trace depth discontinuities on the foreground side of silhouettes.
 const paper=program(`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`,`
 in vec2 uv;out vec4 color;
 uniform highp sampler2D art,zmap;
 float z(vec2 p){return .08/(1.0005-texture(zmap,p).r);}
 void main(){
   vec2 pixel=1./vec2(textureSize(art,0));
   vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
   float d=z(uv);
   float edge=max(max(z(uv+dx),z(uv-dx)),max(z(uv+dy),z(uv-dy)))-d;
   float ink=smoothstep(.017,.046,edge/d)*(1.-smoothstep(9.,35.,d));
   vec3 c=texture(art,uv).rgb;
   vec3 blur=(texture(art,uv-dx).rgb+texture(art,uv+dx).rgb+texture(art,uv-dy).rgb+texture(art,uv+dy).rgb)*.25;
   c=mix(c,blur,.18);
   c=mix(c,vec3(.092,.115,.154),ink*.67);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   color=vec4(c+(grain-.5)*.015,1.);
 }`);
 const screen=gl.createFramebuffer(),art=gl.createTexture(),zmap=gl.createTexture();
 let width=0,height=0;
 function beginScene(){
   gl.bindFramebuffer(gl.FRAMEBUFFER,screen);
   if(width===canvas.width&&height===canvas.height)return;
   width=canvas.width;height=canvas.height;
   for(const tex of [art,zmap]){
     const depth=tex===zmap;
     gl.activeTexture(gl.TEXTURE0+(depth?9:8));
     gl.bindTexture(gl.TEXTURE_2D,tex);
     gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,
       depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
     for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);
     for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   }
   gl.activeTexture(gl.TEXTURE0);
 }
 const buf=gl.createBuffer(),fixedBuffer=gl.createBuffer(),banks={},meshes=shapes();
 for(const [name,data] of Object.entries(meshes)){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
   for(let i=0;i<2;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
   }
   banks[name]={vao,count:data.length/6};
 }
 gl.bindVertexArray(null);
 function texture(unit,id){
   gl.activeTexture(gl.TEXTURE0+unit);
   let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   const img=document.getElementById(id);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.generateMipmap(gl.TEXTURE_2D);
   let ext=gl.getExtension('EXT_texture_filter_anisotropic');
   if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,4);
 }
 texture(1,'earth');texture(2,'sky');texture(3,'brocade');
 texture(4,'materials');texture(5,'faces');texture(10,'lords');texture(11,'river');
 const banner=document.createElement('canvas'),ink=banner.getContext('2d');
 const standards=gl.createTexture();
 function paintGate(stage,ally,enemy){
   // Each half of the texture holds a different army's seal.
   banner.width=1024;banner.height=512;
   ink.fillStyle='black';ink.fillRect(0,0,1024,512);
   ink.fillStyle=ink.strokeStyle='white';ink.lineWidth=5;
   ink.font='bold 366px "Kaiti TC","STKaiti","Songti TC",serif';
   ink.textAlign='center';ink.textBaseline='middle';
   [ally,enemy].forEach((letter,i)=>{
     const x=256+i*512;
     ink.fillText(letter,x,263,403);
     ink.beginPath();ink.arc(x,256,246,0,TAU);ink.stroke();
   });
   gl.activeTexture(gl.TEXTURE6);
   gl.bindTexture(gl.TEXTURE_2D,standards);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,banner);gl.generateMipmap(gl.TEXTURE_2D);
   banner.width=768;banner.height=768;
   ink.fillStyle='black';ink.fillRect(0,0,768,768);
   ink.fillStyle='white';ink.font='bold 186px "Kaiti TC","STKaiti","Songti TC",serif';
   ink.textAlign='center';ink.textBaseline='middle';
   ink.fillText(placeName(stage).split('').reverse().join(''),384,130,721);
   ink.strokeStyle='white';ink.lineWidth=4;ink.strokeRect(10,10,748,236);
   ink.font='bold 158px "Kaiti TC","STKaiti","Songti TC",serif';
   ink.fillText('我軍本陣',384,387);ink.fillText('敵軍本陣',384,643);
   gl.activeTexture(gl.TEXTURE7);
   gl.bindTexture(gl.TEXTURE_2D,gate);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,banner);
   gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
 }
 const gate=gl.createTexture();
 const depth=gl.createTexture(),fbo=gl.createFramebuffer(),res=1536;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,res,res,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(let [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
 [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])
   gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('無法建立陰影貼圖');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const sun=norm([.55,.66,-.83]),sunX=norm(cross([0,1,0],sun));
 const light=[...sunX,...cross(sun,sunX),...sun];
 let queue={},fixed=[],transparent={},flash=0,stream=new Float32Array(0);
 // Only the moving instances need to cross the CPU/GPU boundary every frame.
 function pack(groups,buffer,usage){
   const runs=[];let size=0;
   for(const q of groups)for(const [name,a] of Object.entries(q)){
     runs.push({mesh:banks[name],start:size*4,n:a.length/16,alpha:q===transparent,buffer});
     size+=a.length;
   }
   if(stream.length<size)stream=new Float32Array(Math.ceil(size/65536)*65536);
   let offset=0;
   for(const q of groups)for(const a of Object.values(q)){
     stream.set(a,offset);offset+=a.length;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,stream.subarray(0,size),usage);
   return runs;
 }
 function add(name,m,x,y,z,w,h,d,col,mat=0){
   const q=mat<0?transparent:queue;
   const a=q[name]??=[];
   let X=m[9]+m[0]*x+m[3]*y+m[6]*z,Y=m[10]+m[1]*x+m[4]*y+m[7]*z,Z=m[11]+m[2]*x+m[5]*y+m[8]*z;
   a.push(m[0]*w,m[1]*w,m[2]*w,m[3]*h,m[4]*h,m[5]*h,m[6]*d,m[7]*d,m[8]*d,X,Y,Z,
    (col>>16)/255+flash,((col>>8)&255)/255+flash*.7,(col&255)/255+flash*.38,mat);
 }
 function beam(m,a,b,width,col,mat=0,type='rod',depth=width){
   const y=norm(sub(b,a)),x=norm(cross(y,abs(y[2])<.92?[0,0,1]:[1,0,0])),z=cross(x,y);
   const f=[...vec(m,...x),...vec(m,...y),...vec(m,...z),...point(m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)];
   add(type,f,0,0,0,width,hypot(...sub(b,a))||.001,depth,col,mat);
 }
 function ribbon(a,b,c,color,opacity){
   let x=sub(b,a),y=sub(c,a);
   if(opacity<=.001)return;
   add('ribbon',[...x,...y,...norm(cross(x,y)),...a],0,0,0,1,1,1,color,-opacity);
 }
 let eye,cam,proj;
 function project(x,y,z){
   let a=x-eye[0],b=y-eye[1],c=z-eye[2],d=-(a*cam[6]+b*cam[7]+c*cam[8]);
   if(d<.2)return null;
   return [(1+(a*cam[0]+b*cam[1]+c*cam[2])*proj[0]/d)*.5*innerWidth,
     (1-(a*cam[3]+b*cam[4]+c*cam[5])*proj[1]/d)*innerHeight*.5,d];
 }
 function render(s,view){
   const p=s.p,yaw=view.yaw,pitch=-view.pitch;
   cam=frame(identity,0,0,0,yaw,pitch).slice(0,9);
   const cinematic=p.move?.type==='ult'?sin(Math.PI*p.move.t/p.move.duration):0;
   const ride=view.center==null?smooth(p.ride):0;
   const radius=view.zoom+ride*1.81+s.charge*.87+cinematic*1.4-s.impact*.19-.38*sin(s.roll/.33*Math.PI);
   eye=vec(cam,.22+s.quake*.38*sin(s.time*130),s.quake*.47*cos(s.time*95)+.48*cinematic,radius);
   if(view.portrait&&p.headPos){
     eye=vec(cam,0,-.025,radius);
     for(let i=0;i<3;i++)eye[i]+=p.headPos[i];
   }else{eye[0]+=p.x;eye[1]+=view.center??(1.08+ride*.54);eye[2]+=p.z}
   const focal=lens();
   proj=[focal*canvas.height/canvas.width,focal];
   const runs=fixed.concat(pack([queue,transparent],buf,gl.STREAM_DRAW));
   function pass(program){
     gl.useProgram(program);const loc=k=>gl.getUniformLocation(program,k);
     gl.uniform3fv(loc('eye'),eye);gl.uniform2fv(loc('proj'),proj);
     gl.uniform3f(loc('lightCenter'),p.x,0,p.z);
     gl.uniformMatrix3fv(loc('camera'),false,cam);gl.uniformMatrix3fv(loc('sun'),false,light);
     gl.uniform1f(loc('time'),s.time);gl.uniform1f(loc('stage'),s.terrain);gl.uniform1f(loc('chapter'),s.stage);
     gl.uniform1i(loc('sm'),0);gl.uniform1i(loc('ground'),1);gl.uniform1i(loc('clouds'),2);gl.uniform1i(loc('embroidery'),3);
     gl.uniform1i(loc('atlas'),4);gl.uniform1i(loc('visage'),5);gl.uniform1i(loc('lords'),10);gl.uniform1i(loc('river'),11);gl.uniform1i(loc('calligraphy'),6);
     gl.uniform1i(loc('plaque'),7);
   }
   const scenery=gl.getUniformLocation(main,"scenery");
   function draw(alpha,lit=false){
     let fixedPass=null;
     for(const {mesh,n,start,alpha:blend,buffer} of runs){
       if(blend!==alpha)continue;
       if(lit&&fixedPass!==(buffer===fixedBuffer)){
         fixedPass=buffer===fixedBuffer;gl.uniform1i(scenery,Number(fixedPass));
       }
       gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
       gl.bindVertexArray(mesh.vao);
       for(let i=0;i<5;i++){
         gl.enableVertexAttribArray(i+2);gl.vertexAttribDivisor(i+2,1);
         gl.vertexAttribPointer(i+2,i===4?4:3,gl.FLOAT,false,64,start+i*12);
       }
       gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.count,n);
     }
   }
   gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,res,res);
   gl.clear(gl.DEPTH_BUFFER_BIT);pass(shadow);draw(false);
   beginScene();gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);pass(sky);
   gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.DEPTH_TEST);pass(main);draw(false,true);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   draw(true,true);gl.depthMask(true);gl.disable(gl.BLEND);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
   gl.useProgram(paper);
   gl.uniform1i(gl.getUniformLocation(paper,'art'),8);gl.uniform1i(gl.getUniformLocation(paper,'zmap'),9);
   gl.drawArrays(gl.TRIANGLES,0,3);
   queue={};transparent={};
 }
 return {add,beam,ribbon,project,render,flash:v=>flash=v,bake(stage,ally,enemy){
   paintGate(stage,ally,enemy);fixed=pack([queue],fixedBuffer,gl.STATIC_DRAW);queue={};
 }};
}
