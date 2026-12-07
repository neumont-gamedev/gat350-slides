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

/* ---------- code listings: highlight + line helpers ---------- */
const KW=new Set("struct class public private return void const static if else for while true false nullptr cbuffer register in out bool int uint float float2 float3 float4 float3x3 float4x4 auto".split(" "));
const TY=/^(Uint32|Texture2D|SamplerState|SDL_[A-Z][A-Za-z]*[a-z][A-Za-z]*|Input|Output|RenderTarget|SamplerComparisonState|Object|Frame|Material)$/;
function esc(s){ return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function highlight(src){
  return src.split("\n").map(line=>{
    let out="", m; const re=/(\/\/.*$)|("[^"]*")|(\b0x[0-9A-Fa-f]+\b|\b\d+(?:\.\d+)?f?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^A-Za-z0-9_"\/]+|\/)/g;
    while((m=re.exec(line))){
      if(m[1]) out+=`<span class="c">${esc(m[1])}</span>`;
      else if(m[2]) out+=`<span class="s">${esc(m[2])}</span>`;
      else if(m[3]) out+=`<span class="nu">${m[3]}</span>`;
      else if(m[4]){ const w=m[4], next=line.slice(re.lastIndex).trimStart()[0];
        if(KW.has(w)) out+=`<span class="kw">${w}</span>`;
        else if(/^(SV_\w+|TEXCOORD\d)$/.test(w)) out+=`<span class="sem">${w}</span>`;
        else if(/^SDL_[A-Z0-9_]+$/.test(w)) out+=`<span class="k2">${w}</span>`;
        else if(TY.test(w)) out+=`<span class="ty">${w}</span>`;
        else if(next==="(") out+=`<span class="fn">${w}</span>`;
        else out+=w; }
      else out+=esc(m[5]);
    }
    return `<span class="ln">${out||" "}</span>`;
  }).join("");
}
function setCode(pre,src){ pre.innerHTML=highlight(src); pre._lines=[...pre.querySelectorAll(".ln")]; }
document.querySelectorAll("pre.src[data-code]").forEach(p=>setCode(p,$(p.dataset.code).textContent));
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
// a step-through code slide: steps = [{lines:[[a,b]], tip:html}], optional pipe of nodes and an onStep callback
function codeSteps(id,{pre,tip,pipe,steps,onStep}){
  let k=0; const nodes=pipe?[...pipe.querySelectorAll(".pnode")]:[];
  function show(){ const s=steps[k]; hlLines(pre,s.lines); tip.innerHTML=s.tip;
    nodes.forEach((n,i)=>{ const on=s.node!=null?i===s.node:i===k; n.classList.toggle("on",on); n.classList.toggle("done",s.node!=null?i<s.node:i<k); });
    if(onStep) onStep(k); }
  A[id]={ enter(d){ k=d<0?steps.length-1:0; show(); },
    step(){ if(k>=steps.length-1) return false; k++; show(); return true; },
    back(){ if(k<=0) return false; k--; show(); return true; } };
  return ()=>k;
}


/* ---------- tiny mat4 / vec3 library (column-major, like glm) ---------- */
const V3={ sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm:a=>{ const l=Math.hypot(...a)||1; return a.map(v=>v/l); } };
const M4={
  id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; },
  persp(fy,asp,n,f){ const t=1/Math.tan(fy/2), o=new Float32Array(16); o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
  ortho(l,r,b,t,n,f){ const o=M4.id(); o[0]=2/(r-l); o[5]=2/(t-b); o[10]=-2/(f-n); o[12]=-(r+l)/(r-l); o[13]=-(t+b)/(t-b); o[14]=-(f+n)/(f-n); return o; },
  lookAt(e,c,up){ const z=V3.norm(V3.sub(e,c)), x=V3.norm(V3.cross(up,z)), y=V3.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1]); },
  T(x,y,z){ const o=M4.id(); o[12]=x; o[13]=y; o[14]=z; return o; },
  S(x,y=x,z=x){ const o=M4.id(); o[0]=x; o[5]=y; o[10]=z; return o; },
  RY(a){ const c=Math.cos(a), s=Math.sin(a), o=M4.id(); o[0]=c; o[2]=-s; o[8]=s; o[10]=c; return o; },
  chain:(...ms)=>ms.reduce((a,b)=>M4.mul(a,b))
};
// world point -> canvas pixels (null if behind the camera)
function proj(VP,p,w,h){ const c=[0,1,2,3].map(r=>VP[r]*p[0]+VP[4+r]*p[1]+VP[8+r]*p[2]+VP[12+r]); if(c[3]<=.01) return null; return [(c[0]/c[3]*.5+.5)*w,(1-(c[1]/c[3]*.5+.5))*h]; }
function clip4(VP,p){ return [0,1,2,3].map(r=>VP[r]*p[0]+VP[4+r]*p[1]+VP[8+r]*p[2]+VP[12+r]); }
function line3(x,VP,a,b,w,h,col,lw=2,dash){ let A=clip4(VP,a), B=clip4(VP,b); const e=.05;
  if(A[3]<e&&B[3]<e) return; if(A[3]<e||B[3]<e){ const t=(e-A[3])/(B[3]-A[3]), M=A.map((v,i)=>v+(B[i]-v)*t); if(A[3]<e) A=M; else B=M; }
  const sc=c=>[(c[0]/c[3]*.5+.5)*w,(1-(c[1]/c[3]*.5+.5))*h];
  x.strokeStyle=col; x.lineWidth=lw; x.setLineDash(dash||[]); x.beginPath(); x.moveTo(...sc(A)); x.lineTo(...sc(B)); x.stroke(); x.setLineDash([]); }
// the 12 edges of a box given its 8 corners (index bits: x, y, far)
function box3(x,VP,C,w,h,col,lw){ for(let i=0;i<8;i++) for(const b of [1,2,4]) if(!(i&b)) line3(x,VP,C[i],C[i|b],w,h,col,lw); }

