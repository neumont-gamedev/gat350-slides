(() => {
"use strict";
const Y="#ffc20e", BLUE="#6ab8ff", GREEN="#5fd68a", RED="#ff5a4e", AMBER="#ff8a1f", PURPLE="#b18cff", INK="#f3f1ea", MUTE="#9b988f", LINE="#2e2e35";
const stage=document.getElementById("stage");
const slides=[...document.querySelectorAll(".slide")];
const $=id=>document.getElementById(id);
const NS="http://www.w3.org/2000/svg";
const svgEl=(tag,attrs={},parent)=>{ const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; };
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[(Math.random()*a.length)|0];
const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
// seeded random, so demos look the same every class
function srand(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const gauss=r=>{ let u=0,v=0; while(!u) u=r(); while(!v) v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const fmt=(v,d=2)=>{ const s=(+v).toFixed(d); return s.replace(/\.?0+$/,"")||"0"; };
const comma=n=>Math.round(n).toLocaleString("en-US");
let cur=-1;

/* ---------- stage + canvas sizing ---------- */
function fitStage(){
  const s=Math.min(innerWidth/1600,innerHeight/900);
  stage.style.transform=`translate(-50%,-50%) scale(${s})`;
  document.querySelectorAll("canvas").forEach(fitCanvas);
}
function fitCanvas(c){
  if(!c.offsetWidth) return;
  const r=c.getBoundingClientRect(), dpr=devicePixelRatio||1;
  const w=Math.max(1,Math.round(r.width*dpr)), h=Math.max(1,Math.round(r.height*dpr));
  if(c.width!==w||c.height!==h){ c.width=w; c.height=h; }
  c._k=c.width/c.offsetWidth;
}
function ctxOf(c){ const x=c.getContext("2d"); x.setTransform(c._k||1,0,0,c._k||1,0,0); return x; }
// pointer position in an element's own (unscaled) pixels
function localXY(e,el){ const r=el.getBoundingClientRect(), k=r.width/el.offsetWidth; return [(e.clientX-r.left)/k,(e.clientY-r.top)/k]; }
function svgXY(e,svg){ const p=svg.createSVGPoint(); p.x=e.clientX; p.y=e.clientY; const q=p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x,q.y]; }
function tabs(el,cb){ el.querySelectorAll("button[data-k]").forEach(b=>b.onclick=()=>{ set(b.dataset.k); cb(b.dataset.k); }); function set(k){ el.querySelectorAll("button[data-k]").forEach(b=>b.classList.toggle("on",b.dataset.k===k)); } return set; }
function slider(id,fmtf,cb){ const el=$(id), out=$(id+"O"); const upd=()=>{ if(out) out.textContent=fmtf(+el.value); cb&&cb(+el.value); }; el.addEventListener("input",upd); return { get:()=>+el.value, set:v=>{ el.value=v; upd(); } }; }
const A={};
const esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* shared canvas helpers */
function label(x,t,px,py,col=MUTE,size=14,align="left",font="JetBrains Mono"){ x.fillStyle=col; x.font=`${size}px "${font}",monospace`; x.textAlign=align; x.fillText(t,px,py); x.textAlign="left"; }
function dot(x,px,py,r,fill,stroke){ x.beginPath(); x.arc(px,py,r,0,7); if(fill){ x.fillStyle=fill; x.fill(); } if(stroke){ x.strokeStyle=stroke; x.lineWidth=2; x.stroke(); } }
function img(src){ const im=new Image(); im.decoding="async"; im.src=src; return im; }
function whenLoaded(im,cb){ if(im.complete&&im.naturalWidth) cb(); else im.addEventListener("load",cb,{once:true}); }
function arrowSvg(g,x1,y1,x2,y2,col,w=4,dash){
  const a=Math.atan2(y2-y1,x2-x1), h=16;
  svgEl("line",{x1,y1,x2:x2-Math.cos(a)*h*.6,y2:y2-Math.sin(a)*h*.6,stroke:col,"stroke-width":w,"stroke-linecap":"round","stroke-dasharray":dash||""},g);
  svgEl("path",{d:`M${x2},${y2} L${x2-Math.cos(a-.4)*h},${y2-Math.sin(a-.4)*h} L${x2-Math.cos(a+.4)*h},${y2-Math.sin(a+.4)*h}Z`,fill:col},g);
}
function textSvg(g,t,x,y,col=INK,size=20,anchor="start",weight=500){ const e=svgEl("text",{x,y,fill:col,"font-size":size,"font-family":"JetBrains Mono, monospace","text-anchor":anchor,"font-weight":weight},g); e.textContent=t; return e; }
function arrow2d(x,x1,y1,x2,y2,col,w=3,head=12){ const a=Math.atan2(y2-y1,x2-x1); x.strokeStyle=col; x.fillStyle=col; x.lineWidth=w; x.lineCap="round";
  x.beginPath(); x.moveTo(x1,y1); x.lineTo(x2-Math.cos(a)*head*.6,y2-Math.sin(a)*head*.6); x.stroke();
  x.beginPath(); x.moveTo(x2,y2); x.lineTo(x2-Math.cos(a-.4)*head,y2-Math.sin(a-.4)*head); x.lineTo(x2-Math.cos(a+.4)*head,y2-Math.sin(a+.4)*head); x.closePath(); x.fill(); }
const contain=(iw,ih,W,H)=>{ const s=Math.min(W/iw,H/ih); return {x:(W-iw*s)/2,y:(H-ih*s)/2,w:iw*s,h:ih*s}; };
const cover=(iw,ih,W,H)=>{ const s=Math.max(W/iw,H/ih); return {x:(W-iw*s)/2,y:(H-ih*s)/2,w:iw*s,h:ih*s}; };
// an image plus its pixels, so slides can read values under the mouse
function imgData(src){ const o={im:img(src),d:null,w:0,h:0,ready:false};
  whenLoaded(o.im,()=>{ o.w=o.im.naturalWidth; o.h=o.im.naturalHeight; const c=document.createElement("canvas"); c.width=o.w; c.height=o.h; const x=c.getContext("2d"); x.drawImage(o.im,0,0);
    try{ o.d=x.getImageData(0,0,o.w,o.h).data; }catch(e){ o.d=null; } o.ready=true; });
  return o; }
function pixelAt(o,u,v){ if(!o.ready||!o.d) return null; const i=clamp(Math.floor(u*o.w),0,o.w-1), j=clamp(Math.floor(v*o.h),0,o.h-1), k=(j*o.w+i)*4; return [o.d[k],o.d[k+1],o.d[k+2],o.d[k+3],i,j]; }

const V3={ sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm:a=>{ const l=Math.hypot(...a)||1; return a.map(v=>v/l); } };

/* ---------- one shared WebGL2 context; every demo is a full-screen fragment shader ---------- */
const GL=(()=>{
  const cv=document.createElement("canvas");
  const gl=cv.getContext("webgl2",{antialias:false,preserveDrawingBuffer:true,alpha:false});
  if(!gl){ console.warn("WebGL2 not available"); return null; }
  const FLOAT=!!gl.getExtension("EXT_color_buffer_float");
  const VS=`out vec2 vUV; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const SETTER={[gl.FLOAT]:"uniform1f",[gl.FLOAT_VEC2]:"uniform2fv",[gl.FLOAT_VEC3]:"uniform3fv",[gl.FLOAT_VEC4]:"uniform4fv",[gl.INT]:"uniform1i",[gl.BOOL]:"uniform1i",[gl.SAMPLER_2D]:"uniform1i"};
  function program(fs){ const p=gl.createProgram();
    for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){ const sh=gl.createShader(t); gl.shaderSource(sh,"#version 300 es\nprecision highp float;\nprecision highp int;\n"+s); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p,sh); }
    gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U={}; for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){ const a=gl.getActiveUniform(p,i); U[a.name]={loc:gl.getUniformLocation(p,a.name),type:a.type}; }
    return {p,U}; }
  function use(pr,u){ gl.useProgram(pr.p); for(const k in u){ const e=pr.U[k]; if(!e) continue; const v=u[k]; gl[SETTER[e.type]](e.loc,typeof v==="boolean"?+v:v); } }
  const vao=gl.createVertexArray();
  function draw(){ gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES,0,3); }
  // a float render target for accumulating samples
  function target(){ const o={fbo:gl.createFramebuffer(),tex:gl.createTexture(),w:0,h:0};
    o.size=(w,h)=>{ if(o.w===w&&o.h===h) return false; o.w=w; o.h=h; gl.bindTexture(gl.TEXTURE_2D,o.tex);
      if(FLOAT) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,p,v);
      gl.bindFramebuffer(gl.FRAMEBUFFER,o.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.tex,0); gl.bindFramebuffer(gl.FRAMEBUFFER,null); return true; };
    return o; }
  function bindTarget(t,w,h){ gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.fbo:null); gl.viewport(0,0,t?t.w:w,t?t.h:h); }
  function tex(unit,t){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); }
  // draw into the shared canvas at w×h, then copy into the slide's canvas
  function render(targetCanvas,scale,fn){ fitCanvas(targetCanvas); const W=targetCanvas.width, H=targetCanvas.height; if(W<2||H<2) return;
    const w=Math.max(2,Math.round(W*scale)), h=Math.max(2,Math.round(H*scale));
    if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
    fn(w,h); const x=targetCanvas.getContext("2d"); x.setTransform(1,0,0,1,0,0); x.imageSmoothingEnabled=true; x.drawImage(cv,0,0,W,H); }
  return {gl,FLOAT,program,use,draw,target,bindTarget,tex,render};
})();
function noGL(cv,msg="This demo needs WebGL2."){ fitCanvas(cv); const x=ctxOf(cv); x.fillStyle="#0d0d0f"; x.fillRect(0,0,cv.offsetWidth,cv.offsetHeight); label(x,msg,cv.offsetWidth/2,cv.offsetHeight/2,MUTE,18,"center"); }
function orbit(el,st,{minP=-.2,maxP=1.1,k=.008}={}){ let last=null;
  el.addEventListener("pointerdown",e=>{ last=[e.clientX,e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove",e=>{ if(!last) return; st.yaw+=(e.clientX-last[0])*k; st.pitch=clamp(st.pitch+(e.clientY-last[1])*k,minP,maxP); last=[e.clientX,e.clientY]; st.moved=true; });
  el.addEventListener("pointerup",()=>last=null); el.addEventListener("pointercancel",()=>last=null); return st; }

/* the classic scene: checkered floor, a mirror ball, a glass ball and two plain balls, one point light */
const SRC_WHITTED=`
uniform vec2 uRes; uniform vec3 uEye, uTarget; uniform float uSplit, uDim; uniform int uDepth, uShadows, uRaster;
out vec4 o;
const vec3 LP=vec3(4.,6.,3.);
struct Hit{ float t; vec3 n; int m; };
const vec4 SP[4]=vec4[4](vec4(-1.25,1.,-.4,1.), vec4(.95,.75,.85,.75), vec4(2.5,.55,-1.4,.55), vec4(-.3,.4,1.9,.4));
const int SM[4]=int[4](1,2,3,4);   // 1 mirror, 2 glass, 3 red, 4 blue; floor is 0
Hit scene(vec3 ro, vec3 rd){
  Hit h; h.t=1e9; h.m=-1;
  if(rd.y<0.){ float t=-ro.y/rd.y; vec3 p=ro+rd*t; if(t>1e-3&&abs(p.x)<14.&&abs(p.z)<14.){ h.t=t; h.n=vec3(0,1,0); h.m=0; } }
  for(int i=0;i<4;i++){ vec3 oc=ro-SP[i].xyz; float b=dot(oc,rd), c=dot(oc,oc)-SP[i].w*SP[i].w, d=b*b-c;
    if(d>0.){ float s=sqrt(d), t=-b-s; if(t<1e-3) t=-b+s; if(t>1e-3&&t<h.t){ h.t=t; h.n=(ro+rd*t-SP[i].xyz)/SP[i].w; h.m=SM[i]; } } }
  return h; }
vec3 sky(vec3 d){ return mix(vec3(.10,.11,.15),vec3(.42,.58,.85),clamp(d.y*1.4+.25,0.,1.)); }
vec3 albedo(int m, vec3 p){ if(m==0){ float c=mod(floor(p.x)+floor(p.z),2.); return mix(vec3(.85,.82,.74),vec3(.16,.16,.18),c); }
  if(m==3) return vec3(.85,.22,.18); if(m==4) return vec3(.25,.5,.95); return vec3(.82); }
vec3 local(Hit h, vec3 p, vec3 rd, bool shadows){
  vec3 n=h.n; if(dot(n,rd)>0.) n=-n; vec3 L=normalize(LP-p); float diff=max(dot(n,L),0.), sh=1.;
  if(shadows&&diff>0.){ Hit s=scene(p+n*2e-3,L); if(s.m>=0&&s.t<length(LP-p)) sh=s.m==2?.45:0.; }
  float sp=pow(max(dot(n,normalize(L-rd)),0.),60.)*.7;
  return albedo(h.m,p)*(.1+.9*diff*sh)+vec3(sp*sh); }
vec3 trace(vec3 ro, vec3 rd, bool raster){
  vec3 col=vec3(0), thr=vec3(1);
  for(int b=0;b<9;b++){
    Hit h=scene(ro,rd);
    if(h.m<0){ col+=thr*sky(rd); break; }
    vec3 p=ro+rd*h.t; bool last=raster||b>=uDepth; bool sh=!raster&&uShadows==1;
    if(h.m==1&&!last){ vec3 n=h.n; col+=thr*vec3(pow(max(dot(n,normalize(normalize(LP-p)-rd)),0.),80.))*.6; thr*=vec3(.82,.85,.9); rd=reflect(rd,n); ro=p+n*2e-3; continue; }
    if(h.m==2&&!last){ vec3 n=h.n; float eta=1./1.5; if(dot(rd,n)>0.){ n=-n; eta=1.5; }
      vec3 r=refract(rd,n,eta); if(dot(r,r)<1e-6) r=reflect(rd,n); thr*=vec3(.94,.97,.95); ro=p+r*5e-3; rd=r; continue; }
    col+=thr*local(h,p,rd,sh); break; }
  return col; }
void main(){
  vec3 f=normalize(uTarget-uEye), r=normalize(cross(f,vec3(0,1,0))), u=cross(r,f);
  bool raster=uRaster==1||(uSplit>=0.&&gl_FragCoord.x<uSplit*uRes.x);
  vec3 c=vec3(0);
  for(int s=0;s<4;s++){ vec2 off=vec2(float(s&1),float(s>>1))*.5-.25;   // 4 rays per pixel, smooths the edges
    vec2 uv=(gl_FragCoord.xy+off-.5*uRes)/uRes.y; c+=trace(uEye,normalize(f*1.5+r*uv.x+u*uv.y),raster); }
  c*=.25;
  c=1.-exp(-c*1.25);
  o=vec4(pow(c,vec3(1./2.2))*uDim,1.); }`;

/* a Cornell box for the ray tracing family: 0 Whitted, 1 distributed, 2 path tracing. Samples accumulate. */
const SRC_FAMILY=`
uniform vec2 uRes; uniform int uMode, uFrame; uniform sampler2D uPrev; out vec4 o;
uint seed;
float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; return float((w>>22u)^w)/4294967295.; }
struct Hit{ float t; vec3 n; int m; };     // 0 white, 1 red, 2 green, 3 light, 4 metal ball, 5 white ball
const vec4 S0=vec4(-.42,.4,-.3,.4), S1=vec4(.45,.32,.35,.32);
const float LS=.3, LE=12.;                 // light: a square on the ceiling, half size LS, emission LE
void wall(inout Hit h, vec3 ro, vec3 rd, int ax, float v, vec3 n, int m){
  float d=rd[ax]; if(abs(d)<1e-7) return; float t=(v-ro[ax])/d; if(t<1e-4||t>=h.t) return;
  vec3 p=ro+rd*t; if(p.x<-1.001||p.x>1.001||p.y<-.001||p.y>2.001||p.z<-1.001||p.z>1.001) return;
  h.t=t; h.n=n; h.m=m; if(ax==1&&v>1.5&&abs(p.x)<LS&&abs(p.z)<LS) h.m=3; }
void ball(inout Hit h, vec3 ro, vec3 rd, vec4 s, int m){ vec3 oc=ro-s.xyz; float b=dot(oc,rd), c=dot(oc,oc)-s.w*s.w, d=b*b-c; if(d<0.) return;
  float t=-b-sqrt(d); if(t<1e-4||t>=h.t) return; h.t=t; h.n=(ro+rd*t-s.xyz)/s.w; h.m=m; }
Hit scene(vec3 ro, vec3 rd){ Hit h; h.t=1e9; h.m=-1;
  wall(h,ro,rd,1,0.,vec3(0,1,0),0); wall(h,ro,rd,1,2.,vec3(0,-1,0),0); wall(h,ro,rd,2,-1.,vec3(0,0,1),0);
  wall(h,ro,rd,0,-1.,vec3(1,0,0),1); wall(h,ro,rd,0,1.,vec3(-1,0,0),2); ball(h,ro,rd,S0,4); ball(h,ro,rd,S1,5); return h; }
vec3 alb(int m){ return m==1?vec3(.63,.07,.06):m==2?vec3(.12,.45,.14):m==4?vec3(.9):vec3(.74); }
bool visible(vec3 a, vec3 b){ vec3 d=b-a; float L=length(d); Hit h=scene(a,d/L); return h.m<0||h.t>L-2e-3||h.m==3; }
vec3 cosDir(vec3 n){ float r1=6.2831853*rnd(), r2=rnd(), s=sqrt(r2); vec3 t=normalize(abs(n.x)>.5?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), b=cross(n,t);
  return normalize(t*cos(r1)*s+b*sin(r1)*s+n*sqrt(1.-r2)); }
vec3 inBall(){ for(int i=0;i<8;i++){ vec3 p=vec3(rnd(),rnd(),rnd())*2.-1.; if(dot(p,p)<1.) return p; } return vec3(0); }
// light arriving at p from the light: a point (Whitted) or one random point on the square (distributed)
vec3 direct(vec3 p, vec3 n, bool area){
  vec3 q=area?vec3((rnd()*2.-1.)*LS,1.999,(rnd()*2.-1.)*LS):vec3(0,1.97,0);
  vec3 d=q-p; float r2=dot(d,d); d/=sqrt(r2); float c=dot(n,d); if(c<=0.||!visible(p+n*1e-3,q)) return vec3(0);
  float I=LE*4.*LS*LS; return vec3(I*c*d.y/r2/3.14159); }
vec3 radiance(vec3 ro, vec3 rd){
  vec3 col=vec3(0), thr=vec3(1);
  for(int b=0;b<7;b++){
    Hit h=scene(ro,rd); if(h.m<0) break;
    vec3 p=ro+rd*h.t, n=h.n;
    if(h.m==3){ col+=thr*(uMode==2?vec3(LE):vec3(1.6)); break; }
    if(h.m==4){ vec3 r=reflect(rd,n); if(uMode>=1) r=normalize(r+inBall()*.22); if(dot(r,n)<0.) r=reflect(r,n); thr*=.88; ro=p+n*1e-3; rd=r; continue; }
    vec3 a=alb(h.m);
    if(uMode<2){ col+=thr*a*(direct(p,n,uMode==1)+.03); break; }
    thr*=a; ro=p+n*1e-3; rd=cosDir(n); }
  return col; }
void main(){
  seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u+1u; rnd();
  vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5-.5*uRes)/uRes.y;
  vec3 c=radiance(vec3(0,1,3.3),normalize(vec3(uv.x,uv.y,-1.25)));
  vec3 prev=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0).rgb;
  o=vec4(uFrame==0?c:mix(prev,c,1./float(uFrame+1)),1.); }`;
const SRC_SHOW=`in vec2 vUV; uniform sampler2D uTex; out vec4 o; void main(){ vec3 c=texture(uTex,vUV).rgb; c=1.-exp(-c*1.6); o=vec4(pow(c,vec3(1./2.2)),1.); }`;

const P={};
if(GL){ try{ P.wh=GL.program(SRC_WHITTED); P.fam=GL.program(SRC_FAMILY); P.show=GL.program(SRC_SHOW); }catch(e){ console.error(e); } }
// draw the classic scene into a canvas
function whitted(cv,{yaw=.35,pitch=.28,dist=7.2,split=-1,depth=4,shadows=1,raster=0,dim=1,scale=1}={}){
  if(!GL||!P.wh){ noGL(cv); return; }
  GL.render(cv,scale,(w,h)=>{ GL.bindTarget(null,w,h);
    const tgt=[0,.7,0], eye=[Math.sin(yaw)*Math.cos(pitch)*dist,tgt[1]+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist];
    GL.use(P.wh,{uRes:[w,h],uEye:eye,uTarget:tgt,uSplit:split,uDepth:depth,uShadows:shadows,uRaster:raster,uDim:dim}); GL.draw(); }); }

/* ---------- title + recap: the classic scene, slowly orbiting ---------- */
function rtBg(id){ const cv=$(id); let t=0;
  return { enter(){}, tick(dt){ t+=dt/1000; whitted(cv,{yaw:.35+t*.08,pitch:.25,dist:7.6,dim:.75,scale:.5}); } }; }
A.title=rtBg("tiBg"); A.recap=rtBg("rcBg");
$("rcChips").innerHTML=["rasterization","ray tracing","object order","image order","shadow ray","reflection ray","refraction ray","P(t) = o + t·d","backward ray tracing","view plane","nearest hit","recursion · max depth","Whitted (1980)","distributed (1984)","path tracing (1986)","samples per pixel","Ray: origin + direction","SDL_Color 0–255","vec3 color 0.0–1.0","clamp × 255","framebuffer","y * width + x","pitch","lowerLeft","pixel → uv","one ray per pixel","aspect ratio","ray-object collision","Object · virtual Hit = 0","Sphere: center + radius","(p − c) • (p − c) = r²","a t² + b t + c = 0","discriminant b² − 4ac","tMin < t < tMax","HitRecord","normal = (p − c) / r","Plane: point + normal","(p − c) • n = 0","t = (c − o) • n / (d • n)","epsilon","unique_ptr · std::move","closest = record.t","albedo","Lambertian","Material::Scatter","attenuation","Trace(ray, depth)","normal + RandomOnUnitSphere()","r = v − (n * dot(n, v)) * 2","fuzz","index of refraction","Snell: n₁ sin θ₁ = n₂ sin θ₂","Schlick","emissive"]
  .map(t=>`<span class="tag t-y">${t}</span>`).join("");

/* ---------- holy grail: rasterized | ray traced ---------- */
A.grail=(()=>{ const cv=$("gpCv"); let split=.5, drag=false, t=0;
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false);
  function move(e){ const [mx]=localXY(e,cv); split=clamp(mx/cv.offsetWidth,0,1); }
  return { enter(){ split=.5; },
    tick(dt){ t+=dt/1000; whitted(cv,{yaw:.35+Math.sin(t*.25)*.25,pitch:.26,split}); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, sx=W*split;
      x.fillStyle=Y; x.fillRect(sx-1.5,0,3,H); dot(x,sx,H/2,14,Y); label(x,"⇔",sx,H/2+6,"#121214",17,"center"); } }; })();

/* ---------- two ways: rasterize objects vs trace pixels (2D side view) ---------- */
A.twoways=(()=>{ const cv=$("twCv"); let k=0, t0=0; const NP=20;
  const ras=[...$("twRas").children].slice(1), ray=[...$("twRay").children].slice(1);
  let G=null;
  function geo(W,H){ const E=[40,H/2], PX=240, top=H/2-200, ph=400/NP;
    const tri={kind:"tri",col:GREEN,name:"triangle",pts:[[300,H/2-140],[385,H/2-30],[310,H/2+60]]};
    const cir={kind:"cir",col:BLUE,name:"sphere",c:[510,H/2+110],r:120};
    return {E,PX,top,ph,objs:[tri,cir]}; }
  // ray from E through pixel i: nearest t on an object (or Infinity)
  function hitObj(o,E,d){ if(o.kind==="cir"){ const ox=E[0]-o.c[0], oy=E[1]-o.c[1], b=ox*d[0]+oy*d[1], c=ox*ox+oy*oy-o.r*o.r, q=b*b-c; if(q<0) return Infinity; const t=-b-Math.sqrt(q); return t>0?t:Infinity; }
    let best=Infinity; for(let i=0;i<3;i++){ const a=o.pts[i], b=o.pts[(i+1)%3], ex=b[0]-a[0], ey=b[1]-a[1], den=d[0]*ey-d[1]*ex; if(Math.abs(den)<1e-9) continue;
      const t=((a[0]-E[0])*ey-(a[1]-E[1])*ex)/den, s=((a[0]-E[0])*d[1]-(a[1]-E[1])*d[0])/den; if(t>0&&s>=0&&s<=1) best=Math.min(best,t); } return best; }
  function dirOf(i){ const py=G.top+(i+.5)*G.ph, dx=G.PX-G.E[0], dy=py-G.E[1], l=Math.hypot(dx,dy); return [dx/l,dy/l]; }
  const CAP=["empty view plane: 20 pixels","rasterize the triangle: project it, fill the pixels it covers","rasterize the sphere: pixels behind the triangle fail the depth test","ray trace: one ray per pixel, keep the nearest hit"];
  function show(){ t0=performance.now(); $("twCap").textContent=CAP[k]; }
  function draw(now){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; G=geo(W,H); x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
    const {E,PX,top,ph,objs}=G, tt=(now-t0)/1000;
    // objects
    objs.forEach(o=>{ x.fillStyle=o.col+"33"; x.strokeStyle=o.col; x.lineWidth=2.5; x.beginPath();
      if(o.kind==="cir") x.arc(o.c[0],o.c[1],o.r,0,7); else { x.moveTo(...o.pts[0]); o.pts.slice(1).forEach(p=>x.lineTo(...p)); x.closePath(); } x.fill(); x.stroke(); });
    dot(x,E[0],E[1],8,INK); label(x,"eye",E[0],E[1]+28,INK,13,"center");
    // which pixels are filled, by whom
    const pix=Array(NP).fill(null), depth=Array(NP).fill(Infinity), rejected=[];
    const fillBy=(o,i)=>{ const tt2=hitObj(o,E,dirOf(i)); if(tt2===Infinity) return; if(tt2<depth[i]){ depth[i]=tt2; pix[i]=o.col; } else rejected.push(i); };
    let cur=-1, active=null;
    if(k===1||k===2){ const o=objs[k-1], prog=clamp(tt/1.6,0,1);
      if(k===2) for(let i=0;i<NP;i++) fillBy(objs[0],i);
      // projection lines from the object's outline to the eye
      const outline=o.kind==="cir"?(()=>{ const dx=o.c[0]-E[0], dy=o.c[1]-E[1], d=Math.hypot(dx,dy), a=Math.atan2(dy,dx), h=Math.asin(o.r/d); return [a-h,a+h].map(an=>[E[0]+Math.cos(an)*Math.sqrt(d*d-o.r*o.r),E[1]+Math.sin(an)*Math.sqrt(d*d-o.r*o.r)]); })():o.pts;
      x.setLineDash([5,5]); x.strokeStyle=o.col; x.lineWidth=1.5; outline.forEach(p=>{ x.beginPath(); x.moveTo(...p); x.lineTo(E[0],E[1]); x.stroke(); }); x.setLineDash([]);
      const covered=[]; for(let i=0;i<NP;i++) if(hitObj(o,E,dirOf(i))<Infinity) covered.push(i);
      const n=Math.floor(prog*covered.length+.0001); covered.slice(0,n).forEach(i=>fillBy(o,i));
      active=prog<.35?[0,1]:[2,3]; ras.forEach((d,i)=>d.classList.toggle("on",active.includes(i))); ray.forEach(d=>d.classList.remove("on"));
    } else if(k===3){ const n=Math.min(NP,Math.floor(tt/.12)); for(let i=0;i<n;i++){ objs.forEach(o=>fillBy(o,i)); } cur=n<NP?n:-1;
      rejected.length=0;
      for(let i=0;i<n;i++){ const d=dirOf(i); let best=Infinity; objs.forEach(o=>best=Math.min(best,hitObj(o,E,d))); const L=best<Infinity?best:W;
        x.strokeStyle=i===n-1&&cur>=0?Y:"rgba(255,194,14,.25)"; x.lineWidth=i===n-1?2.5:1; x.beginPath(); x.moveTo(E[0],E[1]); x.lineTo(E[0]+d[0]*L,E[1]+d[1]*L); x.stroke(); if(best<Infinity) dot(x,E[0]+d[0]*L,E[1]+d[1]*L,3,Y); }
      ras.forEach(d=>d.classList.remove("on")); ray.forEach(d=>d.classList.add("on"));
    } else { ras.forEach(d=>d.classList.remove("on")); ray.forEach(d=>d.classList.remove("on")); }
    // view plane pixels
    for(let i=0;i<NP;i++){ const y=top+i*ph; x.fillStyle=pix[i]||"#1c1c20"; x.fillRect(PX-9,y+1,18,ph-2); x.strokeStyle=rejected.includes(i)?RED:LINE; x.lineWidth=rejected.includes(i)?2.5:1; x.strokeRect(PX-9,y+1,18,ph-2); }
    label(x,"view plane",PX,top-12,MUTE,13,"center"); }
  return { enter(d){ k=d<0?3:0; show(); }, step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(dt,now){ draw(now); } }; })();

/* ---------- effects: hover an effect, see it ---------- */
(()=>{ const FX=[
    ["reflections","{{IMG:reflections-sw.jpg}}","Star Wars “Reflections” real-time demo (2018)","A <b>reflection ray</b> from every shiny pixel: the scene shows up in the armor, correctly, even things that are off screen."],
    ["transparency · refraction","{{IMG:rtow.jpg}}","Ray Tracing in One Weekend","A <b>refraction ray</b> bends through glass, so you see the world behind it, upside down."],
    ["hard shadows","{{IMG:rt-shadows.jpg}}","ray traced shadows","A <b>shadow ray</b> to a point light: either it reaches the light or it doesn’t."],
    ["soft shadows · motion blur · depth of field","{{IMG:distributed.jpg}}","distribution ray tracing","Many rays spread out: to an <b>area light</b> (soft shadows), over <b>time</b> (motion blur), over the <b>lens</b> (depth of field)."],
    ["indirect lighting","{{IMG:cornell-color.jpg}}","the Cornell box","Light <b>bounces</b>: the red and green walls tint the white boxes and ceiling."],
    ["atmospheric effects","{{IMG:minecraft-rtx.jpg}}","Minecraft with RTX","Rays marched through fog and dust give <b>light shafts</b>."]];
  const list=$("efList"), img=$("efImg"), cap=$("efCap"), tip=$("efTip");
  list.innerHTML=FX.map((f,i)=>`<div class="card hcard" data-i="${i}"><div class="nm"><span>${f[0]}</span></div></div>`).join("");
  const cards=[...list.children];
  function pick(i){ cards.forEach((c,j)=>c.classList.toggle("on",j===i));
    if(i<0){ img.src="{{IMG:rtx-onoff.jpg}}"; cap.textContent="RTX on / RTX off"; tip.innerHTML="Every effect on the left comes from the same idea: <b>send another ray</b>."; return; }
    const f=FX[i]; img.src=f[1]; cap.textContent=f[2]; tip.innerHTML=f[3]; }
  cards.forEach((c,i)=>{ c.addEventListener("mouseenter",()=>pick(i)); c.addEventListener("click",()=>pick(i)); });
  A.effects={ enter(){ pick(-1); } }; })();

/* ---------- forward vs backward (2D) ---------- */
A.direction=(()=>{ const cv=$("dirCv"); let mode="fwd", paths=[], nRays=0, nHit=0, acc=0, bk=0, t0=0;
  const TIP={fwd:`<span class="k">forward · light tracing</span>Rays leave the <b>light</b> in every direction and bounce around. Only the few that happen to go through the tiny view plane count. Accurate, but almost all the work is wasted.`,
    back:`<span class="k">backward · eye tracing</span>Rays start at the <b>eye</b>, one through each pixel. Every ray counts. At each hit, a <b>shadow ray</b> asks: can this point see the light? This is what “ray tracing” usually means.`};
  const setM=tabs($("dirMode"),k=>{ mode=k; reset(); });
  $("dirReset").onclick=()=>reset();
  function reset(){ paths=[]; nRays=0; nHit=0; acc=0; bk=0; t0=performance.now(); $("dirTip").innerHTML=TIP[mode]; }
  let S=null;
  function sc(W,H){ return {W,H,floor:H-70,ball:{c:[W*.6,H-70-95],r:95},light:[W*.62,64],eye:[70,H*.5],vp:{x:130,y0:H*.5-55,y1:H*.5+55}}; }
  // trace a 2D ray against floor, walls, ceiling and the ball
  function cast(o,d){ let best={t:Infinity};
    const tryT=(t,n,obj)=>{ if(t>1e-3&&t<best.t) best={t,n,obj}; };
    if(d[1]>0) tryT((S.floor-o[1])/d[1],[0,-1],"floor"); if(d[1]<0) tryT((0-o[1])/d[1],[0,1],"wall");
    if(d[0]>0) tryT((S.W-o[0])/d[0],[-1,0],"wall"); if(d[0]<0) tryT((0-o[0])/d[0],[1,0],"wall");
    const b=S.ball, ox=o[0]-b.c[0], oy=o[1]-b.c[1], bb=ox*d[0]+oy*d[1], c=ox*ox+oy*oy-b.r*b.r, q=bb*bb-c;
    if(q>0){ const t=-bb-Math.sqrt(q); if(t>1e-3&&t<best.t){ const p=[o[0]+d[0]*t,o[1]+d[1]*t]; best={t,n:[(p[0]-b.c[0])/b.r,(p[1]-b.c[1])/b.r],obj:"ball"}; } }
    return best; }
  // does the segment p→p+d*t pass through the view plane opening, heading to the eye?
  function throughEye(p,d,t){ if(d[0]>=0) return false; const s=(S.vp.x-p[0])/d[0]; if(s<0||s>t) return false; const y=p[1]+d[1]*s; if(y<S.vp.y0||y>S.vp.y1) return false;
    const ex=S.eye[0]-p[0], ey=S.eye[1]-p[1], along=ex*d[0]+ey*d[1]; return along>0&&Math.abs(ex*d[1]-ey*d[0])<16; }
  function photon(r){ const a=Math.PI*(.05+.9*r()); let o=S.light.slice(), d=[Math.cos(a),Math.sin(a)]; const pts=[o]; let hit=false;
    for(let b=0;b<4;b++){ const h=cast(o,d); if(h.t===Infinity) break; if(b>0&&throughEye(o,d,h.t)){ const s=(S.vp.x-o[0])/d[0]; pts.push([S.vp.x,o[1]+d[1]*s],S.eye); hit=true; break; }
      const p=[o[0]+d[0]*h.t,o[1]+d[1]*h.t]; pts.push(p); if(h.obj==="wall"&&b>0) break;
      const ang=Math.atan2(h.n[1],h.n[0])+(r()-.5)*Math.PI*.98; d=[Math.cos(ang),Math.sin(ang)]; o=p; }
    return {pts,hit}; }
  const R=srand(7);
  return { enter(){ setM("fwd"); mode="fwd"; reset(); },
    tick(dt,now){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; S=sc(W,H); x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      // scene
      x.fillStyle="#1f1f24"; x.fillRect(0,S.floor,W,H-S.floor); x.strokeStyle=MUTE; x.lineWidth=2; x.beginPath(); x.moveTo(0,S.floor); x.lineTo(W,S.floor); x.stroke();
      x.fillStyle="rgba(255,90,78,.25)"; x.strokeStyle=RED; x.beginPath(); x.arc(...S.ball.c,S.ball.r,0,7); x.fill(); x.stroke();
      const g=x.createRadialGradient(...S.light,0,...S.light,40); g.addColorStop(0,"rgba(255,194,14,.9)"); g.addColorStop(1,"rgba(255,194,14,0)"); x.fillStyle=g; x.beginPath(); x.arc(...S.light,40,0,7); x.fill(); dot(x,...S.light,8,Y); label(x,"light",S.light[0]+16,S.light[1]+5,Y,14);
      dot(x,...S.eye,8,INK); label(x,"eye",S.eye[0],S.eye[1]+30,INK,13,"center");
      x.strokeStyle=INK; x.lineWidth=4; x.beginPath(); x.moveTo(S.vp.x,S.vp.y0); x.lineTo(S.vp.x,S.vp.y1); x.stroke(); label(x,"view plane",S.vp.x,S.vp.y0-12,MUTE,12,"center");
      if(mode==="fwd"){ acc+=dt; while(acc>18){ acc-=18; const p=photon(R); nRays++; if(p.hit) nHit++; paths.push(p); if(paths.length>220) paths.splice(paths.findIndex(q=>!q.hit),1); }
        paths.forEach(p=>{ x.strokeStyle=p.hit?Y:"rgba(106,184,255,.14)"; x.lineWidth=p.hit?2.5:1; x.beginPath(); x.moveTo(...p.pts[0]); p.pts.slice(1).forEach(q=>x.lineTo(...q)); x.stroke(); });
        $("dirCap").textContent=`${(nRays?nHit/nRays*100:0).toFixed(1)}% of light rays reach the eye`; }
      else { const NPX=10, n=Math.min(NPX,Math.floor((now-t0)/350)+1);
        nRays=0; nHit=0;
        for(let i=0;i<n;i++){ const py=S.vp.y0+(i+.5)*(S.vp.y1-S.vp.y0)/NPX, d=V2n([S.vp.x-S.eye[0],py-S.eye[1]]), h=cast(S.eye,d), p=[S.eye[0]+d[0]*h.t,S.eye[1]+d[1]*h.t];
          nRays+=2; nHit++;
          x.strokeStyle=Y; x.lineWidth=i===n-1?2.5:1.5; x.beginPath(); x.moveTo(...S.eye); x.lineTo(...p); x.stroke(); dot(x,...p,4,Y);
          const L=V2n([S.light[0]-p[0],S.light[1]-p[1]]), dl=Math.hypot(S.light[0]-p[0],S.light[1]-p[1]), hs=cast([p[0]+h.n[0]*.5,p[1]+h.n[1]*.5],L), lit=(h.n[0]*L[0]+h.n[1]*L[1])>0&&hs.t>dl;
          x.setLineDash([5,5]); x.strokeStyle=lit?"rgba(255,194,14,.8)":"rgba(155,152,143,.6)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...p); x.lineTo(...(lit?S.light:[p[0]+L[0]*Math.min(dl,hs.t),p[1]+L[1]*Math.min(dl,hs.t)])); x.stroke(); x.setLineDash([]);
          if(!lit) label(x,"✕",p[0]+L[0]*Math.min(dl,hs.t),p[1]+L[1]*Math.min(dl,hs.t)+5,RED,14,"center"); }
        $("dirCap").textContent=`${n} pixels · ${n} eye rays + ${n} shadow rays · dashed gray = in shadow`; }
      $("dirN").textContent=comma(nRays); $("dirHit").textContent=comma(nHit); } }; })();
function V2n(v){ const l=Math.hypot(v[0],v[1])||1; return [v[0]/l,v[1]/l]; }

/* ---------- the algorithm, one ray (2D) ---------- */
A.algo=(()=>{ const cv=$("alCv"); let k=0; const lis=[...$("alSteps").children];
  const CAP=["","primary ray: eye → pixel → scene","two objects on the ray: keep the nearest","shadow ray: nothing blocks the light, so it’s lit","reflection ray: trace again from the hit (recursion)","color = local light + reflected color","write the pixel"];
  function show(){ lis.forEach((l,i)=>{ l.classList.toggle("on",i===k-1); l.classList.toggle("done",i<k-1); }); $("alCap").textContent=CAP[k]; draw(); }
  function hitC(o,d,c,r){ const ox=o[0]-c[0], oy=o[1]-c[1], b=ox*d[0]+oy*d[1], q=b*b-(ox*ox+oy*oy-r*r); if(q<0) return Infinity; const t=-b-Math.sqrt(q); return t>.5?t:Infinity; }
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
    const E=[70,H*.58], PX=170, NP=8, y0=E[1]-100, ph=200/NP, pi=3, py=y0+(pi+.5)*ph;
    const M={c:[W*.58,E[1]+5],r:85}, B={c:[W*.86,E[1]-38],r:50}, Rr={c:[W*.5,95],r:45}, L=[W*.27,60];
    const d=V2n([PX-E[0],py-E[1]]), tM=hitC(E,d,M.c,M.r), tB=hitC(E,d,B.c,B.r), hp=[E[0]+d[0]*tM,E[1]+d[1]*tM], n=V2n([hp[0]-M.c[0],hp[1]-M.c[1]]);
    const dn=d[0]*n[0]+d[1]*n[1], rd=[d[0]-2*dn*n[0],d[1]-2*dn*n[1]];
    Rr.c=[hp[0]+rd[0]*190,hp[1]+rd[1]*190]; const tR=hitC(hp,rd,Rr.c,Rr.r), rp=[hp[0]+rd[0]*tR,hp[1]+rd[1]*tR];
    // objects
    [[M,"#c9c6be","mirror"],[B,BLUE,"blue"],[Rr,RED,"red"]].forEach(([o,c,t])=>{ x.fillStyle=c+"30"; x.strokeStyle=c; x.lineWidth=2.5; x.beginPath(); x.arc(...o.c,o.r,0,7); x.fill(); x.stroke(); label(x,t,o.c[0],o.c[1]+5,c,13,"center"); });
    const g=x.createRadialGradient(...L,0,...L,36); g.addColorStop(0,"rgba(255,194,14,.9)"); g.addColorStop(1,"rgba(255,194,14,0)"); x.fillStyle=g; x.beginPath(); x.arc(...L,36,0,7); x.fill(); dot(x,...L,7,Y); label(x,"light",L[0]+14,L[1]+5,Y,13);
    dot(x,...E,8,INK); label(x,"eye",E[0],E[1]+30,INK,13,"center");
    for(let i=0;i<NP;i++){ const yy=y0+i*ph, on=i===pi&&k>=6; x.fillStyle=on?"rgb(214,120,110)":"#1c1c20"; x.fillRect(PX-8,yy+1,16,ph-2); x.strokeStyle=i===pi&&k>=1?Y:LINE; x.lineWidth=i===pi&&k>=1?2:1; x.strokeRect(PX-8,yy+1,16,ph-2); }
    label(x,"view plane",PX,y0-12,MUTE,12,"center");
    if(k>=1){ const far=k>=2?tB:tM; x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...E); x.lineTo(E[0]+d[0]*(k===2?tB+30:tM),E[1]+d[1]*(k===2?tB+30:tM)); x.stroke(); }
    if(k===2){ const bp=[E[0]+d[0]*tB,E[1]+d[1]*tB]; dot(x,...bp,6,MUTE); label(x,`t = ${tB.toFixed(0)}`,bp[0],bp[1]-14,MUTE,13,"center"); dot(x,...hp,7,Y); label(x,`t = ${tM.toFixed(0)}  nearest`,hp[0],hp[1]-16,Y,13,"center"); }
    if(k>=3){ dot(x,...hp,6,Y); x.setLineDash([6,6]); x.strokeStyle=Y; x.lineWidth=2; x.beginPath(); x.moveTo(...hp); x.lineTo(...L); x.stroke(); x.setLineDash([]); }
    if(k>=4){ x.strokeStyle=RED; x.lineWidth=2.5; arrow2d(x,hp[0],hp[1],rp[0],rp[1],RED,2.5,12); dot(x,...rp,5,RED);
      x.setLineDash([4,6]); x.strokeStyle="rgba(255,194,14,.6)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...rp); x.lineTo(...L); x.stroke(); x.setLineDash([]);
      const nn=[hp[0]+n[0]*50,hp[1]+n[1]*50]; arrow2d(x,hp[0],hp[1],nn[0],nn[1],GREEN,2,9); label(x,"n",nn[0]-10,nn[1]-4,GREEN,13); }
    if(k>=5){ const bx=W-250, by=H-110; x.fillStyle="#1c1c20"; x.fillRect(bx-14,by-34,240,92);
      const sw=(c,xx,t)=>{ x.fillStyle=c; x.fillRect(xx,by-18,38,38); label(x,t,xx+19,by+40,MUTE,11,"center"); };
      sw("rgb(120,118,112)",bx,"local"); label(x,"+",bx+52,by+8,INK,20,"center"); sw("rgb(200,70,60)",bx+66,"reflected"); label(x,"=",bx+122,by+8,INK,20,"center"); sw("rgb(214,120,110)",bx+138,"pixel"); }
  }
  return { enter(d){ k=d<0?6:0; show(); }, step(){ if(k>=6) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; } }; })();

/* ---------- one ray per pixel: a tiny ray tracer in JS (32 × 20 pixels) ---------- */
A.perpixel=(()=>{ const sv=$("ppScene"), iv=$("ppImg"), NX=32, NY=20; let img=null, shown=0, hov=null, running=false, last=-1;
  const SPH=[{c:[-1,.7,-4],r:.7,col:[.85,.25,.2],name:"red sphere"},{c:[1.15,.5,-3.1],r:.5,col:[.25,.5,.95],name:"blue sphere"},{c:[.25,1,-6.3],r:1,col:[.85,.85,.8],name:"white sphere"}];
  const EYE=[0,1,0], LD=V3.norm([-.5,.8,.45]);
  function hit(o,d){ let best={t:Infinity,obj:null};
    if(d[1]<0){ const t=-o[1]/d[1]; if(t>1e-3) best={t,obj:"floor",n:[0,1,0]}; }
    SPH.forEach(s=>{ const oc=V3.sub(o,s.c), b=V3.dot(oc,d), q=b*b-(V3.dot(oc,oc)-s.r*s.r); if(q<0) return; const t=-b-Math.sqrt(q); if(t>1e-3&&t<best.t){ const p=o.map((v,i)=>v+d[i]*t); best={t,obj:s,n:V3.norm(V3.sub(p,s.c))}; } });
    return best; }
  function rayDir(i,j){ return V3.norm([((i+.5)/NX*2-1)*.8,(1-(j+.5)/NY*2)*.5,-1]); }
  function shade(i,j){ const d=rayDir(i,j), h=hit(EYE,d); if(!h.obj){ const s=.5+.5*d[1]; return {col:[.25+.2*s,.32+.25*s,.5+.35*s],h,d}; }
    const p=EYE.map((v,k)=>v+d[k]*h.t), base=h.obj==="floor"?((Math.floor(p[0])+Math.floor(p[2]))&1?[.2,.2,.22]:[.8,.78,.7]):h.obj.col;
    const sh=hit(p.map((v,k)=>v+h.n[k]*1e-3),LD).obj?0:1, l=.15+.85*Math.max(0,V3.dot(h.n,LD))*sh;
    return {col:base.map(v=>v*l),h,d,p}; }
  function build(){ img=[]; for(let j=0;j<NY;j++) for(let i=0;i<NX;i++) img.push(shade(i,j)); }
  build();
  $("ppRun").onclick=()=>{ shown=0; running=true; };
  iv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,iv), i=Math.floor(mx/iv.offsetWidth*NX), j=Math.floor(my/iv.offsetHeight*NY); hov=i>=0&&i<NX&&j>=0&&j<NY?[i,j]:null; });
  iv.addEventListener("pointerleave",()=>hov=null);
  const rgb=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(",")})`;
  return { enter(){ shown=0; running=true; hov=null; },
    tick(dt){ if(running){ shown=Math.min(NX*NY,shown+dt*.45); if(shown>=NX*NY) running=false; }
      const n=Math.floor(shown), cur=hov?hov[1]*NX+hov[0]:(running?n:-1);
      // image
      fitCanvas(iv); let x=ctxOf(iv); const IW=iv.offsetWidth, IH=iv.offsetHeight, cw=IW/NX, ch=IH/NY; x.fillStyle="#0d0d0f"; x.fillRect(0,0,IW,IH);
      for(let k=0;k<NX*NY;k++){ if(k>=n&&k!==cur) continue; x.fillStyle=rgb(img[k].col); x.fillRect((k%NX)*cw,Math.floor(k/NX)*ch,cw+.5,ch+.5); }
      x.strokeStyle="rgba(0,0,0,.25)"; x.lineWidth=1; for(let i=1;i<NX;i++){ x.beginPath(); x.moveTo(i*cw,0); x.lineTo(i*cw,IH); x.stroke(); } for(let j=1;j<NY;j++){ x.beginPath(); x.moveTo(0,j*ch); x.lineTo(IW,j*ch); x.stroke(); }
      if(cur>=0&&cur<NX*NY){ x.strokeStyle=Y; x.lineWidth=3; x.strokeRect((cur%NX)*cw,Math.floor(cur/NX)*ch,cw,ch); }
      $("ppCap").textContent=`${NX} × ${NY} pixels · ${hov?NX*NY:Math.min(n,NX*NY)} rays cast`;
      // top view: x across, z down the screen (eye at the bottom)
      fitCanvas(sv); x=ctxOf(sv); const W=sv.offsetWidth, H=sv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const X=v=>W/2+v*W/7, Z=z=>H-40+z*(H-80)/7.4;
      x.strokeStyle="#202026"; for(let g=-3;g<=3;g++){ x.beginPath(); x.moveTo(X(g),Z(0)); x.lineTo(X(g),Z(-7.4)); x.stroke(); }
      SPH.forEach(s=>{ x.fillStyle=rgb(s.col)+""; x.globalAlpha=.35; x.beginPath(); x.arc(X(s.c[0]),Z(s.c[2]),s.r*W/7,0,7); x.fill(); x.globalAlpha=1; x.strokeStyle=rgb(s.col); x.lineWidth=2; x.stroke(); });
      x.strokeStyle=INK; x.lineWidth=3; x.beginPath(); x.moveTo(X(-.8),Z(-1)); x.lineTo(X(.8),Z(-1)); x.stroke(); label(x,"view plane",X(.8)+10,Z(-1)+5,MUTE,12);
      dot(x,X(0),Z(0),7,INK); label(x,"eye",X(0),Z(0)+24,INK,12,"center");
      let read=`<span class="k">pixel</span><span class="muted">hover a pixel, or watch the rays go out</span>`;
      if(cur>=0&&cur<NX*NY){ const r=img[cur], tEnd=r.h.obj?r.h.t:9, ex=r.d[0]*tEnd, ez=r.d[2]*tEnd;
        x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(X(0),Z(0)); x.lineTo(X(ex),Z(ez)); x.stroke(); if(r.h.obj) dot(x,X(ex),Z(ez),5,Y);
        dot(x,X(r.d[0]/-r.d[2]),Z(-1),4,Y);
        const nm=r.h.obj?(r.h.obj==="floor"?"floor":r.h.obj.name):"nothing (sky)";
        read=`<span class="k">pixel (${cur%NX}, ${Math.floor(cur/NX)})</span>ray direction (${r.d.map(v=>fmt(v,2)).join(", ")}) → hits <b>${nm}</b>${r.h.obj?` at t = ${r.h.t.toFixed(2)}`:""} <span style="display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:-3px;margin-left:8px;background:${rgb(r.col)}"></span>`; }
      if(cur!==last){ $("ppRead").innerHTML=read; last=cur; } } }; })();

