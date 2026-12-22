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
function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false});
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
 uniform float time,stage;
 `;
 const common=uniforms+`
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 normal;
 layout(location=2)in mat3 model;
 layout(location=5)in vec3 offset;
 layout(location=6)in vec4 ink;
 vec3 world(){
   vec3 p=model*pos+offset;
   if(ink.a==3.||ink.a==4.){
     float k=ink.a==3.?1.:max(0.,offset.y-p.y+.17);
     p.x+=k*.12*sin(time*4.+p.y*3.+p.x);
     p.z+=k*.065*cos(time*5.+p.x*4.+p.y);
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
 uniform highp sampler2DShadow sm;
 uniform sampler2D ground,embroidery;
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
   if(m!=2. && d<rangeToHero-.68 && (abs(P.x)>28.7 || P.z>29. || P.z< -27. || m==3.))discard;
   if(m<0.){color=vec4(c,-m);return;}
   if(m==2.){
     vec3 dirt=texture(ground,P.xz*.18).rgb;
     float grain=texture(ground,P.zx*.046).r;
     c=dirt*(.54+grain*.77);
     c*=mix(vec3(1.),vec3(.67,.74,.76),smoothstep(8.,25.,abs(P.x)+sin(P.z*.45)*3.));
     c*=.96+.07*sin(P.z*.9+P.x*.7);
     n=normalize(vec3((dirt.r-.55)*.65,1.,(grain-.5)*.44));
   }else{
     vec2 uv=vec2(P.x+.47*P.z,P.y+.32*P.z);
     float g=texture(ground,uv*.55).r;
     c*=.77+.39*g;
     if(m==4.){
       float h=-local.y/1.27;
       float x=(local.x-.11*h*h)/(.58+.73*h);
       vec2 q=vec2(x*1.1,(h-.465)*1.7)+.5;
       vec3 thread=texture(embroidery,clamp(q,.001,.999)).rgb;
       c=c*(.76+.18*g)*(1.-thread.r)+thread*1.35;
       if(abs(abs(x)-.459)<.006)c=vec3(.81,.56,.24);
     }
     if(m==5.){
       vec2 brick=vec2((P.x+P.z)*.85,P.y*2.2);
       brick.x+=.5*floor(brick.y);
       vec2 f=fract(brick);
       c*=.82+.32*fract(sin(dot(floor(brick),vec2(9.1,31.)))*1234.);
       c*=.73+.27*smoothstep(.0,.055,min(f.x,f.y));
     }
   }
   float vis=visibility(),lit=max(dot(n,L),0.)*vis;
   vec3 ambient=mix(vec3(.3,.27,.27),vec3(.73,.79,.9),.5+.5*n.y);
   vec3 rgb=c*(ambient+vec3(1.18,.86,.53)*lit);
   float rim=pow(1.-abs(dot(n,V)),3.)*max(.0,dot(L,-V)+.45);
   rgb+=vec3(1.,.73,.38)*(rim*.27+pow(max(0.,dot(normalize(L+V),n)),32.)*vis*(m==1.?1.3:.055));
   if(m==1.)rgb+=vec3(.12,.14,.16)*smoothstep(.18,.8,reflect(-V,n).y);
   if(m==6.)rgb=paint.rgb;
   rgb*=mix(vec3(1.),vec3(.8,.89,1.),stage*.06);
   float fog=1.-exp(-pow(max(d-5.,0.)*.011,1.6));
   vec3 mist=mix(vec3(.59,.6,.6),vec3(.98,.76,.52),pow(max(0.,dot(-V,L)),2.));
   color=vec4(mix(rgb,mist,fog),1.);
 }`);
 const sky=program(`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,1.,1.);}`,uniforms+`
 in vec2 uv;out vec4 color;uniform sampler2D clouds;
 void main(){
   vec3 v=normalize(camera*vec3(uv/proj,-1.));
   float x=atan(v.x,-v.z)/6.2831853+.5;
   float y=clamp(.724-asin(v.y)*.92,.003,.997);
   vec3 rgb=texture(clouds,vec2(x,y)).rgb;
   color=vec4(rgb,1.);
 }`);
 const buf=gl.createBuffer(),banks={},meshes=shapes();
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
 let queue={},fixed={},transparent={},flash=0;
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
   const radius=view.zoom+(p.move?.type==='ult'?1.1:0);
   eye=vec(cam,.22,s.quake*(Math.random()-.5),radius);
   eye[0]+=p.x;eye[1]+=1.08;eye[2]+=p.z;
   const focal=1.82;
   proj=[focal*canvas.height/canvas.width,focal];
   const runs=[];let size=0;
   for(const q of [fixed,queue,transparent])for(const [name,a] of Object.entries(q)){
     runs.push({mesh:banks[name],start:size*4,n:a.length/16,alpha:q===transparent,a});size+=a.length;
   }
   const data=new Float32Array(size);
   for(let run of runs)data.set(run.a,run.start/4);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
   function pass(program){
     gl.useProgram(program);const loc=k=>gl.getUniformLocation(program,k);
     gl.uniform3fv(loc('eye'),eye);gl.uniform2fv(loc('proj'),proj);
     gl.uniform3f(loc('lightCenter'),p.x,0,p.z);
     gl.uniformMatrix3fv(loc('camera'),false,cam);gl.uniformMatrix3fv(loc('sun'),false,light);
     gl.uniform1f(loc('time'),s.time);gl.uniform1f(loc('stage'),s.stage);
     gl.uniform1i(loc('sm'),0);gl.uniform1i(loc('ground'),1);gl.uniform1i(loc('clouds'),2);gl.uniform1i(loc('embroidery'),3);
   }
   function draw(alpha){
     for(const {mesh,n,start,alpha:blend} of runs){
       if(blend!==alpha)continue;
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
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);pass(sky);
   gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.DEPTH_TEST);pass(main);draw(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   draw(true);gl.depthMask(true);gl.disable(gl.BLEND);
   queue={};transparent={};
 }
 return {add,beam,project,render,flash:v=>flash=v,bake(){fixed=queue;queue={}}};
}