/* ---------- one shared WebGL2 context, copied into each demo's 2D canvas ---------- */
const GL=(()=>{
  const cv=document.createElement("canvas");
  const gl=cv.getContext("webgl2",{antialias:true,preserveDrawingBuffer:true,alpha:false});
  if(!gl){ console.warn("WebGL2 not available"); return null; }
  const SETTER={[gl.FLOAT]:"uniform1f",[gl.FLOAT_VEC2]:"uniform2fv",[gl.FLOAT_VEC3]:"uniform3fv",[gl.FLOAT_VEC4]:"uniform4fv",[gl.INT]:"uniform1i",[gl.BOOL]:"uniform1i",[gl.SAMPLER_2D]:"uniform1i"};
  function program(vs,fs){
    const p=gl.createProgram();
    for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){ const sh=gl.createShader(t); gl.shaderSource(sh,"#version 300 es\nprecision highp float;\nprecision highp int;\n"+s); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p,sh); }
    gl.bindAttribLocation(p,0,"aPos"); gl.bindAttribLocation(p,1,"aUV"); gl.bindAttribLocation(p,2,"aNrm");
    gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U={}; for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){ const a=gl.getActiveUniform(p,i); U[a.name]={loc:gl.getUniformLocation(p,a.name),type:a.type}; }
    return {p,U};
  }
  function use(pr,u){ gl.useProgram(pr.p); for(const k in u){ const e=pr.U[k]; if(!e) continue; const v=u[k];
    if(e.type===gl.FLOAT_MAT4) gl.uniformMatrix4fv(e.loc,false,v); else gl[SETTER[e.type]](e.loc,typeof v==="boolean"?+v:v); } }
  function mesh(d){
    const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
    [[0,d.pos,3],[1,d.uv,2],[2,d.nrm,3]].forEach(([loc,arr,n])=>{ if(!arr) return; const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,n,gl.FLOAT,false,0,0); });
    const ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(d.idx),gl.STATIC_DRAW);
    gl.bindVertexArray(null); return {vao,count:d.idx.length};
  }
  function draw(m){ gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0); }
  const empty=gl.createVertexArray();
  function fullscreen(){ gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES,0,3); }
  function bind(unit,t){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.bindSampler(unit,null); }
  // the shadow map: a depth-only target (like D32_FLOAT with DEPTH_STENCIL_TARGET | SAMPLER)
  function depthTarget(){ const o={fbo:gl.createFramebuffer(),tex:gl.createTexture(),n:0};
    o.size=n=>{ if(o.n===n) return; o.n=n;
      gl.bindTexture(gl.TEXTURE_2D,o.tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT32F,n,n,0,gl.DEPTH_COMPONENT,gl.FLOAT,null);
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
      gl.bindFramebuffer(gl.FRAMEBUFFER,o.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,o.tex,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); };
    return o; }
  function depthPass(t){ gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo); gl.viewport(0,0,t.n,t.n); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); }
  let cw=1, ch=1;
  function pass(clear){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cw,ch);
    gl.clearColor(clear[0],clear[1],clear[2],1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); }
  function render(targetCanvas,fn){
    fitCanvas(targetCanvas); const w=targetCanvas.width, h=targetCanvas.height; if(w<2||h<2) return false;
    if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; } cw=w; ch=h;
    fn(w,h);
    const x=targetCanvas.getContext("2d"); x.setTransform(1,0,0,1,0,0); x.drawImage(cv,0,0); return true;
  }
  return {gl,program,use,mesh,draw,fullscreen,bind,depthTarget,depthPass,pass,render};
})();

/* meshes */
function cubeData(){ const pos=[],uv=[],nrm=[],idx=[];
  const F=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
  F.forEach(([n,u,v])=>{ const b=pos.length/3;
    for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ pos.push(n[0]+u[0]*a+v[0]*c,n[1]+u[1]*a+v[1]*c,n[2]+u[2]*a+v[2]*c); uv.push((a+1)/2,(1-c)/2); nrm.push(...n); }
    idx.push(b,b+1,b+2,b,b+2,b+3); });
  return {pos,uv,nrm,idx}; }
function planeData(){ return {pos:[-1,0,-1, 1,0,-1, 1,0,1, -1,0,1], uv:[0,0,1,0,1,1,0,1], nrm:[0,1,0,0,1,0,0,1,0,0,1,0], idx:[0,1,2,0,2,3]}; }
function sphereData(R=1,la=28,lo=48){
  const pos=[],uv=[],nrm=[],idx=[];
  for(let i=0;i<=la;i++){ const th=i/la*Math.PI; for(let j=0;j<=lo;j++){ const ph=j/lo*Math.PI*2; const n=[Math.sin(th)*Math.sin(ph),Math.cos(th),Math.sin(th)*Math.cos(ph)];
    pos.push(...n.map(v=>v*R)); nrm.push(...n); uv.push(j/lo,i/la); } }
  for(let i=0;i<la;i++) for(let j=0;j<lo;j++){ const a=i*(lo+1)+j, b=a+lo+1; idx.push(a,b,a+1,a+1,b,b+1); }
  return {pos,uv,nrm,idx};
}