/* ---------- shadow rays: can the hit point see the light? (2D) ---------- */
A.shadow=(()=>{ const cv=$("shCv"); let mode="one", aim=null, drag=-1, lastR="", lastC="", S=null;
  const LP=[[.62,.18],[.14,.24]];                       // lights, as fractions of the canvas
  const LC=[[1,.82,.45],[.55,.72,1]], LCS=[Y,BLUE], LN=["yellow light","blue light"];
  const AMB=.22, AREA=70, NS=9, FLOOR=[.8,.78,.72];
  const CODE={pt:["color = ambient * albedo","for each light","    L   = normalize(light.pos - p)","    ray = Ray(p + n * ε, L)      // ε: don't hit p itself","    if hit(ray, maxT: distance to light)","        continue                 // blocked: skip this light","    color += albedo * max(dot(n,L),0) * light.color"],
    area:["color = ambient * albedo","visible = 0","for i in 0 ..< N                 // N shadow rays","    q   = point i on the light","    ray = Ray(p + n * ε, normalize(q - p))","    if !hit(ray, maxT: |q - p|)","        visible += 1","color += albedo * max(dot(n,L),0) * light * visible/N"]};
  const TIP={one:"<b>Blocked doesn’t mean “darken by some amount.”</b> The light’s diffuse (and specular) is simply <b>never added</b>. Only the ambient term is left, so shadows are dark but not black.",
    two:"Each light gets its <b>own</b> shadow ray. Blocked from yellow but not blue? Only blue light is added: two shadows on the floor, each tinted by the <b>other</b> light.",
    area:"Real lights have size. Send <b>N shadow rays</b> to points across the light and scale by the <b>fraction that get through</b>. Partly blocked points make the soft edge: the <b>penumbra</b>."};
  const setM=tabs($("shMode"),k=>{ mode=k; sync(); });
  function sync(){ $("shTip").innerHTML=TIP[mode]; lastC=""; lastR=""; }
  const active=()=>mode==="two"?[0,1]:[0];
  function scene(W,H){ const fl=H-80; return {W,H,fl,eye:[46,60],
    objs:[{k:"c",c:[W*.47,fl-62],r:62,col:[.92,.3,.25],name:"red ball",css:RED},{k:"b",x0:W*.66,x1:W*.74,y0:fl-150,y1:fl,col:[.3,.5,.95],name:"blue box",css:BLUE}],
    lights:LP.map(p=>[p[0]*W,p[1]*H])}; }
  // nearest hit along o + t·d with t < maxT (floor, ball, box)
  function cast(o,d,maxT=Infinity){ let best={t:maxT,obj:null};
    if(d[1]>0){ const t=(S.fl-o[1])/d[1]; if(t>1e-3&&t<best.t) best={t,n:[0,-1],obj:"floor"}; }
    for(const ob of S.objs){
      if(ob.k==="c"){ const ox=o[0]-ob.c[0], oy=o[1]-ob.c[1], b=ox*d[0]+oy*d[1], q=b*b-(ox*ox+oy*oy-ob.r*ob.r); if(q<0) continue; let t=-b-Math.sqrt(q); if(t<=1e-3) t=-b+Math.sqrt(q);
        if(t>1e-3&&t<best.t){ const p=[o[0]+d[0]*t,o[1]+d[1]*t]; best={t,n:[(p[0]-ob.c[0])/ob.r,(p[1]-ob.c[1])/ob.r],obj:ob}; } }
      else { const ax=(ob.x0-o[0])/d[0], bx=(ob.x1-o[0])/d[0], ay=(ob.y0-o[1])/d[1], by=(ob.y1-o[1])/d[1];
        const nx=Math.min(ax,bx), ny=Math.min(ay,by), tn=Math.max(nx,ny), tf=Math.min(Math.max(ax,bx),Math.max(ay,by));
        if(tf>=tn&&tn>1e-3&&tn<best.t) best={t:tn,n:nx>ny?[-Math.sign(d[0]),0]:[0,-Math.sign(d[1])],obj:ob}; } }
    return best; }
  function samples(i,n){ const L=S.lights[i]; if(mode!=="area") return [L]; const out=[]; for(let k=0;k<n;k++) out.push([L[0]-AREA+(k+.5)/n*2*AREA,L[1]]); return out; }
  // ambient + every light that the shadow ray(s) can reach
  function shadeAt(p,n,alb,ns=NS){ let col=alb.map(v=>v*AMB); const parts=[], o=[p[0]+n[0]*.5,p[1]+n[1]*.5];
    for(const i of active()){ const L=S.lights[i], dl=Math.hypot(L[0]-p[0],L[1]-p[1]), nd=Math.max(0,(n[0]*(L[0]-p[0])+n[1]*(L[1]-p[1]))/dl);
      const rays=nd>0?samples(i,ns).map(q=>{ const dq=Math.hypot(q[0]-o[0],q[1]-o[1]), d=[(q[0]-o[0])/dq,(q[1]-o[1])/dq], h=cast(o,d,dq); return {q,d,h,blocked:!!h.obj}; }):[];
      const vis=rays.length?rays.filter(r=>!r.blocked).length/rays.length:0, k=mode==="two"?.8:1;
      const add=alb.map((v,c)=>v*nd*LC[i][c]*vis*k); col=col.map((v,c)=>v+add[c]); parts.push({i,nd,vis,add,rays}); }
    return {col,parts}; }
  const rgb=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(",")})`;
  const sw=(c,t,col="var(--mute)")=>`<div style="display:flex;flex-direction:column;align-items:center;gap:5px;min-width:64px"><span style="width:42px;height:42px;border-radius:8px;border:1px solid #3a3a42;background:${rgb(c)}"></span><span style="font-size:12px;line-height:1.2;color:${col};text-align:center">${t}</span></div>`;
  const op=t=>`<span style="font-size:24px;color:var(--ink);align-self:flex-start;margin-top:6px">${t}</span>`;
  function near(m){ let best=-1, bd=30; active().forEach(i=>{ const L=S.lights[i], dx=mode==="area"?Math.max(0,Math.abs(m[0]-L[0])-AREA):m[0]-L[0], d=Math.hypot(dx,m[1]-L[1]); if(d<bd){ bd=d; best=i; } }); return best; }
  cv.addEventListener("pointerdown",e=>{ if(!S) return; const i=near(localXY(e,cv)); if(i>=0){ drag=i; cv.setPointerCapture(e.pointerId); cv.style.cursor="grabbing"; } });
  cv.addEventListener("pointermove",e=>{ if(!S) return; const m=localXY(e,cv);
    if(drag>=0){ LP[drag]=[clamp(m[0]/S.W,.06,.94),clamp(m[1]/S.H,.06,(S.fl-170)/S.H)]; return; }
    aim=m; cv.style.cursor=near(m)>=0?"grab":"crosshair"; });
  const up=()=>{ drag=-1; cv.style.cursor="crosshair"; };
  cv.addEventListener("pointerup",up); cv.addEventListener("pointercancel",up);
  cv.addEventListener("pointerleave",()=>{ if(drag<0) aim=null; });
  return { enter(){ mode="one"; setM("one"); LP[0]=[.62,.18]; LP[1]=[.14,.24]; aim=null; sync(); },
    tick(dt,now){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; S=scene(W,H); x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      // floor, shaded per column with the same shadow rays: this is where the shadows show up
      for(let px=0;px<W;px+=3){ const c=shadeAt([px+1.5,S.fl],[0,-1],FLOOR,mode==="area"?24:1).col; x.fillStyle=rgb(c); x.fillRect(px,S.fl,3.5,H-S.fl); }
      const fg=x.createLinearGradient(0,S.fl,0,H); fg.addColorStop(0,"rgba(13,13,15,0)"); fg.addColorStop(1,"rgba(13,13,15,.75)"); x.fillStyle=fg; x.fillRect(0,S.fl,W,H-S.fl);
            // objects
      S.objs.forEach(ob=>{ x.fillStyle=ob.css+"38"; x.strokeStyle=ob.css; x.lineWidth=2.5; x.beginPath(); if(ob.k==="c") x.arc(...ob.c,ob.r,0,7); else x.rect(ob.x0,ob.y0,ob.x1-ob.x0,ob.y1-ob.y0); x.fill(); x.stroke();
        const [lx,ly]=ob.k==="c"?[ob.c[0],ob.c[1]+5]:[(ob.x0+ob.x1)/2,ob.y0-12]; label(x,ob.name,lx,ly,ob.css,13,"center"); });
      // lights
      active().forEach(i=>{ const L=S.lights[i], c=LCS[i], g=x.createRadialGradient(...L,0,...L,mode==="area"?AREA+30:40); g.addColorStop(0,c+"cc"); g.addColorStop(1,c+"00"); x.fillStyle=g; x.beginPath(); x.arc(...L,mode==="area"?AREA+30:40,0,7); x.fill();
        if(mode==="area"){ x.strokeStyle=c; x.lineWidth=8; x.lineCap="round"; x.beginPath(); x.moveTo(L[0]-AREA,L[1]); x.lineTo(L[0]+AREA,L[1]); x.stroke(); x.lineCap="butt"; } else dot(x,...L,8,c);
        label(x,mode==="area"?"area light":mode==="two"?LN[i]:"light",L[0]+(mode==="area"?AREA+14:16),L[1]+5,c,13); });
      // eye ray: follow the mouse, or sweep across the floor
      const E=S.eye, a=aim||[lerp(W*.16,W*.97,.5-.5*Math.cos(now*.00045)),S.fl], d=V2n([a[0]-E[0],a[1]-E[1]]), h=cast(E,d);
      dot(x,...E,8,INK); label(x,"eye",E[0],E[1]-16,INK,13,"center");
      let cap="", read="", on=[], area=mode==="area";
      if(!h.obj){ x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...E); x.lineTo(E[0]+d[0]*2000,E[1]+d[1]*2000); x.stroke();
        cap="the eye ray missed: no hit point, no shadow ray"; read=`<span class="k">pixel</span><span class="muted">no hit, so there’s nothing to shade: use the background color</span>`; }
      else { const p=[E[0]+d[0]*h.t,E[1]+d[1]*h.t], n=h.n, alb=h.obj==="floor"?FLOOR:h.obj.col, nm=h.obj==="floor"?"floor":h.obj.name, r=shadeAt(p,n,alb);
        x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...E); x.lineTo(...p); x.stroke();
        // shadow rays
        r.parts.forEach(pt=>{ const c=LCS[pt.i];
          pt.rays.forEach(ry=>{ x.lineWidth=area?1.4:2;
            if(ry.blocked){ const b=[p[0]+ry.d[0]*ry.h.t,p[1]+ry.d[1]*ry.h.t]; x.strokeStyle=area?"rgba(255,90,78,.7)":RED; x.beginPath(); x.moveTo(...p); x.lineTo(...b); x.stroke();
              x.setLineDash([3,6]); x.strokeStyle="rgba(155,152,143,.35)"; x.beginPath(); x.moveTo(...b); x.lineTo(...ry.q); x.stroke(); x.setLineDash([]); if(!area) label(x,"✕",b[0],b[1]+6,RED,18,"center"); }
            else { if(!area) x.setLineDash([7,6]); x.strokeStyle=c; x.globalAlpha=area?.55:1; x.beginPath(); x.moveTo(...p); x.lineTo(...ry.q); x.stroke(); x.setLineDash([]); x.globalAlpha=1; } });
          if(!pt.rays.length){ const L=S.lights[pt.i]; x.setLineDash([2,6]); x.strokeStyle="rgba(155,152,143,.4)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...p); x.lineTo(...L); x.stroke(); x.setLineDash([]); } });
        arrow2d(x,p[0],p[1],p[0]+n[0]*42,p[1]+n[1]*42,GREEN,2,9); label(x,"n",p[0]+n[0]*42+8,p[1]+n[1]*42,GREEN,13); dot(x,...p,6,Y);
        // readout + caption
        const amb=alb.map(v=>v*AMB), say=pt=>{ if(!pt.rays.length) return "faces away"; if(area) return `${Math.round(pt.vis*100)}% visible`; return pt.vis?"lit":"✕ blocked"; };
        const parts=r.parts.map(pt=>op("+")+sw(pt.add,`${mode==="two"?LN[pt.i].split(" ")[0]:"light"}<br>${say(pt)}`,pt.vis?LCS[pt.i]:"var(--red)")).join("");
        read=`<span class="k">shading this hit on the ${nm}</span><div style="display:flex;gap:10px;align-items:flex-start;margin-top:6px">${sw(amb,"ambient<br>always")}${parts}${op("=")}${sw(r.col,"pixel<br>color","var(--ink)")}</div>`;
        const blockers=pt=>[...new Set(pt.rays.filter(q=>q.blocked).map(q=>q.h.obj==="floor"?"floor":q.h.obj.name))].join(" + ");
        if(area){ const pt=r.parts[0], nOk=pt.rays.filter(q=>!q.blocked).length; cap=!pt.rays.length?`the ${nm} faces away from the light: no light, no rays needed`:`${nOk} of ${NS} shadow rays reach the light → ${Math.round(pt.vis*100)}% lit${pt.vis>0&&pt.vis<1?" (penumbra)":pt.vis===0?" (umbra)":""}`;
          on=[0,3,4,5]; if(nOk) on.push(6); on.push(7); }
        else { cap=r.parts.map(pt=>{ const who=mode==="two"?LN[pt.i]+": ":""; return !pt.rays.length?`${who}faces away (N·L ≤ 0)`:pt.vis?`${who}lit`:`${who}blocked by the ${blockers(pt)}`; }).join(" · ");
          if(mode==="one") cap+=r.parts[0].vis?" → ambient + diffuse":" → ambient only";
          on=[0,3,4]; if(r.parts.some(pt=>pt.rays.length&&!pt.vis)) on.push(5); if(r.parts.some(pt=>pt.vis)) on.push(6); } }
      read+=`<div style="font-size:15px;color:var(--ink);margin-top:8px">${cap}</div>`;
      if(read!==lastR){ $("shRead").innerHTML=read; lastR=read; }
      const lines=area?CODE.area:CODE.pt, code=`<div class="hd">SHADING A HIT POINT p</div>`+lines.map((l,i)=>`<div class="${on.includes(i)?"on":""}">${esc(l)}</div>`).join("");
      if(code!==lastC){ $("shCode").innerHTML=code; lastC=code; } } }; })();

/* ---------- recursion: max depth slider on the live ray tracer ---------- */
A.recursion=(()=>{ const cv=$("reCv"), st=orbit(cv,{yaw:.55,pitch:.28}); let depth=3, sh=1;
  const TIP=["<span class='k'>depth 0</span>No secondary rays at all. The mirror and glass balls are just <b>shaded gray</b>, like a rasterizer without tricks.",
    "<span class='k'>depth 1</span>One bounce: the mirror shows the scene. Glass still looks wrong: a ray needs <b>2 refractions</b>, in and out.",
    "<span class='k'>depth 2</span>Now rays get through the glass. In the mirror, the glass ball is still gray: that needs more depth.",
    "<span class='k'>depth 3</span>Reflections of refractions. Most of the image is done.","<span class='k'>depth 4+</span>Changes are tiny now. Each level costs more rays for less difference.","",""];
  slider("reD",v=>v,v=>{ depth=v; $("reTip").innerHTML=TIP[Math.min(v,4)]; }).set(3);
  $("reSh").onclick=()=>{ sh^=1; $("reSh").classList.toggle("on",!!sh); $("reSh").textContent="shadow rays: "+(sh?"on":"off"); };
  return { tick(dt){ if(!st.moved) st.yaw+=dt*.00008; whitted(cv,{yaw:st.yaw,pitch:st.pitch,depth,shadows:sh,dist:6.4}); $("reCap").textContent=`max depth ${depth} · shadows ${sh?"on":"off"}`; } }; })();

/* ---------- business card ---------- */
(()=>{ const src=$("kensler").textContent, el=$("bcCode");
  // [label, start text, end text, tip]: each part of the card is one step of the algorithm
  const PARTS=[["vector math","struct v{","}};","<b>struct v</b>: a 3D vector with +, scale, dot (<code>%</code>), cross (<code>^</code>) and normalize (<code>!</code>)."],
    ["find the nearest hit","i T(v o,v d,","return m;}","<b>T()</b>: test the ray against the floor and every sphere, keep the <b>nearest</b> t. Returns what it hit."],
    ["shade + shadow ray + reflection","v S(v o,v d){","S(h,r)*.5;}","<b>S()</b>: shade the hit, send a <b>shadow ray</b> <code>T(h,l,…)</code> to the light, and <b>recurse</b> with the reflection ray <code>S(h,r)</code>."],
    ["for each pixel: cast rays","i main(){","}}","<b>main()</b>: for each of the 512×512 pixels, cast 64 rays from the eye and add up their colors."]];
  const spans=PARTS.map(([l,a,b])=>{ const i=src.indexOf(a), j=src.indexOf(b,i)+b.length; return [i,j]; });
  let html="", pos=0; spans.forEach(([i,j],k)=>{ html+=esc(src.slice(pos,i))+`<span class="bcp" data-k="${k}">${esc(src.slice(i,j))}</span>`; pos=j; }); html+=esc(src.slice(pos));
  el.innerHTML=html;
  const list=$("bcParts"), tip=$("bcTip"), IDLE="Hover a part: the whole ray tracer is these four pieces.";
  list.innerHTML=PARTS.map((p,k)=>`<button class="btn sm" data-k="${k}">${p[0]}</button>`).join(""); tip.innerHTML=IDLE;
  const set=k=>{ el.querySelectorAll(".bcp").forEach(e=>e.classList.toggle("on",+e.dataset.k===k)); list.querySelectorAll("button").forEach(b=>b.classList.toggle("on",+b.dataset.k===k)); tip.innerHTML=k<0?IDLE:PARTS[k][3]; };
  list.querySelectorAll("button").forEach(b=>{ b.addEventListener("mouseenter",()=>set(+b.dataset.k)); b.addEventListener("click",()=>set(+b.dataset.k)); });
  el.querySelectorAll(".bcp").forEach(e=>e.addEventListener("mouseenter",()=>set(+e.dataset.k)));
  el.addEventListener("mouseleave",()=>set(-1)); list.addEventListener("mouseleave",()=>set(-1));
  A.card={ enter(){ set(-1); } }; })();

/* ---------- history ---------- */
A.history=(()=>{ let k=0; const cards=[...$("hiCards").children];
  // tiny ray diagrams: mirror, glossy, diffuse
  [[0,1],[1,5],[2,9]].forEach(([i,n])=>{ const g=$("hiS"+i); svgEl("line",{x1:40,y1:60,x2:260,y2:60,stroke:MUTE,"stroke-width":3},g); arrowSvg(g,80,10,150,58,INK,2.5);
    for(let j=0;j<n;j++){ const a=i===0?-Math.PI/4:i===1?-Math.PI/4+(j-(n-1)/2)*.12:-Math.PI+(j+.5)/n*Math.PI; arrowSvg(g,150,60,150+Math.cos(a)*62,60+Math.sin(a)*52,i===2?BLUE:Y,2); } });
  function show(){ cards.forEach((c,i)=>{ c.classList.toggle("on",i<k); c.classList.toggle("cur",i===k-1); }); }
  return { enter(d){ k=d<0?3:1; show(); }, step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=1) return false; k--; show(); return true; } }; })();

/* ---------- the family: Whitted, distributed, path tracing on one Cornell box ---------- */
A.types=(()=>{ const cv=$("tyCv"); let mode=2, frame=0, a=null, b=null;
  const cards=[...$("tyCards").children]; cards.forEach(c=>c.onclick=()=>{ mode=+c.dataset.k; frame=0; sync(); });
  $("tyReset").onclick=()=>{ frame=0; };
  const CAP=["Whitted: point light, perfect mirror","distributed: area light, glossy metal","path tracing: every surface bounces light"];
  function sync(){ cards.forEach(c=>c.classList.toggle("on",+c.dataset.k===mode)); $("tyCap").textContent=CAP[mode]; }
  return { enter(){ mode=0; frame=0; sync(); },
    tick(){ if(!GL||!P.fam){ noGL(cv); return; } if(!a){ a=GL.target(); b=GL.target(); }
      GL.render(cv,Math.min(1,1/(devicePixelRatio||1)),(w,h)=>{ if(a.size(w,h)|b.size(w,h)) frame=0;
        GL.bindTarget(b); GL.tex(0,a.tex); GL.use(P.fam,{uRes:[w,h],uMode:mode,uFrame:frame,uPrev:0}); GL.draw();
        GL.bindTarget(null,w,h); GL.tex(0,b.tex); GL.use(P.show,{uTex:0}); GL.draw(); [a,b]=[b,a]; frame++; });
      $("tySpp").textContent=comma(frame); } }; })();
/* =================== PART 2: building the ray tracer =================== */
A.part2=rtBg("p2Bg");

/* ---------- code listings: highlight + line helpers ---------- */
const KW=new Set("struct class public private return void const static if else for while true false nullptr bool int float auto operator inline sizeof using default this constexpr typedef throw virtual override namespace protected".split(" "));
const TY=/^(Uint8|Ray|Camera|Framebuffer|Renderer|Object|Sphere|Plane|Scene|Material|Lambertian|Metal|Dielectric|Emissive|shared_ptr|HitRecord|Intersection|unique_ptr|vec2|vec3|vec4|vector|SDL_[A-Z][A-Za-z]*[a-z][A-Za-z]*)$/;
function highlight(src){
  return src.split("\n").map(line=>{
    let out="", m; const re=/(\/\/.*$)|("[^"]*")|(\b0x[0-9A-Fa-f]+\b|\b\d+(?:\.\d+)?(?:e[-+]?\d+)?[fF]?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^A-Za-z0-9_"\/]+|\/)/g;
    while((m=re.exec(line))){
      if(m[1]) out+=`<span class="c">${esc(m[1])}</span>`;
      else if(m[2]) out+=`<span class="s">${esc(m[2])}</span>`;
      else if(m[3]) out+=`<span class="nu">${m[3]}</span>`;
      else if(m[4]){ const w=m[4], next=line.slice(re.lastIndex).trimStart()[0];
        if(KW.has(w)) out+=`<span class="kw">${w}</span>`;
        else if(/^SDL_[A-Z0-9_]+$/.test(w)) out+=`<span class="k2">${w}</span>`;
        else if(TY.test(w)) out+=`<span class="ty">${w}</span>`;
        else if(next==="(") out+=`<span class="fn">${w}</span>`;
        else out+=w; }
      else out+=esc(m[5]);
    }
    return `<span class="ln">${out||" "}</span>`;
  }).join("");
}
const CODE=id=>$(id).textContent;
function setCode(pre,src){ pre.innerHTML=highlight(src); pre._lines=[...pre.querySelectorAll(".ln")]; }
document.querySelectorAll("pre.src[data-code]").forEach(p=>setCode(p,CODE(p.dataset.code)));
// highlight line ranges [[a,b],...] (1-based); empty = no dimming
function hlLines(pre,ranges){
  pre.classList.toggle("dim",ranges.length>0);
  pre._lines.forEach((l,i)=>l.classList.toggle("hl",ranges.some(([a,b])=>i+1>=a&&i+1<=b)));
}
// hover a line to explain it: tips = [[a,b,html],...], the smallest matching range wins
function codeTips(pre,tipEl,tips,idle){
  const idleHtml=()=>typeof idle==="function"?idle():idle;
  tipEl.innerHTML=idleHtml();
  pre._lines.forEach((l,i)=>{
    const n=i+1, cands=tips.filter(t=>n>=t[0]&&n<=t[1]).sort((p,q)=>(p[1]-p[0])-(q[1]-q[0]));
    if(!cands.length) return;
    l.classList.add("hov");
    l.addEventListener("mouseenter",()=>{ const t=cands[0]; hlLines(pre,[[t[0],t[1]]]); tipEl.innerHTML=t[2]; });
  });
  pre.addEventListener("mouseleave",()=>{ hlLines(pre,[]); tipEl.innerHTML=idleHtml(); });
}

/* ---------- tiny orthographic 3D for diagrams ---------- */
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const v3s=v=>`(${v.map(n=>fmt(Math.abs(n)<5e-4?0:n,2)).join(", ")})`;
function view3(W,H,yaw,pitch,scale,center=[0,0,0]){
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  return p=>{ const x=p[0]-center[0], y=p[1]-center[1], z=p[2]-center[2], x1=x*cy-z*sy, z1=x*sy+z*cy;
    return [W/2+x1*scale, H/2-(y*cp-z1*sp)*scale]; }; }
function line3(x,P,a,b,col,w=2,dash){ const p=P(a), q=P(b); x.strokeStyle=col; x.lineWidth=w; x.setLineDash(dash||[]); x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); x.setLineDash([]); }
function arrow3(x,P,a,b,col,w=3,head=12,dash){ const p=P(a), q=P(b); if(Math.hypot(q[0]-p[0],q[1]-p[1])<3) return;
  if(dash){ const ang=Math.atan2(q[1]-p[1],q[0]-p[0]); x.setLineDash(dash); x.strokeStyle=col; x.lineWidth=w; x.beginPath(); x.moveTo(...p); x.lineTo(q[0]-Math.cos(ang)*head*.6,q[1]-Math.sin(ang)*head*.6); x.stroke(); x.setLineDash([]);
    x.fillStyle=col; x.beginPath(); x.moveTo(...q); x.lineTo(q[0]-Math.cos(ang-.4)*head,q[1]-Math.sin(ang-.4)*head); x.lineTo(q[0]-Math.cos(ang+.4)*head,q[1]-Math.sin(ang+.4)*head); x.closePath(); x.fill(); return; }
  arrow2d(x,p[0],p[1],q[0],q[1],col,w,head); }
function poly3(x,P,pts,fill,stroke,w=2){ x.beginPath(); pts.map(P).forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); if(fill){ x.fillStyle=fill; x.fill(); } if(stroke){ x.strokeStyle=stroke; x.lineWidth=w; x.stroke(); } }
function label3(x,P,p,t,col,size=14,dx=0,dy=0,align="left"){ const q=P(p); label(x,t,q[0]+dx,q[1]+dy,col,size,align); }
function dot3(x,P,p,r,fill){ const q=P(p); dot(x,q[0],q[1],r,fill); }
// the course camera: eye at the origin looking down -z, view plane 1 unit away, height 2, width 2·aspect
function camVP(aspect){ return {h:[2*aspect,0,0],v:[0,2,0],ll:[-aspect,-1,-1],eye:[0,0,0]}; }
const rgbOf=c=>`rgb(${c.map(v=>Math.floor(clamp(v,0,1)*255)).join(",")})`;

/* ---------- the ray: P(t) = origin + direction · t ---------- */
A.ray=(()=>{ const cv=$("raCv"), st=orbit(cv,{yaw:.62,pitch:.34},{minP:-.2,maxP:1.3}); let t=3, d=[1,0,0], o=[0,0,0], lastR="";
  const DIRS=[[1,0,0],[.6,.8,0],[.48,.36,.8]], ORGS=[[0,0,0],[-2,1,0]];
  const tS=slider("raT",v=>v.toFixed(1),v=>t=v);
  const setD=tabs($("raDir"),k=>d=DIRS[+k]), setO=tabs($("raOrg"),k=>o=ORGS[+k]);
  return { enter(){ st.yaw=.62; st.pitch=.34; st.moved=false; d=DIRS[0]; o=ORGS[0]; setD("0"); setO("0"); tS.set(3); },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const P=view3(W,H,st.yaw,st.pitch,50,[3.5,1.4,1.5]);
      // floor grid (y = 0)
      for(let g=-3;g<=11;g++) line3(x,P,[g,0,-3],[g,0,6],"#1d1d22",1);
      for(let g=-3;g<=6;g++) line3(x,P,[-3,0,g],[11,0,g],"#1d1d22",1);
      // axes
      [[[1,0,0],RED,"x",11],[[0,1,0],GREEN,"y",6],[[0,0,1],BLUE,"z",6]].forEach(([a,c,n,L])=>{ line3(x,P,mul3(a,-2),[0,0,0],c+"55",1.5,[4,5]); arrow3(x,P,[0,0,0],mul3(a,L),c+"aa",2,10); label3(x,P,mul3(a,L),n,c,16,8,-6); });
      // the ray to infinity, ticks at whole t
      const at=s=>add3(o,mul3(d,s)), p=at(t);
      line3(x,P,o,at(13),"rgba(177,140,255,.35)",2,[6,6]); label3(x,P,at(13),"→ ∞",PURPLE,15,6,5);
      for(let s=1;s<=12;s++){ const big=s===3||s===7; dot3(x,P,at(s),big?4:2.5,big?INK:MUTE); if(big) label3(x,P,at(s),`t = ${s}`,MUTE,13,-18,22); }
      line3(x,P,o,p,Y,4);
      if(Math.abs(p[1])>.05){ line3(x,P,p,[p[0],0,p[2]],"rgba(255,194,14,.4)",1.5,[3,4]); dot3(x,P,[p[0],0,p[2]],3,"rgba(255,194,14,.5)"); }
      arrow3(x,P,o,at(1),PURPLE,5,16); label3(x,P,at(.5),"direction",PURPLE,15,2,-14);
      dot3(x,P,o,7,INK); label3(x,P,o,"origin",INK,15,-12,22,"right");
      dot3(x,P,p,8,Y); label3(x,P,p,"P(t)",Y,17,12,-10);
      $("raCap").textContent=`t = ${t.toFixed(1)} · the point is ${t.toFixed(1)} units from the origin`;
      const r=`<span class="k">a point on the ray</span>P(t) = origin + <span class="cP">direction</span> · <b>t</b><br>= ${v3s(o)} + <span class="cP">${v3s(d)}</span> · <b>${t.toFixed(1)}</b><br>= <b>${v3s(p)}</b><div class="muted" style="font-size:15px;margin-top:6px">direction has length 1, so t is the distance</div>`;
      if(r!==lastR){ $("raRead").innerHTML=r; lastR=r; } } }; })();

/* ---------- Ray.h: hover to explain ---------- */
codeTips($("rhCode"),$("rhTip"),[
  [6,6,"<span class='k'>origin</span>Where the ray starts. For camera rays, that's the <b>eye</b>."],
  [7,7,"<span class='k'>direction</span>Which way it goes. Unit length makes <b>t</b> a distance, but it doesn't have to be: <code>GetRay</code> returns an un-normalized direction, and <code>RayColor</code> normalizes it."],
  [9,9,"<span class='k'>Ray() = default</span>An empty ray. glm doesn't zero a <code>vec3</code> by default, so set <b>both</b> members before you use it (<code>GetRay</code> does)."],
  [10,13,"<span class='k'>constructor</span>Build a ray in one line: <code>Ray ray{ origin, direction };</code>"],
  [15,15,"<span class='k'>At(t)</span>The point at distance t. It just calls the <code>*</code> operator below, so <code>ray.At(t)</code> and <code>ray * t</code> give the <b>same point</b>."],
  [16,16,"<span class='k'>operator *</span>The ray equation itself: <b>origin + direction · t</b>."]],
  "Hover a line of <b>Ray.h</b>. The whole struct is two vectors and the equation <b>origin + direction · t</b>.");
A.rayh={ enter(){ hlLines($("rhCode"),[]); } };

/* ---------- two kinds of color ---------- */
A.color=(()=>{ const val=[.84,.47,.13], CH=["r","g","b","a"], CC=["cR","cG","cB","muted"], BC=["bR","bG","bB","bA"], CSS=[RED,GREEN,BLUE];
  $("coSdl").innerHTML=CH.map((c,i)=>`<div class="crow"><span class="${CC[i]}">${c}</span><div class="bits" id="coBits${i}"></div><b id="coByte${i}"></b></div>`).join("");
  $("coVec").innerHTML=CH.slice(0,3).map((c,i)=>`<div class="vrow"><span class="${CC[i]}">${c}</span><div class="bar"><i id="coBar${i}" style="background:${CSS[i]}"></i></div><b id="coF${i}"></b></div>`).join("");
  function upd(){ const bytes=[...val.map(v=>Math.floor(clamp(v,0,1)*255)),255];
    bytes.forEach((b,i)=>{ $("coBits"+i).innerHTML=[...Array(8)].map((_,k)=>{ const on=(b>>(7-k))&1; return `<span class="${on?BC[i]:"bX"}">${on}</span>`; }).join(""); $("coByte"+i).textContent=b; });
    val.forEach((v,i)=>{ $("coBar"+i).style.width=(v*100)+"%"; $("coF"+i).textContent=v.toFixed(2); });
    setCode($("coVecCode"),`glm::vec3 color{ ${val.map(v=>v.toFixed(2)+"f").join(", ")} };`);
    $("coSw").style.background=rgbOf(val); }
  const S=["coR","coG","coB"].map((id,i)=>slider(id,v=>v.toFixed(2),v=>{ val[i]=v; upd(); }));
  return { enter(){ [.84,.47,.13].forEach((v,i)=>S[i].set(v)); } }; })();

/* ---------- color conversion: clamp, × 255, cast ---------- */
A.convert=(()=>{ const cv=$("cvCv"), pre=$("cvCode"); let v=1.2, noClamp=false, last="";
  const SRC=CODE("cToPixel"), SRC_NC=SRC.replace("glm::clamp(color, 0.0f, 1.0f) * 255.0f;","color * 255.0f;           // no clamp!");
  const vS=slider("cvV",x=>x.toFixed(3),x=>v=x);
  $("cvPre").querySelectorAll("button").forEach(b=>b.onclick=()=>vS.set(+b.dataset.v));
  function setNC(on){ noClamp=on; setCode(pre,on?SRC_NC:SRC); $("cvClamp").classList.toggle("on",on); $("cvClamp").textContent=on?"put the clamp back":"remove the clamp"; last=""; }
  $("cvClamp").onclick=()=>setNC(!noClamp);
  $("cvTip").innerHTML="<b>1.</b> clamp each channel into 0.0 – 1.0 &nbsp; <b>2.</b> scale to 0 – 255 &nbsp; <b>3.</b> cast to <code>Uint8</code>: the fraction is <b>dropped</b>, not rounded. Alpha is always 255.";
  const wrap=n=>((n%256)+256)%256;
  return { enter(){ setNC(false); vS.set(1.2); },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const L=60, R=W-40, X=f=>L+(f+.5)/2*(R-L), y1=78, y2=190;
      const c=noClamp?v:clamp(v,0,1), scaled=c*255, trunc=Math.trunc(scaled), byte=noClamp?wrap(trunc):trunc, bad=noClamp&&(v<0||v>1);
      // float line with the valid band
      x.fillStyle="rgba(255,194,14,.08)"; x.fillRect(X(0),y1-26,X(1)-X(0),52);
      const g=x.createLinearGradient(X(0),0,X(1),0); g.addColorStop(0,"#000"); g.addColorStop(1,RED); x.fillStyle=g; x.fillRect(X(0),y1-5,X(1)-X(0),10);
      x.strokeStyle=MUTE; x.lineWidth=1.5; x.beginPath(); x.moveTo(L,y1); x.lineTo(R,y1); x.stroke();
      [-.5,0,.5,1,1.5].forEach(f=>{ x.beginPath(); x.moveTo(X(f),y1-8); x.lineTo(X(f),y1+8); x.stroke(); label(x,fmt(f,1),X(f),y1+28,f===0||f===1?INK:MUTE,13,"center"); });
      label(x,"float",8,y1+5,MUTE,13); label(x,"valid 0.0 – 1.0",(X(0)+X(1))/2,y1-34,Y,13,"center");
      // byte line under the valid band
      x.strokeStyle=MUTE; x.beginPath(); x.moveTo(X(0),y2); x.lineTo(X(1),y2); x.stroke();
      [0,64,128,191,255].forEach(b=>{ const px=X(b/255); x.beginPath(); x.moveTo(px,y2-6); x.lineTo(px,y2+6); x.stroke(); label(x,b,px,y2+24,MUTE,13,"center"); });
      label(x,"Uint8",8,y2+5,MUTE,13);
      // markers + the path from float to byte
      const fx=X(clamp(v,-.5,1.5)), cx=X(clamp(c,-.5,1.5)), bx=X(byte/255);
      if(!noClamp&&c!==v){ arrow2d(x,fx,y1+16,cx,y1+16,Y,2,9); }
      x.setLineDash([4,4]); x.strokeStyle=bad?RED:Y; x.lineWidth=1.5; x.beginPath(); x.moveTo(cx,y1+8); x.lineTo(bx,y2-10); x.stroke(); x.setLineDash([]);
      dot(x,fx,y1,8,BLUE); label(x,v.toFixed(3),fx,y1-14,BLUE,13,"center");
      dot(x,bx,y2,8,bad?RED:Y); label(x,byte,bx,y2-16,bad?RED:Y,14,"center");
      const r=`<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="cB">${v.toFixed(3)}</span> → ${noClamp?`<span class="muted">no clamp</span>`:`clamp <b>${fmt(c,3)}</b>`} → × 255 <b>${scaled.toFixed(2)}</b> → <code>Uint8</code> <b style="color:${bad?RED:Y}">${byte}</b>
        <span style="display:inline-block;width:34px;height:34px;border-radius:7px;border:1px solid #3a3a42;background:rgb(${byte},0,0)"></span></div>
        <div style="font-size:15px;margin-top:6px;color:${bad?RED:MUTE}">${bad?`${trunc} doesn't fit in a byte: that's undefined behavior. On x64 it usually wraps around to ${byte}, so the pixel comes out the wrong brightness.`:scaled%1>0?`the cast drops .${scaled.toFixed(2).split(".")[1]}: only exactly 1.0 gives 255`:`nothing lost`}</div>`;
      if(r!==last){ $("cvRead").innerHTML=r; last=r; hlLines(pre,(noClamp||c!==v)?[[3,3]]:[[6,6]]); } } }; })();

/* ---------- framebuffer: memory → texture → window ---------- */
(()=>{ const pre=$("fpCode"), tip=$("fpTip"), nodes=[...$("fpFlow").querySelectorAll(".fn")], arrs=[...$("fpFlow").querySelectorAll(".ar")];
  const CTOR=CODE("cFbCtor"), PRES="// Main.cpp: after every pixel is set\nframebuffer.Update();\nrenderer.Present(framebuffer.GetTexture());\n\n// Renderer.cpp\n"+CODE("cPresent");
  const STEPS=[{file:"Framebuffer.cpp · constructor",src:CTOR,lines:[[4,4]],tip:"<b>m_pixels</b> lives in CPU memory: one <code>SDL_Color</code> per pixel, <code>width × height</code> of them, all black to start. <code>SetPixel</code> and <code>Clear</code> only ever write <b>here</b>."},
    {file:"Framebuffer.cpp · constructor",src:CTOR,lines:[[6,12],[17,17]],tip:"<b>m_texture</b> lives on the GPU. <code>RGBA32</code> stores bytes in r, g, b, a order: the <b>same layout as SDL_Color</b>, so the vector copies in as is. <code>STREAMING</code>: we'll change it every frame. <code>BLENDMODE_NONE</code>: copy, don't blend."},
    {file:"Framebuffer.cpp · Update()",src:CODE("cUpdate"),lines:[[3,8]],tip:"<b>Update()</b> copies the whole vector into the texture, once per frame. The last argument is the <b>pitch</b>: how many bytes one row takes (two slides on)."},
    {file:"Main.cpp + Renderer.cpp",src:PRES,lines:[[2,3],[8,9]],tip:"<b>Present()</b> draws the texture to fill the window, then shows the finished frame. The ray tracer never touches the window directly."}];
  let k=0, cur=null;
  function show(){ const s=STEPS[k]; if(cur!==s.src){ setCode(pre,s.src); cur=s.src; } hlLines(pre,s.lines); tip.innerHTML=s.tip; $("fpFile").textContent=s.file;
    nodes.forEach((n,i)=>{ n.classList.toggle("on",i<=k); n.classList.toggle("cur",i===k); }); arrs.forEach((a,i)=>a.classList.toggle("on",i<k)); }
  A.fbpipe={ enter(d){ k=d<0?3:0; show(); }, step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; } }; })();

/* ---------- SetPixel: (x, y) → y * width + x ---------- */
A.setpixel=(()=>{ const cv=$("spCv"), sv=$("spStrip"), pre=$("spCode"), NX=16, NY=10; let hov=null, set=new Set(), last="", G=null;
  function geo(W,H){ const cs=Math.min((W-110)/NX,(H-80)/NY), gw=cs*NX, gh=cs*NY; return {cs,x0:(W-gw)/2,y0:(H-gh)/2-8}; }
  cv.addEventListener("pointermove",e=>{ if(!G) return; const [mx,my]=localXY(e,cv); hov=[Math.floor((mx-G.x0)/G.cs),Math.floor((my-G.y0)/G.cs)]; });
  cv.addEventListener("pointerleave",()=>{ hov=null; });
  cv.addEventListener("pointerdown",()=>{ if(hov&&hov[0]>=0&&hov[0]<NX&&hov[1]>=0&&hov[1]<NY){ const i=hov[1]*NX+hov[0]; set.has(i)?set.delete(i):set.add(i); } });
  return { enter(){ set=new Set(); hov=null; last=""; },
    tick(dt,now){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; G=geo(W,H); x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const {cs,x0,y0}=G, p=hov||(()=>{ const i=Math.floor(now/260)%(NX*NY); return [i%NX,Math.floor(i/NX)]; })();
      const ok=p[0]>=0&&p[0]<NX&&p[1]>=0&&p[1]<NY, idx=ok?p[1]*NX+p[0]:-1;
      for(let j=0;j<NY;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; x.fillStyle=set.has(k)?Y:(j%2?"#1f1f25":"#2a2a32"); x.fillRect(x0+i*cs+1,y0+j*cs+1,cs-2,cs-2); }
      for(let i=0;i<NX;i+=3) label(x,i,x0+(i+.5)*cs,y0-8,MUTE,12,"center"); label(x,"x →",x0+NX*cs+8,y0+10,MUTE,12);
      for(let j=0;j<NY;j++) label(x,j,x0-10,y0+(j+.5)*cs+4,MUTE,12,"right"); label(x,"y ↓",x0-36,y0+NY*cs+16,MUTE,12);
      x.strokeStyle=ok?Y:RED; x.lineWidth=3; x.strokeRect(x0+p[0]*cs,y0+p[1]*cs,cs,cs);
      if(!ok) label(x,"✕",x0+(p[0]+.5)*cs,y0+(p[1]+.5)*cs+6,RED,18,"center");
      // memory strip
      fitCanvas(sv); const s=ctxOf(sv), SW=sv.offsetWidth, cw=(SW-24)/(NX*NY), sx=12; s.fillStyle="#0d0d0f"; s.fillRect(0,0,SW,sv.offsetHeight);
      for(let k=0;k<NX*NY;k++){ const j=Math.floor(k/NX); s.fillStyle=set.has(k)?Y:(j%2?"#24242b":"#3a3a44"); s.fillRect(sx+k*cw,30,cw-1,34); }
      for(let j=0;j<NY;j++){ s.fillStyle=MUTE; s.fillRect(sx+j*NX*cw,26,1.5,42); label(s,`[${j*NX}]`,sx+j*NX*cw+3,20,MUTE,11); }
      if(ok){ s.strokeStyle=Y; s.lineWidth=2.5; s.strokeRect(sx+idx*cw-1,28,cw+1,38); label(s,`[${idx}]`,clamp(sx+(idx+.5)*cw,20,SW-30),86,Y,13,"center"); }
      const r=ok?`<span class="k">SetPixel(${p[0]}, ${p[1]}, color)</span>index = y * m_width + x<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; = ${p[1]} * ${NX} + ${p[0]} = <b>${idx}</b>`
        :`<span class="k">SetPixel(${p[0]}, ${p[1]}, color)</span><span class="cR">outside the ${NX} × ${NY} buffer → return</span><br><span class="muted" style="font-size:15px">nothing is written, so no out-of-bounds crash</span>`;
      if(r!==last){ $("spRead").innerHTML=r; hlLines(pre,ok?[[6,6]]:[[3,4]]); last=r; } } }; })();

/* ---------- Clear + pitch ---------- */
A.clearpitch=(()=>{ const cv=$("clCv"), pv=$("pcCv"), COLS=[[0,0,0],[.5,.7,1],[.85,.2,.15]], NX=16, NY=6; let cur=[0,0,0], next=null, t0=0, w=4, last="";
  $("clBtns").querySelectorAll("button").forEach(b=>b.onclick=()=>{ if(next) cur=next; next=COLS[+b.dataset.k]; t0=performance.now(); });
  const wS=slider("pcW",v=>v,v=>w=v);
  hlLines($("pcCode"),[[7,7]]);
  return { enter(){ cur=[.12,.12,.14]; next=null; wS.set(4); last=""; },
    tick(dt,now){ // clear: fill slot by slot
      fitCanvas(cv); let x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const n=NX*NY, done=next?Math.min(n,Math.floor((now-t0)/700*n)):n, cs=Math.min((W-40)/NX,(H-50)/NY), x0=(W-cs*NX)/2, y0=14;
      for(let k=0;k<n;k++){ const c=next&&k<done?next:cur; x.fillStyle=rgbOf(c); x.fillRect(x0+(k%NX)*cs+1,y0+Math.floor(k/NX)*cs+1,cs-2,cs-2); }
      if(next&&done<n){ const k=done; x.strokeStyle=Y; x.lineWidth=2; x.strokeRect(x0+(k%NX)*cs,y0+Math.floor(k/NX)*cs,cs,cs); }
      if(next&&done>=n){ cur=next; next=null; }
      const pc=next||cur; label(x,`every slot = ToPixel(color) = (${pc.map(v=>Math.floor(v*255)).join(", ")}, 255)`,W/2,H-12,MUTE,13,"center");
      // pitch: two rows of w pixels, 4 bytes each
      fitCanvas(pv); x=ctxOf(pv); W=pv.offsetWidth; H=pv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const bw=Math.min(15,(W-170)/(8*4)), rowW=w*4*bw, rx=64, BC=[RED,GREEN,BLUE,"#77757a"];
      for(let r=0;r<2;r++){ const yy=34+r*96;
        label(x,`row ${r}`,10,yy+20,MUTE,12);
        for(let i=0;i<w*4;i++){ x.fillStyle=BC[i%4]+(r?"88":""); x.fillRect(rx+i*bw+1,yy,bw-2,30); }
        for(let i=0;i<w;i++){ x.strokeStyle=INK; x.lineWidth=1.5; x.strokeRect(rx+i*4*bw,yy-1,4*bw,32); }
        label(x,`starts at byte ${r*w*4}`,rx+rowW+10,yy+20,r?Y:MUTE,12); }
      const by=74; x.strokeStyle=Y; x.lineWidth=2; x.beginPath(); x.moveTo(rx,by); x.lineTo(rx,by+8); x.lineTo(rx+rowW,by+8); x.lineTo(rx+rowW,by); x.stroke();
      label(x,`pitch = ${w*4} bytes`,rx+rowW/2,by+26,Y,13,"center");
      const r=`pitch = width × sizeof(SDL_Color) = ${w} × 4 = <b>${w*4}</b> bytes<br><span class="muted">800 × 600 window: pitch <b>3,200</b> bytes · whole buffer <b>1,920,000</b> bytes</span>`;
      if(r!==last){ $("pcRead").innerHTML=r; last=r; } } }; })();

/* ---------- view plane: CalculateViewport, step by step ---------- */
function drawCamScene(x,P,a,k,{dims=true}={}){
  const {h,v,ll,eye}=camVP(a), c=[ll,add3(ll,h),add3(add3(ll,h),v),add3(ll,v)];
  if(k>=1){ poly3(x,P,c,"rgba(106,184,255,.08)",BLUE+"aa",2);
    for(let i=1;i<8;i++) line3(x,P,add3(ll,mul3(h,i/8)),add3(add3(ll,mul3(h,i/8)),v),"rgba(106,184,255,.14)",1);
    for(let j=1;j<6;j++) line3(x,P,add3(ll,mul3(v,j/6)),add3(add3(ll,mul3(v,j/6)),h),"rgba(106,184,255,.14)",1);
    if(dims){ label3(x,P,add3(add3(ll,h),mul3(v,.5)),"height 2",BLUE,15,10,4); label3(x,P,add3(add3(ll,mul3(h,.5)),v),`width ${fmt(2*a,2)}`,BLUE,15,0,-12,"center"); } }
  arrow3(x,P,eye,[0,0,-1],AMBER,3,12); label3(x,P,[0,0,-.7],"forward",AMBER,14,0,22,"center");
  arrow3(x,P,eye,[0,.6,0],GREEN,3,11); label3(x,P,[0,.6,0],"up",GREEN,14,-10,-10);
  arrow3(x,P,eye,[.6,0,0],RED,3,11); label3(x,P,[.6,0,0],"right",RED,14,6,16);
  dot3(x,P,eye,7,INK); label3(x,P,eye,"eye",INK,14,-12,26);
}
A.viewplane=(()=>{ const cv=$("vpCv"), pre=$("vpCode"), tip=$("vpTip"), st=orbit(cv,{yaw:1.05,pitch:.3},{minP:-.3,maxP:1.3}), a=800/600; let k=0;
  const LINES=[[[1,4]],[[8,9]],[[11,12]],[[14,16]]];
  const TIPS=["<span class='k'>1 · camera axes</span>The eye sits at the origin and looks down <b class='y'>−z</b>. <code>right</code> and <code>up</code> finish the camera's own x and y.",
    "<span class='k'>2 · view plane size</span>The plane sits <b>1 unit</b> in front of the eye. It's always <b>2</b> tall; its width is <b>2 × aspect</b> = 2 × 1.333 = <b>2.67</b>.",
    "<span class='k'>3 · edge vectors</span><code>m_horizontal</code> = right × width = <b class='cR'>(2.67, 0, 0)</b>: the bottom edge. <code>m_vertical</code> = up × height = <b class='cG'>(0, 2, 0)</b>: the left edge.",
    "<span class='k'>4 · lower left</span>Start at the eye, step <b class='y'>forward</b> onto the plane, go back <b class='cR'>half the width</b> and down <b class='cG'>half the height</b>: <b>lowerLeft = (−1.33, −1, −1)</b>. Every pixel is measured from here."];
  function show(){ hlLines(pre,LINES[k]); tip.innerHTML=TIPS[k]; }
  return { enter(d){ k=d<0?3:0; st.yaw=1.05; st.pitch=.3; show(); }, step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const P=view3(W,H,st.yaw,st.pitch,170,[.1,0,-.6]), {h,v,ll}=camVP(a);
      drawCamScene(x,P,a,k,{dims:k===1});
      if(k>=2){ arrow3(x,P,ll,add3(ll,h),RED,4,14); label3(x,P,add3(ll,mul3(h,.5)),"horizontal",RED,15,-10,24,"right");
        arrow3(x,P,ll,add3(ll,v),GREEN,4,14); label3(x,P,add3(ll,mul3(v,.75)),"vertical",GREEN,15,10,0); }
      if(k>=3){ const f=[0,0,-1], p1=add3(f,mul3(h,-.5));
        arrow3(x,P,[0,0,0],f,Y,2.5,11,[6,5]); arrow3(x,P,f,p1,RED,2.5,11,[6,5]); arrow3(x,P,p1,ll,GREEN,2.5,11,[6,5]);
        dot3(x,P,ll,8,Y); label3(x,P,ll,"lowerLeft (−1.33, −1, −1)",Y,15,-14,5,"right"); } } }; })();

/* ---------- pixel → uv → ray ---------- */
A.getray=(()=>{ const iv=$("grImg"), cv=$("grCv"), st=orbit(cv,{yaw:1.05,pitch:.28},{minP:-.3,maxP:1.3}), WD=800, HT=600, a=WD/HT; let hov=null, last="";
  iv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,iv); hov=[clamp(Math.floor(mx/iv.offsetWidth*WD),0,WD-1),clamp(Math.floor(my/iv.offsetHeight*HT),0,HT-1)]; });
  iv.addEventListener("pointerleave",()=>hov=null);
  hlLines($("grCode"),[[6,6]]);
  return { enter(){ hov=null; last=""; st.yaw=1.05; st.pitch=.28; },
    tick(dt,now){ const px=hov?hov[0]:Math.round(400+330*Math.sin(now*.0006)), py=hov?hov[1]:Math.round(300+230*Math.sin(now*.00097+1));
      const u=(px+.5)/WD, v=1-(py+.5)/HT, {h,v:V,ll,eye}=camVP(a), pt=add3(add3(ll,mul3(h,u)),mul3(V,v)), dir=pt;
      // the window, in pixels
      fitCanvas(iv); let x=ctxOf(iv), W=iv.offsetWidth, H=iv.offsetHeight; x.fillStyle="#141418"; x.fillRect(0,0,W,H);
      x.strokeStyle="#22222a"; x.lineWidth=1; for(let i=1;i<16;i++){ x.beginPath(); x.moveTo(i*W/16,0); x.lineTo(i*W/16,H); x.stroke(); } for(let j=1;j<12;j++){ x.beginPath(); x.moveTo(0,j*H/12); x.lineTo(W,j*H/12); x.stroke(); }
      const sx=(px+.5)/WD*W, sy=(py+.5)/HT*H;
      x.strokeStyle="rgba(255,194,14,.35)"; x.setLineDash([4,4]); x.beginPath(); x.moveTo(sx,0); x.lineTo(sx,H); x.moveTo(0,sy); x.lineTo(W,sy); x.stroke(); x.setLineDash([]); dot(x,sx,sy,6,Y);
      label(x,"pixel (0, 0)",26,18,MUTE,12); label(x,"pixel (799, 599)",W-26,H-10,MUTE,12,"right");
      label(x,"uv (0, 0)",26,H-10,Y,12); label(x,"uv (1, 1)",W-26,18,Y,12,"right");
      arrow2d(x,12,8,12,60,MUTE,1.5,8); label(x,"y",4,76,MUTE,12);
      arrow2d(x,W-12,H-8,W-12,H-60,Y,1.5,8); label(x,"v",W-16,H-66,Y,12);
      // the same ray in 3D
      fitCanvas(cv); x=ctxOf(cv); W=cv.offsetWidth; H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const P=view3(W,H,st.yaw,st.pitch,120,[.2,0,-1.1]);
      drawCamScene(x,P,a,1,{dims:false});
      dot3(x,P,ll,5,INK); label3(x,P,ll,"lowerLeft",INK,13,-10,4,"right");
      const p1=add3(ll,mul3(h,u)); arrow3(x,P,ll,p1,RED,3,11); label3(x,P,add3(ll,mul3(h,u*.5)),"horizontal · u",RED,13,0,22,"center");
      arrow3(x,P,p1,pt,GREEN,3,11); label3(x,P,add3(p1,mul3(V,v*.5)),"vertical · v",GREEN,13,8,0);
      line3(x,P,eye,mul3(dir,2.4),"rgba(255,194,14,.35)",2,[6,6]); line3(x,P,eye,pt,Y,3); dot3(x,P,pt,7,Y); label3(x,P,mul3(dir,2.4),"ray",Y,14,6,0);
      const R=(a,b)=>`<div class="mrow" style="grid-template-columns:230px 1fr"><span>${a}</span><span>${b}</span></div>`;
      const r=R("pixel (x, y)",`(<b>${px}</b>, <b>${py}</b>)`)+R("u = (x + 0.5) / 800",`<b>${u.toFixed(3)}</b>`)+R("v = 1 − (y + 0.5) / 600",`<b>${v.toFixed(3)}</b> <span class="muted">flip: y goes down, v goes up</span>`)
        +R("lowerLeft","(−1.33, −1, −1)")+R("<span class='cR'>+ horizontal · u</span>",`<span class="cR">(${fmt(2*a*u,2)}, 0, 0)</span>`)+R("<span class='cG'>+ vertical · v</span>",`<span class="cG">(0, ${fmt(2*v,2)}, 0)</span>`)+R("− eye = <b>direction</b>",`<b>${v3s(dir)}</b>`);
      if(r!==last){ $("grRead").innerHTML=r; last=r; } } }; })();

/* ---------- render loop: one ray for every pixel ---------- */
A.loop=(()=>{ const iv=$("lpImg"), cv=$("lpCv"), pre=$("lpCode"), st=orbit(cv,{yaw:1.05,pitch:.28},{minP:-.3,maxP:1.3}), FW=32, FH=24, N=FW*FH, a=FW/FH, white=[1,1,1], blue=[.5,.7,1];
  let n=0, ph=0, run=false, acc=0, runT=0, last="";
  // the same math as the C++: uv, GetRay, RayColor
  function trace(px,py){ const u=(px+.5)/FW, v=1-(py+.5)/FH, {h,v:V,ll}=camVP(a), dir=add3(add3(ll,mul3(h,u)),mul3(V,v)), d=V3.norm(dir), t=(d[1]+1)*.5;
    return {u,v,dir,c:white.map((w,i)=>w+(blue[i]-w)*t)}; }
  const COL=[]; for(let i=0;i<N;i++) COL.push(trace(i%FW,Math.floor(i/FW)).c);
  const LINES=[[[2,2],[4,4]],[[7,9]],[[12,12]],[[15,15]],[[18,18]]], RUNL=[[2,2],[4,4],[7,9],[12,12],[15,15],[18,18]];
  const painted=i=>i<n||(i===n&&ph===4), done=()=>n>=N-1&&ph===4;
  function setRun(on){ run=on&&!done(); acc=0; runT=0; $("lpRun").classList.toggle("on",run); $("lpRun").textContent=run?"❚❚ pause":"▶ run all"; }
  function act(k){
    if(k==="reset"){ n=0; ph=0; setRun(false); }
    else if(k==="run"){ if(done()){ n=0; ph=0; } setRun(!run); return; }
    else { setRun(false); if(done()) return;
      if(k==="line"){ if(ph<4) ph++; else { n++; ph=0; } }
      else if(k==="pixel"){ if(ph<4) ph=4; else { n++; ph=4; } }
      else if(k==="row"){ const end=(Math.floor(n/FW)+1)*FW-1; if(n<end||ph<4){ n=end; ph=4; } else { n=Math.min(N-1,n+FW); ph=4; } } }
    last=""; }
  $("lpBtns").querySelectorAll("button").forEach(b=>b.onclick=()=>act(b.dataset.a));
  const R=(a,b,on=true)=>`<div class="mrow" style="grid-template-columns:270px 1fr;${on?"":"opacity:.3"}"><span>${a}</span><span>${on?b:"—"}</span></div>`;
  return { enter(d){ n=0; ph=0; setRun(false); st.yaw=1.05; st.pitch=.28; last=""; if(d<0){ n=N-1; ph=4; } },
    step(){ if(run){ n=N-1; ph=4; setRun(false); last=""; return true; } if(done()) return false;
      if(n===0&&ph<4){ act("line"); return true; } setRun(true); return true; },
    back(){ if(n===0&&ph===0) return false; act("reset"); return true; },
    tick(dt){
      if(run){ runT+=dt/1000; acc+=Math.min(900,3+40*runT*runT)*dt/1000; while(acc>=1&&run){ acc--; if(ph<4) ph=4; else if(n<N-1) n++; if(done()) setRun(false); } last=""; }
      const px=n%FW, py=Math.floor(n/FW), r=trace(px,py), cur=run?4:ph;
      // the framebuffer
      fitCanvas(iv); let x=ctxOf(iv), W=iv.offsetWidth, H=iv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const cw=W/FW, ch=H/FH;
      for(let i=0;i<N;i++){ const ix=i%FW, iy=Math.floor(i/FW); x.fillStyle=painted(i)?rgbOf(COL[i]):"#16161b"; x.fillRect(ix*cw+.5,iy*ch+.5,cw-1,ch-1); }
      x.strokeStyle="rgba(255,194,14,.3)"; x.lineWidth=1; x.strokeRect(0,py*ch+.5,W,ch-1);
      x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(px*cw+1.5,py*ch+1.5,cw-3,ch-3);
      if(cur>=1){ dot(x,(px+.5)*cw,(py+.5)*ch,3.5,Y); }
      $("lpCap").textContent=`WIDTH ${FW} × HEIGHT ${FH}`;
      // the rays in 3D
      fitCanvas(cv); x=ctxOf(cv); W=cv.offsetWidth; H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const P=view3(W,H,st.yaw,st.pitch,72,[.55,.22,-.9]), {h,v:V,ll,eye}=camVP(a), at=(u,v)=>add3(add3(ll,mul3(h,u)),mul3(V,v));
      for(let i=0;i<N;i++) if(painted(i)){ const ix=i%FW, iy=Math.floor(i/FW), u0=ix/FW, u1=(ix+1)/FW, v0=1-(iy+1)/FH, v1=1-iy/FH;
        poly3(x,P,[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)],rgbOf(COL[i])); }
      drawCamScene(x,P,a,1,{dims:false});
      const k0=Math.max(0,n-(run?24:6)); for(let i=k0;i<n;i++){ const q=trace(i%FW,Math.floor(i/FW)); line3(x,P,eye,mul3(q.dir,2.6),"rgba(255,194,14,.16)",1); }
      if(cur>=2){ const pt=r.dir; line3(x,P,pt,mul3(pt,2.6),"rgba(255,194,14,.4)",2,[6,6]); line3(x,P,eye,pt,Y,3); dot3(x,P,pt,6,cur>=3?rgbOf(r.c):Y); }
      else if(cur>=1) dot3(x,P,at(r.u,r.v),5,Y);
      // code + readout
      hlLines(pre,run?RUNL:LINES[ph]);
      const bytes=r.c.map(v=>Math.floor(clamp(v,0,1)*255)), sw=`<span style="display:inline-block;width:20px;height:20px;border-radius:5px;vertical-align:-4px;margin-left:8px;border:1px solid #3a3a42;background:rgb(${bytes.join(",")})"></span>`;
      const html=R("pixel (x, y)",`(<b>${px}</b>, <b>${py}</b>)`)+R("uv",`(<b>${r.u.toFixed(3)}</b>, <b>${r.v.toFixed(3)}</b>)`,cur>=1)
        +R("GetRay → direction",`<b>${v3s(r.dir)}</b>`,cur>=2)+R("RayColor → color",`${v3s(r.c)}${sw}`,cur>=3)
        +R("SetPixel → m_pixels[y·32 + x]",`[<b>${n}</b>] = (${bytes.join(", ")}, 255)`,cur>=4)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">rays cast: <b style="color:var(--ink)">${n+(cur>=2?1:0)}</b> / ${N} · ${run?"running…":done()?"done: every pixel got its own ray":"the inner loop runs once per pixel, row by row"}<br>an 800 × 600 window casts <b style="color:var(--ink)">480,000</b> rays every frame</div>`;
      if(html!==last){ $("lpRead").innerHTML=html; last=html; } } }; })();

