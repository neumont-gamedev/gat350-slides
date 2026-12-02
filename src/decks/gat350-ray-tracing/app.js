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
  const SETTER={[gl.FLOAT]:"uniform1f",[gl.FLOAT_VEC2]:"uniform2fv",[gl.FLOAT_VEC3]:"uniform3fv",[gl.INT]:"uniform1i",[gl.BOOL]:"uniform1i",[gl.SAMPLER_2D]:"uniform1i"};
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
$("rcChips").innerHTML=["rasterization","ray tracing","object order","image order","shadow ray","reflection ray","refraction ray","P(t) = o + t·d","backward ray tracing","view plane","nearest hit","recursion · max depth","Whitted (1980)","distributed (1984)","path tracing (1986)","samples per pixel","Ray: origin + direction","SDL_Color 0–255","vec3 color 0.0–1.0","clamp × 255","framebuffer","y * width + x","pitch","lowerLeft","pixel → uv","one ray per pixel","aspect ratio"]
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
const KW=new Set("struct class public private return void const static if else for while true false nullptr bool int float auto operator inline sizeof using default this constexpr typedef throw".split(" "));
const TY=/^(Uint8|Ray|Camera|Framebuffer|Renderer|vec2|vec3|vec4|vector|SDL_[A-Z][A-Za-z]*[a-z][A-Za-z]*)$/;
function highlight(src){
  return src.split("\n").map(line=>{
    let out="", m; const re=/(\/\/.*$)|("[^"]*")|(\b0x[0-9A-Fa-f]+\b|\b\d+(?:\.\d+)?f?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^A-Za-z0-9_"\/]+|\/)/g;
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
  tipEl.innerHTML=idle;
  pre._lines.forEach((l,i)=>{
    const n=i+1, cands=tips.filter(t=>n>=t[0]&&n<=t[1]).sort((p,q)=>(p[1]-p[0])-(q[1]-q[0]));
    if(!cands.length) return;
    l.classList.add("hov");
    l.addEventListener("mouseenter",()=>{ const t=cands[0]; hlLines(pre,[[t[0],t[1]]]); tipEl.innerHTML=t[2]; });
  });
  pre.addEventListener("mouseleave",()=>{ hlLines(pre,[]); tipEl.innerHTML=idle; });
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