/* ---------- shaders: the same math as the HLSL on the slides ---------- */
const MESH={}, P={};
const SRC={
  depthV:`in vec3 aPos; uniform mat4 uModel, uLVP; void main(){ gl_Position=uLVP*uModel*vec4(aPos,1.); }`,
  depthF:`out vec4 o; void main(){ o=vec4(1.); }`,
  sceneV:`in vec3 aPos; in vec2 aUV; in vec3 aNrm; uniform mat4 uModel, uVP, uLVP; out vec3 vN; out vec3 vW; out vec4 vL;
    void main(){ vec4 w=uModel*vec4(aPos,1.); vW=w.xyz; vN=mat3(uModel)*aNrm; vL=uLVP*w; gl_Position=uVP*w; }`,
  // uMode: 0 lit · 1 pixel depth from the light · 2 stored depth · 3 shadow test
  sceneF:`in vec3 vN; in vec3 vW; in vec4 vL; uniform vec3 uColor, uLightDir; uniform sampler2D uShadow; uniform float uBias, uTexel;
    uniform int uSlope, uPCF, uOn, uMode, uChk, uBoxTint; out vec4 o;
    void main(){
      vec3 n=normalize(vN); float nd=max(dot(n,normalize(-uLightDir)),0.);
      vec3 p=vL.xyz/vL.w; vec2 uv=p.xy*.5+.5; float z=p.z*.5+.5;
      bool inside=uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.&&z<=1.;
      float bias=uSlope==1?max(uBias*(1.-nd),uBias*.1):uBias;
      float lit=1.;
      if(uOn==1&&inside){ float s=0.,c=0.;
        for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ if(abs(x)>uPCF||abs(y)>uPCF) continue;
          float st=texture(uShadow,uv+vec2(x,y)*uTexel).r; s+=(z-bias>st)?0.:1.; c+=1.; }
        lit=s/c; }
      vec3 base=uColor; if(uChk==1){ float k=mod(floor(vW.x)+floor(vW.z),2.); base*=k<.5?1.:.86; }
      vec3 col=base*(.3+.72*nd*lit);
      if(uBoxTint==1&&!inside) col*=vec3(.45,.55,1.);
      if(uMode==1) col=vec3(z);
      else if(uMode==2) col=vec3(inside?texture(uShadow,uv).r:1.);
      else if(uMode==3) col=mix(vec3(.9,.28,.22),vec3(.93,.9,.84),lit);
      o=vec4(col,1.); }`,
  fsV:`out vec2 vUV; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=p; gl_Position=vec4(p*2.-1.,0.,1.); }`,
  dviewF:`in vec2 vUV; uniform sampler2D uTex; out vec4 o; void main(){ float d=texture(uTex,vUV).r; o=vec4(vec3(d),1.); }`
};
if(GL){
  try{
    P.depth=GL.program(SRC.depthV,SRC.depthF); P.scene=GL.program(SRC.sceneV,SRC.sceneF); P.dview=GL.program(SRC.fsV,SRC.dviewF);
    MESH.cube=GL.mesh(cubeData()); MESH.plane=GL.mesh(planeData()); MESH.sphere=GL.mesh(sphereData());
  }catch(e){ console.error(e); }
}
function noGL(cv,msg="This demo needs WebGL2."){ const x=ctxOf(cv); x.fillStyle="#0d0d0f"; x.fillRect(0,0,cv.offsetWidth,cv.offsetHeight); label(x,msg,cv.offsetWidth/2,cv.offsetHeight/2,MUTE,18,"center"); }
function orbit(el,st,{minP=-1.35,maxP=-.12,k=.008}={}){
  let last=null;
  el.addEventListener("pointerdown",e=>{ last=[e.clientX,e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove",e=>{ if(!last) return; st.yaw+=(e.clientX-last[0])*k; st.pitch=clamp(st.pitch+(e.clientY-last[1])*k,minP,maxP); last=[e.clientX,e.clientY]; });
  el.addEventListener("pointerup",()=>last=null); el.addEventListener("pointercancel",()=>last=null);
  return st;
}
function eyeOf(st){ const R=st.r||12, t=st.t||[0,.6,0]; return [t[0]+Math.sin(st.yaw)*Math.cos(st.pitch)*R,t[1]-Math.sin(st.pitch)*R,t[2]+Math.cos(st.yaw)*Math.cos(st.pitch)*R]; }

/* the scene every shadow demo uses */
const SCN=[
  {mesh:"plane",m:M4.S(9,1,9),c:[.66,.64,.6],chk:1},
  {mesh:"cube",m:M4.chain(M4.T(-1.7,.8,-.3),M4.RY(.45),M4.S(.8)),c:[.88,.32,.27]},
  {mesh:"sphere",m:M4.chain(M4.T(1.5,1,.8),M4.S(1)),c:[.36,.6,.95]},
  {mesh:"cube",m:M4.chain(M4.T(.4,1.7,-2.4),M4.S(.32,1.7,.32)),c:[1,.78,.1]},
  {mesh:"cube",m:M4.chain(M4.T(2.9,.4,-1.6),M4.RY(-.3),M4.S(.4)),c:[.4,.82,.52]},
  {mesh:"sphere",m:M4.chain(M4.T(-3.2,.5,2.3),M4.S(.5)),c:[.7,.55,1]}
];
const NEAR=6, FAR=30, DIST=18;
// a directional light: az, el in radians. d = the way the light travels
function lightOf(az,el,size){ const d=[-Math.cos(el)*Math.sin(az),-Math.sin(el),-Math.cos(el)*Math.cos(az)], C=[0,.8,0], eye=V3.sub(C,V3.mul(d,DIST));
  const LV=M4.lookAt(eye,C,[0,1,0]); return {d,eye,C,size,LVP:M4.mul(M4.ortho(-size,size,-size,size,NEAR,FAR),LV)}; }
// the 8 corners of the light's box, in world space
function lightBox(L){ const z=V3.norm(V3.sub(L.eye,L.C)), x=V3.norm(V3.cross([0,1,0],z)), y=V3.cross(z,x), out=[];
  for(let i=0;i<8;i++){ const sx=i&1?1:-1, sy=i&2?1:-1, dd=i&4?FAR:NEAR; out.push(V3.add(V3.add(V3.add(L.eye,V3.mul(x,sx*L.size)),V3.mul(y,sy*L.size)),V3.mul(z,-dd))); }
  return out; }
const SH={t:null};
// pass 1 into the shared shadow map, pass 2 into canvas cv. o: {az, el, size, res, bias, slope, pcf, on, mode, boxTint, eye, target, fov, VP(w,h)}
function shadowFrame(cv,o){
  if(!GL||!P.scene){ noGL(cv); return null; }
  if(!SH.t) SH.t=GL.depthTarget();
  const L=lightOf(o.az,o.el,o.size||9); let VP=null, w=0, h=0;
  const ok=GL.render(cv,(W,H)=>{ w=cv.offsetWidth; h=cv.offsetHeight;
    SH.t.size(o.res||2048); GL.depthPass(SH.t);
    SCN.forEach(it=>{ GL.use(P.depth,{uModel:it.m,uLVP:L.LVP}); GL.draw(MESH[it.mesh]); });
    GL.pass([.07,.07,.085]);
    VP=o.VP?o.VP(W,H):M4.mul(M4.persp(o.fov||.75,W/H,.1,80),M4.lookAt(o.eye,o.target||[0,.6,0],[0,1,0]));
    GL.bind(0,SH.t.tex);
    const u={uVP:VP,uLVP:L.LVP,uLightDir:L.d,uShadow:0,uBias:o.bias==null?.002:o.bias,uSlope:o.slope?1:0,uPCF:o.pcf||0,uOn:o.on===false?0:1,uMode:o.mode||0,uTexel:1/(o.res||2048),uBoxTint:o.boxTint?1:0};
    SCN.forEach(it=>{ GL.use(P.scene,{...u,uModel:it.m,uColor:it.c,uChk:it.chk||0}); GL.draw(MESH[it.mesh]); });
  });
  return ok?{VP,L,w,h}:null;
}
// show the shadow map itself (call right after shadowFrame)
function depthView(cv){ if(!GL||!SH.t||!P.dview) return; GL.render(cv,()=>{ GL.pass([0,0,0]); GL.gl.disable(GL.gl.DEPTH_TEST); GL.bind(0,SH.t.tex); GL.use(P.dview,{uTex:0}); GL.fullscreen(); }); }
const deg=d=>d*Math.PI/180;

/* ---------- title + recap backgrounds: the light circles the scene ---------- */
function bgScene(id){ const cv=$(id); let t=0;
  return { enter(){ t=0; }, tick(dt){ t+=dt/1000; const st={yaw:.5+t*.05,pitch:-.5,r:12.5}; shadowFrame(cv,{az:t*.35,el:deg(42),res:2048,bias:.005,slope:1,pcf:1,eye:eyeOf(st),fov:.7}); } }; }
A.title=bgScene("tiBg");
A.recap=(()=>{ const b=bgScene("rcBg");
  $("rcChips").innerHTML=["projection","perspective","orthographic","projection matrix","clip space","NDC","divide by w","z from 0 to 1","shadow map","depth texture","D32_FLOAT","two passes","directional light","orthographic shadow box","lightViewProjection","NDC → UV","flip y","depth compare","shadow acne","bias","slope-scaled bias","peter panning","resolution","PCF"].map(t=>`<span class="tag t-y">${t}</span>`).join("");
  return b; })();

/* ---------- 2: projection, seen from the side ---------- */
A.projection=(()=>{ const cv=$("prCv"); let mode=0, drag=-1;
  const OBJ=[{z:3,y:-1.4,r:.55,c:RED},{z:5.6,y:.3,r:.55,c:Y},{z:8.6,y:1.6,r:.55,c:BLUE}], ZP=1.7;
  const set=tabs($("prBtns"),k=>mode=+k);
  let G=null;
  cv.addEventListener("pointerdown",e=>{ if(!G) return; const [mx,my]=localXY(e,cv); let best=-1, bd=40; OBJ.forEach((o,i)=>{ const d=Math.hypot(mx-G.X(o.z),my-G.Yw(o.y)); if(d<bd){ bd=d; best=i; } }); drag=best; if(best>=0) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove",e=>{ if(drag<0||!G) return; const [mx]=localXY(e,cv); OBJ[drag].z=clamp((mx-G.x0)/G.s,2.4,9.6); });
  cv.addEventListener("pointerup",()=>drag=-1);
  return { enter(){ mode=0; set("0"); OBJ[0].z=3; OBJ[1].z=5.6; OBJ[2].z=8.6; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const x0=60, sw=W*.64, s=(sw-x0)/10, y0=H*.5, X=z=>x0+z*s, Yw=y=>y0-y*s; G={x0,s,X,Yw};
      const hp=mode?2.4:ZP*.62, xp=X(ZP);
      // frustum or box
      x.setLineDash([6,6]); x.strokeStyle="#4a4a52"; x.lineWidth=1.5; x.beginPath();
      if(mode){ x.moveTo(xp,Yw(hp)); x.lineTo(X(10),Yw(hp)); x.moveTo(xp,Yw(-hp)); x.lineTo(X(10),Yw(-hp)); }
      else { x.moveTo(x0,y0); x.lineTo(X(10),Yw(hp/ZP*10)); x.moveTo(x0,y0); x.lineTo(X(10),Yw(-hp/ZP*10)); }
      x.stroke(); x.setLineDash([]);
      // the view plane
      x.strokeStyle=Y; x.lineWidth=4; x.beginPath(); x.moveTo(xp,Yw(hp)); x.lineTo(xp,Yw(-hp)); x.stroke(); label(x,"view plane",xp,Yw(hp)-12,Y,13,"center");
      // projection lines
      OBJ.forEach(o=>{ [o.y+o.r,o.y-o.r].forEach(yy=>{ const py=mode?yy:yy*ZP/o.z; x.strokeStyle=o.c+"88"; x.lineWidth=1.5; x.beginPath(); x.moveTo(X(o.z),Yw(yy)); if(mode) x.lineTo(xp,Yw(py)); else { x.lineTo(x0,y0); } x.stroke(); }); });
      OBJ.forEach(o=>{ dot(x,X(o.z),Yw(o.y),o.r*s,o.c); const py1=mode?o.y+o.r:(o.y+o.r)*ZP/o.z, py2=mode?o.y-o.r:(o.y-o.r)*ZP/o.z; x.strokeStyle=o.c; x.lineWidth=7; x.lineCap="round"; x.beginPath(); x.moveTo(xp,Yw(py1)); x.lineTo(xp,Yw(py2)); x.stroke(); });
      // the eye
      if(!mode){ dot(x,x0,y0,8,INK); label(x,"eye",x0-6,y0+28,MUTE,14,"left"); } else { label(x,"parallel →",x0-20,y0+6,MUTE,14,"left"); }
      // the screen
      const sx=W*.71, sW=W*.26, sH=Math.min(H*.62,sW*1.25), sy=(H-sH)/2; x.fillStyle="#18181c"; x.fillRect(sx,sy,sW,sH); x.strokeStyle=LINE; x.lineWidth=2; x.strokeRect(sx,sy,sW,sH);
      label(x,"on the screen",sx+sW/2,sy-14,MUTE,14,"center");
      const k=sH/2/hp; x.save(); x.beginPath(); x.rect(sx,sy,sW,sH); x.clip();
      OBJ.forEach((o,i)=>{ const py=mode?o.y:o.y*ZP/o.z, pr=mode?o.r:o.r*ZP/o.z; dot(x,sx+sW*(.25+.25*i),sy+sH/2-py*k,pr*k,o.c); });
      x.restore();
      label(x,mode?"same size at every distance":"farther = smaller",sx+sW/2,sy+sH+26,mode?BLUE:Y,15,"center"); } }; })();

/* ---------- 3: the projection matrix, one step at a time ---------- */
A.matrix=(()=>{ const cv=$("pmCv"), nodes=[...$("pmPipe").children]; let k=0, px=1.2, pz=8;
  slider("pmX",v=>v.toFixed(2),v=>px=v); slider("pmZ",v=>v.toFixed(1),v=>pz=v);
  const n=.1, f=100, a=16/9, F=1/Math.tan(deg(30));
  function calc(){ const v=[px,1,-pz], cx=F/a*v[0], cy=F*v[1], cz=f/(n-f)*v[2]+n*f/(n-f), cw=-v[2];
    const nd=[cx/cw,cy/cw,cz/cw], sx=(nd[0]*.5+.5)*1280, sy=(1-(nd[1]*.5+.5))*720; return {v,c:[cx,cy,cz,cw],nd,sx,sy}; }
  const f2=v=>v.toFixed(2);
  function show(){ nodes.forEach((e,i)=>{ e.classList.toggle("on",i===k); e.classList.toggle("done",i<k); }); }
  return { enter(d){ k=d<0?3:0; $("pmX").value=1.2; $("pmZ").value=8; px=1.2; pz=8; $("pmXO").textContent="1.20"; $("pmZO").textContent="8.0"; show(); },
    step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ const r=calc();
      $("pm0").textContent=`(${f2(r.v[0])}, ${f2(r.v[1])}, ${f2(r.v[2])})`;
      $("pm1").textContent=k>=1?`(${f2(r.c[0])}, ${f2(r.c[1])}, ${f2(r.c[2])}, ${f2(r.c[3])})`:"";
      $("pm2").textContent=k>=2?`(${f2(r.nd[0])}, ${f2(r.nd[1])}, ${r.nd[2].toFixed(3)})`:"";
      $("pm3").textContent=k>=3?`(${Math.round(r.sx)}, ${Math.round(r.sy)})`:"";
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const sw=Math.min(W-60,(H-60)*16/9), sh=sw*9/16, ox=(W-sw)/2, oy=(H-sh)/2-6;
      x.fillStyle="#17171b"; x.fillRect(ox,oy,sw,sh); x.strokeStyle=LINE; x.lineWidth=1;
      for(let i=1;i<8;i++){ x.beginPath(); x.moveTo(ox+sw*i/8,oy); x.lineTo(ox+sw*i/8,oy+sh); x.stroke(); }
      for(let i=1;i<4;i++){ x.beginPath(); x.moveTo(ox,oy+sh*i/4); x.lineTo(ox+sw,oy+sh*i/4); x.stroke(); }
      x.strokeStyle="#4a4a52"; x.lineWidth=2; x.strokeRect(ox,oy,sw,sh);
      label(x,"(0, 0)",ox+6,oy+16,MUTE,12); label(x,"(1280, 720)",ox+sw-6,oy+sh-8,MUTE,12,"right");
      const qx=ox+r.sx/1280*sw, qy=oy+r.sy/720*sh, inside=r.sx>=0&&r.sx<=1280&&r.sy>=0&&r.sy<=720;
      if(k>=3){ if(inside){ dot(x,qx,qy,9,Y); label(x,`(${Math.round(r.sx)}, ${Math.round(r.sy)})`,qx+(r.sx>900?-14:14),qy-12,Y,14,r.sx>900?"right":"left"); } else label(x,"off the screen: clipped",ox+sw/2,oy+sh/2,RED,16,"center"); }
      else label(x,"→ to reach the screen",ox+sw/2,oy+sh/2,MUTE,15,"center"); } }; })();

/* ---------- 4: perspective vs orthographic ---------- */
A.persportho=(()=>{ const cv=$("poCv"), inC=$("poIn"); let mode=0, fov=60, size=2.6, near=1.5, far=11; const st=orbit(cv,{yaw:-.95,pitch:-.5,r:21,t:[0,1,1.5]});
  const CAM=[0,1.6,8], TGT=[0,.8,0];
  const set=tabs($("poBtns"),k=>{ mode=+k; ui(); });
  const sF=slider("poFov",v=>v+"°",v=>fov=v), sS=slider("poSize",v=>v.toFixed(1),v=>size=v), sN=slider("poNear",v=>v.toFixed(1),v=>near=v), sR=slider("poFar",v=>v.toFixed(1),v=>far=v);
  function ui(){ $("poFovRow").style.opacity=mode?.35:1; $("poSizeRow").style.opacity=mode?1:.35;
    $("poTip").innerHTML=mode?`<span class="k">orthographic</span>A <b>box</b>: <code>glm::orthoRH_ZO(left, right, bottom, top, near, far)</code>. Every ray is parallel, so a shape is the same size at any distance.`
      :`<span class="k">perspective</span>A <b>frustum</b>, a pyramid with its top cut off: <code>glm::perspectiveRH_ZO(fov, aspect, near, far)</code>. A wider field of view sees more and makes everything smaller.`; }
  function camVP(w,h){ const V=M4.lookAt(CAM,TGT,[0,1,0]), a=w/h; return M4.mul(mode?M4.ortho(-size*a,size*a,-size,size,near,far):M4.persp(deg(fov),a,near,far),V); }
  function corners(a){ const z=V3.norm(V3.sub(CAM,TGT)), x=V3.norm(V3.cross([0,1,0],z)), y=V3.cross(z,x), out=[];
    for(let i=0;i<8;i++){ const d=i&4?far:near, hh=mode?size:Math.tan(deg(fov)/2)*d, hw=hh*a; out.push(V3.add(V3.add(V3.add(CAM,V3.mul(x,(i&1?1:-1)*hw)),V3.mul(y,(i&2?1:-1)*hh)),V3.mul(z,-d))); }
    return out; }
  return { enter(){ mode=0; set("0"); sF.set(60); sS.set(2.6); sN.set(1.5); sR.set(11); ui(); },
    tick(){ const R=shadowFrame(cv,{az:deg(35),el:deg(55),res:2048,bias:.005,slope:1,pcf:1,eye:eyeOf(st),target:st.t,fov:.8});
      shadowFrame(inC,{az:deg(35),el:deg(55),res:2048,bias:.005,slope:1,pcf:1,VP:camVP});
      if(!R) return; const x=ctxOf(cv), C=corners(inC.offsetWidth/inC.offsetHeight||16/9);
      box3(x,R.VP,C,R.w,R.h,Y,2.5); for(let i=0;i<4;i++) line3(x,R.VP,CAM,C[i],R.w,R.h,"rgba(255,194,14,.4)",1.5,[4,5]);
      const e=proj(R.VP,CAM,R.w,R.h); if(e){ dot(x,...e,7,INK); label(x,"camera",e[0]+12,e[1]+5,INK,14); } } }; })();

/* ---------- 5: why shadows ---------- */
A.why=(()=>{ const cv=$("whyCv"); let on=1, az=35; const st=orbit(cv,{yaw:.6,pitch:-.42,r:12});
  const set=tabs($("whyBtns"),k=>on=+k); const sA=slider("whyAz",v=>v+"°",v=>az=v);
  return { enter(){ on=0; set("0"); sA.set(35); st.yaw=.6; st.pitch=-.42; },
    tick(){ shadowFrame(cv,{az:deg(az),el:deg(45),res:2048,bias:.005,slope:1,pcf:1,on:!!on,eye:eyeOf(st)}); $("whyCap").textContent=on?"with shadows":"no shadows: does the sphere touch the floor?"; } }; })();

/* ---------- 6: the idea, in 2D ---------- */
A.idea=(()=>{ const cv=$("idCv"), lis=[...$("idSteps").children]; let k=0, Px=2.6, drag=false, G=null;
  const BOX=[-1.6,0,.1,2.2], dir=V3.norm([1,-1.25,0]).slice(0,2), L0=[-7.5,8.5];
  function hit(o,d){ let best=1e9, what="floor"; // floor y=0
    if(d[1]<0){ const t=-o[1]/d[1]; if(t>0) best=t; }
    // box slab test
    let t0=-1e9, t1=1e9; for(let a=0;a<2;a++){ const lo=a?BOX[1]:BOX[0], hi=a?BOX[3]:BOX[2]; if(Math.abs(d[a])<1e-9){ if(o[a]<lo||o[a]>hi){ t0=1e9; } continue; } let ta=(lo-o[a])/d[a], tb=(hi-o[a])/d[a]; if(ta>tb) [ta,tb]=[tb,ta]; t0=Math.max(t0,ta); t1=Math.min(t1,tb); }
    if(t0<=t1&&t0>0&&t0<best){ best=t0; what="box"; }
    return {t:best,p:[o[0]+d[0]*best,o[1]+d[1]*best],what}; }
  const depthOf=p=>((p[0]-L0[0])*dir[0]+(p[1]-L0[1])*dir[1]); // distance along the light direction
  cv.addEventListener("pointerdown",e=>{ if(!G) return; const [mx,my]=localXY(e,cv); if(Math.abs(my-G.Y(0))<40){ drag=true; cv.setPointerCapture(e.pointerId); Px=clamp(G.ix(mx),-5.6,5.6); } });
  cv.addEventListener("pointermove",e=>{ if(!drag||!G) return; const [mx]=localXY(e,cv); Px=clamp(G.ix(mx),-5.6,5.6); });
  cv.addEventListener("pointerup",()=>drag=false);
  function show(){ lis.forEach((l,i)=>{ l.classList.toggle("on",i===k); l.classList.toggle("done",i<k); }); }
  return { enter(d){ k=d<0?3:0; Px=2.6; show(); },
    step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const s=W/13.5, SX=v=>W/2+v*s, SY=v=>H*.8-v*s; G={Y:SY,ix:mx=>(mx-W/2)/s};
      // floor + box
      x.fillStyle="#2a2a30"; x.fillRect(0,SY(0),W,H-SY(0)); x.fillStyle=RED; x.fillRect(SX(BOX[0]),SY(BOX[3]),(BOX[2]-BOX[0])*s,(BOX[3]-BOX[1])*s);
      // the real shadow region
      const sh=[hit([BOX[0],BOX[3]],dir).p,hit([BOX[2],BOX[3]],dir).p];
      x.fillStyle="rgba(0,0,0,.45)"; x.beginPath(); x.moveTo(SX(BOX[2]),SY(0)); x.lineTo(SX(BOX[2]),SY(BOX[3])); x.lineTo(SX(sh[1][0]),SY(0)); x.closePath(); x.fill();
      // sun
      dot(x,SX(-6),SY(7.2),16,Y); label(x,"light",SX(-6)+24,SY(7.2)+5,Y,15);
      // pass 1: rays from the light plane to the first hit
      const perp=[-dir[1],dir[0]];
      if(k>=0){ for(let i=-7;i<=9;i++){ const o=[L0[0]+perp[0]*i*.8,L0[1]+perp[1]*i*.8], h=hit(o,dir); if(h.t>60) continue;
          x.strokeStyle="rgba(255,194,14,.28)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(SX(o[0]),SY(o[1])); x.lineTo(SX(h.p[0]),SY(h.p[1])); x.stroke(); dot(x,SX(h.p[0]),SY(h.p[1]),3.5,Y); }
        label(x,"depth map: the first surface each ray hits",SX(-6.4),SY(-.75),Y,14); }
      // pass 2
      const P=[Px,0], cam=[5.6,4.6];
      if(k>=1){ x.strokeStyle="#cfcbc2"; x.lineWidth=2; x.setLineDash([6,6]); x.beginPath(); x.moveTo(SX(cam[0]),SY(cam[1])); x.lineTo(SX(P[0]),SY(P[1])); x.stroke(); x.setLineDash([]);
        x.fillStyle=INK; x.beginPath(); x.moveTo(SX(cam[0])+16,SY(cam[1])-10); x.lineTo(SX(cam[0])-6,SY(cam[1])-2); x.lineTo(SX(cam[0])+10,SY(cam[1])+14); x.closePath(); x.fill(); label(x,"camera",SX(cam[0])-12,SY(cam[1])-18,INK,14,"right");
        const o=[P[0]-dir[0]*30,P[1]-dir[1]*30], h=hit(o,dir), C=h.p, blocked=Math.hypot(C[0]-P[0],C[1]-P[1])>.05;
        x.strokeStyle=GREEN; x.lineWidth=2.5; x.beginPath(); x.moveTo(SX(P[0]-dir[0]*9),SY(P[1]-dir[1]*9)); x.lineTo(SX(P[0]),SY(P[1])); x.stroke();
        dot(x,SX(P[0]),SY(P[1]),9,blocked&&k>=3?RED:INK,"#0d0d0f"); label(x,"P",SX(P[0])+10,SY(P[1])+26,INK,17);
        if(blocked){ dot(x,SX(C[0]),SY(C[1]),8,GREEN); label(x,"C",SX(C[0])-24,SY(C[1])-6,GREEN,17); }
        const dC=depthOf(C)/22, dP=depthOf(P)/22;
        let html=`<div class="rw"><span>P = the pixel</span><span>on the floor</span></div>`;
        if(k>=2) html=`<div class="rows"><div class="rw"><span class="cG">depth(C) stored</span><b>${dC.toFixed(2)}</b></div><div class="rw"><span>depth(P) pixel</span><b>${dP.toFixed(2)}</b></div>${k>=3?`<div class="rw"><span>result</span><b style="color:${blocked?"var(--red)":"var(--green)"}">${blocked?"P is farther: shadow":"equal: lit"}</b></div>`:""}</div>`;
        else html=`<div class="rows"><div class="rw"><span>P</span><span>where the camera's pixel lands</span></div><div class="rw"><span class="cG">light ray</span><span>the light's view of P</span></div></div>`;
        $("idRead").innerHTML=html; }
      else $("idRead").innerHTML=`<div class="rows"><div class="rw"><span>pass 1</span><span>only the light's view</span></div></div>`; } }; })();

/* ---------- 7: pass 1, depth from the light ---------- */
A.pass1=(()=>{ const cv=$("p1Cv"), dm=$("p1Dm"); let az=35, el=50; const st=orbit(cv,{yaw:.9,pitch:-.5,r:40,t:[0,0,0]});
  const sA=slider("p1Az",v=>v+"°",v=>az=v), sE=slider("p1El",v=>v+"°",v=>el=v);
  return { enter(){ sA.set(35); sE.set(50); st.yaw=.9; st.pitch=-.55; },
    tick(){ const R=shadowFrame(cv,{az:deg(az),el:deg(el),size:9,res:2048,bias:.005,slope:1,pcf:1,eye:eyeOf(st),target:st.t,fov:.65}); depthView(dm);
      if(!R) return; const x=ctxOf(cv), C=lightBox(R.L); box3(x,R.VP,C,R.w,R.h,Y,2);
      const e=proj(R.VP,R.L.eye,R.w,R.h), c=proj(R.VP,R.L.C,R.w,R.h); if(e&&c){ x.setLineDash([5,6]); x.strokeStyle=Y; x.lineWidth=1.5; x.beginPath(); x.moveTo(...e); x.lineTo(...c); x.stroke(); x.setLineDash([]); dot(x,...e,9,Y); label(x,"light",e[0]+12,e[1]+5,Y,14); } } }; })();

/* ---------- 8: pass 1 code ---------- */
A.pass1code=(()=>{ const tip=$("spTip");
  const IDLE="Hover a line. Pass 1 is a normal render pass with <b>no color target</b>: only the depth is kept.";
  codeTips($("spCode"),tip,[
    [1,10,"<span class='k'>the shadow map</span>A depth texture like the one in the Framebuffer lesson, with one more usage flag."],
    [5,5,"<span class='k'>| SAMPLER</span><code>DEPTH_STENCIL_TARGET</code> lets pass 1 draw depth into it; <code>SAMPLER</code> lets pass 2 read it in a shader. You need both."],
    [6,7,"<span class='k'>2048 × 2048</span>Square and independent of the window. Bigger means sharper shadows (slide 16)."],
    [12,22,"<span class='k'>shadow pipeline</span>Its own shaders and <b>zero color targets</b>. Depth test and write work exactly as in a normal pass."],
    [16,18,"<span class='k'>no color targets</span><code>num_color_targets = 0</code>, but it still has a depth-stencil target in <code>D32_FLOAT</code>, the texture's format."],
    [25,29,"<span class='k'>clear, then STORE</span>Clear to 1.0 (far). <code>STOREOP_STORE</code> keeps the result: pass 2 needs to read it. With <code>DONT_CARE</code> the shadow map could be thrown away."],
    [30,30,"<span class='k'>nullptr, 0</span>No color targets, just the depth target: <code>SDL_BeginGPURenderPass(cmd, nullptr, 0, &amp;depth)</code>."],
    [31,33,"<span class='k'>draw the scene</span>Every object that casts a shadow, with the same vertex buffers as always. End the pass before pass 2 samples the texture."]],IDLE);
  codeTips($("spVert"),tip,[
    [1,11,"<span class='k'>uniforms</span>The same <code>Object</code> and <code>Frame</code> cbuffers as the lit shaders."],
    [13,13,"<span class='k'>position only</span>Depth needs nothing but where the vertex is: no normal, no texture coordinates."],
    [15,16,"<span class='k'>lightViewProjection</span>The light's camera instead of the player's. The rasterizer writes the resulting depth into the shadow map."]],IDLE);
  return { enter(){ tip.innerHTML=IDLE; } }; })();

/* ---------- 9: the light's matrix ---------- */
A.lightmatrix=(()=>{ const cv=$("lmCv"), dm=$("lmDm"), tip=$("lmTip"); let size=9, last=""; const st=orbit(cv,{yaw:.75,pitch:-.5,r:42,t:[0,0,0]});
  const sS=slider("lmS",v=>v.toFixed(1),v=>size=v);
  const IDLE="Drag <b>size</b>. Too small and objects fall outside the box. Too big and each texel covers more of the scene.";
  codeTips($("lmCode"),tip,[
    [1,2,"<span class='k'>direction</span>A directional light (the sun) has no position, only a direction. It travels down and to the side."],
    [4,7,"<span class='k'>lookAt</span>Put an eye 18 units back along the direction, aimed at the scene. Any distance works, as long as the scene is between near and far."],
    [9,12,"<span class='k'>orthoRH_ZO</span>An orthographic box: parallel rays, like the sun's. <code>size</code> is half its width and height. <b>_ZO</b> makes z go from 0 to 1, like SDL3 GPU."],
    [14,15,"<span class='k'>into the uniforms</span>Both shaders read it: pass 1 to draw depth, pass 2 to find each pixel in the shadow map."]],IDLE);
  return { enter(){ sS.set(9); st.yaw=.75; st.pitch=-.62; tip.innerHTML=IDLE; last=""; },
    tick(){ const R=shadowFrame(cv,{az:deg(35),el:deg(50),size,res:2048,bias:.005,slope:1,pcf:0,boxTint:1,eye:eyeOf(st),target:st.t,fov:.75}); depthView(dm);
      if(R){ const x=ctxOf(cv); box3(x,R.VP,lightBox(R.L),R.w,R.h,Y,2); }
      const tex=size*2/2048, html=`<div>the box: <b>${(size*2).toFixed(1)} × ${(size*2).toFixed(1)}</b> units · one texel = <b>${(tex*100).toFixed(1)} cm</b> of the scene</div>`;
      if(html!==last){ $("lmRead").innerHTML=html; last=html; } } }; })();

/* ---------- 10: pass 2, step by step ---------- */
A.pass2=(()=>{ const cv=$("p2Cv"), lis=[...$("p2Steps").children]; let k=0; const st=orbit(cv,{yaw:.6,pitch:-.45,r:12});
  const NOTE=["Black = close to the light, white = far. The <b>same</b> depth the light measured, but now computed for every camera pixel.",
    "Each pixel looks up the shadow map at its own UV. Where something blocks the light, the stored depth is <b>closer</b> (darker) than the pixel's.",
    "<span class='cR'>Red</span>: the pixel is farther than what the light stored. Something is in front of it.",
    "Shadowed pixels lose their direct light and keep only the ambient part."];
  const CAP=["pixel depth from the light","stored depth (shadow map)","the comparison","final image"];
  function show(){ lis.forEach((l,i)=>{ l.classList.toggle("on",i===k); l.classList.toggle("done",i<k); }); $("p2Note").innerHTML=NOTE[k]; $("p2Cap").textContent=CAP[k]; }
  return { enter(d){ k=d<0?3:0; st.yaw=.6; st.pitch=-.45; show(); },
    step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ shadowFrame(cv,{az:deg(35),el:deg(45),res:2048,bias:.005,slope:1,pcf:0,mode:[1,2,3,0][k],eye:eyeOf(st)}); } }; })();

/* ---------- 11: NDC -> UV ---------- */
A.uv=(()=>{ const cv=$("uvCv"); let p=[.4,.5], drag=false, G=null, last="";
  cv.addEventListener("pointerdown",e=>{ if(!G) return; drag=true; cv.setPointerCapture(e.pointerId); mv(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) mv(e); }); cv.addEventListener("pointerup",()=>drag=false);
  function mv(e){ const [mx,my]=localXY(e,cv); p=[clamp((mx-G.ax)/G.S*2-1,-1,1),clamp(1-(my-G.ay)/G.S*2,-1,1)]; }
  return { enter(){ p=[.4,.5]; last=""; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const S=Math.min(W*.38,H*.6), ax=W*.07, ay=(H-S)/2, bx=W-W*.07-S; G={ax,ay,S};
      const sq=(ox,t)=>{ x.fillStyle="#17171b"; x.fillRect(ox,ay,S,S); x.strokeStyle="#4a4a52"; x.lineWidth=2; x.strokeRect(ox,ay,S,S); label(x,t,ox+S/2,ay-18,INK,16,"center"); };
      sq(ax,"NDC (light space)"); sq(bx,"UV (shadow map)");
      // NDC axes
      x.strokeStyle="#33333a"; x.lineWidth=1; x.beginPath(); x.moveTo(ax+S/2,ay); x.lineTo(ax+S/2,ay+S); x.moveTo(ax,ay+S/2); x.lineTo(ax+S,ay+S/2); x.stroke();
      label(x,"(−1, +1)",ax+6,ay+18,MUTE,12); label(x,"(+1, −1)",ax+S-6,ay+S-8,MUTE,12,"right"); arrow2d(x,ax+S/2,ay+S/2,ax+S/2,ay+S/2-40,GREEN,2,9); label(x,"+y",ax+S/2+8,ay+S/2-30,GREEN,13);
      label(x,"(0, 0)",bx+6,ay+18,MUTE,12); label(x,"(1, 1)",bx+S-6,ay+S-8,MUTE,12,"right"); arrow2d(x,bx+20,ay+30,bx+20,ay+70,GREEN,2,9); label(x,"+v",bx+28,ay+60,GREEN,13);
      const uv=[p[0]*.5+.5,-p[1]*.5+.5], P1=[ax+(p[0]*.5+.5)*S,ay+(1-(p[1]*.5+.5))*S], P2=[bx+uv[0]*S,ay+uv[1]*S];
      x.setLineDash([5,6]); x.strokeStyle="rgba(255,194,14,.45)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(...P1); x.lineTo(...P2); x.stroke(); x.setLineDash([]);
      dot(x,...P1,10,Y); dot(x,...P2,10,Y);
      label(x,"same spot in both: the top-left corner is (−1, +1) in NDC and (0, 0) in UV",W/2,ay+S+40,MUTE,14,"center");
      const html=`<div class="rows"><div class="rw"><span>ndc.xy</span><b>(${p[0].toFixed(2)}, ${p[1].toFixed(2)})</b></div><div class="rw"><span>ndc.x × 0.5 + 0.5</span><b>${uv[0].toFixed(2)}</b></div><div class="rw"><span>−ndc.y × 0.5 + 0.5</span><b>${uv[1].toFixed(2)}</b></div></div>`;
      if(html!==last){ $("uvRead").innerHTML=html; last=html; } } }; })();

/* ---------- 12: lit vertex shader ---------- */
A.litvert=(()=>{ const tip=$("lvTip");
  const IDLE="Hover a line. The vertex shader does one extra multiply: the same world position, <b>seen from the light</b>.";
  codeTips($("lvCode"),tip,[
    [3,3,"<span class='k'>uniforms</span>The <code>Object</code> and <code>Frame</code> cbuffers, declared exactly as in the shadow vertex shader."],
    [5,10,"<span class='k'>Input</span>The usual vertex: position, texture coordinates and normal."],
    [12,18,"<span class='k'>Output</span>One new value for the fragment shader: <code>lightPosition</code>. The rasterizer interpolates it across the triangle like any other output."],
    [24,24,"<span class='k'>world position</span>Computed once, used twice."],
    [29,30,"<span class='k'>two matrices</span><code>lightViewProjection</code> gives the position in the shadow map; <code>viewProjection</code> gives the position on the screen. Same point, two cameras."]],IDLE);
  codeTips($("lvFrame"),tip,[
    [3,3,"<span class='k'>existing fields</span>Whatever Frame already holds stays as it is."],
    [4,6,"<span class='k'>new fields</span>The light's matrix and direction. A <code>float3</code> fills 12 of 16 bytes, so add a padding float, and keep the C++ struct in the same order (<code>glm::mat4</code>, <code>glm::vec3</code>, <code>float</code>)."]],IDLE);
  codeTips($("lvBind"),tip,[
    [1,7,"<span class='k'>sampler</span>Nearest filtering: a depth is a measurement, so don't blend it with its neighbors. Clamp, so UVs just outside the map don't wrap to the other side."],
    [9,14,"<span class='k'>slot 1</span>Binding two textures starting at slot 0: the base texture is <code>t0/s0</code>, the shadow map is <code>t1/s1</code> in the fragment shader."]],IDLE);
  return { enter(){ tip.innerHTML=IDLE; } }; })();

/* ---------- 13: lit fragment shader ---------- */
A.litfrag=(()=>{ const cv=$("lfCv"), tip=$("lfTip"); let mode=0; const st=orbit(cv,{yaw:.6,pitch:-.45,r:12});
  const IDLE="Hover a line. The picture shows what that part of the shader computes.";
  const tips=[
    [4,5,"<span class='k'>t1, s1</span>The shadow map. <code>Texture2D&lt;float&gt;</code>: a depth texture has one channel.",0],
    [10,11,"<span class='k'>NDC → UV</span>Divide by w, then map x and y to 0–1 with y flipped (slide 11). This is the pixel's spot in the shadow map.",1],
    [13,14,"<span class='k'>outside the box</span>The light never saw this point, so there's nothing to compare against. Treat it as lit.",0],
    [16,16,"<span class='k'>stored depth</span>What the light saw at this UV in pass 1: the nearest surface along that ray.",2],
    [18,19,"<span class='k'>the test</span><code>ndc.z</code> is this pixel's depth from the light. Farther than the stored depth: something is in front, return 0 (shadow).",3],
    [24,25,"<span class='k'>diffuse</span>The usual Lambert term. <code>-lightDirection</code> points toward the light.",0],
    [27,28,"<span class='k'>bias</span>A small push to stop surfaces shadowing themselves: slides 14 and 15.",3],
    [33,33,"<span class='k'>shadow scales diffuse</span>0 removes the direct light, 1 keeps it. The 0.25 ambient stays, so shadows aren't pitch black.",0]];
  codeTips($("lfCode"),tip,tips.map(t=>t.slice(0,3)),IDLE);
  const CAP=["final image","pixel depth from the light","stored depth","the comparison"];
  $("lfCode")._lines.forEach((l,i)=>{ const n=i+1, t=tips.filter(t=>n>=t[0]&&n<=t[1]).sort((p,q)=>(p[1]-p[0])-(q[1]-q[0]))[0]; if(t) l.addEventListener("mouseenter",()=>mode=t[3]); });
  $("lfCode").addEventListener("mouseleave",()=>mode=0);
  return { enter(){ mode=0; tip.innerHTML=IDLE; },
    tick(){ shadowFrame(cv,{az:deg(35),el:deg(45),res:2048,bias:.005,slope:1,pcf:0,mode:[0,1,2,3][mode],eye:eyeOf(st)}); $("lfCap").textContent=CAP[mode]; } }; })();

/* ---------- 14: shadow acne, in 2D ---------- */
A.acne=(()=>{ const cv=$("acCv"); let el=35, b=0;
  const sE=slider("acEl",v=>v+"°",v=>el=v), sB=slider("acB",v=>v.toFixed(2),v=>b=v);
  return { enter(){ sE.set(35); sB.set(0); },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const a=deg(el), d=[Math.cos(a),-Math.sin(a)], q=[Math.sin(a),Math.cos(a)], tw=1, s=W/9.5, ox=W*.06, oy=H*.72;
      const SX=v=>ox+v*s, SY=v=>oy-v*s;
      // light rays through the texel edges
      const n0=Math.floor(-3), n1=Math.ceil(9.5*Math.sin(a))+3;
      for(let i=n0;i<=n1;i++){ const u=i*tw, xf=u/Math.sin(a); x.strokeStyle="rgba(255,194,14,.16)"; x.lineWidth=1; x.beginPath(); x.moveTo(SX(xf-d[0]*8),SY(-d[1]*8)); x.lineTo(SX(xf),SY(0)); x.stroke(); }
      // the floor, colored by the shadow test
      let bad=0, tot=0;
      for(let xf=0;xf<=9.3;xf+=.02){ const u=xf*Math.sin(a), sd=xf*Math.cos(a), i=Math.floor(u/tw), uc=(i+.5)*tw, xc=uc/Math.sin(a), sc=xc*Math.cos(a), shadow=sd>sc+b*tw*Math.cos(a)/Math.sin(a)*.5;
        tot++; if(shadow) bad++; x.fillStyle=shadow?RED:GREEN; x.fillRect(SX(xf),SY(0),s*.02+1,10); }
      // the stored depth of each texel: a short step across the texel's width
      for(let i=n0;i<=n1;i++){ const uc=(i+.5)*tw, xc=uc/Math.sin(a), sc=xc*Math.cos(a)+b*tw*Math.cos(a)/Math.sin(a)*.5;
        const P0=[q[0]*i*tw+d[0]*sc,q[1]*i*tw+d[1]*sc], P1=[q[0]*(i+1)*tw+d[0]*sc,q[1]*(i+1)*tw+d[1]*sc];
        if(P1[0]<-.5||P0[0]>9.5) continue; x.strokeStyle=Y; x.lineWidth=3; x.beginPath(); x.moveTo(SX(P0[0]),SY(P0[1])); x.lineTo(SX(P1[0]),SY(P1[1])); x.stroke();
        dot(x,SX(xc),SY(0),3,INK); }
      x.fillStyle="#24242a"; x.fillRect(0,SY(0)+10,W,H-SY(0)-10);
      label(x,"yellow: the depth each texel stored (+ bias)",SX(.1),SY(0)+40,Y,14); label(x,"floor: green = lit · red = shadows itself",SX(.1),SY(0)+62,MUTE,14);
      const pct=Math.round(bad/tot*100); $("acCap").textContent=`${pct}% of a fully lit floor in shadow`; } }; })();

/* ---------- 15: bias ---------- */
A.bias=(()=>{ const cv=$("biCv"), tip=$("biTip"); let slope=0, b=0; const st=orbit(cv,{yaw:.35,pitch:-.32,r:7.2,t:[1,.5,.4]});
  const set=tabs($("biBtns"),k=>{ slope=+k; note(); }); const sB=slider("biB",v=>v.toFixed(4),v=>{ b=v; note(); });
  function note(){ tip.innerHTML=b<.0006?`<span class="k">too little</span><b>Acne</b>: the lit floor shadows itself in stripes.`:b>.012?`<span class="k">too much</span><b>Peter panning</b>: the shadow comes loose from the object, which seems to float (like Peter Pan's shadow).`:`<span class="k">about right</span>Clean lit surfaces, and the shadows still touch the objects.${slope?" Slope-scaled bias needs less push on surfaces that face the light.":""}`; }
  return { enter(){ set("0"); slope=0; sB.set(0); st.yaw=.35; st.pitch=-.32; },
    tick(){ shadowFrame(cv,{az:deg(35),el:deg(28),res:1024,bias:b,slope:!!slope,pcf:0,eye:eyeOf(st),target:st.t,fov:.75}); $("biCap").textContent=`bias ${b.toFixed(4)} · ${slope?"slope-scaled":"constant"} · drag to orbit`; } }; })();

/* ---------- 16: resolution ---------- */
A.resolution=(()=>{ const cv=$("reCv"); let n=9, last=""; const st=orbit(cv,{yaw:.35,pitch:-.55,r:6,t:[2.2,.3,-.6]});
  const sN=slider("reN",v=>{ const r=1<<v; return r+" × "+r; },v=>n=v);
  return { enter(){ sN.set(9); st.yaw=.35; st.pitch=-.55; last=""; },
    tick(){ const r=1<<n; shadowFrame(cv,{az:deg(35),el:deg(45),res:r,bias:Math.min(.006*2048/r,.05),slope:1,pcf:0,eye:eyeOf(st),target:st.t,fov:.75});
      const mb=r*r*4/1048576, html=`<div class="rows"><div class="rw"><span>memory (D32_FLOAT)</span><b>${mb<1?(mb*1024).toFixed(0)+" KB":mb.toFixed(mb<10?1:0)+" MB"}</b></div><div class="rw"><span>one texel covers</span><b>${(18/r*100).toFixed(1)} cm</b></div></div>`;
      if(html!==last){ $("reRead").innerHTML=html; last=html; } } }; })();

/* ---------- 17: PCF ---------- */
A.pcf=(()=>{ const cv=$("pcCv"), tip=$("pcTip"); let k=0; const st=orbit(cv,{yaw:.35,pitch:-.55,r:6,t:[2.2,.3,-.6]});
  const set=tabs($("pcBtns"),v=>k=+v);
  const IDLE="Hover a line. One test gives 0 or 1, a hard edge. Several tests give the <b>fraction</b> that is lit: a soft edge.";
  codeTips($("pcCode"),tip,[
    [3,6,"<span class='k'>one texel</span><code>GetDimensions</code> returns the shadow map's size; 1 / size is one texel in UV."],
    [8,17,"<span class='k'>3 × 3 tests</span>Nine comparisons, each against a neighboring texel. Near an edge some say lit, some say shadow."],
    [19,20,"<span class='k'>the fraction</span>Average the results: 0 = fully in shadow, 1 = fully lit, in between at the edges. Try 5 × 5 (25 tests) in the demo."],
    [23,24,"<span class='k'>use it</span>Replace the single comparison in <code>Shadow()</code>. Hardware can do a 2 × 2 version for free: a sampler with <code>enable_compare = true</code> and <code>SampleCmp</code>."]],IDLE);
  return { enter(){ k=0; set("0"); st.yaw=.35; st.pitch=-.55; tip.innerHTML=IDLE; },
    tick(){ shadowFrame(cv,{az:deg(35),el:deg(45),res:512,bias:.025,slope:1,pcf:k,eye:eyeOf(st),target:st.t,fov:.75}); $("pcCap").textContent=["1 sample: hard, blocky edge","3 × 3: 9 samples","5 × 5: 25 samples"][k]+" · 512 × 512 map"; } }; })();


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