/* ---------- aspect ratio: the same scene with and without the fix ---------- */
const SRC_ASPECT=`
uniform vec2 uRes; uniform float uAspect; out vec4 o;
vec3 sky(vec3 d){ float t=(normalize(d).y+1.)*.5; return mix(vec3(1),vec3(.5,.7,1.),t); }
float hitS(vec3 ro, vec3 rd, vec3 c, float r){ vec3 oc=ro-c; float b=dot(oc,rd), q=b*b-(dot(oc,oc)-r*r); if(q<0.) return -1.; return -b-sqrt(q); }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;                // GL's y already points up, like v
  vec3 ll=vec3(-uAspect,-1.,-1.), H=vec3(2.*uAspect,0.,0.), V=vec3(0.,2.,0.);
  vec3 rd=normalize(ll+H*uv.x+V*uv.y);
  vec3 C=vec3(0.,-.1,-3.); float R=.7; vec3 L=normalize(vec3(-.5,1.,.6));
  vec3 col=sky(rd);
  float ts=hitS(vec3(0),rd,C,R), tf=rd.y<0.?-1./rd.y:-1.;
  if(ts>0.){ vec3 n=(rd*ts-C)/R; col=vec3(.85,.3,.25)*(.2+.8*max(dot(n,L),0.))+sky(n)*.08; }
  else if(tf>0.){ vec3 p=rd*tf; float c=mod(floor(p.x*2.)+floor(p.z*2.),2.); vec3 a=mix(vec3(.78),vec3(.38),c);
    float s=hitS(p+vec3(0.,1e-3,0.),L,C,R)>0.?.3:1.; col=a*(.35+.65*s*L.y); col=mix(col,sky(rd),clamp((tf-5.)/25.,0.,1.)); }
  o=vec4(col,1.); }`;
if(GL){ try{ P.asp=GL.program(SRC_ASPECT); }catch(e){ console.error(e); } }
A.aspect=(()=>{ const cv=$("asCv"), box=$("asBox"), WINS=[[800,600,"4:3"],[1920,1080,"16:9"],[600,600,"1:1"]]; let win=0, fix=false;
  const setW=tabs($("asWin"),k=>{ win=+k; sync(); }), setC=tabs($("asCam"),k=>{ fix=k==="fix"; sync(); });
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:150px 1fr"><span>${a}</span><span>${b}</span></div>`;
  function sync(){ const [w,h,r]=WINS[win], ar=w/h, bw=Math.min(880,600*ar), bh=bw/ar; box.style.width=bw+"px"; box.style.height=bh+"px";
    const cam=fix?"Camera camera((float)WIDTH / HEIGHT);":"Camera camera;      // aspect = 1.0";
    setCode($("asCode"),`constexpr int WIDTH = ${w};\nconstexpr int HEIGHT = ${h};\n\n${cam}`); hlLines($("asCode"),[[4,4]]);
    const a=fix?ar:1, ratio=ar/a, round=Math.abs(ratio-1)<1e-3;
    $("asRead").innerHTML=row("window",`${w} / ${h} = <b>${fmt(ar,3)}</b>`)+row("camera aspect",`<b>${fmt(a,3)}</b>`)+row("view plane x",`<b>−${fmt(a,2)} … ${fmt(a,2)}</b>`)+row("sphere w ÷ h",`<b style="color:${round?GREEN:RED}">${fmt(ratio,2)}</b> ${round?"round":"stretched"}`);
    $("asTip").innerHTML=round?(win===2&&!fix?"A square window has aspect 1.0, so the default works here, by luck. Try another window.":"The view plane has the <b>same shape</b> as the window, so every pixel covers a square patch of it and the sphere stays round.")
      :`The view plane is 2 × 2, but the window is ${fmt(ar,2)}× wider than tall: rays along the x-axis get <b class="cR">stretched</b> across it. Pass <code>WIDTH / HEIGHT</code> to the camera.`;
    $("asCap").textContent=`${w} × ${h} · camera aspect ${fmt(a,3)}`; }
  return { enter(){ win=0; fix=false; setW("0"); setC("one"); sync(); },
    tick(){ if(!GL||!P.asp){ noGL(cv); return; } const [w,h]=WINS[win], a=fix?w/h:1;
      GL.render(cv,Math.min(1,1/(devicePixelRatio||1)),(W,H)=>{ GL.bindTarget(null,W,H); GL.use(P.asp,{uRes:[W,H],uAspect:a}); GL.draw(); }); } }; })();

/* ---------- first image: RayColor's sky gradient ---------- */
A.sky=(()=>{ const cv=$("skCv"), pre=$("skCode"), WD=800, HT=600, a=WD/HT, white=[1,1,1], blue=[.5,.7,1]; let norm=true, hov=null, last="", built="";
  const SRC=CODE("cRayColor"), SRC_NN=SRC.replace("glm::vec3 direction = glm::normalize(ray.direction);","glm::vec3 direction = ray.direction;   // no normalize!");
  function color(px,py){ const u=(px+.5)/WD, v=1-(py+.5)/HT, {h,v:V,ll}=camVP(a), dir=add3(add3(ll,mul3(h,u)),mul3(V,v)), d=norm?V3.norm(dir):dir, t=(d[1]+1)*.5, c=white.map((w,i)=>w+(blue[i]-w)*t);
    return {u,v,dir,d,t,c}; }
  const off=document.createElement("canvas");
  function build(){ const w=200, h=150; off.width=w; off.height=h; const x=off.getContext("2d"), im=x.createImageData(w,h);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const c=color((i+.5)/w*WD-.5,(j+.5)/h*HT-.5).c, k=(j*w+i)*4; for(let q=0;q<3;q++) im.data[k+q]=Math.floor(clamp(c[q],0,1)*255); im.data[k+3]=255; }
    x.putImageData(im,0,0); built=String(norm); }
  function setN(on){ norm=on; setCode(pre,on?SRC:SRC_NN); $("skNorm").classList.toggle("on",on); $("skNorm").textContent="normalize: "+(on?"on":"off"); hlLines(pre,[[4,4],[8,8],[15,15]]); last=""; }
  $("skNorm").onclick=()=>setN(!norm);
  cv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,cv); hov=[clamp(Math.floor(mx/cv.offsetWidth*WD),0,WD-1),clamp(Math.floor(my/cv.offsetHeight*HT),0,HT-1)]; });
  cv.addEventListener("pointerleave",()=>hov=null);
  return { enter(){ setN(true); hov=null; },
    tick(dt,now){ if(built!==String(norm)) build();
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.imageSmoothingEnabled=true; x.drawImage(off,0,0,W,H);
      const px=hov?hov[0]:Math.round(400+340*Math.sin(now*.0005)), py=hov?hov[1]:Math.round(300+260*Math.sin(now*.00083+.6)), r=color(px,py);
      const sx=(px+.5)/WD*W, sy=(py+.5)/HT*H; x.strokeStyle="rgba(18,18,20,.45)"; x.setLineDash([4,4]); x.beginPath(); x.moveTo(0,sy); x.lineTo(W,sy); x.stroke(); x.setLineDash([]); dot(x,sx,sy,7,"#121214"); dot(x,sx,sy,4,Y);
      const bytes=r.c.map(v=>Math.floor(clamp(v,0,1)*255)), row=(a,b)=>`<div class="mrow" style="grid-template-columns:290px 1fr"><span>${a}</span><span>${b}</span></div>`;
      const html=row("pixel → uv",`(${px}, ${py}) → (${r.u.toFixed(2)}, ${r.v.toFixed(2)})`)+row("ray.direction",v3s(r.dir))+row(norm?"normalize":"<span class='cR'>not normalized</span>",v3s(r.d))
        +row("t = (direction.y + 1) · 0.5",`<b>${r.t.toFixed(3)}</b>`)+row("mix(white, blue, t)",v3s(r.c))
        +row("ToPixel → SetPixel",`(${bytes.join(", ")}, 255) <span style="display:inline-block;width:22px;height:22px;border-radius:5px;vertical-align:-5px;margin-left:8px;border:1px solid #3a3a42;background:rgb(${bytes.join(",")})"></span>`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">${norm?"Edge rays point more sideways, so their y is smaller: the top corners are lighter than the top middle, and no pixel reaches pure blue.":"Without normalize, y runs straight from −1 to 1: every row is one flat color and the top row is pure blue."}</div>`;
      if(html!==last){ $("skRead").innerHTML=html; last=html; } } }; })();

/* =================== PART 3: objects =================== */
A.part3=rtBg("p3Bg");
/* ---------- the core principle: move the mouse, every pixel under it shoots a ray, hits light up ---------- */
A.collide=(()=>{ const cv=$("coCv"), GW=166, GH=120, N=GW*GH, BR=4.5, aspect=GW/GH;
  const L=V3.norm([-.5,1,.7]);
  const SPH={c:[-.85,-.15,-3.3],r:.85}, TRI=[[.25,-1,-3.1],[1.85,-1,-3.6],[1.05,.95,-3.3]], PLY=-1;
  const NAMES=["sphere","plane","triangle"], COLS=[[1,.76,.06],[.42,.72,1],[.37,.84,.54]], CSS=["cY","cB","cG"];
  const rgb=new Float32Array(N*3), st=new Uint8Array(N), born=new Float32Array(N);   // st: 0 not traced, 1 miss, 2+k hit object k
  const off=document.createElement("canvas"); off.width=GW; off.height=GH; const ox=off.getContext("2d"), im=ox.createImageData(GW,GH);
  let hov=null, info=null, last="", fillRow=-1, now0=0, rays=0, hits=[0,0,0];
  function rayTri(o,d){ const [a,b,c]=TRI, e1=V3.sub(b,a), e2=V3.sub(c,a), p=V3.cross(d,e2), det=V3.dot(e1,p); if(Math.abs(det)<1e-8) return null;
    const s=V3.sub(o,a), u=V3.dot(s,p)/det; if(u<0||u>1) return null; const q=V3.cross(s,e1), v=V3.dot(d,q)/det; if(v<0||u+v>1) return null;
    const t=V3.dot(e2,q)/det; return t>.001?t:null; }
  function rayPlane(o,d){ if(Math.abs(d[1])<1e-8) return null; const t=(PLY-o[1])/d[1]; return t>.001&&t<40?t:null; }
  // shoot the ray for pixel (i,j): test every object, keep the nearest
  function trace(i,j){ const o=[0,.6,0], d=V3.norm([(2*(i+.5)/GW-1)*aspect,1-2*(j+.5)/GH-.35,-1]);
    const ts=[raySphere(o,d,SPH.c,SPH.r,.001,1e9),rayPlane(o,d),rayTri(o,d)];
    let k=-1; ts.forEach((t,q)=>{ if(t!==null&&(k<0||t<ts[k])) k=q; });
    let col=null; if(k>=0){ const p=add3(o,mul3(d,ts[k])); let n;
      if(k===0) n=V3.norm(V3.sub(p,SPH.c)); else if(k===1) n=[0,1,0]; else { n=V3.norm(V3.cross(V3.sub(TRI[1],TRI[0]),V3.sub(TRI[2],TRI[0]))); if(V3.dot(n,d)>0) n=mul3(n,-1); }
      const lit=.3+.7*Math.max(0,V3.dot(n,L)); let base=COLS[k];
      if(k===1){ const chk=(Math.floor(p[0]*1.5)+Math.floor(p[2]*1.5))&1, f=lerp(chk?1:.55,.775,clamp((ts[k]-4)/10,0,1)); base=base.map(v=>v*f); }
      col=base.map(v=>v*lit); }
    return {ts,k,col}; }
  function shoot(i,j,now){ const id=j*GW+i; if(st[id]) return; const r=trace(i,j); rays++;
    if(r.k<0){ st[id]=1; } else { st[id]=2+r.k; hits[r.k]++; rgb.set(r.col,id*3); born[id]=now; } }
  function clear(){ st.fill(0); rays=0; hits=[0,0,0]; fillRow=-1; $("coAll").classList.remove("on"); }
  function startFill(){ fillRow=0; $("coAll").classList.add("on"); }
  $("coAll").onclick=startFill; $("coClr").onclick=clear;
  const cell=e=>{ const [mx,my]=localXY(e,cv); return [mx/cv.offsetWidth*GW,my/cv.offsetHeight*GH]; };
  cv.addEventListener("pointermove",e=>hov=cell(e)); cv.addEventListener("pointerdown",e=>hov=cell(e)); cv.addEventListener("pointerleave",()=>hov=null);
  function paint(now){ const D=im.data;
    for(let id=0;id<N;id++){ const s=st[id], k=id*4; let r,g,b;
      if(s===0){ r=g=b=17; }
      else if(s===1){ r=27; g=27; b=34; }
      else { const f=1-ease((now-born[id])/450); r=lerp(rgb[id*3],1,f*.85)*255; g=lerp(rgb[id*3+1],1,f*.85)*255; b=lerp(rgb[id*3+2],1,f*.85)*255; }
      D[k]=r; D[k+1]=g; D[k+2]=b; D[k+3]=255; }
    ox.putImageData(im,0,0); }
  function readout(){ const row=(a,b)=>`<div class="mrow" style="grid-template-columns:150px 1fr"><span>${a}</span><span>${b}</span></div>`;
    let h; if(info){ const {i,j,r}=info;
      h=row("pixel",`(${i}, ${j}) → shoot a ray`)+r.ts.map((t,q)=>row(`<span class="${CSS[q]}">${NAMES[q]}</span>`,t===null?`<span style="color:var(--mute)">miss</span>`:`hit at t = ${t.toFixed(2)}${q===r.k?` <b>← nearest</b>`:""}`)).join("")
        +row("pixel color",r.k<0?`<span style="color:var(--mute)">nothing hit: background</span>`:`<span class="${CSS[r.k]}">${NAMES[r.k]}</span> <span style="display:inline-block;width:20px;height:20px;border-radius:5px;vertical-align:-4px;margin-left:6px;border:1px solid #3a3a42;background:rgb(${r.col.map(v=>Math.round(v*255)).join(",")})"></span>`); }
    else h=`<div style="color:var(--mute)">Move the mouse over the image. Each pixel under it shoots one ray into the scene.</div>`;
    const tot=hits[0]+hits[1]+hits[2];
    h+=`<div style="font-size:14px;color:var(--mute);margin-top:6px">rays ${comma(rays)} / ${comma(N)} · hits ${comma(tot)} · misses ${comma(rays-tot)}</div>`;
    if(h!==last){ $("coRead").innerHTML=h; last=h; } }
  return { enter(){ clear(); hov=null; info=null; },
    step(){ if(fillRow<0&&rays<N){ startFill(); return true; } return false; },
    back(){ if(rays>0){ clear(); return true; } return false; },
    tick(dt,now){
      if(hov){ const [cx,cy]=hov; for(let j=Math.max(0,Math.floor(cy-BR));j<=Math.min(GH-1,Math.ceil(cy+BR));j++) for(let i=Math.max(0,Math.floor(cx-BR));i<=Math.min(GW-1,Math.ceil(cx+BR));i++)
          if((i+.5-cx)**2+(j+.5-cy)**2<=BR*BR) shoot(i,j,now);
        const i=clamp(Math.floor(cx),0,GW-1), j=clamp(Math.floor(cy),0,GH-1); info={i,j,r:trace(i,j)}; }
      if(fillRow>=0){ const rows=Math.max(1,Math.round(dt/1000*GH/2)); for(let q=0;q<rows&&fillRow<GH;q++,fillRow++) for(let i=0;i<GW;i++) shoot(i,fillRow,now);
        if(fillRow>=GH){ fillRow=-1; $("coAll").classList.remove("on"); } }
      paint(now);
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.imageSmoothingEnabled=false; x.drawImage(off,0,0,W,H);
      const sx=W/GW, sy=H/GH;
      if(fillRow>=0){ x.fillStyle="rgba(255,194,14,.8)"; x.fillRect(0,fillRow*sy,W,2); }
      if(hov){ const px=hov[0]*sx, py=hov[1]*sy; x.strokeStyle="rgba(255,255,255,.7)"; x.lineWidth=1.5; x.beginPath(); x.arc(px,py,BR*sx,0,7); x.stroke();
        const k=info.r.k; x.strokeStyle=Y; x.lineWidth=2; x.strokeRect(info.i*sx,info.j*sy,sx,sy);
        const lr=px>W-140, tx=lr?px-BR*sx-8:px+BR*sx+8, tw=k<0?40:80; x.fillStyle="rgba(13,13,15,.75)"; x.fillRect(lr?tx-tw-6:tx-6,py-13,tw+12,24); label(x,k<0?"miss":NAMES[k],lr?px-BR*sx-8:px+BR*sx+8,py+5,k<0?MUTE:INK,15,lr?"right":"left"); }
      readout(); } }; })();

const spanC=(t,cl)=>`<span class="${cl}" style="font-weight:600">${t}</span>`;
// colored text pieces drawn one after another
function labelsRow(x,parts,px,py,size=14){ x.font=`${size}px "JetBrains Mono",monospace`; x.textAlign="left"; parts.forEach(([t,c])=>{ x.fillStyle=c; x.fillText(t,px,py); px+=x.measureText(t).width; }); }
// the course's Intersection::RaySphere: the nearer root first, then the farther one; null = no hit
function raySphere(o,d,c,r,tMin,tMax){ const oc=V3.sub(o,c), a=V3.dot(d,d), b=2*V3.dot(d,oc), cc=V3.dot(oc,oc)-r*r, D=b*b-4*a*cc; if(D<0) return null;
  let t=(-b-Math.sqrt(D))/(2*a); if(t>tMin&&t<tMax) return t; t=(-b+Math.sqrt(D))/(2*a); if(t>tMin&&t<tMax) return t; return null; }
// Scene::GetSkyColor
function skyColor(d){ const n=V3.norm(d), t=(n[1]+1)*.5; return [1+(.5-1)*t,1+(.7-1)*t,1]; }
const camDir=(u,v,a)=>[-a+2*a*u,-1+2*v,-1];

/* ---------- Object.h + the shape family ---------- */
A.object=(()=>{ const svg=$("obSvg"), tip=$("obTip");
  const IDLE="Hover a line of <b>Object.h</b> or a class on the right. An <b>Object</b> is anything a ray can <b>hit</b>.";
  codeTips($("obCode"),tip,[
    [2,2,"<span class='k'>#include \"Ray.h\"</span>Brings in <b>Ray</b> and <b>HitRecord</b>: the two types <code>Hit</code> works with."],
    [7,10,"<span class='k'>constructor</span>Every object has a <b>position</b> and a <b>color</b>. A Sphere passes both up to here."],
    [11,11,"<span class='k'>virtual ~Object()</span>The scene deletes Spheres through an <code>Object</code> pointer. A <b>virtual</b> destructor makes sure the Sphere part is cleaned up too."],
    [13,13,"<span class='k'>pure virtual Hit</span><code>= 0</code>: Object has no Hit of its own, so you can't make a plain Object (it's <b>abstract</b>). Every shape must <b>override</b> it. It returns true when the ray hits between <b>tMin</b> and <b>tMax</b>, and fills in <b>hit</b>. <code>const</code>: testing a ray doesn't change the object."],
    [15,17,"<span class='k'>protected</span>Classes built on Object, like Sphere, can use <code>m_position</code> and <code>m_color</code>; other code can't. The color starts out white."]],IDLE);
  const CL=[
    {x:130,y:20,w:300,h:140,title:"Object",tag:"abstract",tagCol:MUTE,rows:["# m_position : vec3","# m_color : vec3","+ Hit(ray, tMin, tMax, hit) = 0"],
      tip:"<span class='k'>Object · the base class</span>The scene keeps one list of Objects and asks each one the same question: <b>did this ray hit you?</b> It never needs to know which shape it's asking."},
    {x:12,y:250,w:168,h:116,title:"Sphere",tag:"TODAY",tagCol:GREEN,rows:["- m_radius : float","+ Hit() override"],
      tip:"<span class='k'>Sphere · today</span>A center (its <code>m_position</code>) and a <b>radius</b>. Its Hit solves a <b>quadratic</b>: the next few slides."},
    {x:196,y:250,w:168,h:116,title:"Plane",tag:"LATER",tagCol:MUTE,dash:"7 6",rows:["- m_normal : vec3","+ Hit() override"],
      tip:"<span class='k'>Plane · later</span>A point (its <code>m_position</code>) and a <b>normal</b>: flat and endless, like a floor. Its Hit is one division: <code>t = (c − o) • n / (d • n)</code>."},
    {x:380,y:250,w:168,h:116,title:"Triangle",tag:"LATER",tagCol:MUTE,dash:"7 6",rows:["- m_v1, m_v2, m_v3","+ Hit() override"],
      tip:"<span class='k'>Triangle · later</span>Three vertices: every mesh is built from them. Its Hit finds where the ray crosses the triangle's plane, then checks that the point is <b>inside</b> the triangle."}];
  // "is an" lines: children up to Object, hollow arrowhead = inheritance
  const g0=svgEl("g",{},svg);
  [96,280,464].forEach(cx=>svgEl("line",{x1:cx,y1:250,x2:cx,y2:212,stroke:MUTE,"stroke-width":2},g0));
  svgEl("line",{x1:96,y1:212,x2:464,y2:212,stroke:MUTE,"stroke-width":2},g0);
  svgEl("line",{x1:280,y1:212,x2:280,y2:178,stroke:MUTE,"stroke-width":2},g0);
  svgEl("path",{d:"M280,160 L268,178 L292,178Z",fill:"#0d0d0f",stroke:MUTE,"stroke-width":2},g0);
  textSvg(g0,"is an Object",292,200,MUTE,12);
  const G=CL.map((c,i)=>{ const g=svgEl("g",{},svg);
    svgEl("rect",{x:c.x-6,y:c.y-6,width:c.w+12,height:(i?336:c.h)+12,fill:"transparent"},g);
    const r=svgEl("rect",{x:c.x,y:c.y,width:c.w,height:c.h,rx:12,fill:"#1c1c20",stroke:LINE,"stroke-width":2,"stroke-dasharray":c.dash||""},g);
    svgEl("line",{x1:c.x,y1:c.y+40,x2:c.x+c.w,y2:c.y+40,stroke:LINE,"stroke-width":1.5},g);
    textSvg(g,c.title,c.x+14,c.y+27,INK,19,"start",700); textSvg(g,c.tag,c.x+c.w-12,c.y+26,c.tagCol,12,"end",600);
    c.rows.forEach((t,j)=>textSvg(g,t,c.x+14,c.y+66+j*24,"#c9c6be",i?13:14));
    if(c.dash) g.setAttribute("opacity",".78");
    g.addEventListener("mouseenter",()=>{ r.setAttribute("stroke",Y); tip.innerHTML=c.tip; });
    g.addEventListener("mouseleave",()=>{ r.setAttribute("stroke",LINE); tip.innerHTML=IDLE; });
    return g; });
  const [gs,gp,gt]=G.slice(1);
  svgEl("circle",{cx:96,cy:482,r:62,fill:"rgba(106,184,255,.12)",stroke:BLUE,"stroke-width":2.5},gs);
  svgEl("line",{x1:96,y1:482,x2:158,y2:482,stroke:INK,"stroke-width":1.5,"stroke-dasharray":"4 4"},gs);
  svgEl("circle",{cx:96,cy:482,r:4,fill:INK},gs); textSvg(gs,"r",124,474,INK,14); textSvg(gs,"center",96,504,MUTE,12,"middle");
  svgEl("path",{d:"M200,526 L300,526 L356,466 L256,466Z",fill:"rgba(95,214,138,.12)",stroke:GREEN,"stroke-width":2.5},gp);
  svgEl("circle",{cx:278,cy:496,r:4,fill:INK},gp); arrowSvg(gp,278,496,278,410,GREEN,2.5); textSvg(gp,"normal",288,424,GREEN,13);
  svgEl("path",{d:"M392,552 L540,552 L466,432Z",fill:"rgba(255,138,31,.12)",stroke:AMBER,"stroke-width":2.5},gt);
  [[392,552,"v1",-4,22],[540,552,"v2",4,22],[466,432,"v3",0,-10]].forEach(([px,py,t,dx,dy])=>{ svgEl("circle",{cx:px,cy:py,r:4,fill:INK},gt); textSvg(gt,t,px+dx,py+dy,INK,13,"middle"); });
  return { enter(){ tip.innerHTML=IDLE; hlLines($("obCode"),[]); } }; })();

/* ---------- Sphere: (p − center) • (p − center) = r² ---------- */
A.sphere=(()=>{ const cv=$("sphCv"); let c=[0,0], p=[1.3,.75], r=1, drag=null, G=null, last="";
  const rS=slider("sphR",v=>v.toFixed(2),v=>r=v);
  codeTips($("sphCode"),$("sphTip"),[
    [4,4,"<span class='k'>: public Object</span>A Sphere <b>is an</b> Object, so it can go anywhere an Object can, like the scene's list."],
    [7,10,"<span class='k'>constructor</span>Position and color go up to <code>Object</code>; the radius stays here. For a sphere, <code>m_position</code> is the <b>center</b>."],
    [12,12,"<span class='k'>override</span>Sphere's own Hit. <code>override</code> asks the compiler to check that it really matches Object's Hit, so a typo is an error instead of a new function."],
    [14,15,"<span class='k'>m_radius</span>Private: only Sphere uses it. The center comes from Object's <code>m_position</code>."]],
    "Hover a line of <b>Sphere.h</b>. A sphere needs just two things: a <b>center</b> and a <b>radius</b>.");
  const toS=q=>[G.cx+q[0]*G.s,G.cy-q[1]*G.s], toW=(mx,my)=>[(mx-G.cx)/G.s,(G.cy-my)/G.s];
  function move(e){ const [mx,my]=localXY(e,cv), w=toW(mx,my), lx=G.W/2/G.s-.15, ly=G.H/2/G.s-.15; let q=[clamp(w[0],-lx,lx),clamp(w[1],-ly,ly)];
    if(drag==="c"){ c=q; return; }
    const d=[q[0]-c[0],q[1]-c[1]], L=Math.hypot(...d); if(L>1e-6&&Math.abs(L-r)<.07) q=[c[0]+d[0]/L*r,c[1]+d[1]/L*r];   // snap onto the sphere
    p=q; }
  cv.addEventListener("pointerdown",e=>{ if(!G) return; const [mx,my]=localXY(e,cv), sp=toS(p), sc=toS(c);
    drag=Math.hypot(mx-sp[0],my-sp[1])<24?"p":Math.hypot(mx-sc[0],my-sc[1])<24?"c":"p"; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); });
  cv.addEventListener("pointerup",()=>drag=null); cv.addEventListener("pointercancel",()=>drag=null);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:270px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ c=[0,0]; p=[1.3,.75]; rS.set(1); last=""; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      G={W,H,cx:W/2,cy:H/2,s:Math.min(W,H)/5.4};
      x.strokeStyle="#1b1b20"; x.lineWidth=1; for(let i=-6;i<=6;i++){ const gx=toS([i,0])[0], gy=toS([0,i])[1]; x.beginPath(); x.moveTo(gx,0); x.lineTo(gx,H); x.moveTo(0,gy); x.lineTo(W,gy); x.stroke(); }
      const sc=toS(c), sp=toS(p), d=[p[0]-c[0],p[1]-c[1]], d2=d[0]*d[0]+d[1]*d[1], on=Math.abs(Math.sqrt(d2)-r)<.01, inside=!on&&d2<r*r, col=on?GREEN:inside?AMBER:RED;
      x.fillStyle="rgba(106,184,255,.1)"; x.strokeStyle=BLUE; x.lineWidth=2.5; x.beginPath(); x.arc(sc[0],sc[1],r*G.s,0,7); x.fill(); x.stroke();
      const sr=toS([c[0]-r*Math.cos(.8),c[1]-r*Math.sin(.8)]); x.setLineDash([5,5]); x.strokeStyle=BLUE; x.lineWidth=1.5; x.beginPath(); x.moveTo(...sc); x.lineTo(...sr); x.stroke(); x.setLineDash([]);
      label(x,"r",(sc[0]+sr[0])/2-16,(sc[1]+sr[1])/2+4,BLUE,16);
      if(d2>1e-4) arrow2d(x,sc[0],sc[1],sp[0],sp[1],PURPLE,3,12);
      dot(x,sc[0],sc[1],7,INK); label(x,"center",sc[0]+12,sc[1]+22,INK,14);
      dot(x,sp[0],sp[1],9,col); label(x,"p",sp[0]+14,sp[1]-10,col,18);
      if(d2>.09){ const vx=sp[0]-sc[0], vy=sp[1]-sc[1], L=Math.hypot(vx,vy); let nx=vy/L, ny=-vx/L; if(ny>0){ nx=-nx; ny=-ny; } label(x,"p − center",(sc[0]+sp[0])/2+nx*14,(sc[1]+sp[1])/2+ny*14+4,PURPLE,13,nx<0?"right":"left"); }
      const html=`<span class="k">is p on the sphere?</span>`+row("p − center",`(${fmt(d[0],2)}, ${fmt(d[1],2)}, 0)`)+row("(p − center) • (p − center)",`<b>${(on?r*r:d2).toFixed(2)}</b>`)+row("r²",`<b>${(r*r).toFixed(2)}</b>`)
        +`<div style="margin-top:6px;color:${col}">${on?"equal: p is on the sphere":inside?"less than r²: p is inside":"more than r²: p is outside"}</div>`;
      if(html!==last){ $("sphRead").innerHTML=html; last=html; } } }; })();

/* ---------- ray vs sphere, side view: the ray runs along +x, so screen x lines up with t ----------
   sphere center (cx, h), radius r; ray origin (ox, 0), direction (1, 0, 0). Optional graph of f(t) = a t² + b t + c underneath. */
function quadSolve(ox,cx,h,r){ const ocx=ox-cx, ocy=-h, a=1, b=2*ocx, c=ocx*ocx+ocy*ocy-r*r, D=b*b-4*a*c, s=D>=0?Math.sqrt(D):NaN;
  return {oc:[ocx,ocy,0],a,b,c,D,t1:(-b-s)/(2*a),t2:(-b+s)/(2*a)}; }
function quadScene(cv,o){
  const {ox=0,cx=5,h=.6,r=1.5,graph=true,sweep=null,trail=false,curve=false,roots=false,coef=false,win=null,pick=null,ocv=false}=o;
  fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
  const q=quadSolve(ox,cx,h,r), f=t=>q.a*t*t+q.b*t+q.c, tan=Math.abs(q.D)<1e-6;
  const W0=-1.5, W1=10.5, L=30, RR=W-22, s=(RR-L)/(W1-W0), X=wx=>L+(wx-W0)*s;
  const sceneH=graph?H*.56:H, yR=sceneH*(graph?.72:.7), Yw=wy=>yR-wy*s;
  // sphere
  x.fillStyle="rgba(106,184,255,.1)"; x.strokeStyle=BLUE; x.lineWidth=2.5; x.beginPath(); x.arc(X(cx),Yw(h),r*s,0,7); x.fill(); x.stroke();
  dot(x,X(cx),Yw(h),5,BLUE); label(x,"center",X(cx)+10,Yw(h)-8,BLUE,13);
  // the tMin … tMax window
  if(win){ const a=X(ox+clamp(win[0],W0-ox,W1-ox)), b=X(ox+clamp(win[1],W0-ox,W1-ox)); x.fillStyle="rgba(255,194,14,.13)"; x.fillRect(a,yR-11,b-a,22);
    label(x,"tMin",a,yR-16,Y,12,"center"); label(x,"tMax",b,yR-16,Y,12,"center"); }
  // the ray: dashed behind the origin, solid ahead; ticks at whole t
  x.setLineDash([5,6]); x.strokeStyle="rgba(155,152,143,.5)"; x.lineWidth=2; x.beginPath(); x.moveTo(X(W0),yR); x.lineTo(X(ox),yR); x.stroke(); x.setLineDash([]);
  arrow2d(x,X(ox),yR,RR,yR,Y,2.5,12);
  for(let t=Math.ceil(W0-ox);t<=Math.floor(W1-ox);t++){ const px=X(ox+t); x.strokeStyle="rgba(243,241,234,.35)"; x.lineWidth=1; x.beginPath(); x.moveTo(px,yR-4); x.lineTo(px,yR+4); x.stroke(); if(t%2===0) label(x,String(t),px,yR+20,MUTE,11,"center"); }
  label(x,"t",RR-2,yR+20,Y,13,"right");
  if(ocv){ const c0=[X(cx),Yw(h)], o0=[X(ox),yR]; x.setLineDash([7,5]); arrow2d(x,c0[0],c0[1],o0[0]+8,o0[1]-4,RED,2.5,12); x.setLineDash([]);
    const m=[o0[0]+(c0[0]-o0[0])*.3,o0[1]+(c0[1]-o0[1])*.3]; label(x,"oc = o − center",m[0],m[1]-14,RED,14,"center"); }
  arrow2d(x,X(ox),yR,X(ox+1),yR,PURPLE,4,12); dot(x,X(ox),yR,6,INK); label(x,"origin",X(ox),yR+38,INK,13,"center");
  const R=[]; if(q.D>=0){ R.push(q.t1); if(!tan) R.push(q.t2); }
  if(roots) R.forEach((t,i)=>{ const px=X(ox+t); let c=Y, big=true, lab=tan?`t = ${t.toFixed(2)}`:`t${i+1} = ${t.toFixed(2)}`;
    if(pick){ const ok=pick.ok[i]; big=pick.ret===i; c=big?Y:ok?MUTE:RED; if(!ok) lab+=" ✕"; }
    if(px<0||px>W) return; dot(x,px,yR,big?7:5,c); if(tan) label(x,lab,px,yR-18,c,13,"center"); else label(x,lab,i?px+10:px-10,yR-14,c,13,i?"left":"right"); });
  if(sweep!==null){ const px=X(ox+sweep), v=f(sweep), on=Math.abs(v)<.15, c=on?GREEN:v<0?AMBER:INK;
    dot(x,px,yR,8,c); if(!ocv) label(x,on?"on the sphere":v<0?"inside":"outside",px,yR-52,c,13,"center"); }
  if(graph){ const gy0=sceneH+6, gy1=H-10, yz=gy0+(gy1-gy0)*.58, fy=14;
    x.fillStyle="#111115"; x.fillRect(0,gy0,W,H-gy0); x.strokeStyle=LINE; x.lineWidth=1; x.beginPath(); x.moveTo(0,gy0); x.lineTo(W,gy0); x.stroke();
    x.strokeStyle=MUTE; x.lineWidth=1.5; x.beginPath(); x.moveTo(L,yz); x.lineTo(RR,yz); x.stroke(); label(x,"0",L-8,yz+4,MUTE,12,"right");
    const tEnd=curve?W1-ox:(trail&&sweep!==null?sweep:null);
    if(tEnd!==null){
      x.save(); x.beginPath(); x.rect(0,gy0,W,H-gy0); x.clip(); x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath();
      for(let t=W0-ox,first=true;t<=tEnd;t+=.04){ const px=X(ox+t), py=yz-f(t)*fy; if(first) x.moveTo(px,py); else x.lineTo(px,py); first=false; } x.stroke(); x.restore();
      x.fillStyle="rgba(17,17,21,.9)"; x.beginPath(); x.roundRect(L-10,gy0+6,coef?300:curve?220:400,coef?50:28,8); x.fill();
      if(curve) labelsRow(x,[["f(t) = ",INK],["a",BLUE],[" t² + ",INK],["b",GREEN],[" t + ",INK],["c",AMBER]],L,gy0+25,15);
      else label(x,"(oc + d*t) • (oc + d*t) − r²  as t grows",L,gy0+25,INK,15);
      if(coef) labelsRow(x,[["a = ",MUTE],[fmt(q.a,2),BLUE],["   b = ",MUTE],[fmt(q.b,2),GREEN],["   c = ",MUTE],[fmt(q.c,2),AMBER]],L,gy0+47,14);
      label(x,"below 0: inside the sphere",RR,yz+22,MUTE,12,"right"); }
    if(roots) R.forEach(t=>{ const px=X(ox+t); x.setLineDash([4,5]); x.strokeStyle="rgba(255,194,14,.5)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(px,yz); x.lineTo(px,yR+8); x.stroke(); x.setLineDash([]); dot(x,px,yz,6,Y); });
    if(sweep!==null&&tEnd!==null){ const py=yz-f(sweep)*fy; if(py>gy0&&py<H) dot(x,X(ox+sweep),py,5,INK); } }
  return {q,yR,s}; }

/* two-step equation lists: one module per slide, each owns two .eqs boxes */
function eqSteps(listId,capId,caps,onShow){ const eqs=[...$(listId).children]; let k=0;
  const show=()=>{ eqs.forEach((e,i)=>{ e.classList.toggle("on",i===k); e.classList.toggle("done",i<k); }); $(capId).textContent=caps[k]; onShow&&onShow(k); };
  return { get k(){ return k; }, enter(d){ k=d<0?eqs.length-1:0; show(); },
    step(){ if(k>=eqs.length-1) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; } }; }
const mrow=(w,a,b)=>`<div class="mrow" style="grid-template-columns:${w}px 1fr"><span>${a}</span><span>${b}</span></div>`;

/* ---------- steps 1–2: the sphere, the ray, and a ray you drag up and down ---------- */
A.rsray=(()=>{ const cv=$("rrCv"), R=1.5, CX=5; let y=.6, t=-1, drag=false, G=null, last="";
  const E=eqSteps("rrEqs","rrCap",["p(t) slides along the ray: is it on the sphere?","plug p(t) in: which t values pass the sphere test?"],()=>last="");
  const yS=slider("rrY",v=>v.toFixed(2),v=>{ y=Math.abs(Math.abs(v)-R)<.04?Math.sign(v)*R:v; });
  function move(e){ if(!G) return; const [,my]=localXY(e,cv); yS.set(clamp((G.cy-my)/G.s,-2.4,2.4)); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  return { enter(d){ t=-1; yS.set(.6); E.enter(d); }, step:()=>E.step(), back:()=>E.back(),
    tick(dt){ t+=dt/1000*1.6; if(t>10.6) t=-.6; const k=E.k;
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const s=(W-40)/11, X=wx=>20+(wx+.5)*s, cy=H*.45, Yw=wy=>cy-wy*s; G={cy,s};
      x.strokeStyle="#1b1b20"; x.lineWidth=1; for(let i=0;i<=11;i++){ x.beginPath(); x.moveTo(X(i),0); x.lineTo(X(i),H); x.stroke(); }
      for(let j=-5;j<=5;j++){ x.beginPath(); x.moveTo(0,Yw(j)); x.lineTo(W,Yw(j)); x.stroke(); }
      // sphere: center, radius, r²
      const sc=[X(CX),Yw(0)]; x.fillStyle="rgba(106,184,255,.1)"; x.strokeStyle=BLUE; x.lineWidth=2.5; x.beginPath(); x.arc(sc[0],sc[1],R*s,0,7); x.fill(); x.stroke();
      const re=[X(CX+R*Math.cos(-.75)),Yw(R*Math.sin(-.75))]; x.setLineDash([5,5]); x.lineWidth=1.5; x.beginPath(); x.moveTo(...sc); x.lineTo(...re); x.stroke(); x.setLineDash([]);
      label(x,"r = 1.5",(sc[0]+re[0])/2-8,(sc[1]+re[1])/2+16,BLUE,15,"right"); dot(x,...sc,6,BLUE); label(x,"center",sc[0]-10,sc[1]+22,BLUE,13,"right");
      // the ray from the left edge
      const yR=Yw(y), o=[X(0),yR], q=quadSolve(0,CX,-y,R), tan=Math.abs(q.D)<1e-6;
      x.strokeStyle=Y; arrow2d(x,o[0],yR,W-14,yR,Y,2.5,13);
      for(let i=1;i<=10;i++){ x.strokeStyle="rgba(243,241,234,.35)"; x.lineWidth=1; x.beginPath(); x.moveTo(X(i),yR-4); x.lineTo(X(i),yR+4); x.stroke(); if(i%2===0) label(x,"t="+i,X(i),yR+19,MUTE,11,"center"); }
      arrow2d(x,o[0],yR,X(1),yR,PURPLE,4,12); label(x,"d",X(.5),yR-10,PURPLE,15,"center");
      dot(x,...o,8,INK); label(x,"o",o[0]-12,yR+5,INK,16,"right");
      label(x,"▲",o[0],yR-16,MUTE,11,"center"); label(x,"▼",o[0],yR+28,MUTE,11,"center");
      // hits
      const R2=[]; if(q.D>=0){ R2.push(q.t1); if(!tan) R2.push(q.t2); }
      R2.forEach((tt,i)=>{ dot(x,X(tt),yR,7,GREEN); label(x,tan?`t = ${tt.toFixed(2)}`:`t${i+1} = ${tt.toFixed(2)}`,X(tt)+(tan?0:i?10:-10),yR-14,GREEN,13,tan?"center":i?"left":"right"); });
      // p(t) sliding along the ray
      const pt=[X(t),yR], v=(t-CX)**2+y*y, on=Math.abs(v-R*R)<.15, col=on?GREEN:v<R*R?AMBER:INK;
      if(k>=1){ x.setLineDash([4,5]); x.strokeStyle=PURPLE; x.lineWidth=1.8; x.beginPath(); x.moveTo(...sc); x.lineTo(...pt); x.stroke(); x.setLineDash([]); }
      if(t>-.05){ dot(x,...pt,8,col); label(x,"p(t)",pt[0],yR+(y>-.3&&y<1.8?-46:40),col,14,"center"); }
      // legend
      x.fillStyle="rgba(17,17,21,.9)"; x.beginPath(); x.roundRect(12,H-70,420,58,8); x.fill();
      labelsRow(x,[["sphere  ",MUTE],["(p − center) • (p − center) = r²",BLUE]],24,H-46,15);
      labelsRow(x,[["ray     ",MUTE],["p(t) = o + d*t",Y]],24,H-22,15);
      const n=R2.length, hits=n===2?`<span class="cG">2</span>: in and out`:n===1?`<span class="cG">1</span>: just touches the edge`:`<span class="cR">none</span>: the ray misses`;
      let html;
      if(k===0) html=`<span class="k">the ray at height ${y.toFixed(2)}</span>`+mrow(150,"o (origin)",`(0, ${fmt(y,2)}, 0)`)+mrow(150,"d (direction)","(1, 0, 0)")+mrow(150,"hits",hits)
        +mrow(150,"r²",`<b>${(R*R).toFixed(2)}</b>`);
      else html=`<span class="k">p = p(t) at t = ${Math.max(t,0).toFixed(1)}</span>`
        +mrow(310,"(p − center) • (p − center)",`<b style="color:${col}">${(on?R*R:v).toFixed(1)}</b>`)
        +mrow(310,"r²",`<b>${(R*R).toFixed(2)}</b> <span style="color:${col}">${on?"equal: on the sphere":v<R*R?"less: inside":"more: outside"}</span>`)
        +mrow(310,"true when t =",n?R2.map(tt=>`<b class="cG">${tt.toFixed(2)}</b>`).join(" and "):`<span class="cR">never: no hit</span>`);
      if(html!==last){ $("rrRead").innerHTML=html; last=html; } } }; })();

/* ---------- steps 3–4: oc, then multiply out into a parabola ---------- */
A.rsexpand=(()=>{ const cv=$("rxCv"); let t=-1.5, last="";
  const E=eqSteps("rxEqs","rxCap",["oc is the first thing the code computes: one vector from the center to the origin","the left side is a parabola in t: where it crosses 0, the ray is on the sphere"],()=>last="");
  return { enter(d){ t=-1.5; E.enter(d); }, step:()=>E.step(), back:()=>E.back(),
    tick(dt){ t+=dt/1000*1.6; if(t>10.5) t=-1.5; const k=E.k, {q}=quadScene(cv,{h:.6,sweep:t,trail:k===0,curve:k>=1,ocv:true});
      let html=`<span class="k">this ray</span>`+mrow(230,"o − center",`(0, 0, 0) − (5, 0.6, 0)`)+mrow(230,"oc",`<b style="color:${RED}">${v3s(q.oc)}</b>`);
      if(k>=1) html+=mrow(230,"d • d",`<b style="color:${BLUE}">${fmt(q.a,2)}</b> <span class="muted" style="font-size:14px">d is length 1</span>`)+mrow(230,"2 (d • oc)",`<b style="color:${GREEN}">${fmt(q.b,2)}</b>`)+mrow(230,"oc • oc − r²",`<b style="color:${AMBER}">${fmt(q.c,2)}</b>`);
      if(html!==last){ $("rxRead").innerHTML=html; last=html; } } }; })();

/* ---------- steps 5–6: a, b, c and the two roots; drag the sphere ---------- */
A.rssolve=(()=>{ const cv=$("rqCv"), R=1.5; let h=.6, drag=false, geo=null, last="";
  const E=eqSteps("rqEqs","rqCap",["a, b and c are three plain numbers for each ray","the two roots are the two hits: in and out"],()=>last="");
  const hS=slider("rqH",v=>v.toFixed(2),v=>{ h=Math.abs(v-R)<.03?R:v; });
  function move(e){ if(!geo) return; const [,my]=localXY(e,cv); hS.set(clamp((geo.yR-my)/geo.s,0,2.2)); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  return { enter(d){ hS.set(.6); E.enter(d); }, step:()=>E.step(), back:()=>E.back(),
    tick(){ const k=E.k; geo=quadScene(cv,{h,r:R,curve:true,coef:true,roots:k>=1}); const q=geo.q, n=Math.abs(q.D)<1e-6?1:q.D>0?2:0;
      let html=`<span class="k">this ray</span>`+mrow(200,`<span class="cB">a</span> = d • d`,`<b style="color:${BLUE}">${fmt(q.a,2)}</b>`)+mrow(200,`<span class="cG">b</span> = 2 (d • oc)`,`<b style="color:${GREEN}">${fmt(q.b,2)}</b>`)+mrow(200,`<span class="cA">c</span> = oc • oc − r²`,`<b style="color:${AMBER}">${fmt(q.c,2)}</b>`);
      if(k>=1) html+=n?mrow(200,"t = (−b ± √…) / 2a",`<b>${q.t1.toFixed(2)}</b>${n===2?` and <b>${q.t2.toFixed(2)}</b>`:" (just one)"}`)
        :mrow(200,"t = (−b ± √…) / 2a",`<span class="cR">√ of a negative: no hit</span>`);
      if(k>=1) html+=`<div class="muted" style="font-size:14px;margin-top:4px">The part under the √, <code>b² − 4ac</code>, decides how many: next slide.</div>`;
      if(html!==last){ $("rqRead").innerHTML=html; last=html; } } }; })();

/* ---------- the discriminant: two hits, one, or none ---------- */
A.discrim=(()=>{ const cv=$("dsCv"), cards=[...$("dsCards").children], R=1.5; let h=.6, drag=false, geo=null, last="";
  const hS=slider("dsH",v=>v.toFixed(2),v=>{ h=Math.abs(v-R)<.03?R:v; });
  const SNAP={2:.6,1:R,0:1.9}; cards.forEach(c=>c.onclick=()=>hS.set(SNAP[c.dataset.k]));
  function move(e){ if(!geo) return; const [,my]=localXY(e,cv); hS.set(clamp((geo.yR-my)/geo.s,0,2.2)); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:190px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ hS.set(.6); last=""; },
    tick(){ geo=quadScene(cv,{h,r:R,curve:true,roots:true,coef:true}); const q=geo.q, n=Math.abs(q.D)<1e-6?1:q.D>0?2:0;
      cards.forEach(c=>c.classList.toggle("on",+c.dataset.k===n));
      $("dsCap").textContent=n===2?`two hits: t = ${q.t1.toFixed(2)} and ${q.t2.toFixed(2)}`:n===1?`one hit: t = ${q.t1.toFixed(2)}, the ray just touches`:"no hit: the parabola never reaches 0 · drag the sphere";
      const html=row("a, b, c",`${spanC(fmt(q.a,2),"cB")}, ${spanC(fmt(q.b,2),"cG")}, ${spanC(fmt(q.c,2),"cA")}`)
        +row("b² − 4ac",`<b>${fmt(q.D,2)}</b> ${n===2?"&gt; 0":n===1?"= 0":"&lt; 0"}`)+row("t = (−b ± √…) / 2a",n?`<b>${q.t1.toFixed(2)}</b>${n===2?` and <b>${q.t2.toFixed(2)}</b>`:""}`:`<span class="cR">no real roots</span>`);
      if(html!==last){ $("dsRead").innerHTML=html; last=html; } } }; })();

/* ---------- Intersection.cpp: which lines run, which t comes back ---------- */
A.rscode=(()=>{ const cv=$("rsCv"), pre=$("rsCode"), R=1.5, CX=5, tMin=0; let ox=0, h=.6, tMax=10, last="";
  const oS=slider("rsO",v=>v.toFixed(1),v=>ox=v), mS=slider("rsM",v=>v.toFixed(1),v=>tMax=v);
  const PRE={front:[0,.6,10],inside:[5,.6,10],behind:[8.5,.6,10],short:[0,.6,3],miss:[0,1.9,10]};
  $("rsPre").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const p=PRE[b.dataset.k]; h=p[1]; oS.set(p[0]); mS.set(p[2]); });
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:200px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ h=.6; oS.set(0); mS.set(10); last=""; },
    tick(){ const q=quadSolve(ox,CX,h,R), ok=t=>t>tMin&&t<tMax, lines=[[5,5],[8,10],[13,13],[16,16]]; let ret=-1;
      if(q.D>=0){ lines.push([18,19]); if(ok(q.t1)){ lines.push([20,20]); ret=0; } else { lines.push([23,24]); if(ok(q.t2)){ lines.push([25,25]); ret=1; } else lines.push([29,29]); } }
      else lines.push([29,29]);
      quadScene(cv,{ox,cx:CX,h,r:R,graph:false,roots:true,win:[tMin,tMax],pick:{ret,ok:[ok(q.t1),ok(q.t2)]}});
      const why=t=>t<=tMin?`<span class="cR">not &gt; tMin: behind the origin</span>`:t>=tMax?`<span class="cR">not &lt; tMax: too far</span>`:`<span class="cG">between tMin and tMax</span>`;
      let html=row("oc = origin − center",v3s(q.oc))+row("a, b, c",`${spanC(fmt(q.a,2),"cB")}, ${spanC(fmt(q.b,2),"cG")}, ${spanC(fmt(q.c,2),"cA")}`)
        +row("discriminant",`<b>${fmt(q.D,2)}</b> ${q.D>=0?"≥ 0: try the roots":"<span class='cR'>&lt; 0: no real roots</span>"}`);
      if(q.D>=0){ html+=row("t = (−b − √disc) / 2a",`<b>${q.t1.toFixed(2)}</b> ${why(q.t1)}`); if(!ok(q.t1)) html+=row("t = (−b + √disc) / 2a",`<b>${q.t2.toFixed(2)}</b> ${why(q.t2)}`); }
      html+=`<div style="margin-top:6px;font-size:17px">${ret>=0?`<span class="cG" style="font-weight:600">return true</span> · t = <b>${(ret?q.t2:q.t1).toFixed(2)}</b>${ret===1?` <span class="muted" style="font-size:14px">started inside: the exit</span>`:""}`:`<span class="cR" style="font-weight:600">return false</span> · no hit`}</div>`;
      const key=html+JSON.stringify(lines);
      if(key!==last){ $("rsRead").innerHTML=html; hlLines(pre,lines); last=key; } } }; })();

/* ---------- HitRecord + Sphere::Hit ---------- */
A.hitrec=(()=>{ const cv=$("hrCv"), pre=$("hrHit"), tip=$("hrTip"); let r=2, div=true, aim=null, last="";
  const IDLE="Hover a line. <b>Sphere::Hit</b> fills in the <b>HitRecord</b>, but only when the ray really hits.";
  const TIPS=[
    [4,4,"<span class='k'>Sphere::Hit</span>Object's Hit, made real. <b>hit</b> is a reference: Hit writes its answer straight into the caller's HitRecord."],
    [6,8,"<span class='k'>ask RaySphere</span>Use this sphere's center (<code>m_position</code>) and radius. No hit between tMin and tMax? <b>return false</b> before touching <code>hit</code>, so the record keeps what it had."],
    [11,11,"<span class='k'>hit.t</span>How far along the ray. The scene compares these to keep the <b>nearest</b> hit."],
    [12,12,"<span class='k'>hit.point</span>Put t back into the ray: <code>origin + direction * t</code>."],
    [13,13,"<span class='k'>hit.normal</span>From the center out through the point. That vector is exactly <b>radius</b> long, so dividing by the radius makes it <b>length 1</b>, cheaper than normalize. Turn it off and watch the arrow."],
    [14,14,"<span class='k'>hit.color</span>The sphere's color, for now. Later this becomes a material that reacts to light."],
    [16,16,"<span class='k'>return true</span>The ray hit this sphere and <code>hit</code> is filled in."]];
  codeTips($("hrRec"),tip,[
    [3,3,"<span class='k'>point</span>Where the ray hit, in world space."],
    [4,4,"<span class='k'>normal</span>A <b>unit vector</b> pointing straight out of the surface at that point. Lighting needs it next."],
    [5,5,"<span class='k'>t</span>How far along the ray the hit is. Smaller t = closer to the eye."],
    [7,7,"<span class='k'>color</span>What color the pixel should be."]],IDLE);
  const SRC=CODE("cSphereHit"), SRC_ND=SRC.replace("hit.normal = (hit.point - m_position) / m_radius;","hit.normal = hit.point - m_position;   // no ÷ radius!");
  function setDiv(on){ div=on; setCode(pre,on?SRC:SRC_ND); codeTips(pre,tip,TIPS,IDLE); $("hrDiv").classList.toggle("on",on); $("hrDiv").textContent="÷ radius: "+(on?"on":"off"); last=""; }
  $("hrDiv").onclick=()=>setDiv(!div);
  const rS=slider("hrR",v=>v.toFixed(2),v=>r=v);
  cv.addEventListener("pointermove",e=>{ aim=localXY(e,cv); }); cv.addEventListener("pointerleave",()=>aim=null);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:290px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ setDiv(true); rS.set(2); aim=null; tip.innerHTML=IDLE; },
    tick(dt,now){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const s=(H-30)/8, E=[W/2,H-16], S=(wx,wz)=>[E[0]+wx*s,E[1]+wz*s], AS=4/3, C3=[0,0,-5];
      x.strokeStyle="#1b1b20"; x.lineWidth=1; for(let i=-10;i<=10;i++){ x.beginPath(); x.moveTo(...S(i,1)); x.lineTo(...S(i,-9)); x.stroke(); } for(let j=0;j<=8;j++){ x.beginPath(); x.moveTo(...S(-10,-j)); x.lineTo(...S(10,-j)); x.stroke(); }
      x.strokeStyle="rgba(106,184,255,.6)"; x.lineWidth=2; x.beginPath(); x.moveTo(...S(-AS,-1)); x.lineTo(...S(AS,-1)); x.stroke(); label(x,"view plane",S(AS,-1)[0]+8,S(AS,-1)[1]+4,BLUE,12);
      let px; if(aim){ const wx=(aim[0]-E[0])/s, wz=Math.min(-.3,(aim[1]-E[1])/s); px=clamp(wx/-wz,-AS,AS); } else px=Math.sin(now*.0007)*.48;
      const d=[px,0,-1], t=raySphere([0,0,0],d,C3,r,0,1000);
      const sc=S(0,-5); x.fillStyle="rgba(255,90,78,.12)"; x.strokeStyle=RED; x.lineWidth=2.5; x.beginPath(); x.arc(...sc,r*s,0,7); x.fill(); x.stroke();
      dot(x,...sc,5,RED); label(x,"m_position (0, 0, −5)",sc[0]-10,sc[1]+4,RED,12,"right");
      const far=t??14, pe=S(d[0]*far,-far); x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...E); x.lineTo(...pe); x.stroke();
      if(t!==null){ const pf=S(d[0]*14,-14); x.setLineDash([5,6]); x.strokeStyle="rgba(255,194,14,.22)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...pe); x.lineTo(...pf); x.stroke(); x.setLineDash([]); }
      arrow2d(x,E[0],E[1],...S(d[0],-1),PURPLE,3,11); dot(x,...E,6,INK); label(x,"eye",E[0]+12,E[1]+2,INK,12);
      let html;
      if(t!==null){ const p=[d[0]*t,0,-t], n0=V3.sub(p,C3), n=div?n0.map(v=>v/r):n0, len=Math.hypot(...n), sp=S(p[0],p[2]), ne=S(p[0]+n[0],p[2]+n[2]), nc=div?GREEN:RED;
        arrow2d(x,sp[0],sp[1],ne[0],ne[1],nc,3,11); label(x,"hit.normal",ne[0]+8,ne[1]-6,nc,13);
        dot(x,...sp,7,Y); label(x,"hit.point",sp[0]-12,sp[1]+18,Y,13,"right");
        const mid=S(p[0]*.5,p[2]*.5); label(x,`t = ${t.toFixed(2)}`,mid[0]+10,mid[1],Y,13);
        html=row("hit.t",`<b>${t.toFixed(2)}</b>`)+row("hit.point = ray.At(t)",v3s(p))
          +row(div?"hit.normal = (p − center) / r":"<span class='cR'>hit.normal = p − center</span>",`${v3s(n)} <span class="${Math.abs(len-1)<1e-3?"cG":"cR"}">length ${len.toFixed(2)}</span>`)
          +row("hit.color = m_color",`(1, 0, 0) <span style="display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:-3px;margin-left:6px;background:rgb(255,0,0)"></span>`);
      } else html=`<span class="k">miss</span>RaySphere returned false, so Hit returns <b>false</b> and the HitRecord is left alone.`;
      if(!div&&t!==null) html+=`<div style="font-size:14px;margin-top:4px" class="cR">Without ÷ radius the normal is ${r.toFixed(2)} long. Set the radius to 1 and the bug hides.</div>`;
      if(html!==last){ $("hrRead").innerHTML=html; last=html; } } }; })();

/* ---------- Scene.h: the scene owns its objects through unique_ptr ---------- */
A.sceneh=(()=>{ const cv=$("snCv"), add=$("snAdd"), tip=$("snTip"); let k=0;
  const STEP=["<span class='k'>1 · a new scene</span><code>m_objects</code> starts as an empty vector. Nothing to hit yet, so every ray gets the sky.",
    "<span class='k'>2 · make_unique</span><code>std::make_unique&lt;Sphere&gt;(…)</code> builds a Sphere on the heap and hands back a <b>unique_ptr</b>: its one and only owner. It turns into a <code>unique_ptr&lt;Object&gt;</code> because a Sphere is an Object.",
    "<span class='k'>3 · std::move</span>A unique_ptr can't be copied, only <b>moved</b>. <code>std::move</code> hands ownership to the vector, and the parameter is left empty (<code>nullptr</code>).",
    "<span class='k'>4 · more objects</span>Every <code>AddObject</code> adds one more slot. The slots hold <b>Object</b> pointers, so later a Plane or a Triangle goes in the same list.",
    "<span class='k'>5 · cleanup</span>When the scene goes away, each unique_ptr <b>deletes</b> its object through an Object pointer: that's why <code>~Object()</code> is <b>virtual</b>. No <code>delete</code> in our code."];
  const CAP=["new Scene: size 0","make_unique: a Sphere on the heap","std::move: the vector owns it","three objects, three owners","~Scene(): every object deleted"];
  const LN=[[],[[2,2]],[[5,7]],[[2,2],[7,7]],[]];
  codeTips($("snCode"),tip,[
    [4,6,"<span class='k'>includes</span><code>&lt;vector&gt;</code> for the list, <code>&lt;memory&gt;</code> for <code>std::unique_ptr</code>."],
    [8,10,"<span class='k'>forward declarations</span>Scene.h only uses these by reference, so it just says they exist. Scene.cpp includes their real headers. Fewer includes, faster builds."],
    [17,17,"<span class='k'>Render</span>The pixel loop moves out of main and in here: for every pixel, make a ray, trace it, set the pixel. <code>numSamples = 1</code> is a default: a plain <code>Render(framebuffer, camera)</code> still works. Samples come after Main.cpp."],
    [18,18,"<span class='k'>AddObject</span>Takes ownership of any Object: a Sphere today, a Plane or a Triangle later."],
    [21,21,"<span class='k'>Trace</span>Private: only Render calls it. It follows one ray, finds the <b>nearest</b> hit and returns the color that ray sees."],
    [24,24,"<span class='k'>GetSkyColor</span>Last part's <code>RayColor</code>, now a member: rays that hit nothing get the sky."],
    [27,27,"<span class='k'>m_objects</span>Owns every object in the scene. <b>Object</b> pointers, so one list holds any shape and <code>object-&gt;Hit</code> calls the right one."],
    [28,29,"<span class='k'>sky colors</span>The gradient's two ends are members now, so a scene can have its own sky."]],()=>STEP[k]);
  function show(){ hlLines(add,LN[k]); tip.innerHTML=STEP[k]; $("snCap").textContent=CAP[k]; }
  function box(x,bx,by,w,h,stroke,dash){ x.beginPath(); x.roundRect(bx,by,w,h,10); x.fillStyle="#1c1c20"; x.fill(); x.setLineDash(dash||[]); x.strokeStyle=stroke; x.lineWidth=2; x.stroke(); x.setLineDash([]); }
  return { enter(d){ k=d<0?4:0; show(); }, step(){ if(k>=4) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const mw=200, vw=210, vx=W-vw-16, hx=(16+mw+vx)/2, COL=[RED,GREEN,BLUE];
      const nS=k>=3?3:k>=1?1:0, nV=k>=3?3:k>=2?1:0, sy=i=>62+i*72, vy=i=>48+i*62;
      // main()
      label(x,"main()",28,30,MUTE,13); label(x,"heap",hx,30,MUTE,13,"center"); label(x,"scene.m_objects",vx+12,30,MUTE,13);
      x.strokeStyle=LINE; x.lineWidth=1; x.beginPath(); x.moveTo(16+mw+12,14); x.lineTo(16+mw+12,H-14); x.moveTo(vx-12,14); x.lineTo(vx-12,H-14); x.stroke();
      if(k>=1){ label(x,"unique_ptr<Object> object",28,96,MUTE,12); box(x,28,104,mw-30,44,k===1?Y:LINE);
        if(k===1){ label(x,"owns →",42,131,Y,14); arrow2d(x,28+mw-30,126,hx-30,sy(0),Y,2.5,11); } else label(x,"nullptr",42,131,MUTE,14); }
      // the spheres
      for(let i=0;i<nS;i++){ const gone=k===4; x.globalAlpha=gone?.3:1; x.fillStyle=COL[i]+"33"; x.strokeStyle=COL[i]; x.lineWidth=2.5; x.beginPath(); x.arc(hx,sy(i),26,0,7); x.fill(); x.stroke(); label(x,"Sphere",hx,sy(i)+5,INK,12,"center"); x.globalAlpha=1;
        if(gone) label(x,"✕ deleted",hx+36,sy(i)+5,RED,13); }
      // the vector
      if(!nV) label(x,"empty · size 0",vx+vw/2,110,MUTE,14,"center");
      for(let i=0;i<nV;i++){ box(x,vx,vy(i),vw,44,k===2||(k===3&&i>0)?Y:LINE); label(x,`[${i}]`,vx+12,vy(i)+27,MUTE,13);
        if(k===4) label(x,"destroyed",vx+50,vy(i)+27,RED,13); else { label(x,"unique_ptr",vx+50,vy(i)+27,INK,13); arrow2d(x,vx,vy(i)+22,hx+30,sy(i),COL[i],2.5,11); } }
      if(nV&&k<4) label(x,`size ${nV}`,vx+vw,30,MUTE,12,"right"); } }; })();

/* ---------- Scene::Render: keep the nearest hit ---------- */
A.render=(()=>{ const tv=$("rnTop"), iv=$("rnImg"), pre=$("rnCode"), AS=4/3, IW=160, IH=120; let k=0, bug=false, col=80, built="", last="";
  const OBJ=[{name:"red",c:[.5,0,-5],r:1.1,col:[.9,.2,.15]},{name:"green",c:[-.4,0,-3],r:.8,col:[.2,.8,.3]},{name:"blue",c:[.9,0,-7.5],r:1.8,col:[.25,.45,1]},{name:"amber",c:[-2,0,-4.5],r:.7,col:[1,.6,.1]}];
  const SRC=CODE("cRender"), SRC_BUG=SRC.replace("if (object->Hit(ray, 0.01f, closest, record))","if (object->Hit(ray, 0.01f, INFINITY, record))   // bug!");
  // the loop over m_objects, stopped after n objects
  function run(d,n=OBJ.length){ let closest=Infinity, rec=-1; const st=[];
    for(let i=0;i<n;i++){ const tm=bug?Infinity:closest, t=raySphere([0,0,0],d,OBJ[i].c,OBJ[i].r,.01,tm), any=raySphere([0,0,0],d,OBJ[i].c,OBJ[i].r,.01,1e9);
      st.push({tm,t,any,before:closest}); if(t!==null){ closest=t; rec=i; } }
    return {closest,rec,st}; }
  const off=document.createElement("canvas");
  function build(){ off.width=IW; off.height=IH; const x=off.getContext("2d"), im=x.createImageData(IW,IH);
    for(let j=0;j<IH;j++) for(let i=0;i<IW;i++){ const d=camDir((i+.5)/IW,1-(j+.5)/IH,AS), r=run(d), c=r.rec>=0?OBJ[r.rec].col:skyColor(d), q=(j*IW+i)*4; for(let z=0;z<3;z++) im.data[q+z]=Math.floor(clamp(c[z],0,1)*255); im.data[q+3]=255; }
    x.putImageData(im,0,0); built=String(bug); }
  function setBug(on){ bug=on; setCode(pre,on?SRC_BUG:SRC); $("rnBug").classList.toggle("on",on); last=""; }
  $("rnBug").onclick=()=>setBug(!bug);
  iv.addEventListener("pointermove",e=>{ const [mx]=localXY(e,iv); col=clamp(Math.floor(mx/iv.offsetWidth*IW),0,IW-1); last=""; });
  const row=(a,b,on=true)=>`<div class="mrow" style="grid-template-columns:300px 1fr;${on?"":"opacity:.3"}"><span>${a}</span><span>${on?b:"—"}</span></div>`;
  const nm=i=>`<span style="color:${rgbOf(OBJ[i].col)};font-weight:600">${OBJ[i].name}</span>`;
  return { enter(d){ k=d<0?5:0; setBug(false); col=80; },
    step(){ if(k>=5) return false; k++; last=""; return true; }, back(){ if(k<=0) return false; k--; last=""; return true; },
    tick(){ if(built!==String(bug)) build();
      const u=(col+.5)/IW, v=1-(IH/2+.5)/IH, d=camDir(u,v,AS), r=run(d,Math.min(k,4)), cur=k>=1&&k<=4?k-1:-1, full=run(d);
      // seen from above: x across, −z up
      fitCanvas(tv); let x=ctxOf(tv), W=tv.offsetWidth, H=tv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const s=(H-24)/10, E=[W/2,H-14], S=(wx,wz)=>[E[0]+wx*s,E[1]+wz*s], along=t=>S(d[0]*t,-t);
      x.strokeStyle="rgba(106,184,255,.5)"; x.lineWidth=2; x.beginPath(); x.moveTo(...S(-AS,-1)); x.lineTo(...S(AS,-1)); x.stroke();
      OBJ.forEach((o,i)=>{ const c=S(o.c[0],o.c[2]); x.fillStyle=rgbOf(o.col)+""; x.globalAlpha=.16; x.beginPath(); x.arc(...c,o.r*s,0,7); x.fill(); x.globalAlpha=1;
        x.strokeStyle=i===cur?Y:rgbOf(o.col); x.lineWidth=i===cur?3.5:2; x.stroke(); label(x,`[${i}]`,c[0],c[1]+5,i===cur?Y:INK,13,"center"); });
      x.strokeStyle="rgba(255,194,14,.3)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...E); x.lineTo(...along(14)); x.stroke();
      // the window this Hit call gets: 0 … tMax
      if(cur>=0){ const tm=r.st[cur].tm, end=along(Math.min(tm,14)); x.strokeStyle="rgba(255,194,14,.28)"; x.lineWidth=12; x.lineCap="butt"; x.beginPath(); x.moveTo(...E); x.lineTo(...end); x.stroke(); x.lineCap="round";
        if(tm<14) label(x,`tMax = ${tm.toFixed(2)}`,end[0]+10,end[1]-4,Y,12); }
      r.st.forEach((q,i)=>{ if(q.t!==null){ const p=along(q.t); dot(x,...p,i===r.rec?7:5,i===r.rec?Y:MUTE); }
        else if(q.any!==null){ const p=along(q.any); label(x,"✕",p[0],p[1]+5,RED,16,"center"); } });
      dot(x,...E,6,INK); label(x,"eye",E[0]+12,E[1]+2,INK,12);
      // the image
      fitCanvas(iv); x=ctxOf(iv); W=iv.offsetWidth; H=iv.offsetHeight; x.imageSmoothingEnabled=false; x.drawImage(off,0,0,W,H);
      const cx=(col+.5)/IW*W, cy=(IH/2+.5)/IH*H; x.strokeStyle="rgba(18,18,20,.5)"; x.setLineDash([4,4]); x.lineWidth=1; x.beginPath(); x.moveTo(cx,0); x.lineTo(cx,H); x.stroke(); x.setLineDash([]);
      dot(x,cx,cy,6,"#121214"); dot(x,cx,cy,3.5,Y);
      // readout + code
      let html=row("record, hit = false, closest = ∞","nothing hit yet");
      OBJ.forEach((o,i)=>{ const q=r.st[i], on=i<r.st.length; let b="";
        if(on) b=q.t!==null?`<span class="cG">true</span> · t = ${q.t.toFixed(2)} → closest = <b>${q.t.toFixed(2)}</b>`:q.any!==null?`<span class="cR">false</span> · its hit at t = ${q.any.toFixed(2)} is past tMax`:`<span class="cR">false</span> · the ray misses it`;
        html+=row(`[${i}] ${nm(i)} · Hit(ray, 0.01f, ${on?(q.tm===Infinity?"∞":fmt(q.tm,2)):"…"})`,b,on); });
      html+=row("Trace returns",k>=5?(r.rec>=0?`record.color · ${nm(r.rec)}`:"GetSkyColor(ray)"):"",k>=5);
      const lines=k===0?[[27,29]]:k<=4?[[30,32]].concat(r.st[k-1].t!==null?[[34,35]]:[]):[[16,16],[19,19],[40,40]];
      const fr=full.rec, nearest=(()=>{ let b=-1,bt=1e9; OBJ.forEach((o,i)=>{ const t=raySphere([0,0,0],d,o.c,o.r,.01,Infinity); if(t!==null&&t<bt){ bt=t; b=i; } }); return b; })();
      const note=`pixel (${col}, ${IH/2}) → ${fr>=0?nm(fr):"sky"}`+(bug&&fr!==nearest?` <span class="cR">but ${nearest>=0?nm(nearest):"the sky"} is nearer!</span>`:"");
      if(html+note!==last){ $("rnRead").innerHTML=html; $("rnNote").innerHTML=note; hlLines(pre,lines); last=html+note; } } }; })();

/* ---------- Main.cpp: set it up, then render every frame ---------- */
A.main=(()=>{ const iv=$("mnImg"), pre=$("mnCode"), tip=$("mnTip"), IW=400, IH=300; let k=0, extra=[], hov=null, built=null, last="";
  const BASE={name:"red sphere",c:[0,0,-5],r:1,col:[1,0,0]};
  const ADD={green:{name:"green sphere",c:[2,0,-6],r:1,col:[0,1,0],src:"glm::vec3{ 2, 0, -6 }, 1.0f, glm::vec3{ 0, 1, 0 }"},
    blue:{name:"blue sphere",c:[-1,0,-3],r:.5,col:[0,0,1],src:"glm::vec3{ -1, 0, -3 }, 0.5f, glm::vec3{ 0, 0, 1 }"},
    ground:{name:"ground sphere",c:[0,-101,-5],r:100,col:[.5,.5,.5],src:"glm::vec3{ 0, -101, -5 }, 100.0f, glm::vec3{ 0.5f }"}};
  const TIPS=["<span class='k'>Main.cpp</span>Main only <b>sets things up</b>. All the ray tracing now happens inside <code>scene.Render</code>.",
    "<span class='k'>includes</span><code>Scene.h</code> for the scene, and <code>Sphere.h</code> because <code>make_unique&lt;Sphere&gt;</code> needs the whole Sphere class. Renderer.h, Framebuffer.h and Camera.h are still included from before.",
    "<span class='k'>the window</span>800 × 600 pixels, so <b>ASPECT_RATIO</b> = 1.333. The renderer opens the window; if that fails, log <code>SDL_GetError()</code> and quit.",
    "<span class='k'>three pieces</span>The <b>framebuffer</b> holds the pixels, the <b>camera</b> turns each pixel into a ray, the <b>scene</b> holds what the rays can hit.",
    "<span class='k'>AddObject</span>A red sphere at <b>(0, 0, −5)</b>, 5 units in front of the eye (the camera looks down −z), radius <b>1</b>. Try the buttons: each one is another <code>AddObject</code>.",
    "<span class='k'>every frame</span><b>Clear</b> the pixels, <b>Render</b> the scene (one ray per pixel: 480,000 rays), <b>Update</b> the texture, <b>Present</b> it in the window."];
  const SRC=CODE("cMain"), CUT=SRC.indexOf("\n\n    bool quit");
  const objs=()=>[BASE,...extra.map(e=>ADD[e])];
  function lines(){ const n=extra.length*2; return [[],[[1,2]],[[6,12]],[[14,16]],[[18,19+n]],[[26+n,29+n]]][k]; }
  function show(){ const add=extra.map(e=>`\n    scene.AddObject(std::make_unique<Sphere>(\n        ${ADD[e].src}));`).join("");
    setCode(pre,SRC.slice(0,CUT)+add+SRC.slice(CUT)); hlLines(pre,lines()); tip.innerHTML=TIPS[k];
    $("mnBtns").querySelectorAll("button[data-k]").forEach(b=>{ if(b.dataset.k!=="reset") b.disabled=extra.includes(b.dataset.k); }); last=""; }
  $("mnBtns").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const e=b.dataset.k; if(e==="reset") extra=[]; else if(!extra.includes(e)) extra.push(e); k=4; show(); });
  function nearest(d){ let closest=1000, rec=-1; objs().forEach((o,i)=>{ const t=raySphere([0,0,0],d,o.c,o.r,0,closest); if(t!==null){ closest=t; rec=i; } }); return {rec,t:closest}; }
  const off=document.createElement("canvas");
  function build(){ off.width=IW; off.height=IH; const x=off.getContext("2d"), im=x.createImageData(IW,IH), os=objs();
    for(let j=0;j<IH;j++) for(let i=0;i<IW;i++){ const d=camDir((i+.5)/IW,1-(j+.5)/IH,4/3), h=nearest(d), c=h.rec>=0?os[h.rec].col:skyColor(d), q=(j*IW+i)*4; for(let z=0;z<3;z++) im.data[q+z]=Math.floor(clamp(c[z],0,1)*255); im.data[q+3]=255; }
    x.putImageData(im,0,0); built=extra.join(); }
  iv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,iv); hov=[clamp(Math.floor(mx/iv.offsetWidth*800),0,799),clamp(Math.floor(my/iv.offsetHeight*600),0,599)]; });
  iv.addEventListener("pointerleave",()=>hov=null);
  return { enter(d){ k=d<0?5:0; extra=[]; hov=null; show(); }, step(){ if(k>=5) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ if(built!==extra.join()) build();
      fitCanvas(iv); const x=ctxOf(iv), W=iv.offsetWidth, H=iv.offsetHeight; x.imageSmoothingEnabled=true; x.drawImage(off,0,0,W,H);
      let cap="800 × 600 · hover a pixel";
      if(hov){ const d=camDir((hov[0]+.5)/800,1-(hov[1]+.5)/600,4/3), h=nearest(d); cap=`pixel (${hov[0]}, ${hov[1]}) → ${h.rec>=0?`${objs()[h.rec].name} · t = ${h.t.toFixed(2)}`:"no hit: sky"}`;
        const sx=(hov[0]+.5)/800*W, sy=(hov[1]+.5)/600*H; dot(x,sx,sy,6,"#121214"); dot(x,sx,sy,3.5,Y); }
      if(cap!==last){ $("mnCap").textContent=cap; last=cap; } } }; })();

/* ---------- samples per pixel: a red sphere edge, one ray vs. many ---------- */
const SPP=[1,2,4,8,16,32,64], AL={W:160,H:120,AS:4/3,C:[0,0,-2.5],R:1,col:[.9,.15,.12]};
// seeded per pixel, so more samples only add rays and the first ones stay put
function alOffsets(seed,x,y,n){ const r=srand(seed*7919+y*AL.W+x+1), o=[]; for(let i=0;i<n;i++) o.push([r(),r()]); return o; }
function alShade(x,y,o){ const d=camDir((x+o[0])/AL.W,1-(y+o[1])/AL.H,AL.AS), t=raySphere([0,0,0],d,AL.C,AL.R,.01,Infinity); return {hit:t!==null,c:t!==null?AL.col:skyColor(d)}; }
function alPixel(seed,x,y,n,center){ const os=center?[[.5,.5]]:alOffsets(seed,x,y,n), c=[0,0,0]; let hits=0;
  const pts=os.map(o=>{ const s=alShade(x,y,o); for(let z=0;z<3;z++) c[z]+=s.c[z]; if(s.hit) hits++; return {o,hit:s.hit}; });
  return {c:c.map(v=>v/os.length),hits,pts}; }
function alImage(off,seed,n,center){ off.width=AL.W; off.height=AL.H; const x=off.getContext("2d"), im=x.createImageData(AL.W,AL.H);
  for(let j=0;j<AL.H;j++) for(let i=0;i<AL.W;i++){ const c=alPixel(seed,i,j,n,center).c, q=(j*AL.W+i)*4; for(let z=0;z<3;z++) im.data[q+z]=Math.floor(clamp(c[z],0,1)*255); im.data[q+3]=255; }
  x.putImageData(im,0,0); }
A.aliasing=(()=>{ const cv=$("sppCv"), cA=$("sppA"), cB=$("sppB"), GW=16, GH=12; let n=1, seed=1, dots=true, hov=null, built="", last="";
  // the window: 16 × 12 pixels on the sphere's upper-right edge
  const RPX=Math.tan(Math.asin(AL.R/Math.hypot(...AL.C)))*AL.H/2, ex=Math.round(AL.W/2+RPX*.7071), ey=Math.round(AL.H/2-RPX*.7071), X0=ex-GW/2, Y0=ey-GH/2;
  // the pixel to show first: on the edge, near the middle of the window
  const EDGE=(()=>{ let b=null, bd=1e9; for(let j=0;j<GH;j++) for(let i=0;i<GW;i++){ const d=Math.abs(Math.hypot(X0+i+.5-AL.W/2,Y0+j+.5-AL.H/2)-RPX)+Math.hypot(i-GW/2,j-GH/2)*.08; if(d<bd){ bd=d; b=[i,j]; } } return b; })();
  const offA=document.createElement("canvas"), offB=document.createElement("canvas"); alImage(offA,0,1,true);
  const sN=slider("sppN",v=>String(SPP[v]),v=>{ n=SPP[v]; last=""; });
  $("sppNew").onclick=()=>{ seed++; last=""; }; $("sppDots").onclick=()=>{ dots=!dots; $("sppDots").textContent=dots?"hide rays":"show rays"; };
  let G=null;
  cv.addEventListener("pointermove",e=>{ if(!G) return; const [mx,my]=localXY(e,cv), i=Math.floor((mx-G.ox)/G.c), j=Math.floor((my-G.oy)/G.c); hov=i>=0&&i<GW&&j>=0&&j<GH?[i,j]:null; });
  cv.addEventListener("pointerleave",()=>hov=null);
  function strip(c,off){ fitCanvas(c); const x=ctxOf(c), W=c.offsetWidth, H=c.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H); x.imageSmoothingEnabled=false;
    const r=contain(AL.W,AL.H,W,H); x.drawImage(off,r.x,r.y,r.w,r.h); const k=r.w/AL.W; x.strokeStyle=Y; x.lineWidth=1.5; x.strokeRect(r.x+X0*k,r.y+Y0*k,GW*k,GH*k); }
  return { enter(){ seed=1; dots=true; $("sppDots").textContent="hide rays"; sN.set(0); hov=null; },
    tick(){ const key=n+"/"+seed; if(built!==key){ alImage(offB,seed,n,false); built=key; }
      strip(cA,offA); strip(cB,offB); $("sppBCap").textContent=`${n} sample${n>1?"s":""} per pixel`;
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const c=Math.floor(Math.min((W-24)/GW,(H-96)/GH)), ox=(W-c*GW)/2, oy=40; G={c,ox,oy};
      const hp=hov||EDGE, rr=[6,5,4,3.2,2.6,2.1,1.7][SPP.indexOf(n)];
      for(let j=0;j<GH;j++) for(let i=0;i<GW;i++){ const P=alPixel(seed,X0+i,Y0+j,n,false); x.fillStyle=rgbOf(P.c); x.fillRect(ox+i*c,oy+j*c,c,c);
        // every pixel's rays up to 8 samples; past that, only the chosen pixel's
        if(dots&&(n<=8||(i===hp[0]&&j===hp[1]))) P.pts.forEach(p=>{ x.beginPath(); x.arc(ox+(i+p.o[0])*c,oy+(j+p.o[1])*c,rr,0,7); x.fillStyle=p.hit?Y:BLUE; x.fill(); x.lineWidth=1; x.strokeStyle="#121214"; x.stroke(); }); }
      x.strokeStyle="rgba(13,13,15,.45)"; x.lineWidth=1; for(let i=0;i<=GW;i++){ x.beginPath(); x.moveTo(ox+i*c,oy); x.lineTo(ox+i*c,oy+GH*c); x.stroke(); } for(let j=0;j<=GH;j++){ x.beginPath(); x.moveTo(ox,oy+j*c); x.lineTo(ox+GW*c,oy+j*c); x.stroke(); }
      // the real edge of the sphere
      x.save(); x.beginPath(); x.rect(ox,oy,GW*c,GH*c); x.clip(); x.setLineDash([6,6]); x.strokeStyle="rgba(243,241,234,.8)"; x.lineWidth=2; x.beginPath(); x.arc(ox+(AL.W/2-X0)*c,oy+(AL.H/2-Y0)*c,RPX*c,0,7); x.stroke(); x.restore();
      x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(ox+hp[0]*c,oy+hp[1]*c,c,c);
      label(x,"yellow: ray hit the sphere · blue: missed, sky · dashed: the sphere's real edge",W/2,24,MUTE,13,"center");
      $("sppCap").textContent=`16 × 12 pixels of the 160 × 120 image · hover a pixel`+(n>8&&dots?" to see its rays":"");
      const P=alPixel(seed,X0+hp[0],Y0+hp[1],n,false), sw=`<span style="display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:-3px;margin-left:8px;background:${rgbOf(P.c)}"></span>`;
      const html=mrow(170,"pixel",`(${X0+hp[0]}, ${Y0+hp[1]})`)+mrow(170,"rays",`<b>${n}</b>, at random spots in the pixel`)+mrow(170,"hit the sphere",`<b>${P.hits} of ${n}</b> · the rest see sky`)
        +mrow(170,"average color",`<b>(${P.c.map(v=>v.toFixed(2)).join(", ")})</b>${sw}`);
      if(html!==last){ $("sppRead").innerHTML=html; last=html; } } }; })();

/* ---------- Scene::Render with samples ---------- */
A.samples=(()=>{ const cv=$("smCv"), tip=$("smTip"), IW=200, IH=150; let n=1, built=0;
  const OBJ=[{c:[0,0,-5],r:1,col:[1,0,0]},{c:[2,0,-6],r:1,col:[0,1,0]},{c:[-1,0,-3],r:.5,col:[0,0,1]},{c:[0,-101,-5],r:100,col:[.5,.5,.5]}];
  const IDLE="Hover a line. The only change: a loop of <b>numSamples</b> rays inside every pixel, then the average.";
  codeTips($("smCode"),tip,[
    [1,1,"<span class='k'>numSamples</span>How many rays per pixel. Scene.h gives it a default of 1."],
    [3,4,"<span class='k'>at least one</span>With 0 samples, line 30 would divide by zero. <code>glm::max</code> keeps it at 1 or more."],
    [10,11,"<span class='k'>start at black</span>Each sample's color is <b>added</b> to this, so it has to start at zero."],
    [12,27,"<span class='k'>the sample loop</span>Everything that used to run once per pixel now runs <b>numSamples</b> times: a new uv, a new ray, a new Trace."],
    [14,15,"<span class='k'>random offset</span>Two random numbers from 0 to 1 (Random.h): somewhere inside the pixel, not always its center. It used to be <code>x + 0.5f</code>."],
    [17,20,"<span class='k'>uv</span>The same conversion as before, with the offset in place of 0.5."],
    [25,26,"<span class='k'>color +=</span>Add up the color every ray brings back."],
    [29,30,"<span class='k'>average</span>Divide by the number of samples. <code>(float)</code>: numSamples is a <code>size_t</code>, and a vec3 divides by a float."],
    [32,32,"<span class='k'>SetPixel</span>Still once per pixel: the average of all its rays."]],IDLE);
  const off=document.createElement("canvas");
  function build(){ off.width=IW; off.height=IH; const x=off.getContext("2d"), im=x.createImageData(IW,IH);
    for(let j=0;j<IH;j++) for(let i=0;i<IW;i++){ const r=srand(j*IW+i+11), c=[0,0,0];
      for(let s=0;s<n;s++){ const d=camDir((i+r())/IW,1-(j+r())/IH,4/3); let best=Infinity, hit=-1; OBJ.forEach((o,k)=>{ const t=raySphere([0,0,0],d,o.c,o.r,.01,best); if(t!==null){ best=t; hit=k; } });
        const col=hit>=0?OBJ[hit].col:skyColor(d); for(let z=0;z<3;z++) c[z]+=col[z]; }
      const q=(j*IW+i)*4; for(let z=0;z<3;z++) im.data[q+z]=Math.floor(clamp(c[z]/n,0,1)*255); im.data[q+3]=255; }
    x.putImageData(im,0,0); built=n; }
  const set=tabs($("smBtns"),k=>{ n=+k; show(); });
  function show(){ $("smCap").textContent=`${n} sample${n>1?"s":""} per pixel · ${IW} × ${IH}, enlarged`;
    $("smRead").innerHTML=mrow(170,"rays per frame",`800 × 600 × ${n} = <b>${comma(800*600*n)}</b>`)+mrow(170,"cost",n>1?`<b>${n}×</b> the rays of one sample`:"one ray per pixel"); }
  return { enter(){ n=1; set("1"); show(); tip.innerHTML=IDLE; },
    tick(){ if(built!==n) build(); fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H); x.imageSmoothingEnabled=false; const r=contain(IW,IH,W,H); x.drawImage(off,r.x,r.y,r.w,r.h); } }; })();

/* =================== planes =================== */
const dot2=(a,b)=>a[0]*b[0]+a[1]*b[1], nrm2=a=>{ const l=Math.hypot(a[0],a[1])||1; return [a[0]/l,a[1]/l]; };
const v2s=v=>`(${fmt(Math.abs(v[0])<5e-3?0:v[0],2)}, ${fmt(Math.abs(v[1])<5e-3?0:v[1],2)}, 0)`;
// a 2D slice through the scene: grid, S (world → screen) and Wd (screen → world)
function pvSetup(cv,span,ox=0,oy=0){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
  const s=Math.min(W,H)/span, cx=W/2-ox*s, cy=H/2+oy*s, G={x,W,H,s,cx,cy,S:p=>[cx+p[0]*s,cy-p[1]*s],Wd:(mx,my)=>[(mx-cx)/s,(cy-my)/s]};
  x.strokeStyle="#1b1b20"; x.lineWidth=1;
  for(let i=Math.floor(-cx/s);i<=Math.ceil((W-cx)/s);i++){ const gx=cx+i*s; x.beginPath(); x.moveTo(gx,0); x.lineTo(gx,H); x.stroke(); }
  for(let j=Math.floor((cy-H)/s);j<=Math.ceil(cy/s);j++){ const gy=cy-j*s; x.beginPath(); x.moveTo(0,gy); x.lineTo(W,gy); x.stroke(); }
  return G; }
// the plane seen edge-on: a line through c, hatched on the back, with its normal
function pvPlane(G,c,n,{nLen=1,labels=true}={}){ const x=G.x, tg=[-n[1],n[0]], L=(G.W+G.H)/G.s;
  x.strokeStyle="rgba(106,184,255,.22)"; x.lineWidth=1.5;
  for(let k=-80;k<=80;k++){ const p=[c[0]+tg[0]*k*.3,c[1]+tg[1]*k*.3], a=G.S(p), b=G.S([p[0]-n[0]*.2-tg[0]*.14,p[1]-n[1]*.2-tg[1]*.14]); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
  const a=G.S([c[0]-tg[0]*L,c[1]-tg[1]*L]), b=G.S([c[0]+tg[0]*L,c[1]+tg[1]*L]); x.strokeStyle=BLUE; x.lineWidth=3; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
  const cs=G.S(c), ne=G.S([c[0]+n[0]*nLen,c[1]+n[1]*nLen]); arrow2d(x,cs[0],cs[1],ne[0],ne[1],GREEN,3.5,13);
  dot(x,cs[0],cs[1],7,INK);
  if(labels){ label(x,"n",ne[0]+n[0]*16,ne[1]-n[1]*16+6,GREEN,17,"center"); label(x,"c",cs[0]-n[0]*24,cs[1]+n[1]*24+6,INK,16,"center"); } }

/* ---------- Plane.h: a point and a normal ---------- */
A.plane=(()=>{ const cv=$("plCv"), st=orbit(cv,{yaw:.6,pitch:.35},{minP:-.4,maxP:1.3}), RAW=[[0,1,0],[.4,.4,0],[1,0,0]];
  const NOTE=["points straight up: a <b>floor</b>","tilted 45°: a <b>ramp</b>","points along +x: a <b>wall</b>"]; let k=0, last="";
  codeTips($("plCode"),$("plTip"),[
    [4,4,"<span class='k'>: public Object</span>Like Sphere, a Plane <b>is an</b> Object, so the scene keeps it in the same list."],
    [7,8,"<span class='k'>constructor</span>Position and color go up to <code>Object</code>. For a plane, <code>m_position</code> is <b>any point on the plane</b>: the <b>c</b> in the math."],
    [9,9,"<span class='k'>glm::normalize</span>The math needs a <b>unit</b> normal (length 1). Normalizing here lets callers pass any length, like <code>{ 0.4, 0.4, 0 }</code>."],
    [12,12,"<span class='k'>override</span>Plane's own Hit, with the same signature as Object's."],
    [15,15,"<span class='k'>m_normal</span>Which way the plane faces. <code>{ 0, 1, 0 }</code> points up: a floor."]],
    "Hover a line of <b>Plane.h</b>. A plane needs just two things: a <b>point</b> on it and a <b>normal</b>.");
  const setK=tabs($("plBtns"),v=>{ k=+v; last=""; });
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:210px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ st.yaw=.6; st.pitch=.35; st.moved=false; k=0; setK("0"); last=""; },
    tick(dt){ if(!st.moved) st.yaw+=dt/1000*.2;
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const P=view3(W,H,st.yaw,st.pitch,Math.min(W,H)/6.4), raw=RAW[k], n=V3.norm(raw), c=[0,0,0], E=2.4;
      [[1,0,0],[0,1,0],[0,0,1]].forEach((a,i)=>{ line3(x,P,mul3(a,-2.6),mul3(a,2.6),"#2a2a31",1.5,[4,5]); label3(x,P,mul3(a,2.75),"xyz"[i],MUTE,14,-4,4); });
      const h=Math.abs(n[1])<.9?[0,1,0]:[1,0,0], u=V3.norm(V3.cross(h,n)), v=V3.cross(n,u), at=(a,b)=>add3(c,add3(mul3(u,a),mul3(v,b)));
      poly3(x,P,[at(-E,-E),at(E,-E),at(E,E),at(-E,E)],"rgba(106,184,255,.10)");
      for(let i=-6;i<=6;i++){ const a=`rgba(106,184,255,${(.5*(1-Math.abs(i)/7)).toFixed(2)})`, g=i*E/6; line3(x,P,at(g,-E),at(g,E),a,1.2); line3(x,P,at(-E,g),at(E,g),a,1.2); }
      const len=Math.hypot(...raw);
      if(Math.abs(len-1)>.01){ arrow3(x,P,c,mul3(raw,1.6),AMBER,3,12,[5,5]); }
      arrow3(x,P,c,mul3(n,1.6),GREEN,4,14); label3(x,P,mul3(n,1.75),"normal",GREEN,15,8,0);
      dot3(x,P,c,7,INK); label3(x,P,c,"m_position (c)",INK,14,-12,22,"right");
      const html=row("normal passed in",`${v3s(raw)} · length ${len.toFixed(2)}`+(Math.abs(len-1)>.01?` <span class="cA">(dashed)</span>`:""))
        +row("glm::normalize →",`<b>${v3s(n)}</b> · length 1`)+`<div style="margin-top:6px;font-size:15px;color:#c9c6be">${NOTE[k]}</div>`;
      if(html!==last){ $("plRead").innerHTML=html; last=html; } } }; })();

/* ---------- the plane equation: drag p, see (p − c) • n ---------- */
A.planeeq=(()=>{ const cv=$("peCv"); let c=[0,-.6], p=[1.5,1.2], ang=0, drag=null, G=null, last="";
  const aS=slider("peA",v=>v+"°",v=>ang=v);
  const nOf=()=>{ const r=ang*Math.PI/180; return [-Math.sin(r),Math.cos(r)]; };
  function move(e){ const [mx,my]=localXY(e,cv), w=G.Wd(mx,my), lx=G.W/2/G.s-.2, ly=G.H/2/G.s-.2, q=[clamp(w[0],-lx,lx),clamp(w[1],-ly,ly)];
    if(drag==="c"){ c=q; return; }
    const n=nOf(), dd=dot2([q[0]-c[0],q[1]-c[1]],n); p=Math.abs(dd)<.08?[q[0]-n[0]*dd,q[1]-n[1]*dd]:q; }   // snap onto the plane
  cv.addEventListener("pointerdown",e=>{ if(!G) return; const [mx,my]=localXY(e,cv), sp=G.S(p), sc=G.S(c);
    drag=Math.hypot(mx-sp[0],my-sp[1])<26?"p":Math.hypot(mx-sc[0],my-sc[1])<26?"c":"p"; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); });
  cv.addEventListener("pointerup",()=>drag=null); cv.addEventListener("pointercancel",()=>drag=null);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:150px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ c=[0,-.6]; p=[1.5,1.2]; aS.set(0); last=""; },
    tick(){ G=pvSetup(cv,6.4); const x=G.x, n=nOf(), tg=[-n[1],n[0]];
      pvPlane(G,c,n,{nLen:1.2});
      const v=[p[0]-c[0],p[1]-c[1]], dd=dot2(v,n), on=Math.abs(dd)<.005, col=on?GREEN:dd>0?AMBER:RED, sp=G.S(p), sc=G.S(c);
      if(!on){ const f=G.S([p[0]-n[0]*dd,p[1]-n[1]*dd]); x.setLineDash([5,5]); x.strokeStyle=col; x.lineWidth=2; x.beginPath(); x.moveTo(...sp); x.lineTo(...f); x.stroke(); x.setLineDash([]);
        const m=[(sp[0]+f[0])/2,(sp[1]+f[1])/2], side=tg[0]>=0?1:-1; label(x,dd.toFixed(2),m[0]+tg[0]*16*side,m[1]-tg[1]*16*side+5,col,15,side*tg[0]>=0?"left":"right"); }
      if(Math.hypot(...v)>.25){ arrow2d(x,sc[0],sc[1],sp[0],sp[1],PURPLE,3,12); const vx=sp[0]-sc[0], vy=sp[1]-sc[1], L=Math.hypot(vx,vy); let ox=vy/L, oy=-vx/L; if(oy>0){ ox=-ox; oy=-oy; }
        label(x,"p − c",(sc[0]+sp[0])/2+ox*16,(sc[1]+sp[1])/2+oy*16+4,PURPLE,14,ox<0?"right":"left"); }
      dot(x,sp[0],sp[1],9,col); label(x,"p",sp[0]+14,sp[1]-10,col,18);
      const html=row("p − c",v2s(v))+row("n",v2s(n))+row("(p − c) • n",`<b>${on?"0.00":dd.toFixed(2)}</b>`)
        +`<div style="margin-top:6px;color:${col}">${on?"= 0: p is on the plane":dd>0?"&gt; 0: p is in front (the side n points to)":"&lt; 0: p is behind the plane"}</div>`
        +`<div style="margin-top:4px;font-size:14px;color:var(--mute)">n has length 1, so the dot is also how far p is from the plane.</div>`;
      if(html!==last){ $("peRead").innerHTML=html; last=html; } } }; })();

/* ---------- ray-plane: solve for t, step by step ---------- */
const RP={c:[1.4,-1.2],n:nrm2([-.9,.45])}, RP_PAR=Math.atan2(-RP.n[0],RP.n[1])*180/Math.PI;   // the angle where d • n = 0
A.rpray=(()=>{ const cv=$("rpCv"), o=[-3.6,0]; let ang=0, tA=0, drag=false, G=null, last="";
  const E=eqSteps("rpEqs","rpCap",["p(t) slides along the ray: when is it on the plane?","plug p(t) into the plane test: which t makes it 0?","(o − c) • n = how far o is from the plane · d • n = how fast the ray closes in","t = distance ÷ speed"],()=>last="");
  const el=$("rpA"), out=$("rpAO"); function setA(v){ ang=Math.abs(v-RP_PAR)<.8?RP_PAR:v; el.value=ang; out.textContent=ang.toFixed(1)+"°"; }
  el.addEventListener("input",()=>setA(+el.value));
  function move(e){ if(!G) return; const [mx,my]=localXY(e,cv), w=G.Wd(mx,my); if(Math.hypot(w[0]-o[0],w[1]-o[1])<.3) return; setA(clamp(Math.atan2(w[1]-o[1],w[0]-o[0])*180/Math.PI,-70,75)); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:220px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(d){ tA=0; setA(0); E.enter(d); }, step:()=>E.step(), back:()=>E.back(),
    tick(dt){ tA+=dt/1000*1.6; if(tA>10.5) tA=-.4; const k=E.k;
      G=pvSetup(cv,9); const x=G.x, {c,n}=RP, r=ang*Math.PI/180, d=[Math.cos(r),Math.sin(r)];
      pvPlane(G,c,n,{nLen:1.2});
      const os=G.S(o), at=t=>[o[0]+d[0]*t,o[1]+d[1]*t], den=dot2(d,n), num=dot2([o[0]-c[0],o[1]-c[1]],n), par=Math.abs(den)<1e-6, t=par?NaN:-num/den;
      const pf=G.S(at(14)); x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...os); x.lineTo(...pf); x.stroke();
      const pr=[-d[1],d[0]];
      for(let i=1;i<=12;i++){ const q=G.S(at(i)); x.strokeStyle="rgba(243,241,234,.35)"; x.lineWidth=1; x.beginPath(); x.moveTo(q[0]-pr[0]*4,q[1]+pr[1]*4); x.lineTo(q[0]+pr[0]*4,q[1]-pr[1]*4); x.stroke();
        if(i%2===0) label(x,"t="+i,q[0]+pr[0]*18,q[1]-pr[1]*18+4,MUTE,11,"center"); }
      if(k>=2){ // (o − c) • n: o's distance from the plane · d • n: d's part along n
        const f=G.S([o[0]-n[0]*num,o[1]-n[1]*num]); x.setLineDash([5,5]); x.strokeStyle=AMBER; x.lineWidth=2; x.beginPath(); x.moveTo(...os); x.lineTo(...f); x.stroke(); x.setLineDash([]);
        const lp=[n[1],n[0]]; label(x,`(o − c) • n = ${num.toFixed(2)}`,(os[0]+f[0])/2-lp[0]*14,(os[1]+f[1])/2+lp[1]*14+10,AMBER,14,"right");
        const de=G.S([o[0]+n[0]*den,o[1]+n[1]*den]); if(!par){ arrow2d(x,os[0],os[1],de[0],de[1],PURPLE,5,12); label(x,`d • n = ${den.toFixed(2)}`,os[0]-14,os[1]+26,PURPLE,14,"right"); } }
      arrow2d(x,os[0],os[1],...G.S(at(1)),PURPLE,4,12); const dl=G.S(at(.55)); label(x,"d",dl[0]+pr[0]*16,dl[1]-pr[1]*16+5,PURPLE,15,"center");
      dot(x,os[0],os[1],8,INK); label(x,"o",os[0]-12,os[1]+5,INK,16,"right");
      let pt=null, val=0;
      if(k<2&&tA>-.05){ pt=at(tA); val=dot2([pt[0]-c[0],pt[1]-c[1]],n); const ps=G.S(pt), col=Math.abs(val)<.1?GREEN:val>0?INK:RED;
        if(k===1){ const cs=G.S(c); x.setLineDash([4,5]); x.strokeStyle=PURPLE; x.lineWidth=1.8; x.beginPath(); x.moveTo(...cs); x.lineTo(...ps); x.stroke(); x.setLineDash([]); }
        dot(x,ps[0],ps[1],8,col); label(x,"p(t)",ps[0]-pr[0]*26,ps[1]+pr[1]*26+5,col,14,"center"); }
      if(k===3){ if(par) label(x,"parallel: the ray never reaches the plane",G.W/2,G.H-40,RED,16,"center");
        else { const hs=G.S(at(t)); if(t<0){ x.setLineDash([5,6]); x.strokeStyle="rgba(255,90,78,.55)"; x.lineWidth=2; x.beginPath(); x.moveTo(...os); x.lineTo(...hs); x.stroke(); x.setLineDash([]); }
          dot(x,hs[0],hs[1],8,t>0?GREEN:RED); label(x,`t = ${t.toFixed(2)}`+(t<0?" (behind o)":""),hs[0]+pr[0]*38+22,hs[1]-pr[1]*38+5,t>0?GREEN:RED,15); } }
      let html;
      if(k<2){ html=pt?row("t",tA.toFixed(2))+row("p(t) = o + d*t",v2s(pt))+row("(p(t) − c) • n",`<b>${val.toFixed(2)}</b> ${Math.abs(val)<.1?"<span class='cG'>≈ 0: on the plane!</span>":val>0?"in front":"<span class='cR'>behind</span>"}`):`<span class="muted">…</span>`; }
      else if(k===2) html=row("(o − c) • n",`<b>${num.toFixed(2)}</b>`)+row("d • n",`<b>${den.toFixed(2)}</b>`)+row("so",`${num.toFixed(2)} + t * ${den<0?`(${den.toFixed(2)})`:den.toFixed(2)} = 0`);
      else html=row("(c − o) • n",`<b>${(-num).toFixed(2)}</b>`)+row("d • n",`<b>${den.toFixed(2)}</b>`+(par?" <span class='cR'>÷ 0!</span>":""))
        +row("t",par?"<span class='cR'>none: the ray is parallel</span>":`${(-num).toFixed(2)} / ${den.toFixed(2)} = <b>${t.toFixed(2)}</b> ${t>0?"<span class='cG'>hit</span>":"<span class='cR'>behind the origin</span>"}`);
      if(html!==last){ $("rpRead").innerHTML=html; last=html; } } }; })();

/* ---------- Intersection::RayPlane, line by line ---------- */
A.rpcode=(()=>{ const cv=$("rcpCv"), pre=$("rcpCode"), EPS=1.192092896e-7; let ox=-3.6, ang=0, tMax=10, last="";
  const oS=slider("rcpO",v=>v.toFixed(1),v=>ox=v), mS=slider("rcpM",v=>v.toFixed(1),v=>tMax=v);
  const el=$("rcpA"), out=$("rcpAO"); function setA(v){ ang=[RP_PAR,RP_PAR-180].find(p=>Math.abs(v-p)<.8)??v; el.value=ang; out.textContent=ang.toFixed(1)+"°"; }
  el.addEventListener("input",()=>setA(+el.value));
  const PRE={hit:[-3.6,0,10],par:[-3.6,RP_PAR,10],away:[-3.6,180,10],short:[-3.6,0,3],back:[3.4,180,10]};
  $("rcpPre").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const p=PRE[b.dataset.k]; oS.set(p[0]); setA(p[1]); mS.set(p[2]); });
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:230px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ oS.set(-3.6); setA(0); mS.set(10); last=""; },
    tick(){ const {c,n}=RP, o=[ox,0], r=ang*Math.PI/180, d=[Math.cos(r),Math.sin(r)], den=dot2(d,n), par=Math.abs(den)<EPS, cn=dot2([c[0]-o[0],c[1]-o[1]],n), t=par?NaN:cn/den, ok=!par&&t>0&&t<tMax;
      const lines=[[5,5],[8,8]]; if(par) lines.push([9,9]); else lines.push([13,13],[16,16]);
      const G=pvSetup(cv,5.2), x=G.x, os=G.S(o), at=s=>G.S([o[0]+d[0]*s,o[1]+d[1]*s]);
      pvPlane(G,c,n,{nLen:.8});
      if(!par&&t<0){ x.setLineDash([5,6]); x.strokeStyle="rgba(255,90,78,.55)"; x.lineWidth=2; x.beginPath(); x.moveTo(...os); x.lineTo(...at(t)); x.stroke(); x.setLineDash([]); }
      const end=ok?t:Math.min(tMax,16); x.strokeStyle=Y; x.lineWidth=2.5; x.beginPath(); x.moveTo(...os); x.lineTo(...at(end)); x.stroke();
      if(!ok&&tMax<16){ x.setLineDash([4,6]); x.strokeStyle="rgba(255,194,14,.25)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...at(tMax)); x.lineTo(...at(16)); x.stroke(); x.setLineDash([]);
        const m=at(tMax), pr=[-d[1],d[0]]; x.strokeStyle=Y; x.lineWidth=2; x.beginPath(); x.moveTo(m[0]-pr[0]*7,m[1]+pr[1]*7); x.lineTo(m[0]+pr[0]*7,m[1]-pr[1]*7); x.stroke(); label(x,"tMax",m[0]+pr[0]*20,m[1]-pr[1]*20+4,Y,12,"center"); }
      arrow2d(x,os[0],os[1],...at(.9),PURPLE,3.5,11); dot(x,os[0],os[1],6,INK); label(x,"o",os[0]-10,os[1]+16,INK,14,"right");
      if(!par){ const hs=at(t), on=hs[0]>-20&&hs[0]<G.W+20&&hs[1]>-20&&hs[1]<G.H+20; if(on){ dot(x,hs[0],hs[1],7,ok?GREEN:RED); label(x,`t = ${t.toFixed(2)}`,hs[0]+10,hs[1]-10,ok?GREEN:RED,13); } }
      const why=par?"<span class='cR'>parallel: no hit</span>":t<=0?"<span class='cR'>t ≤ tMin: the plane is behind the ray</span>":t>=tMax?"<span class='cR'>t ≥ tMax: too far</span>":"";
      let html=row("denominator = d • n",`<b>${(Math.abs(den)<5e-3?0:den).toFixed(2)}</b> ${par?"<span class='cR'>≈ 0: parallel</span>":""}`);
      if(!par) html+=row("t = (c − o) • n / den.",`${cn.toFixed(2)} / ${den.toFixed(2)} = <b>${t.toFixed(2)}</b>`)+row("t > tMin (0) && t < tMax",ok?"<span class='cG'>yes</span>":"<span class='cR'>no</span>");
      html+=`<div style="margin-top:6px;font-size:17px">${ok?`<span class="cG" style="font-weight:600">return true</span> · t = <b>${t.toFixed(2)}</b>${den>0?` <span class="muted" style="font-size:14px">hit from behind: still a hit</span>`:""}`:`<span class="cR" style="font-weight:600">return false</span> · ${why}`}</div>`;
      const key=html+JSON.stringify(lines);
      if(key!==last){ $("rcpRead").innerHTML=html; hlLines(pre,lines); last=key; } } }; })();

/* ---------- epsilon: float math that should be 0 isn't ---------- */
A.epsilon=(()=>{ const cv=$("epCv"), EPS=1.192092896e-7, f=Math.fround;
  const fdot=(a,b)=>f(f(f(a[0]*b[0])+f(a[1]*b[1]))+f(a[2]*b[2])), fnorm=v=>{ const s=f(1/Math.sqrt(fdot(v,v))); return v.map(q=>f(q*s)); };
  const fcross=(a,b)=>[f(f(a[1]*b[2])-f(a[2]*b[1])),f(f(a[2]*b[0])-f(a[0]*b[2])),f(f(a[0]*b[1])-f(a[1]*b[0]))];
  const CASES=[[[0,1,.3],[1,.2,0]],[[.3,1,.2],[1,0,0]],[[1,2,3],[3,1,0]],[[0,1,.3],[1,.2,0],5]].map(([raw,k,tilt])=>{
    const n=fnorm(raw.map(f)); let d=fnorm(fcross(n,k.map(f)));
    if(tilt){ const a=tilt*Math.PI/180; d=fnorm(d.map((q,i)=>f(f(q*f(Math.cos(a)))-f(n[i]*f(Math.sin(a)))))); }
    const den=fdot(d,n), num=fdot([0,-1,0],n); return {raw,k,tilt,n,d,den,num,t:den?f(num/den):Infinity}; });
  let k=0, last="";
  const setK=tabs($("epBtns"),v=>{ k=+v; last=""; });
  const v3f=v=>`(${v.map(q=>q.toFixed(3)).join(", ")})`, sci=v=>v===0?"0":Math.abs(v)<1e-3?v.toExponential(2):v.toFixed(3);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:200px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ k=0; setK("0"); last=""; },
    tick(){ const C=CASES[k];
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const m=40, X=e=>m+(e+10)/10*(W-2*m), ay=H-58, ex=X(Math.log10(EPS));
      label(x,"|d • n| on a log scale",m,30,MUTE,14);
      x.fillStyle="rgba(255,194,14,.08)"; x.fillRect(m,ay-56,ex-m,56); label(x,"counts as 0 → parallel",m+8,ay-38,Y,13);
      x.strokeStyle="#3a3a42"; x.lineWidth=2; x.beginPath(); x.moveTo(m,ay); x.lineTo(W-m,ay); x.stroke();
      for(let e=-10;e<=0;e++){ const px=X(e); x.strokeStyle="#3a3a42"; x.lineWidth=1.5; x.beginPath(); x.moveTo(px,ay-5); x.lineTo(px,ay+5); x.stroke(); if(e%2===0) label(x,e?`1e${e}`:"1",px,ay+24,MUTE,12,"center"); }
      x.strokeStyle=Y; x.lineWidth=2; x.beginPath(); x.moveTo(ex,ay-60); x.lineTo(ex,ay+8); x.stroke(); label(x,"epsilon 1.19e-7",ex,ay+44,Y,13,"center");
      const v=Math.abs(C.den), vx=v===0?m:X(clamp(Math.log10(v),-10,0)), col=v<EPS?(C.tilt?RED:GREEN):(C.tilt?GREEN:RED);
      dot(x,vx,ay,8,col); label(x,sci(v),vx,ay-16,col,14,vx>W-90?"right":"center");
      const big=Math.abs(C.t), tStr=Math.abs(C.t)>=1e4?comma(C.t):C.t.toFixed(2);
      const eq0=C.den===0?"<span class='cG'>true</span>":C.tilt?`false → t = ${tStr} <span class="cG">a real hit</span>`:`<span class="cR">false</span> → t = ${C.num.toFixed(3)} / ${sci(C.den)} = <b>${tStr}</b> <span class="cR">${C.t>0?`a hit ${comma(big)} units away!`:"behind: rejected only by luck"}</span>`;
      const eps=v<EPS?"<span class='cG'>true → return false: parallel ✓</span>":"false → go on and compute t ✓";
      const html=row("n = normalize",`${v3s(C.raw)} → ${v3f(C.n)}`)+row(C.tilt?"d, tilted 5°":"d = normalize(cross)",`${v3f(C.d)} <span class="muted" style="font-size:14px">${C.tilt?"aims a little into the plane":"lies along the plane"}</span>`)
        +row("d • n (floats)",`<b>${sci(C.den)}</b> <span class="muted" style="font-size:14px">${C.tilt?"":"exact math says 0"}</span>`)+row("d • n == 0",eq0)+row("abs(d • n) &lt; epsilon",eps);
      if(html!==last){ $("epRead").innerHTML=html; last=html; } } }; })();

/* ---------- Plane::Hit: flat normal, and a plane in the scene ---------- */
A.planehit=(()=>{ const cv=$("phCv"), pre=$("phCode"), tip=$("phTip"), add=$("phAdd"), SPH={c:[0,0,-5],r:1,col:[1,0,0]}, PN=[0,1,0], PCOL=[.5,.5,.5];
  let on=true, py=-1, hov=null, built="", last="";
  const IDLE="Hover a line. <b>Plane::Hit</b> has the same shape as <b>Sphere::Hit</b>: only the test and the normal change.";
  codeTips(pre,tip,[
    [4,4,"<span class='k'>Plane::Hit</span>The same signature as Sphere::Hit, so the scene treats both the same way."],
    [6,8,"<span class='k'>ask RayPlane</span>Pass this plane's point (<code>m_position</code>) and <code>m_normal</code>. No hit between tMin and tMax? <b>return false</b> and leave <code>hit</code> alone."],
    [11,11,"<span class='k'>hit.t</span>How far along the ray. The scene keeps the <b>nearest</b> t, so the sphere can stand in front of the plane."],
    [12,12,"<span class='k'>hit.point</span>Put t back into the ray: <code>origin + direction * t</code>."],
    [13,13,"<span class='k'>hit.normal = m_normal</span>A plane is flat, so the normal is the <b>same at every point</b>. No math (the sphere had to compute it). Hover the image to compare."],
    [14,14,"<span class='k'>hit.color</span>The plane's color. Without lighting, the whole plane is one flat gray."],
    [16,16,"<span class='k'>return true</span>The ray hit the plane and <code>hit</code> is filled in."]],IDLE);
  const yS=slider("phY",v=>fmt(v,2),v=>py=v);
  const lit=v=>Number.isInteger(v)?String(v):fmt(v,2)+"f";
  function showAdd(){ setCode(add,`#include "Plane.h"\n...\nscene.AddObject(std::make_unique<Sphere>(\n    glm::vec3{ 0, 0, -5 }, 1.0f, glm::vec3{ 1, 0, 0 }));`+(on?`\nscene.AddObject(std::make_unique<Plane>(\n    glm::vec3{ 0, ${lit(py)}, 0 }, glm::vec3{ 0, 1, 0 }, glm::vec3{ 0.5f }));`:"")); if(on) hlLines(add,[[5,6]]); }
  $("phOn").onclick=()=>{ on=!on; $("phOn").classList.toggle("on",on); $("phOn").textContent="plane: "+(on?"on":"off"); };
  function nearest(d){ let closest=1000, rec=null; const ts=raySphere([0,0,0],d,SPH.c,SPH.r,0,closest); if(ts!==null){ closest=ts; rec="sphere"; }
    if(on){ const den=V3.dot(d,PN); if(Math.abs(den)>=1.192092896e-7){ const t=V3.dot([0,py,0],PN)/den; if(t>0&&t<closest){ closest=t; rec="plane"; } } }
    return {rec,t:closest}; }
  const off=document.createElement("canvas");
  function build(W,H){ const IW=240, IH=Math.round(IW*H/W), a=W/H; off.width=IW; off.height=IH; const x=off.getContext("2d"), im=x.createImageData(IW,IH);
    for(let j=0;j<IH;j++) for(let i=0;i<IW;i++){ const d=camDir((i+.5)/IW,1-(j+.5)/IH,a), h=nearest(d), c=h.rec==="sphere"?SPH.col:h.rec==="plane"?PCOL:skyColor(d), q=(j*IW+i)*4;
      for(let z=0;z<3;z++) im.data[q+z]=Math.floor(clamp(c[z],0,1)*255); im.data[q+3]=255; }
    x.putImageData(im,0,0); }
  cv.addEventListener("pointermove",e=>hov=localXY(e,cv)); cv.addEventListener("pointerleave",()=>hov=null);
  const row=(a,b)=>`<div class="mrow" style="grid-template-columns:140px 1fr"><span>${a}</span><span>${b}</span></div>`;
  return { enter(){ on=true; $("phOn").classList.add("on"); $("phOn").textContent="plane: on"; yS.set(-1); hov=null; built=""; tip.innerHTML=IDLE; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, key=[on,py,W,H].join();
      if(key!==built){ build(W,H); showAdd(); built=key; }
      x.imageSmoothingEnabled=true; x.drawImage(off,0,0,W,H);
      let html, cap="flat colors, no lighting yet · hover a pixel";
      if(hov){ const u=clamp(hov[0]/W,0,1), v=1-clamp(hov[1]/H,0,1), d=camDir(u,v,W/H), h=nearest(d);
        dot(x,hov[0],hov[1],6,"#121214"); dot(x,hov[0],hov[1],3.5,Y);
        if(h.rec){ const p=mul3(d,h.t), n=h.rec==="sphere"?mul3(V3.sub(p,SPH.c),1/SPH.r):PN, cl=h.rec==="sphere"?"cR":"";
          html=row("hit",`<span class="${cl}" style="font-weight:600">${h.rec}</span> · t = <b>${h.t.toFixed(2)}</b>`)+row("hit.point",v3s(p))+row("hit.normal",`<b>${v3s(n)}</b> <span class="muted" style="font-size:13px">${h.rec==="plane"?"same everywhere":"changes with the point"}</span>`); }
        else html=row("hit","<span class='muted'>nothing: sky color</span>"); }
      else html=`<span class="muted">Hover the image. Compare <b>hit.normal</b> on the plane and on the sphere.</span>`;
      if(html!==last){ $("phRead").innerHTML=html; $("phCap").textContent=cap; last=html; } } }; })();

/* =================== PART 4: materials =================== */
A.part4=rtBg("p4Bg");
// the course's Scene::Trace on the GPU: up to 6 spheres + a floor, Lambertian (0), Metal (1), Dielectric (2), Emissive (3)
const SRC_MAT=`
uniform vec2 uRes; uniform int uFrame, uN, uDepth, uChk; uniform sampler2D uPrev;
uniform vec4 uS[6], uA[6], uP[6];      // center + radius · albedo + material · fuzz, ior, emission
uniform vec3 uEye, uTarget, uSkyTop, uSkyBot; uniform float uSky, uFov;
out vec4 o;
uint seed;
float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; return float((w>>22u)^w)/4294967295.; }
vec3 onSphere(){ float z=rnd()*2.-1., a=rnd()*6.2831853, r=sqrt(max(0.,1.-z*z)); return vec3(r*cos(a),r*sin(a),z); }
struct Hit{ float t; vec3 n; int i; };
Hit scene(vec3 ro, vec3 rd){ Hit h; h.t=1e9; h.i=-1;
  for(int k=0;k<6;k++){ if(k>=uN) break; vec4 s=uS[k]; vec3 oc=ro-s.xyz; float a=dot(rd,rd), b=dot(oc,rd), c=dot(oc,oc)-s.w*s.w, d=b*b-a*c; if(d<0.) continue;
    float q=sqrt(d), t=(-b-q)/a; if(t<1e-3) t=(-b+q)/a; if(t<1e-3||t>=h.t) continue; h.t=t; h.n=(ro+rd*t-s.xyz)/s.w; h.i=k; }
  if(uChk>=0&&abs(rd.y)>1e-6){ float t=-ro.y/rd.y; if(t>1e-3&&t<h.t){ h.t=t; h.n=vec3(0,1,0); h.i=6; } }
  return h; }
vec3 sky(vec3 d){ float t=(normalize(d).y+1.)*.5; return mix(uSkyBot,uSkyTop,t)*uSky; }
float schlick(float c, float e){ float r0=(1.-e)/(1.+e); r0*=r0; return r0+(1.-r0)*pow(1.-c,5.); }
vec3 trace(vec3 ro, vec3 rd){ vec3 att=vec3(1);
  for(int b=0;b<14;b++){ if(b>=uDepth) return vec3(0);
    Hit h=scene(ro,rd); if(h.i<0) return att*sky(rd);
    vec3 p=ro+rd*h.t, n=h.n; vec4 A, P=vec4(0,1.5,0,0);
    if(h.i==6){ float g=uChk==1?(mod(floor(p.x)+floor(p.z),2.)<.5?.72:.32):.5; A=vec4(vec3(g),0.); }
    else { A=uA[h.i]; P=uP[h.i]; }
    int m=int(A.w+.5); vec3 d;
    if(m==3) return att*A.rgb*P.z;
    if(m==0){ d=n+onSphere(); if(dot(d,d)<1e-8) d=n; }
    else if(m==1){ d=reflect(normalize(rd),n)+onSphere()*P.x; if(dot(d,n)<=0.) return vec3(0); }
    else { vec3 v=normalize(rd); bool ent=dot(v,n)<0.; vec3 nn=ent?n:-n; float eta=ent?1./P.y:P.y, c=min(dot(-v,nn),1.), s=sqrt(max(0.,1.-c*c));
      d=(eta*s>1.||schlick(c,eta)>rnd())?reflect(v,nn):refract(v,nn,eta); }
    att*=A.rgb; ro=p; rd=d; }
  return vec3(0); }
void main(){
  seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u+1u; rnd();
  vec3 f=normalize(uTarget-uEye), r=normalize(cross(f,vec3(0,1,0))), u=cross(r,f);
  vec2 q=((gl_FragCoord.xy+vec2(rnd(),rnd())-.5)/uRes*2.-1.)*vec2(uRes.x/uRes.y,1.)*tan(radians(uFov)*.5);
  vec3 c=trace(uEye,normalize(f+r*q.x+u*q.y)); if(any(isnan(c))||any(isinf(c))) c=vec3(0);
  vec3 prev=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0).rgb;
  o=vec4(uFrame==0?c:mix(prev,c,1./float(uFrame+1)),1.); }`;
const SRC_SHOW_G=`in vec2 vUV; uniform sampler2D uTex; out vec4 o; void main(){ o=vec4(pow(clamp(texture(uTex,vUV).rgb,0.,1.),vec3(1./2.2)),1.); }`;
if(GL){ try{ P.mat=GL.program(SRC_MAT); P.showG=GL.program(SRC_SHOW_G); }catch(e){ console.error(e); } }
// a progressive path-traced view: pass the scene each frame; it starts over whenever the scene changes
function ptView(cv){ let a=null, b=null, frame=0, key="";
  const D={eye:[0,1.4,4.8],target:[0,.9,0],fov:38,sky:1,skyTop:[.5,.7,1],skyBot:[1,1,1],depth:8,chk:1,max:1200};
  return { get frame(){ return frame; }, reset(){ frame=0; },
    tick(cfg){ if(!GL||!P.mat){ noGL(cv); return; } if(!a){ a=GL.target(); b=GL.target(); }
      const c=Object.assign({},D,cfg), k=JSON.stringify(c); if(k!==key){ key=k; frame=0; }
      const S=new Float32Array(24), Al=new Float32Array(24), Pp=new Float32Array(24);
      c.spheres.forEach((s,i)=>{ S.set([...s.c,s.r],i*4); Al.set([...s.alb,s.m||0],i*4); Pp.set([s.fuzz||0,s.ior||1.5,s.emit||0,0],i*4); });
      GL.render(cv,Math.min(1,1/(devicePixelRatio||1))*.7,(w,h)=>{ if(a.size(w,h)|b.size(w,h)) frame=0;
        if(frame<c.max){ GL.bindTarget(b); GL.tex(0,a.tex);
          GL.use(P.mat,{uRes:[w,h],uFrame:frame,uPrev:0,uN:c.spheres.length,uDepth:c.depth,uChk:c.chk,uEye:c.eye,uTarget:c.target,uFov:c.fov,uSky:c.sky,uSkyTop:c.skyTop,uSkyBot:c.skyBot,"uS[0]":S,"uA[0]":Al,"uP[0]":Pp});
          GL.draw(); [a,b]=[b,a]; frame++; }
        GL.bindTarget(null,w,h); GL.tex(0,a.tex); GL.use(P.showG,{uTex:0}); GL.draw(); }); } }; }
const sppTxt=n=>`${comma(n)} sample${n===1?"":"s"} per pixel`;
const rgbS=(c,a=1)=>`rgba(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(",")},${a})`;
const swatch=c=>`<span style="display:inline-block;width:20px;height:20px;border-radius:5px;vertical-align:-4px;margin-left:6px;border:1px solid #3a3a42;background:${rgbS(c)}"></span>`;

/* ---------- light: color is what a surface reflects ---------- */
A.lightcolor=(()=>{ const cv=$("ltCv"), ALB={leaf:[.15,.7,.15],apple:[.85,.1,.08],snow:[.95,.95,.95],coal:[.05,.05,.05]}, LIT={sun:[1,1,1],red:[1,.15,.1],blue:[.15,.35,1]};
  const CH=["#ff5a4e","#5fd68a","#6ab8ff"], NM=["red","green","blue"]; let alb="leaf", lit="sun", t=0, last="";
  const sA=tabs($("ltAlb"),k=>alb=k), sL=tabs($("ltLight"),k=>lit=k);
  function beam(x,a,b,ints,dash){ const dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy), px=-dy/L, py=dx/L;
    ints.forEach((v,i)=>{ if(v<.03) return; const o=(i-1)*7; x.strokeStyle=CH[i]; x.globalAlpha=clamp(v,0,1); x.lineWidth=3.5; x.setLineDash([14,10]); x.lineDashOffset=-dash;
      x.beginPath(); x.moveTo(a[0]+px*o,a[1]+py*o); x.lineTo(b[0]+px*o,b[1]+py*o); x.stroke(); }); x.globalAlpha=1; x.setLineDash([]); }
  return { enter(){ alb="leaf"; lit="sun"; sA("leaf"); sL("sun"); last=""; },
    tick(dt){ t+=dt/1000; fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const L=LIT[lit], Al=ALB[alb], out=L.map((v,i)=>v*Al[i]), src=[120,130], hit=[W*.5,H*.7], eye=[W-130,150];
      for(let k=0;k<12;k++){ const a=k/12*Math.PI*2+t*.3; x.strokeStyle=rgbS(L,.6); x.lineWidth=2; x.beginPath(); x.moveTo(src[0]+Math.cos(a)*44,src[1]+Math.sin(a)*44); x.lineTo(src[0]+Math.cos(a)*58,src[1]+Math.sin(a)*58); x.stroke(); }
      dot(x,...src,34,rgbS(L)); label(x,lit==="sun"?"white light: every color":lit+" lamp",src[0]-10,src[1]-74,MUTE,14,"left");
      beam(x,src,hit,L,t*40); beam(x,hit,eye,out,t*40);
      x.fillStyle=rgbS(Al); x.beginPath(); x.roundRect(W*.16,hit[1],W*.68,30,8); x.fill(); x.strokeStyle="#3a3a42"; x.lineWidth=1; x.stroke();
      label(x,`surface albedo ${v3s(Al)}`,W/2,hit[1]+58,INK,15,"center");
      const gone=L.map((v,i)=>v>.3&&Al[i]<.4?NM[i]:null).filter(Boolean); if(gone.length) label(x,`absorbed: ${gone.join(", ")}`,hit[0],hit[1]+84,MUTE,14,"center");
      // the eye and what it sees
      x.strokeStyle=INK; x.lineWidth=2; x.beginPath(); x.ellipse(eye[0],eye[1],30,16,0,0,7); x.stroke(); dot(x,eye[0],eye[1],9,rgbS(out)); dot(x,eye[0],eye[1],3.5,"#0d0d0f");
      x.fillStyle=rgbS(out); x.strokeStyle="#3a3a42"; x.beginPath(); x.roundRect(eye[0]-36,eye[1]+34,72,44,8); x.fill(); x.stroke(); label(x,"what you see",eye[0],eye[1]+100,MUTE,14,"center");
      const html=mrow(150,"light",`${v3s(L)}${swatch(L)}`)+mrow(150,"× albedo",`${v3s(Al)}${swatch(Al)}`)+mrow(150,"= seen",`<b>${v3s(out)}</b>${swatch(out)}`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:6px">Each color is multiplied on its own. A green leaf under a red lamp looks almost black: there's no green light to reflect.</div>`;
      if(html!==last){ $("ltRead").innerHTML=html; last=html; } } }; })();

/* ---------- micro-facets: roughness spreads the reflected rays ---------- */
A.micro=(()=>{ const cv=$("mfCv"), R=srand(11), N=28, G=Array.from({length:N+1},()=>gauss(R)); let rough=.1, lastN="";
  const rS=slider("mfR",v=>v.toFixed(2),v=>rough=v);
  return { enter(){ rS.set(0); lastN=""; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const y0=H*.72, pts=G.map((g,i)=>[i/N*W,y0-g*Math.pow(rough,1.5)*46*Math.pow(.4,1.5)]);
      x.fillStyle="#24242a"; x.beginPath(); x.moveTo(0,H); pts.forEach(p=>x.lineTo(...p)); x.lineTo(W,H); x.closePath(); x.fill();
      x.strokeStyle="#9b988f"; x.lineWidth=2; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.stroke();
      for(let i=0;i<N;i++){ const a=pts[i], b=pts[i+1], dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy), m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        x.strokeStyle="rgba(95,214,138,.75)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...m); x.lineTo(m[0]+dy/L*16,m[1]-dx/L*16); x.stroke(); }
      const d=(()=>{ const l=Math.hypot(.8,1); return [.8/l,1/l]; })();
      for(let k=0;k<10;k++){ const tx=W*.24+k*W*.055, s0=[tx-d[0]*900,y0-d[1]*900]; let best=null;
        for(let i=0;i<N;i++){ const a=pts[i], b=pts[i+1], e=[b[0]-a[0],b[1]-a[1]], den=d[0]*e[1]-d[1]*e[0]; if(Math.abs(den)<1e-9) continue;
          const w=[a[0]-s0[0],a[1]-s0[1]], s=(w[0]*e[1]-w[1]*e[0])/den, u=(w[0]*d[1]-w[1]*d[0])/den; if(s>0&&u>=0&&u<=1&&(!best||s<best.s)) best={s,i}; }
        if(!best) continue; const hp=[s0[0]+d[0]*best.s,s0[1]+d[1]*best.s], a=pts[best.i], b=pts[best.i+1], L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=[(b[1]-a[1])/L,-(b[0]-a[0])/L];
        const dn=d[0]*n[0]+d[1]*n[1], r=[d[0]-2*dn*n[0],d[1]-2*dn*n[1]];
        x.strokeStyle="rgba(255,194,14,.85)"; x.lineWidth=2; x.beginPath(); x.moveTo(...s0); x.lineTo(...hp); x.stroke();
        arrow2d(x,hp[0],hp[1],hp[0]+r[0]*330,hp[1]+r[1]*330,"rgba(255,138,31,.9)",2,10); }
      label(x,"facet normals",W-20,y0+46,GREEN,14,"right");
      const note=rough<.2?"<b>Smooth</b>: the rays leave side by side, like a mirror. That's a metal with no fuzz.":rough>.6?"<b>Rough</b>: the rays leave in every direction. That's a diffuse, matte surface.":"<b>In between</b>: a glossy surface with a blurry reflection.";
      if(note!==lastN){ $("mfNote").innerHTML=note; lastN=note; } } }; })();

/* ---------- diffuse: the sphere takes the sky's color ---------- */
A.diffuse=(()=>{ const cv=$("dfCv"), pt=ptView(cv), SKY={blue:[[.5,.7,1],[1,1,1]],sunset:[[1,.42,.18],[1,.85,.6]],green:[[.25,.8,.35],[.85,1,.85]]}; let sky="blue";
  const set=tabs($("dfSky"),k=>sky=k);
  return { enter(){ sky="blue"; set("blue"); },
    tick(){ pt.tick({spheres:[{c:[0,1,0],r:1,alb:[.85,.85,.85],m:0}],chk:0,skyTop:SKY[sky][0],skyBot:SKY[sky][1]}); $("dfCap").textContent="white diffuse sphere · "+sppTxt(pt.frame); } }; })();

/* ---------- Lambertian reflectance: more rays near the normal ---------- */
A.lambert=(()=>{ const cv=$("lbCv"), MAX=3000, POOL=[], R=srand(5); let rays=[], last="";
  for(let i=0;i<MAX;i++){ const z=R()*2-1, a=R()*6.2831853, s=Math.sqrt(1-z*z); POOL.push(V3.norm([s*Math.cos(a),1+s*Math.sin(a),z])); }
  const toN=v=>{ const n=Math.pow(MAX,v), q=n>=1000?100:n>=100?10:1; return Math.max(1,Math.round(n/q)*q); }, sl=slider("lbN",v=>comma(toN(v)),v=>{ rays=POOL.slice(0,toN(v)); });
  return { enter(){ sl.set(Math.log(300)/Math.log(MAX)); last=""; },
    tick(){
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const p=[W/2,H*.82], Rl=Math.min(W*.42,H*.68);
      [30,60].forEach(deg=>{ const a=deg*Math.PI/180; [-1,1].forEach(sg=>{ x.setLineDash([4,6]); x.strokeStyle="#3a3a42"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...p); x.lineTo(p[0]+sg*Math.sin(a)*Rl*1.05,p[1]-Math.cos(a)*Rl*1.05); x.stroke(); x.setLineDash([]); });
        label(x,deg+"°",p[0]+Math.sin(a)*Rl*1.1,p[1]-Math.cos(a)*Rl*1.1,MUTE,13,"left"); });
      x.strokeStyle=`rgba(255,194,14,${Math.min(.9,Math.max(.15,3/Math.sqrt(rays.length))).toFixed(3)})`; x.lineWidth=rays.length<30?2.5:1.5; rays.forEach(d=>{ x.beginPath(); x.moveTo(...p); x.lineTo(p[0]+d[0]*Rl,p[1]-d[1]*Rl); x.stroke(); });
      x.strokeStyle="#9b988f"; x.lineWidth=3; x.beginPath(); x.moveTo(30,p[1]); x.lineTo(W-30,p[1]); x.stroke();
      arrow2d(x,p[0],p[1],p[0],p[1]-Rl*.35,GREEN,3.5,13); label(x,"normal",p[0]+10,p[1]-Rl*.35+4,GREEN,15); dot(x,...p,6,INK);
      const n=rays.length, pc=c=>n?Math.round(rays.filter(d=>d[1]>Math.cos(c*Math.PI/180)).length/n*100):0;
      const html=mrow(250,"rays",`<b>${comma(n)}</b>`)+mrow(250,"within 30° of the normal",`<b>${pc(30)}%</b> <span class="muted">(expect 25%; 13% if uniform)</span>`)
        +mrow(250,"within 60° of the normal",`<b>${pc(60)}%</b> <span class="muted">(expect 75%; 50% if uniform)</span>`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:6px">Fewer rays leave at grazing angles (cos θ), but from there you also see the surface squashed, so it looks equally bright from any angle.</div>`;
      if(html!==last){ $("lbRead").innerHTML=html; last=html; } } }; })();

/* ---------- albedo ---------- */
A.albedo=(()=>{ const cv=$("abCv"), pt=ptView(cv), AL=[[0,0,0],[1,1,1],[1,0,0],[0,1,0],[0,0,1],[.5,.5,.5]]; let k=2, last="";
  const NOTE=["Absorbs <b>everything</b>: pure black. Real charcoal still reflects about 4%.","Reflects <b>everything</b>, forever: brighter than anything real (fresh snow is about 0.9).","Reflects only <b>red</b>. Green and blue light die at the first bounce.","Reflects only <b>green</b>.","Reflects only <b>blue</b>.","Reflects <b>half</b> of every color: a mid gray."];
  const set=tabs($("abBtns"),v=>{ k=+v; last=""; });
  return { enter(){ k=2; set("2"); last=""; },
    tick(){ pt.tick({spheres:[{c:[0,1,0],r:1,alb:AL[k],m:0}]}); $("abCap").textContent=sppTxt(pt.frame);
      const html=mrow(120,"albedo",`<b>${v3s(AL[k])}</b>${swatch(AL[k])}`)+`<div style="margin-top:6px;font-size:16px;color:#c9c6be">${NOTE[k]}</div>`;
      if(html!==last){ $("abRead").innerHTML=html; last=html; } } }; })();

/* ---------- Material.h ---------- */
A.material=(()=>{ const cv=$("mtCv"), tip=$("mtTip"); let t=0;
  const IDLE="Hover a line. Every material answers one question: <b>what happens to a ray at a hit?</b>";
  codeTips($("mtCode"),tip,[
    [4,4,"<span class='k'>class Material</span>The base class for <b>Lambertian</b>, <b>Metal</b>, <b>Dielectric</b> and <b>Emissive</b>."],
    [7,11,"<span class='k'>constructors</span>Every material has an <b>albedo</b> (black by default). The destructor is virtual because materials are deleted through a <code>Material</code> pointer."],
    [13,16,"<span class='k'>Scatter</span><b>Pure virtual</b>: each material writes its own. Given the <code>incident</code> ray and the <code>hit</code>, fill in <code>attenuation</code> (the fraction of red, green and blue that survives) and <code>scattered</code> (the next ray). Return <b>false</b> if the ray stops here."],
    [18,18,"<span class='k'>GetAlbedo</span>A read-only look at the surface color."],
    [19,19,"<span class='k'>GetEmission</span>Light the material gives off by itself. Black for everything except <b>Emissive</b>."],
    [22,22,"<span class='k'>m_albedo</span>Protected, so each material can use it, usually as the attenuation."]],IDLE);
  codeTips($("mtChg"),tip,[
    [1,2,"<span class='k'>shared_ptr&lt;Material&gt;</span>It replaces <code>m_color</code>. Many objects can share one material (ten spheres, one red Lambertian), so the object holds a <b>shared_ptr</b>."],
    [4,5,"<span class='k'>class Material;</span>A <b>forward declaration</b>. Material.h includes Ray.h, so Ray.h can't include Material.h back. A pointer only needs to know the class exists."],
    [6,12,"<span class='k'>HitRecord</span>The hit remembers <b>which material</b> it hit, so Trace can call its Scatter. A plain pointer: the record only borrows it for a moment."],
    [14,15,"<span class='k'>.get()</span>Hit hands the raw pointer inside the shared_ptr to the record."],
    [17,20,"<span class='k'>Main.cpp</span>Make the material once, then pass it to as many objects as you like."]],IDLE);
  return { enter(){ tip.innerHTML=IDLE; },
    tick(dt){ t+=dt/1000; fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const p=[W/2,H*.78], L=H*.62, a=Math.PI*.24, inS=[p[0]-Math.sin(a)*L*1.2,p[1]-Math.cos(a)*L], outE=[p[0]+Math.sin(a+.25)*L*1.1,p[1]-Math.cos(a+.25)*L];
      x.fillStyle="#24242a"; x.fillRect(20,p[1],W-40,H-p[1]-10); x.strokeStyle="#9b988f"; x.lineWidth=2; x.beginPath(); x.moveTo(20,p[1]); x.lineTo(W-20,p[1]); x.stroke();
      x.setLineDash([12,8]); x.lineDashOffset=-t*30; x.strokeStyle=INK; x.lineWidth=3; x.beginPath(); x.moveTo(...inS); x.lineTo(...p); x.stroke();
      x.strokeStyle=RED; x.beginPath(); x.moveTo(...p); x.lineTo(...outE); x.stroke(); x.setLineDash([]);
      arrow2d(x,p[0],p[1],p[0],p[1]-L*.55,GREEN,3,11); dot(x,...p,6,INK);
      label(x,"incident",inS[0]-8,inS[1]+4,INK,14,"right"); label(x,"scattered",outE[0]+8,outE[1]+4,RED,14);
      label(x,"hit.normal",p[0]+8,p[1]-L*.55+6,GREEN,13); label(x,"hit.point",p[0]+10,p[1]+22,MUTE,13);
      label(x,"attenuation = m_albedo (1, 0.2, 0.2)",W/2,H-12,RED,13,"center"); } }; })();

/* ---------- Scene::Trace: recursion and max depth ---------- */
A.trace=(()=>{ const cv=$("trCv"), pt=ptView(cv), tip=$("trTip"); let depth=4;
  const idle=()=>depth===1?"<b>max depth 1</b>: every hit calls <code>Trace(scattered, 0)</code>, which returns black. Only rays that miss and reach the sky have color."
    :depth===2?"<b>max depth 2</b>: one bounce. Surfaces see the sky directly; no light bounces from one object onto another."
    :depth<6?`<b>max depth ${depth}</b>: light bounces between objects: soft shadows under the spheres, and color bleeding onto the floor.`
    :`<b>max depth ${depth}</b>: barely different from 5. Each bounce keeps only part of the light, so deep bounces add very little.`;
  const dS=slider("trD",v=>String(v),v=>{ depth=v; tip.innerHTML=idle(); });
  codeTips($("trCode"),tip,[
    [1,1,"<span class='k'>Trace</span>Returns the color seen along one ray. It calls <b>itself</b> for the bounced ray: recursion."],
    [3,4,"<span class='k'>depth</span>Every bounce passes <code>depth - 1</code>. At 0, stop and return black, or a ray between two mirrors would bounce forever."],
    [6,16,"<span class='k'>nearest hit</span>The same loop as before: keep the closest hit."],
    [11,11,"<span class='k'>0.01f</span>The same tMin as before, and now it matters: a bounced ray starts right on the surface, and rounding can make it hit that same surface at t ≈ 0.0000001 (\"shadow acne\"). Skipping tiny t fixes it."],
    [18,19,"<span class='k'>the sky</span>A ray that escapes brings back the sky's light. With no lights in the scene, the sky lights everything."],
    [21,23,"<span class='k'>Scatter</span>Ask the hit's material what happens. It fills in <code>attenuation</code> and the <code>scattered</code> ray."],
    [25,26,"<span class='k'>attenuation * Trace</span>Trace the bounced ray to find the light coming back along it, then keep only what this surface reflects: (1, 0.5, 0) × (0.8, 0.8, 0.8) = (0.8, 0.4, 0)."],
    [29,30,"<span class='k'>no bounce</span>Scatter said stop: return the material's own light (<code>GetEmission</code>). Black, unless it's Emissive."]],idle);
  return { enter(){ dS.set(4); tip.innerHTML=idle(); },
    tick(){ pt.tick({spheres:[{c:[-1.3,.7,.1],r:.7,alb:[.8,.25,.2],m:0},{c:[0,1,0],r:1,alb:[.85,.85,.85],m:0},{c:[1.35,.6,.3],r:.6,alb:[.25,.45,.85],m:0}],chk:0,depth,eye:[0,1.5,5.4],target:[0,.75,0],fov:40});
      $("trCap").textContent=`max depth ${depth} · `+sppTxt(pt.frame); } }; })();

/* ---------- Lambertian::Scatter: normal + random point on a unit sphere ---------- */
A.lambscatter=(()=>{ const cv=$("lsCv"), tip=$("lsTip"); let a=.6, hist=[], tm=0, R=srand(21), last="";
  const IDLE="Hover a line. A Lambertian surface scatters light in a <b>random</b> direction, but not a uniform one.";
  codeTips($("lsCode"),tip,[
    [1,2,"<span class='k'>Lambertian::Scatter</span>The body lives in <b>Material.cpp</b>; the class is declared in Material.h."],
    [4,5,"<span class='k'>normal + Random::OnUnitSphere()</span>Go to the tip of the normal, then step to a random point on the unit sphere around it. Directions near the normal come up more often: exactly the cos θ spread of a Lambertian surface."],
    [6,10,"<span class='k'>zero length</span>If the random point lands right opposite the normal, the sum is (almost) zero and normalizing it would divide by zero. Use the normal instead. <code>dot(d, d)</code> is the squared length."],
    [12,14,"<span class='k'>scattered</span>The new ray starts at the hit point, with a direction of length 1."],
    [16,16,"<span class='k'>attenuation</span>The albedo: the fraction of each color that survives this bounce."],
    [18,18,"<span class='k'>return true</span>A diffuse surface always bounces the ray."]],IDLE);
  function next(){ hist.push(a); if(hist.length>16) hist.shift(); a=R()*Math.PI*2; tm=0; }
  $("lsNext").onclick=next;
  return { enter(){ hist=[]; R=srand(21); a=.6; tm=0; last=""; tip.innerHTML=IDLE; },
    tick(dt){ tm+=dt; if(tm>1100) next();
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const s=Math.min(W/5,H/4.1), p=[W/2,H*.8], S=w=>[p[0]+w[0]*s,p[1]-w[1]*s];
      hist.forEach(b=>{ const q=[Math.cos(b),1+Math.sin(b)], L=Math.hypot(...q)||1, e=S([q[0]/L*2.6,q[1]/L*2.6]); x.strokeStyle="rgba(255,194,14,.18)"; x.lineWidth=2; x.beginPath(); x.moveTo(...p); x.lineTo(...e); x.stroke(); });
      x.fillStyle="#24242a"; x.fillRect(0,p[1],W,H-p[1]); x.strokeStyle="#9b988f"; x.lineWidth=2; x.beginPath(); x.moveTo(0,p[1]); x.lineTo(W,p[1]); x.stroke();
      const c=S([0,1]); x.setLineDash([5,6]); x.strokeStyle="#5a5a63"; x.lineWidth=1.5; x.beginPath(); x.arc(c[0],c[1],s,0,7); x.stroke(); x.setLineDash([]);
      label(x,"unit sphere",c[0]+s*.72+8,c[1]+s*.72+14,MUTE,13);
      const r=[Math.cos(a),Math.sin(a)], q=[r[0],1+r[1]], L=Math.hypot(...q)||1, qs=S(q), e=S([q[0]/L*2.45,q[1]/L*2.45]);
      arrow2d(x,p[0],p[1],...e,Y,3,13); label(x,"direction",e[0]+(q[0]>=0?10:-10),e[1]+4,Y,15,q[0]>=0?"left":"right");
      arrow2d(x,p[0],p[1],c[0],c[1],GREEN,3.5,12); label(x,"hit.normal",p[0]+10,(p[1]+c[1])/2+30,GREEN,14);
      if(Math.hypot(qs[0]-c[0],qs[1]-c[1])>10) arrow2d(x,c[0],c[1],qs[0],qs[1],PURPLE,3,11);
      dot(x,...qs,7,PURPLE); dot(x,...p,6,INK); label(x,"hit.point",p[0]+10,p[1]+22,MUTE,13);
      const html=mrow(240,"hit.normal","(0, 1, 0)")+mrow(240,"<span class='cP'>Random::OnUnitSphere()</span>",`(${fmt(r[0],2)}, ${fmt(r[1],2)}, 0)`)+mrow(240,"<span class='y'>direction</span>",`<b>(${fmt(q[0],2)}, ${fmt(q[1],2)}, 0)</b>`);
      if(html!==last){ $("lsRead").innerHTML=html; last=html; } } }; })();

/* ---------- Material.h: the derived classes ---------- */
A.matdecl=(()=>{ const tip=$("mdcTip");
  const IDLE="Hover a line. Each material declares its own <b>Scatter</b>; the body comes later, in Material.cpp.";
  codeTips($("mdcCodeA"),tip,[
    [1,1,"<span class='k'>Lambertian</span>A diffuse, matte surface. <b>is a</b> Material, so any object can use it."],
    [4,6,"<span class='k'>constructor</span>All it needs is the albedo, which the base class keeps."],
    [8,9,"<span class='k'>override;</span>Only <b>declared</b> here, with a semicolon. The body is in Material.cpp."],
    [12,12,"<span class='k'>Metal</span>A reflective surface, with one extra setting: <b>fuzz</b>."],
    [15,18,"<span class='k'>glm::clamp</span>Keeps fuzz between 0 (a mirror) and 1 (very blurry), whatever you pass in."],
    [20,21,"<span class='k'>override;</span>Declared here, defined in Material.cpp."],
    [24,24,"<span class='k'>m_fuzz</span>How far the reflection may wander."]],IDLE);
  codeTips($("mdcCodeB"),tip,[
    [1,1,"<span class='k'>Dielectric</span>Glass, water, diamond: reflects some light, refracts the rest."],
    [4,7,"<span class='k'>glm::max</span>An index below 1 would mean light faster than in a vacuum, so it never goes under 1."],
    [9,10,"<span class='k'>override;</span>Declared here, defined in Material.cpp."],
    [13,13,"<span class='k'>m_refractiveIndex</span>1.0 is a vacuum; glass is about 1.5."]],IDLE);
  return { enter(){ tip.innerHTML=IDLE; } }; })();

/* ---------- Random.h: the generator ---------- */
A.randomgen=(()=>{ const cv=$("rgnCv"), tip=$("rgnTip"); let R, src="", vals=[], bins=[], last="";
  const IDLE="Hover a line. Every random number in the ray tracer comes from <b>one</b> generator.";
  codeTips($("rgnCode"),tip,[
    [3,3,"<span class='k'>&lt;random&gt;</span>The C++ random library: generators and distributions."],
    [6,7,"<span class='k'>namespace Random</span>Plain functions grouped under one name: <code>Random::GetFloat()</code>, <code>Random::OnUnitSphere()</code>."],
    [8,12,"<span class='k'>GetGenerator</span>A <b>static</b> local is made once, the first time the function runs, and lives until the program ends. Every caller shares it."],
    [10,10,"<span class='k'>mt19937</span>The Mersenne Twister: fast, good-quality random numbers. <code>random_device</code> gives it a different starting seed every run."],
    [14,17,"<span class='k'>Seed</span>Start the generator from a known number. The same seed gives the <b>same</b> numbers every run: handy for debugging. Try the buttons."],
    [19,24,"<span class='k'>GetFloat</span>A <b>uniform</b> distribution: every value from min to max is equally likely. The default is 0 to 1."],
    [26,34,"<span class='k'>GetVector</span>Three random floats: a random point in a box. Part 4 uses it for random bounce directions."]],IDLE);
  function reset(s,name){ R=srand(s); src=name; vals=[]; bins=new Array(10).fill(0); last=""; }
  $("rgnSeed").onclick=()=>reset(42,"Seed(42)"); $("rgnRand").onclick=()=>reset((Math.random()*4294967295)>>>0,"random_device");
  return { enter(){ reset(42,"Seed(42)"); tip.innerHTML=IDLE; },
    tick(){ for(let i=0;i<6&&vals.length<3000;i++){ const v=R(); vals.push(v); bins[Math.min(9,v*10|0)]++; }
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const x0=40, x1=W-24, y0=H-34, y1=48, n=vals.length, top=Math.max(12,...bins)*1.15, bw=(x1-x0)/10;
      bins.forEach((b,i)=>{ const hh=b/top*(y0-y1); x.fillStyle="rgba(255,194,14,.75)"; x.fillRect(x0+i*bw+3,y0-hh,bw-6,hh); });
      const ey=y0-(n/10)/top*(y0-y1); x.setLineDash([5,5]); x.strokeStyle=GREEN; x.lineWidth=1.5; x.beginPath(); x.moveTo(x0,ey); x.lineTo(x1,ey); x.stroke(); x.setLineDash([]);
      label(x,"even share",x1,ey-6,GREEN,12,"right");
      x.strokeStyle="#9b988f"; x.lineWidth=2; x.beginPath(); x.moveTo(x0,y0); x.lineTo(x1,y0); x.stroke();
      label(x,"0",x0,y0+18,MUTE,12,"center"); label(x,"0.5",(x0+x1)/2,y0+18,MUTE,12,"center"); label(x,"1",x1,y0+18,MUTE,12,"center");
      const html=mrow(150,"started from",`<b>${src}</b>`)+mrow(150,"first numbers",`<b>${vals.slice(0,4).map(v=>v.toFixed(3)).join(", ")}</b>`)+mrow(150,"GetFloat() calls",`<b>${comma(n)}</b>`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">Press <b>Seed(42)</b> again: the same first numbers, every time.</div>`;
      if(html!==last){ $("rgnRead").innerHTML=html; last=html; } } }; })();

/* ---------- random in (and on) the unit sphere: rejection sampling ---------- */
A.randsphere=(()=>{ const cv=$("rsdCv"), tip=$("rsdTip"); let pts=[], norm=false, R=srand(3), last="";
  const IDLE="Hover a line. There's no simple formula for a random point in a sphere, so <b>guess and check</b>.";
  codeTips($("rsdCode"),tip,[
    [1,13,"<span class='k'>InUnitSphere</span><b>Rejection sampling</b>: pick a random point in the cube, and if it's outside the sphere, throw it away and try again. On average it takes about two tries."],
    [6,6,"<span class='k'>GetVector(-1, 1)</span>A random point in the cube: x, y and z each from −1 to 1."],
    [8,8,"<span class='k'>dot(v, v) &lt; 1</span>A vector dotted with itself is its <b>squared length</b>. That skips a <code>sqrt</code>, and comparing to 1 still works, because 1² = 1."],
    [15,27,"<span class='k'>OnUnitSphere</span>Normalize to push the point out onto the sphere's surface. Lambertian and Metal use this one. Toggle <b>normalize</b> to watch it."],
    [22,22,"<span class='k'>&gt; 0.00000001f</span>A point at (almost) exactly the center has no direction: normalizing it would divide by zero. Throw it away too."]],IDLE);
  function restart(){ pts=[]; R=srand(3); }
  $("rsdClr").onclick=restart;
  $("rsdNorm").onclick=()=>{ norm=!norm; $("rsdNorm").classList.toggle("on",norm); $("rsdNorm").textContent="normalize: "+(norm?"on":"off"); };
  return { enter(){ restart(); norm=false; $("rsdNorm").classList.remove("on"); $("rsdNorm").textContent="normalize: off"; tip.innerHTML=IDLE; last=""; },
    tick(dt){ for(let i=0;i<5&&pts.length<700;i++){ const p=[R()*2-1,R()*2-1]; pts.push({p,in:p[0]*p[0]+p[1]*p[1]<1,m:0}); }
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const L=Math.min(W,H)-80, cx=W/2, cy=H/2+10, S=w=>[cx+w[0]*L/2,cy-w[1]*L/2];
      x.strokeStyle="#3a3a42"; x.lineWidth=2; x.strokeRect(cx-L/2,cy-L/2,L,L); x.strokeStyle=BLUE; x.beginPath(); x.arc(cx,cy,L/2,0,7); x.stroke();
      label(x,"−1",cx-L/2,cy+L/2+18,MUTE,12,"center"); label(x,"+1",cx+L/2,cy+L/2+18,MUTE,12,"center");
      pts.forEach(o=>{ if(o.in){ o.m+=((norm?1:0)-o.m)*Math.min(1,dt/180); const l=Math.hypot(...o.p)||1, q=[lerp(o.p[0],o.p[0]/l,o.m),lerp(o.p[1],o.p[1]/l,o.m)], s=S(q); dot(x,s[0],s[1],2.6,GREEN); }
        else if(!norm){ const s=S(o.p); x.strokeStyle="rgba(255,90,78,.55)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(s[0]-3,s[1]-3); x.lineTo(s[0]+3,s[1]+3); x.moveTo(s[0]+3,s[1]-3); x.lineTo(s[0]-3,s[1]+3); x.stroke(); } });
      const n=pts.length, k=pts.filter(o=>o.in).length;
      const html=mrow(150,"tried",`<b>${n}</b>`)+mrow(150,"<span class='cG'>kept</span>",`<b>${k}</b> (${n?Math.round(k/n*100):0}%) · <span class="cR">rejected</span> ${n-k}`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">A circle fills π/4 = 78.5% of its square. In 3D a sphere fills π/6 = 52.4% of its cube: about 2 tries per point.</div>`;
      if(html!==last){ $("rsdRead").innerHTML=html; last=html; } } }; })();

/* ---------- metal: same sphere, diffuse vs metal ---------- */
const NEIGH=[{c:[-2.1,.7,.6],r:.7,alb:[.85,.15,.12],m:0},{c:[2.1,.7,.6],r:.7,alb:[.15,.35,.85],m:0}];
A.metal=(()=>{ const cv=$("mlCv"), pt=ptView(cv); let mode=1;
  const set=tabs($("mlBtns"),k=>mode=+k);
  return { enter(){ mode=0; set("0"); },
    tick(){ pt.tick({spheres:[{c:[0,1,0],r:1,alb:[.85,.85,.85],m:mode,fuzz:0},...NEIGH],eye:[0,1.5,5.8],target:[0,.85,0],fov:42}); $("mlCap").textContent=(mode?"metal":"diffuse")+" · "+sppTxt(pt.frame); } }; })();

/* ---------- reflect: r = v − (n * dot(n, v)) * 2, step by step ---------- */
A.reflect=(()=>{ const cv=$("rfCv"); let phi=40, drag=false, G=null;
  const E=eqSteps("rfEqs","rfCap",["v hits the surface: how much of it points into the surface?","the part of v along the normal points down","flip it and double it","the sideways part of v stays, the downward part turns up"]);
  function move(e){ if(!G) return; const [mx,my]=localXY(e,cv); if(my>=G.p[1]-8) return; phi=clamp(Math.atan2(G.p[1]-my,Math.abs(G.p[0]-mx))*180/Math.PI,8,82); G.side=mx<G.p[0]?1:-1; }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  let side=1;
  return { enter(d){ phi=40; side=1; E.enter(d); }, step:()=>E.step(), back:()=>E.back(),
    tick(){ const k=E.k; fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const p=[W/2,H*.56], s=Math.min(W,H)*.3; if(G&&G.side) side=G.side; G={p,side}; const S=w=>[p[0]+w[0]*s,p[1]-w[1]*s];
      const a=phi*Math.PI/180, v=[side*Math.cos(a),-Math.sin(a)], dn=v[1], nd=[0,dn], r=[v[0],v[1]-2*dn];
      x.fillStyle="#1a1a1f"; x.fillRect(0,p[1],W,H-p[1]); x.strokeStyle="#9b988f"; x.lineWidth=2.5; x.beginPath(); x.moveTo(0,p[1]); x.lineTo(W,p[1]); x.stroke();
      const vs=S([-v[0],-v[1]]); arrow2d(x,vs[0],vs[1],p[0],p[1],Y,3.5,13); label(x,"v",vs[0]-side*14,vs[1]+4,Y,18,"center");
      const vt=S(v); x.setLineDash([5,6]); x.strokeStyle="rgba(255,194,14,.45)"; x.lineWidth=2; x.beginPath(); x.moveTo(...p); x.lineTo(...vt); x.stroke(); x.setLineDash([]);
      label(x,"v",vt[0]+side*14,vt[1]+4,"rgba(255,194,14,.6)",16,"center");
      arrow2d(x,p[0],p[1],...S([0,1]),GREEN,3.5,13); label(x,"n",p[0]+12,S([0,1])[1]+6,GREEN,18);
      if(k>=0){ label(x,`dot(n, v) = ${dn.toFixed(2)}`,p[0]-side*16,p[1]-14,INK,15,side>0?"right":"left"); }
      if(k>=1){ const e=S(nd); arrow2d(x,p[0],p[1],e[0],e[1],PURPLE,3.5,11); label(x,"n * dot(n, v)",p[0]-side*12,e[1]+4,PURPLE,14,side>0?"right":"left"); }
      if(k>=2){ const b=S([v[0],v[1]-2*dn]); arrow2d(x,vt[0],vt[1],b[0],b[1],AMBER,3.5,12); label(x,"−(n * dot(n, v)) * 2",vt[0]+side*14,(vt[1]+b[1])/2,AMBER,14,side>0?"left":"right"); }
      if(k>=3){ const e=S(r); arrow2d(x,p[0],p[1],e[0],e[1],BLUE,4,14); label(x,"r",e[0]+side*14,e[1]+4,BLUE,18,"center");
        label(x,`v = (${fmt(v[0],2)}, ${fmt(v[1],2)}, 0)   r = (${fmt(r[0],2)}, ${fmt(r[1],2)}, 0)`,W/2,H-24,MUTE,14,"center"); } } }; })();

/* ---------- Metal::Scatter: fuzz ---------- */
A.metalscatter=(()=>{ const cv=$("msCv"), pt=ptView(cv), tip=$("msTip"), ALB={silver:[.9,.9,.9],gold:[1,.78,.34],copper:[.95,.64,.54]}; let fuzz=0, alb="silver";
  const IDLE="Hover a line. A metal <b>reflects</b> the ray; fuzz decides how sharp the reflection is.";
  codeTips($("msCode"),tip,[
    [1,2,"<span class='k'>Metal::Scatter</span>The body lives in <b>Material.cpp</b>. <code>m_fuzz</code> was clamped to 0–1 in the constructor."],
    [4,5,"<span class='k'>glm::reflect</span>Mirror the incoming direction around the normal: the formula from the last slide. Normalize first, so fuzz is measured against a ray of length 1."],
    [7,10,"<span class='k'>fuzz</span>Nudge the mirror direction by a random point on a sphere of radius <b>fuzz</b>. 0 is a perfect mirror, 1 is very blurry. Try the slider."],
    [12,16,"<span class='k'>zero length</span>A fuzz of 1 can cancel the reflection exactly. Fall back to the mirror direction."],
    [18,19,"<span class='k'>scattered</span>Starts at the hit point; normalize, because the fuzz changed the length."],
    [21,21,"<span class='k'>attenuation</span>Metals tint their reflections: gold reflects more red and green than blue. Try the buttons."],
    [23,24,"<span class='k'>absorbed</span>A big fuzz can push the ray under the surface. Then Scatter returns <b>false</b> and the ray is absorbed."]],IDLE);
  const fS=slider("msF",v=>v.toFixed(2),v=>fuzz=v), set=tabs($("msAlb"),k=>alb=k);
  return { enter(){ fS.set(0); alb="silver"; set("silver"); tip.innerHTML=IDLE; },
    tick(){ pt.tick({spheres:[{c:[0,1,0],r:1,alb:ALB[alb],m:1,fuzz},...NEIGH],eye:[0,1.5,5.8],target:[0,.85,0],fov:42}); $("msCap").textContent=`fuzz ${fuzz.toFixed(2)} · `+sppTxt(pt.frame); } }; })();

/* ---------- index of refraction ---------- */
const NAME_IOR={"1.0":"vacuum","1.0003":"air","1.309":"ice","1.333":"water","1.5":"glass","2.42":"diamond"};
function refrScene(x,W,H,n1,n2,th1,side=1,opts={}){
  const p=[W/2,H/2], L=Math.min(W,H)*.46, tint=n=>`rgba(106,184,255,${clamp((n-1)*.14,0,.3).toFixed(3)})`;
  x.fillStyle=tint(n1); x.fillRect(0,0,W,p[1]); x.fillStyle=tint(n2); x.fillRect(0,p[1],W,H-p[1]);
  x.strokeStyle="#9b988f"; x.lineWidth=2; x.beginPath(); x.moveTo(0,p[1]); x.lineTo(W,p[1]); x.stroke();
  x.setLineDash([5,6]); x.strokeStyle="#5a5a63"; x.lineWidth=1.5; x.beginPath(); x.moveTo(p[0],p[1]-L); x.lineTo(p[0],p[1]+L); x.stroke(); x.setLineDash([]);
  const a1=th1*Math.PI/180, s2=n1/n2*Math.sin(a1), tir=s2>1, a2=tir?NaN:Math.asin(s2), R0=((n1-n2)/(n1+n2))**2, Rf=tir?1:R0+(1-R0)*Math.pow(1-Math.cos(a1),5);
  const src=[p[0]-side*Math.sin(a1)*L,p[1]-Math.cos(a1)*L], rf=[p[0]+side*Math.sin(a1)*L,p[1]-Math.cos(a1)*L];
  arrow2d(x,src[0],src[1],p[0],p[1],Y,3,12);
  x.strokeStyle=`rgba(255,138,31,${(.25+.75*Rf).toFixed(2)})`; arrow2d(x,p[0],p[1],rf[0],rf[1],`rgba(255,138,31,${(.25+.75*Rf).toFixed(2)})`,tir?3:2,10);
  if(!tir){ const e=[p[0]+side*Math.sin(a2)*L,p[1]+Math.cos(a2)*L]; arrow2d(x,p[0],p[1],e[0],e[1],BLUE,3,12); }
  const arc=(r,from,to,col)=>{ x.strokeStyle=col; x.lineWidth=1.5; x.beginPath(); x.arc(p[0],p[1],r,from,to,from>to); x.stroke(); };
  const ar=L*.28; arc(ar,-Math.PI/2,-Math.PI/2-side*a1,Y); if(opts.labels!==false) label(x,`θ₁ ${th1.toFixed(1)}°`,p[0]-side*(ar+8)*Math.sin(a1/2)-side*6,p[1]-(ar+8)*Math.cos(a1/2),Y,14,side>0?"right":"left");
  if(!tir){ arc(ar,Math.PI/2,Math.PI/2-side*a2,BLUE); if(opts.labels!==false) label(x,`θ₂ ${(a2*180/Math.PI).toFixed(1)}°`,p[0]+side*(ar+8)*Math.sin(a2/2)+side*6,p[1]+(ar+8)*Math.cos(a2/2)+10,BLUE,14,side>0?"left":"right"); }
  return {tir,a2:a2*180/Math.PI,s2,R:Rf}; }
A.refraction=(()=>{ const cv=$("irCv"), cards=[...$("irList").children]; let n="1.333", last="";
  cards.forEach(c=>c.onclick=()=>{ n=c.dataset.k; sync(); });
  function sync(){ cards.forEach(c=>c.classList.toggle("on",c.dataset.k===n)); last=""; }
  return { enter(){ n="1.333"; sync(); },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const r=refrScene(x,W,H,1,+n,45,1); label(x,"air",12,22,MUTE,13); label(x,NAME_IOR[n],12,H-12,MUTE,13);
      const html=mrow(170,"air → "+NAME_IOR[n],`index <b>${n}</b>`)+mrow(170,"a ray at 45°",`bends to <b>${r.a2.toFixed(1)}°</b> from the normal`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">${+n<1.01?"No change of medium (almost): no bending.":"A bigger index slows light more and bends it more."}</div>`;
      if(html!==last){ $("irRead").innerHTML=html; last=html; } } }; })();

/* ---------- Snell's law ---------- */
A.snell=(()=>{ const cv=$("slwCv"), PAIRS=[[1,1.333,"air","water"],[1,1.5,"air","glass"],[1,2.42,"air","diamond"],[1.5,1,"glass","air"],[1.333,1,"water","air"]]; let k=0, th=45, side=1, drag=false, last="";
  const set=tabs($("slwBtns"),v=>{ k=+v; last=""; });
  function move(e){ const [mx,my]=localXY(e,cv), W=cv.offsetWidth, H=cv.offsetHeight; if(my>H/2-6) return; side=mx<W/2?1:-1; th=clamp(Math.atan2(Math.abs(mx-W/2),H/2-my)*180/Math.PI,0,89); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  return { enter(){ k=0; set("0"); th=45; side=1; last=""; },
    tick(){ const [n1,n2,m1,m2]=PAIRS[k]; fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const r=refrScene(x,W,H,n1,n2,th,side); label(x,`n₁ = ${n1} (${m1})`,16,H/2-16,INK,15); label(x,`n₂ = ${n2} (${m2})`,16,H/2+28,INK,15);
      if(r.tir) label(x,"total internal reflection: nothing gets out",W/2,H-30,RED,16,"center");
      const crit=n1>n2?Math.asin(n2/n1)*180/Math.PI:null, sin1=Math.sin(th*Math.PI/180);
      let html=mrow(140,"n₁ sin(θ₁)",`${n1} × sin(${th.toFixed(1)}°) = <b>${(n1*sin1).toFixed(3)}</b>`)+mrow(140,"sin(θ₂)",`${(n1*sin1).toFixed(3)} / ${n2} = <b>${r.s2.toFixed(3)}</b>`);
      html+=r.tir?mrow(140,"θ₂",`<span class="cR">no angle has a sine above 1: total internal reflection</span>`):mrow(140,"θ₂",`<b>${r.a2.toFixed(1)}°</b> ${n2>n1?"(toward the normal)":n2<n1?"(away from the normal)":""}`);
      if(crit) html+=`<div style="font-size:14px;color:var(--mute);margin-top:4px">critical angle for ${m1} → ${m2}: <b>${crit.toFixed(1)}°</b></div>`;
      if(html!==last){ $("slwRead").innerHTML=html; last=html; } } }; })();

/* ---------- Schlick: reflectance vs angle ---------- */
A.schlick=(()=>{ const cv=$("slCv"); let ior=1.5, th=60, drag=false, G=null, last="";
  const iS=slider("slI",v=>v.toFixed(2),v=>ior=v);
  const Rof=(t,n)=>{ const r0=((1-n)/(1+n))**2; return r0+(1-r0)*Math.pow(1-Math.cos(t*Math.PI/180),5); };
  function move(e){ if(!G) return; const [mx]=localXY(e,cv); th=clamp((mx-G.x0)/(G.x1-G.x0)*90,0,90); }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointercancel",()=>drag=false);
  return { enter(){ iS.set(1.5); th=60; last=""; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const x0=70, x1=W-30, y0=H-48, y1=36; G={x0,x1}; const X=t=>x0+t/90*(x1-x0), Yv=r=>y0-r*(y0-y1);
      x.strokeStyle="#2e2e35"; x.lineWidth=1; for(let i=0;i<=4;i++){ const yy=Yv(i/4); x.beginPath(); x.moveTo(x0,yy); x.lineTo(x1,yy); x.stroke(); label(x,`${i*25}%`,x0-10,yy+4,MUTE,12,"right"); }
      for(let t=0;t<=90;t+=15){ label(x,t+"°",X(t),y0+20,MUTE,12,"center"); }
      label(x,"angle from the normal",(x0+x1)/2,H-6,MUTE,13,"center"); label(x,"reflects",x0-58,y1-12,MUTE,13);
      x.strokeStyle=AMBER; x.lineWidth=3; x.beginPath(); for(let t=0;t<=90;t+=.5){ const px=X(t), py=Yv(Rof(t,ior)); t?x.lineTo(px,py):x.moveTo(px,py); } x.stroke();
      const R=Rof(th,ior), mx=X(th), my=Yv(R); x.setLineDash([4,5]); x.strokeStyle="#5a5a63"; x.beginPath(); x.moveTo(mx,y0); x.lineTo(mx,my); x.lineTo(x0,my); x.stroke(); x.setLineDash([]);
      dot(x,mx,my,8,Y); label(x,`${(R*100).toFixed(1)}%`,mx+(th>70?-12:12),my-12,Y,15,th>70?"right":"left");
      const r0=((1-ior)/(1+ior))**2;
      const html=mrow(200,"r0 (straight on)",`<b>${(r0*100).toFixed(1)}%</b>`)+mrow(200,`at ${th.toFixed(0)}° (cos ${Math.cos(th*Math.PI/180).toFixed(2)})`,`<b>${(R*100).toFixed(1)}%</b> reflects · ${((1-R)*100).toFixed(1)}% refracts`)
        +`<div style="font-size:14px;color:var(--mute);margin-top:4px">At 90° (grazing) every material reflects 100%.</div>`;
      if(html!==last){ $("slRead").innerHTML=html; last=html; } } }; })();

/* ---------- Dielectric::Scatter ---------- */
A.dielscatter=(()=>{ const cv=$("dlCv"), pt=ptView(cv), tip=$("dlTip"); let ior=1.5;
  const IDLE="Hover a line. Each hit picks <b>reflect</b> or <b>refract</b> at random; averaged over many samples you get the right mix of both.";
  codeTips($("dsCode2"),tip,[
    [1,2,"<span class='k'>Dielectric::Scatter</span>The body lives in <b>Material.cpp</b>. The constructor kept <code>m_refractiveIndex</code> at 1 or more."],
    [4,4,"<span class='k'>normalize</span>The cosine below comes from a dot product, which needs a unit vector."],
    [5,7,"<span class='k'>frontFace</span>Sphere normals always point out. Against the normal (dot &lt; 0) means entering the object."],
    [8,10,"<span class='k'>entering or leaving?</span>Entering, from air (1.0) into glass: ratio = 1 / index. Leaving: flip the normal, ratio = index. The ratio is n₁ / n₂."],
    [12,14,"<span class='k'>cos θ and sin θ</span>The angle between the ray and the normal. The clamp guards against rounding just past 1."],
    [16,17,"<span class='k'>total internal reflection</span>Snell would need sin θ₂ = ratio · sin θ above 1: impossible, so the ray must reflect."],
    [19,28,"<span class='k'>reflect or refract</span>Reflect with probability <b>Reflectance</b> (Schlick, from the last slide), otherwise refract. <code>Random::GetFloat()</code> is 0 to 1; <code>glm::refract</code> applies Snell's law."],
    [30,31,"<span class='k'>scattered</span>Reflecting or refracting a unit vector gives a unit vector, so no normalize here."],
    [32,32,"<span class='k'>attenuation</span>Clear glass absorbs nothing. A tinted albedo makes colored glass."],
    [33,33,"<span class='k'>return true</span>Glass always passes the ray on, one way or the other."]],IDLE);
  const set=tabs($("dlBtns"),k=>ior=+k);
  return { enter(){ ior=1.5; set("1.5"); tip.innerHTML=IDLE; },
    tick(){ pt.tick({spheres:[{c:[0,1,0],r:1,alb:[1,1,1],m:2,ior},{c:[-1.5,.6,-2.2],r:.6,alb:[.85,.15,.12],m:0},{c:[1.6,.7,-2.6],r:.7,alb:[.15,.35,.85],m:0}],depth:12,eye:[0,1.4,5.2],target:[0,.85,0],fov:40});
      $("dlCap").textContent=`ior ${ior} · `+sppTxt(pt.frame); } }; })();

/* ---------- emissive: a sphere that lights the room ---------- */
A.emissive=(()=>{ const cv=$("emCv"), pt=ptView(cv), COL={warm:[1,.6,.25],cool:[.4,.7,1],pink:[1,.3,.7]}; let I=4, col="warm";
  const iS=slider("emI",v=>v.toFixed(1),v=>I=v), set=tabs($("emCol"),k=>col=k);
  return { enter(){ iS.set(4); col="warm"; set("warm"); },
    tick(){ pt.tick({spheres:[{c:[0,.8,0],r:.8,alb:COL[col],m:3,emit:I},{c:[-1.9,.7,.5],r:.7,alb:[.8,.8,.8],m:0},{c:[1.9,.7,.5],r:.7,alb:[.9,.9,.9],m:1,fuzz:.05}],sky:.02,chk:0,depth:8,eye:[0,1.6,5.6],target:[0,.7,0],fov:42});
      $("emCap").textContent=`intensity ${I.toFixed(1)} · `+sppTxt(pt.frame); } }; })();

/* ---------- Emissive.h + every material together ---------- */
A.emissivecode=(()=>{ const cv=$("ecCv"), pt=ptView(cv), tip=$("ecTip"); let sky=.35;
  const IDLE="Hover a line. A light is just a material whose <b>Scatter</b> says no.";
  codeTips($("ecCode"),tip,[
    [1,1,"<span class='k'>: public Material</span>A light is just another material."],
    [4,7,"<span class='k'>intensity</span>Multiplies the color. Above 1 it's brighter than white: enough light to brighten the room."],
    [9,11,"<span class='k'>Scatter returns false</span>A light doesn't bounce the ray. The path ends here, so attenuation is never filled in."],
    [13,13,"<span class='k'>GetEmission</span>The light it gives off: its color times its intensity."]],IDLE);
  codeTips($("ecTrace"),tip,[
    [1,4,"<span class='k'>bounce</span>Lambertian, Metal and Dielectric return true: keep tracing."],
    [6,8,"<span class='k'>GetEmission</span>Scatter returned false. Emissive returns its light; every other material returns black (a fuzzy metal ray that went under the surface)."]],IDLE);
  const sS=slider("ecS",v=>v.toFixed(2),v=>sky=v);
  return { enter(){ sS.set(.35); tip.innerHTML=IDLE; },
    tick(){ pt.tick({spheres:[{c:[-2.4,.7,0],r:.7,alb:[.8,.2,.15],m:0},{c:[-.8,.8,0],r:.8,alb:[.9,.9,.9],m:1,fuzz:.02},{c:[.85,.8,.3],r:.8,alb:[1,1,1],m:2,ior:1.5},{c:[2.4,.7,0],r:.7,alb:[1,.75,.35],m:3,emit:5}],sky,depth:10,eye:[0,1.6,6.2],target:[0,.7,0],fov:45});
      $("ecCap").textContent=`sky ${sky.toFixed(2)} · `+sppTxt(pt.frame); } }; })();

/* ---------- navigation ---------- */
const countEl=$("count"), prog=$("progress");
/*LIVE_CORE*/

function go(i,fromHash){
  i=Math.max(0,Math.min(slides.length-1,i));
  const capS=liveCap(); if(i>capS){ if(cur>=capS) toast("Waiting for your instructor…"); i=capS; }
  if(i===cur) return;
  const dir=i>cur?1:-1;
  if(cur>=0) slides[cur].classList.remove("active");
  cur=i; const s=slides[cur]; s.classList.add("active");
  s.querySelectorAll("canvas").forEach(fitCanvas);
  const a=A[s.dataset.id]; if(a&&a.enter) a.enter(dir);
  countEl.textContent=`${cur+1} / ${slides.length}`; prog.style.width=((cur+1)/slides.length*100)+"%";
  if(!fromHash){ try{ history.replaceState(null,"","#s"+(cur+1)); }catch(e){} }
  if(Live.role==="presenter"&&Live.locked) pushLive();
  if(Live.role!=="solo") renderLive();
}
function fromHash(){ const m=/^#s(\d+)$/.exec(location.hash); go(m?+m[1]-1:0,true); }
addEventListener("hashchange",fromHash);
function advance(){ const a=A[slides[cur].dataset.id]; if(a&&a.step&&a.step()) return; go(cur+1); }
function retreat(){ const a=A[slides[cur].dataset.id]; if(a&&a.back&&a.back()) return; go(cur-1); }
$("prev").onclick=retreat; $("next").onclick=advance;
function toggleFS(){ try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(()=>{}); }catch(e){} }
$("fs").onclick=toggleFS;
addEventListener("keydown",e=>{
  if(e.target.tagName==="INPUT") return;
  const k=e.key;
  if(["ArrowRight","PageDown"].includes(k)||(k===" "&&e.target.tagName!=="BUTTON")){ advance(); e.preventDefault(); }
  else if(["ArrowLeft","PageUp"].includes(k)){ retreat(); e.preventDefault(); }
  else if(k==="Home") go(0); else if(k==="End") go(slides.length-1);
  else if(k==="f"||k==="F") toggleFS();
});
let sx=null; stage.addEventListener("touchstart",e=>{ if(e.target.closest("input,button,svg,canvas,table,.grabbable,pre")) return; sx=e.touches[0].clientX; },{passive:true});
stage.addEventListener("touchend",e=>{ if(sx===null) return; const dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>60) (dx<0?advance:retreat)(); sx=null; });
addEventListener("resize",fitStage);
fitStage(); fromHash(); claudeAdapter();
let last=performance.now();
function loop(now){ const dt=Math.min(100,now-last); last=now; const s=slides[cur], a=s&&A[s.dataset.id]; if(a&&a.tick){ try{ a.tick(dt,now); }catch(err){ console.error(err); } } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
})();
