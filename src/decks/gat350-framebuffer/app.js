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
const DOOM_C=imgData("{{IMG:doom-color.jpg}}"), DOOM_D=imgData("{{IMG:doom-depth.png}}"), GTA_S=imgData("{{IMG:gta-stencil.jpg}}");
const MONKEY=img("{{IMG:monkey-bpp.jpg}}");
const PAINT=[img("{{IMG:painter-1.png}}"),img("{{IMG:painter-2.png}}"),img("{{IMG:painter-3.png}}")];

/* ---------- code listings: highlight + line helpers ---------- */
const KW=new Set("struct class public private return void const static if else for while true false nullptr cbuffer register in out bool int uint float float2 float3 float4 auto".split(" "));
const TY=/^(Uint32|Texture2D|SamplerState|SDL_[A-Z][A-Za-z]*[a-z][A-Za-z]*|Input|Output|RenderTarget)$/;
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
const V3={ sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm:a=>{ const l=Math.hypot(...a)||1; return a.map(v=>v/l); } };
const M4={
  id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; },
  persp(fy,asp,n,f){ const t=1/Math.tan(fy/2), o=new Float32Array(16); o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
  lookAt(e,c,up){ const z=V3.norm(V3.sub(e,c)), x=V3.norm(V3.cross(up,z)), y=V3.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1]); },
  T(x,y,z){ const o=M4.id(); o[12]=x; o[13]=y; o[14]=z; return o; },
  S(x,y=x,z=x){ const o=M4.id(); o[0]=x; o[5]=y; o[10]=z; return o; },
  RX(a){ const c=Math.cos(a), s=Math.sin(a), o=M4.id(); o[5]=c; o[6]=s; o[9]=-s; o[10]=c; return o; },
  RY(a){ const c=Math.cos(a), s=Math.sin(a), o=M4.id(); o[0]=c; o[2]=-s; o[8]=s; o[10]=c; return o; },
  chain:(...ms)=>ms.reduce((a,b)=>M4.mul(a,b))
};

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
  // one big triangle that covers the screen, made from the vertex id (no vertex buffer)
  function fullscreen(){ gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES,0,3); }
  function sampler(filter){ const s=gl.createSampler(); gl.samplerParameteri(s,gl.TEXTURE_MIN_FILTER,filter); gl.samplerParameteri(s,gl.TEXTURE_MAG_FILTER,filter===gl.LINEAR_MIPMAP_LINEAR?gl.LINEAR:filter);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.samplerParameteri(s,p,gl.CLAMP_TO_EDGE); return s; }
  function texFrom(source){ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source); gl.generateMipmap(gl.TEXTURE_2D); return t; }
  function blankTex(rgba){ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(rgba)); return t; }
  function bind(unit,t,s){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.bindSampler(unit,s||null); }
  // a render target: a color texture we can sample + a depth buffer (like COLOR_TARGET | SAMPLER and D32)
  function target(){ const o={fbo:gl.createFramebuffer(),tex:gl.createTexture(),depth:gl.createRenderbuffer(),w:0,h:0};
    o.size=(w,h)=>{ if(o.w===w&&o.h===h) return; o.w=w; o.h=h;
      gl.bindTexture(gl.TEXTURE_2D,o.tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindRenderbuffer(gl.RENDERBUFFER,o.depth); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
      gl.bindFramebuffer(gl.FRAMEBUFFER,o.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.tex,0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,o.depth); gl.bindFramebuffer(gl.FRAMEBUFFER,null); };
    return o; }
  let cw=1, ch=1;
  // begin a "render pass": bind the target (null = the screen), clear color + depth
  function pass(t,clear){
    if(t){ gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo); gl.viewport(0,0,t.w,t.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cw,ch); }
    gl.clearColor(clear[0],clear[1],clear[2],1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); }
  function render(targetCanvas,fn){
    fitCanvas(targetCanvas); const w=targetCanvas.width, h=targetCanvas.height; if(w<2||h<2) return;
    if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; } cw=w; ch=h;
    fn(w,h);
    const x=targetCanvas.getContext("2d"); x.setTransform(1,0,0,1,0,0); x.drawImage(cv,0,0);
  }
  return {gl,program,use,mesh,draw,fullscreen,sampler,texFrom,blankTex,bind,target,pass,render};
})();

/* meshes */
function cubeData(){ const pos=[],uv=[],nrm=[],idx=[];
  const F=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
  F.forEach(([n,u,v])=>{ const b=pos.length/3;
    for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ pos.push(n[0]+u[0]*a+v[0]*c,n[1]+u[1]*a+v[1]*c,n[2]+u[2]*a+v[2]*c); uv.push((a+1)/2,(1-c)/2); nrm.push(...n); }
    idx.push(b,b+1,b+2,b,b+2,b+3); });
  return {pos,uv,nrm,idx}; }
function planeData(){ return {pos:[-1,0,-1, 1,0,-1, 1,0,1, -1,0,1], uv:[0,0,1,0,1,1,0,1], nrm:[0,1,0,0,1,0,0,1,0,0,1,0], idx:[0,1,2,0,2,3]}; }
function sphereData(R=1,la=20,lo=40){
  const pos=[],uv=[],nrm=[],idx=[];
  for(let i=0;i<=la;i++){ const th=i/la*Math.PI; for(let j=0;j<=lo;j++){ const ph=j/lo*Math.PI*2; const n=[Math.sin(th)*Math.sin(ph),Math.cos(th),Math.sin(th)*Math.cos(ph)];
    pos.push(...n.map(v=>v*R)); nrm.push(...n); uv.push(j/lo,i/la); } }
  for(let i=0;i<la;i++) for(let j=0;j<lo;j++){ const a=i*(lo+1)+j, b=a+lo+1; idx.push(a,b,a+1,a+1,b,b+1); }
  return {pos,uv,nrm,idx};
}
// a texture for the inner cube of the render-to-texture demo
function innerCanvas(){ const s=256, c=document.createElement("canvas"); c.width=c.height=s; const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,s,s); g.addColorStop(0,"#ffc20e"); g.addColorStop(1,"#ff5a4e"); x.fillStyle=g; x.fillRect(0,0,s,s);
  x.strokeStyle="rgba(18,18,20,.35)"; x.lineWidth=4; for(let i=0;i<=s;i+=32){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,s); x.moveTo(0,i); x.lineTo(s,i); x.stroke(); }
  x.fillStyle="#121214"; x.font="bold 88px Space Grotesk, sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("350",s/2,s/2+4);
  x.lineWidth=12; x.strokeStyle="#121214"; x.strokeRect(6,6,s-12,s-12); return c; }

const MESH={}, TX={}, SM={}, P={};
const SRC={
  litV:`in vec3 aPos; in vec2 aUV; in vec3 aNrm; uniform mat4 uModel, uVP; out vec3 vN; out vec2 vUV;
    void main(){ vec4 w=uModel*vec4(aPos,1.); vN=mat3(uModel)*aNrm; vUV=aUV; gl_Position=uVP*w; }`,
  litF:`in vec3 vN; in vec2 vUV; uniform vec3 uColor, uLightDir; uniform sampler2D uTex; uniform int uUseTex, uFlip; uniform float uAmb, uUnlit; out vec4 o;
    void main(){ vec2 uv=vUV; if(uFlip==1) uv.y=1.-uv.y;
      vec3 c=uColor; if(uUseTex==1) c*=texture(uTex,uv).rgb;
      float d=max(dot(normalize(vN),normalize(uLightDir)),0.);
      o=vec4(mix(c*(uAmb+(1.-uAmb)*d),c,uUnlit),1.); }`,
  fsV:`out vec2 vUV; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=p; gl_Position=vec4(p*2.-1.,0.,1.); }`,
  copyF:`in vec2 vUV; uniform sampler2D uTex; out vec4 o; void main(){ o=texture(uTex,vUV); }`,
  // the same effects, bit for bit, as postprocess.frag.hlsl on the slide
  postF:`in vec2 vUV; uniform sampler2D uScene; uniform int uFx; uniform float uTime, uSplit, uPx; uniform vec2 uRes; uniform vec3 uTint; out vec4 o;
    float rnd(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    void main(){
      if(uSplit>=0. && vUV.x<uSplit){ o=texture(uScene,vUV); return; }
      vec2 uv=vUV;
      if((uFx&128)!=0) uv=floor(uv*100.)/100.;
      if((uFx&256)!=0) uv.x+=sin(uTime+uv.y*40.)*.01;
      vec3 c=texture(uScene,uv).rgb;
      if((uFx&1)!=0) c=vec3(dot(c,vec3(.299,.587,.114)));
      if((uFx&2)!=0) c=1.-c;
      if((uFx&4)!=0) c*=uTint;
      if((uFx&64)!=0) c=floor(c*3.+.5)/3.;
      if((uFx&8)!=0) c+=(rnd(floor(gl_FragCoord.xy/uPx)+.5+uTime)-.5)*.25;
      if((uFx&16)!=0) c*= mod(floor(gl_FragCoord.y/uPx),3.)<1. ? .75 : 1.;
      if((uFx&32)!=0) c*=1.-smoothstep(.3,.8,distance(uv,vec2(.5)));
      o=vec4(c,1.); }`
};
if(GL){
  try{
    P.lit=GL.program(SRC.litV,SRC.litF); P.copy=GL.program(SRC.fsV,SRC.copyF); P.post=GL.program(SRC.fsV,SRC.postF);
    MESH.cube=GL.mesh(cubeData()); MESH.plane=GL.mesh(planeData()); MESH.sphere=GL.mesh(sphereData());
    SM.mip=GL.sampler(GL.gl.LINEAR_MIPMAP_LINEAR); SM.lin=GL.sampler(GL.gl.LINEAR); SM.near=GL.sampler(GL.gl.NEAREST);
    TX.white=GL.blankTex([255,255,255,255]); TX.inner=GL.texFrom(innerCanvas());
  }catch(e){ console.error(e); }
}
function noGL(cv,msg="This demo needs WebGL2."){ const x=ctxOf(cv); x.fillStyle="#0d0d0f"; x.fillRect(0,0,cv.offsetWidth,cv.offsetHeight); label(x,msg,cv.offsetWidth/2,cv.offsetHeight/2,MUTE,18,"center"); }
function orbit(el,st,{minP=-1.2,maxP=1.2,k=.008}={}){
  let last=null;
  el.addEventListener("pointerdown",e=>{ last=[e.clientX,e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove",e=>{ if(!last) return; st.yaw+=(e.clientX-last[0])*k; st.pitch=clamp(st.pitch+(e.clientY-last[1])*k,minP,maxP); last=[e.clientX,e.clientY]; st.moved=true; });
  el.addEventListener("pointerup",()=>last=null); el.addEventListener("pointercancel",()=>last=null);
  return st;
}
function eyeOf(st,R){ return [Math.sin(st.yaw)*Math.cos(st.pitch)*R,-Math.sin(st.pitch)*R,Math.cos(st.yaw)*Math.cos(st.pitch)*R]; }

/* the little world used by the post-processing demos (seeded, so it is the same every class) */
const WORLD=(()=>{ const r=srand(350), list=[];
  list.push({mesh:"plane",m:M4.S(14,1,14),c:[.36,.6,.28]});
  for(let i=0;i<14;i++){ const a=r()*6.283, d=2.2+r()*6, x=Math.cos(a)*d, z=Math.sin(a)*d, s=.55+r()*.45;
    list.push({mesh:"cube",m:M4.chain(M4.T(x,.45*s,z),M4.S(.12*s,.45*s,.12*s)),c:[.5,.32,.18]});
    list.push({mesh:"sphere",m:M4.chain(M4.T(x,1.15*s,z),M4.S(.55*s,.6*s,.55*s)),c:[.2+r()*.15,.5+r()*.25,.18+r()*.1]}); }
  for(let i=0;i<5;i++){ const a=r()*6.283, d=1.5+r()*5; list.push({mesh:"sphere",m:M4.chain(M4.T(Math.cos(a)*d,.05,Math.sin(a)*d),M4.S(.35+r()*.3,.22,.3+r()*.3)),c:[.55,.55,.58]}); }
  list.push({mesh:"cube",m:M4.chain(M4.T(-1.4,.5,-.6),M4.RY(.5),M4.S(.7,.5,.55)),c:[.85,.3,.25]});
  list.push({mesh:"cube",m:M4.chain(M4.T(1.3,.35,.9),M4.RY(-.3),M4.S(.35)),c:[.3,.5,.9]});
  return list; })();
function drawWorld(VP,t){
  GL.bind(0,TX.white,SM.lin);
  const u={uVP:VP,uLightDir:[.5,.9,.35],uAmb:.42,uUseTex:0,uTex:0,uUnlit:0,uFlip:0};
  WORLD.forEach(o=>{ GL.use(P.lit,{...u,uModel:o.m,uColor:o.c}); GL.draw(MESH[o.mesh]); });
  GL.use(P.lit,{...u,uModel:M4.chain(M4.T(0,.4+Math.abs(Math.sin(t*2.2))*1.2,0),M4.S(.4)),uColor:[1,.76,.05]}); GL.draw(MESH.sphere);
}
// render the world into a render target, then draw one full-screen triangle with the post shader
const POST={rt:null};
function postFrame(cv,fx,split,t){
  if(!GL||!P.post){ noGL(cv); return; }
  if(!POST.rt) POST.rt=GL.target();
  GL.render(cv,(w,h)=>{
    const rt=POST.rt; rt.size(w,h);
    const a=t*.12, eye=[Math.sin(a)*9.5,3.4,Math.cos(a)*9.5];
    const VP=M4.mul(M4.persp(.85,w/h,.1,80),M4.lookAt(eye,[0,.9,0],[0,1,0]));
    GL.pass(rt,[.56,.76,.95]); drawWorld(VP,t);                     // pass 1: scene → render target
    GL.pass(null,[0,0,0]); GL.bind(0,rt.tex,SM.lin);                 // pass 2: render target → screen
    const k=cv._k||1;
    GL.use(P.post,{uScene:0,uFx:fx,uTime:t,uSplit:split,uRes:[w/k,h/k],uPx:k,uTint:[1,.82,.55]}); GL.fullscreen();
  });
}
const FX=[["grayscale",1],["invert",2],["tint",4],["grain",8],["scanline",16],["vignette",32],["posterize",64],["pixelate",128],["wave",256]];
const FXTIP={
  grayscale:`<span class="k">grayscale</span>Replace the color with its <b>brightness</b>. Green looks brightest to us and blue darkest, so they get different weights: <code>dot(color, (0.299, 0.587, 0.114))</code>.`,
  invert:`<span class="k">invert</span>Flip every channel: <code>1 − color</code>. Black becomes white, blue becomes orange.`,
  tint:`<span class="k">tint</span>Multiply by a color: the material's <code>baseColor</code>, here a warm orange. With grayscale it makes <b>sepia</b>.`,
  grain:`<span class="k">grain</span>Add a little <b>random</b> noise to every pixel, different every frame, like film grain.`,
  scanline:`<span class="k">scanline</span>Darken one row of pixels out of every 3, like an old <b>CRT</b> screen.`,
  vignette:`<span class="k">vignette</span>Darken toward the corners, based on the <b>distance from the center</b> of the screen.`,
  posterize:`<span class="k">posterize</span>Round each channel to a few <b>levels</b> (here 4). Smooth gradients turn into bands, like a poster.`,
  pixelate:`<span class="k">pixelate</span>Snap the <b>UV</b> to a 100 × 100 grid before sampling, so a whole block of pixels reads the same texel.`,
  wave:`<span class="k">wave</span>Shift the <b>UV</b> sideways with a sine wave that moves over time, like heat haze or water.`
};

/* ---------- title + recap: a framebuffer filling in, one scanline at a time ---------- */
function pixelBg(id){ const cv=$(id); let t0=0;
  const col=v=>{ const a=[18,18,20], b=[106,184,255], c=[255,194,14]; const m=v<.5?[a,b,v*2]:[b,c,(v-.5)*2]; return `rgb(${m[0].map((q,i)=>Math.round(lerp(q,m[1][i],m[2]))).join(",")})`; };
  const f=(i,j,fr)=>{ const t=fr*.9; return .5+.5*Math.sin(i*.21+t)*Math.cos(j*.27-t*.7)*Math.sin((i+j)*.07+t*.4); };
  return { enter(){ t0=performance.now(); },
    tick(dt,now){ const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, s=30, cols=Math.ceil(W/s), rows=Math.ceil(H/s);
      const t=(now-t0)/1000*9, fr=Math.floor(t/rows), row=t%rows;
      x.fillStyle="#121214"; x.fillRect(0,0,W,H);
      for(let j=0;j<rows;j++){ const frame=j<row?fr+1:fr; for(let i=0;i<cols;i++){ x.fillStyle=col(f(i,j,frame)); x.globalAlpha=.55; x.fillRect(i*s+1,j*s+1,s-2,s-2); } }
      x.globalAlpha=1; x.fillStyle="rgba(255,194,14,.75)"; x.fillRect(0,Math.floor(row)*s,W*((row%1)),s);
    } }; }
A.title=pixelBg("tiBg"); A.recap=pixelBg("rcBg");
$("rcChips").innerHTML=["framebuffer","swapchain texture","render target","color buffer","bits per pixel","5-6-5","resolution","depth buffer","D32_FLOAT","compare_op","depth 0.0 – 1.0","z-fighting","painter’s algorithm","stencil buffer","REPLACE / EQUAL","SDL_SetGPUStencilReference","COLOR_TARGET | SAMPLER","render pass","STOREOP_STORE","render to texture","RenderTarget class","post-processing","full-screen triangle","Perlin noise","effect bit flags","shadow map"]
  .map(t=>`<span class="tag t-y">${t}</span>`).join("");

/* ---------- what: swapchain vs render target ---------- */
A.what=(()=>{ const svg=$("whSvg"); let k=null;
  const cards=[...$("whCards").querySelectorAll(".hcard")];
  cards.forEach(c=>c.onclick=()=>{ k=k===c.dataset.k?null:c.dataset.k; draw(); });
  const box=(x,y,w,h,col,dash)=>svgEl("rect",{x,y,width:w,height:h,rx:14,fill:"#16161a",stroke:col,"stroke-width":2,"stroke-dasharray":dash||""},svg);
  function draw(){ cards.forEach(c=>c.classList.toggle("on",c.dataset.k===k)); svg.innerHTML="";
    const cs=k==="swap"?Y:k?"#3a3a44":MUTE, cr=k==="rt"?Y:k?"#3a3a44":MUTE;
    box(24,250,210,120,INK); textSvg(svg,"SHADERS",129,302,INK,22,"middle",700); textSvg(svg,"vertex + fragment",129,332,MUTE,15,"middle");
    box(400,30,340,250,k==="swap"?Y:LINE);
    svgEl("image",{href:"{{IMG:doom-color.jpg}}",x:420,y:48,width:300,height:169,preserveAspectRatio:"xMidYMid slice"},svg);
    textSvg(svg,"swapchain texture",420,246,k==="swap"?Y:INK,18,"start",600); textSvg(svg,"shown in the window",420,268,MUTE,14);
    box(400,330,340,250,k==="rt"?Y:LINE,"8 6");
    svgEl("image",{href:"{{IMG:doom-color.jpg}}",x:420,y:348,width:300,height:169,preserveAspectRatio:"xMidYMid slice",opacity:k==="rt"?1:.7},svg);
    textSvg(svg,"render target",420,546,k==="rt"?Y:INK,18,"start",600); textSvg(svg,"your texture · never shown directly",420,568,MUTE,14);
    arrowSvg(svg,236,290,392,170,cs,4); arrowSvg(svg,236,330,392,440,cr,4);
    if(k==="swap"){ textSvg(svg,"present",300,215,Y,15,"middle"); }
    if(k==="rt"){ svgEl("path",{d:"M400,560 C 250,615 120,560 126,384",fill:"none",stroke:Y,"stroke-width":3,"stroke-dasharray":"8 7"},svg);
      arrowSvg(svg,126,400,126,374,Y,3); textSvg(svg,"sample it in a later pass",230,606,Y,15,"middle"); }
  }
  return { enter(){ k=null; draw(); } }; })();

/* ---------- buffers: hover the same pixel in each buffer ---------- */
A.buffers=(()=>{ const cv=$("bfCv"); let mode="color", hov=null;
  const SRCI={color:DOOM_C,depth:DOOM_D,stencil:GTA_S};
  const CAP={color:"DOOM (2016) · color buffer",depth:"the same frame · depth buffer",stencil:"GTA V · stencil buffer (values shown as gray)"};
  const cards=[...$("bfCards").querySelectorAll(".hcard")];
  cards.forEach(c=>c.onclick=()=>{ mode=c.dataset.k; sync(); });
  function sync(){ cards.forEach(c=>c.classList.toggle("on",c.dataset.k===mode)); $("bfCap").textContent=CAP[mode]; read(null); }
  cv.addEventListener("pointermove",e=>{ hov=localXY(e,cv); }); cv.addEventListener("pointerleave",()=>{ hov=null; read(null); });
  function read(uv){ const R=$("bfRead");
    if(!uv){ R.innerHTML=`<span class="k">${mode} buffer · hover a pixel</span><span class="muted">—</span><br>&nbsp;`; return; }
    if(mode==="stencil"){ const p=pixelAt(GTA_S,uv[0],uv[1]); if(!p) return;
      R.innerHTML=`<span class="k">stencil · pixel (${p[4]}, ${p[5]})</span>value <b>${p[0]}</b> <span class="muted">(0–255)</span><br><span class="muted">different values mark player, cars, plants…</span>`; return; }
    const c=pixelAt(DOOM_C,uv[0],uv[1]), d=pixelAt(DOOM_D,uv[0],uv[1]); if(!c||!d) return;
    const dv=d[0]/255;
    R.innerHTML=`<span class="k">pixel (${c[4]}, ${c[5]}) in every buffer</span>color <span class="cR">${c[0]}</span>, <span class="cG">${c[1]}</span>, <span class="cB">${c[2]}</span>, ${c[3]} <span style="display:inline-block;width:20px;height:20px;border-radius:5px;vertical-align:-4px;border:1px solid #444;background:rgb(${c[0]},${c[1]},${c[2]})"></span><br>depth <b>${dv.toFixed(2)}</b> <span class="muted">${dv<.25?"near":dv>.85?"far":""}</span>`; }
  return { enter(){ sync(); },
    tick(){ const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, o=SRCI[mode]; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H); if(!o.ready) return;
      const r=contain(o.w,o.h,W,H); x.drawImage(o.im,r.x,r.y,r.w,r.h);
      if(!hov) return; const u=(hov[0]-r.x)/r.w, v=(hov[1]-r.y)/r.h;
      if(u<0||u>1||v<0||v>1){ read(null); return; }
      read([u,v]); x.strokeStyle=Y; x.lineWidth=2; x.strokeRect(hov[0]-9,hov[1]-9,18,18); } }; })();

/* ---------- color buffer: monitor <-> memory, hover either side ---------- */
A.colorbuf=(()=>{ const cv=$("cbCv"), FW=16, FH=10; let hov=null, scan=0, geo=null;
  const PAL={".":[110,170,235],S:[255,210,60],c:[240,240,245],m:[120,110,140],w:[250,250,255],g:[90,170,80],d:[60,130,60],t:[110,70,40],l:[40,120,50],r:[200,60,50],h:[230,210,170],o:[90,60,40]};
  const ART=["............SS..","..cc........SS..",".cccc...........","....w........l..","...mmm..w...lll.","..mmmmmmmmm..t..",".mmmmrrrmmmm.t..","ggggrrrrrggggtgg","gggghhohhgggdggg","ddgghhohhggdgggd"];
  const PX=ART.map(r=>[...r].map(ch=>PAL[ch]));
  cv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,cv); hov=pick(mx,my); });
  cv.addEventListener("pointerleave",()=>hov=null);
  function pick(mx,my){ if(!geo||geo.c<1) return null; const g=geo;
    if(mx>=g.sx&&mx<g.sx+FW*g.c&&my>=g.sy&&my<g.sy+FH*g.c) return [Math.floor((mx-g.sx)/g.c),Math.floor((my-g.sy)/g.c),"mon"];
    if(mx>=g.mx&&mx<g.mx+FW*g.cw&&my>=g.my&&my<g.my+FH*g.rh) return [Math.floor((mx-g.mx)/g.cw),Math.floor((my-g.my)/g.rh),"mem"];
    return null; }
  const hx=v=>v.toString(16).toUpperCase().padStart(2,"0");
  function read(p,live){ const El=$("cbRead"); const [x,y]=p, c=PX[y][x], off=(y*FW+x)*4;
    El.innerHTML=`<span class="k">${live?"pixel":"display reading"} (${x}, ${y}) <span style="display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:-3px;margin-left:6px;background:rgb(${c})"></span></span>byte offset = (${y} × ${FW} + ${x}) × 4 = <b>${off}</b><br>
      <span class="cR">R ${c[0]}</span> &nbsp;<span class="cG">G ${c[1]}</span> &nbsp;<span class="cB">B ${c[2]}</span> &nbsp;<span class="muted">A 255</span><br>
      <span class="k" style="margin-top:8px">bytes ${off}–${off+3} in hex</span><span class="cR">${hx(c[0])}</span> <span class="cG">${hx(c[1])}</span> <span class="cB">${hx(c[2])}</span> <span class="muted">FF</span>`; }
  return { enter(){ hov=null; scan=0; },
    tick(dt){ const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const c=Math.floor(Math.min(26,(W-160)/FW)), sw=FW*c, sh=FH*c, sx=(W-sw)/2, sy=58;
      const cw=Math.floor((W-60)/FW), rh=20, mx=(W-cw*FW)/2, my=sy+sh+118;
      geo={c,sx,sy,cw,rh,mx,my};
      // monitor
      label(x,"DISPLAY",24,30,MUTE,13);
      x.fillStyle="#2a2a30"; x.beginPath(); x.roundRect(sx-16,sy-16,sw+32,sh+32,12); x.fill();
      x.fillStyle="#2a2a30"; x.fillRect(W/2-14,sy+sh+16,28,26); x.beginPath(); x.roundRect(W/2-70,sy+sh+40,140,10,5); x.fill();
      for(let j=0;j<FH;j++) for(let i=0;i<FW;i++){ x.fillStyle=`rgb(${PX[j][i]})`; x.fillRect(sx+i*c,sy+j*c,c,c); }
      // memory
      label(x,"FRAMEBUFFER · memory, row after row · R G B A per pixel",24,my-20,MUTE,13);
      const sub=(cw-4)/4;
      for(let j=0;j<FH;j++) for(let i=0;i<FW;i++){ const p=PX[j][i], X=mx+i*cw, Yy=my+j*rh;
        [[p[0],0,0],[0,p[1],0],[0,0,p[2]],[119,117,122]].forEach((col,k)=>{ x.fillStyle=`rgb(${col})`; x.fillRect(X+k*sub,Yy,sub-1,rh-3); }); }
      // which pixel: hover, or the display's read position sweeping row by row
      let p=hov&&hov[0]>=0&&hov[0]<FW&&hov[1]>=0&&hov[1]<FH?hov:null, live=!!p;
      if(!p){ scan=(scan+Math.max(0,dt||0)*.012)%(FW*FH); const k=Math.floor(scan); p=[k%FW,Math.floor(k/FW)];
        x.fillStyle="rgba(255,194,14,.10)"; x.fillRect(sx,sy+p[1]*c,sw,c); x.fillRect(mx,my+p[1]*rh,cw*FW,rh-3); }
      const [px,py]=p, ax=sx+px*c+c/2, ay=sy+py*c+c/2, bx=mx+px*cw+cw/2-2, by=my+py*rh+rh/2;
      x.setLineDash([5,5]); x.strokeStyle="rgba(255,194,14,.75)"; x.lineWidth=2; x.beginPath(); x.moveTo(ax,ay); x.bezierCurveTo(ax,ay+120,bx,by-120,bx,by); x.stroke(); x.setLineDash([]);
      x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(sx+px*c-1.5,sy+py*c-1.5,c+3,c+3); x.strokeRect(mx+px*cw-2.5,my+py*rh-2.5,cw+1,rh+2);
      read(p,live); } }; })();

/* ---------- color quantizing helpers ---------- */
const qb=(v,bits)=>{ const L=(1<<bits)-1; return Math.round(v*L)/L; };
function hue(h){ const k=n=>(n+h*6)%6, f=n=>1-Math.max(0,Math.min(k(n),4-k(n),1)); return [f(5),f(3),f(1)]; }
function palQ(r,g,b){ const c=[r,g,b].map(v=>Math.round(v*5)/5), l=.299*r+.587*g+.114*b, gq=Math.round(l*39)/39;
  const dc=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2, dg=(gq-r)**2+(gq-g)**2+(gq-b)**2; return dc<=dg?c:[gq,gq,gq]; }
const QUANT={ "888":c=>c.map(v=>qb(v,8)), "565":c=>[qb(c[0],5),qb(c[1],6),qb(c[2],5)], "444":c=>c.map(v=>qb(v,4)), "332":c=>[qb(c[0],3),qb(c[1],3),qb(c[2],2)], pal:c=>palQ(...c), smooth:c=>c };
// hue across, white at the top, black at the bottom; drawn at full device resolution so every band shows
function spectrum(cv,q){ fitCanvas(cv); const w=cv.width, h=cv.height, x=cv.getContext("2d"), d=x.createImageData(w,h), p=d.data;
  const rows=[]; for(let i=0;i<w;i++) rows.push(hue(i/w));
  for(let j=0;j<h;j++){ const v=j/(h-1); for(let i=0;i<w;i++){ const hc=rows[i]; let c=v<.5?hc.map(q2=>lerp(1,q2,v*2)):hc.map(q2=>lerp(q2,0,(v-.5)*2)); c=q(c);
    const k=(j*w+i)*4; p[k]=c[0]*255; p[k+1]=c[1]*255; p[k+2]=c[2]*255; p[k+3]=255; } }
  x.putImageData(d,0,0); }

/* ---------- color depth: bits per channel slider ---------- */
A.colordepth=(()=>{ const cv=$("cdCv"); let bits=8, dirty=true;
  slider("cdBits",v=>v,v=>{ bits=v; dirty=true; upd(); }).set(8);
  function upd(){ const L=1<<bits; $("cdRead").innerHTML=`<span class="k">per channel</span>2<sup>${bits}</sup> = <b>${L}</b> levels<br><span class="k" style="margin-top:8px">per pixel</span>3 × ${bits} = <b>${bits*3} bpp</b> <span class="muted">(+ alpha)</span><br><span class="k" style="margin-top:8px">colors</span><b>${comma(L**3)}</b>`; }
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
    const l=120, r=W-40, bh=76, gap=34, top=36;
    const bars=[["red",u=>[u,0,0]],["green",u=>[0,u,0]],["blue",u=>[0,0,u]],["gray",u=>[u,u,u]],["hue",u=>hue(u)]];
    bars.forEach(([nm,fn],bi)=>{ const y=top+bi*(bh+gap); label(x,nm,l-16,y+bh/2+5,INK,16,"right");
      const n=Math.round(r-l); for(let i=0;i<n;i++){ const c=fn(i/(n-1)).map(v=>qb(v,bits)); x.fillStyle=`rgb(${c.map(v=>Math.round(v*255)).join(",")})`; x.fillRect(l+i,y,1.5,bh); }
      x.strokeStyle=LINE; x.strokeRect(l,y,r-l,bh); });
    label(x,`${bits} bit${bits>1?"s":""} per channel`,l,H-20,MUTE,15); dirty=false; }
  return { enter(){ dirty=true; }, tick(){ if(dirty) draw(); } }; })();

/* ---------- bits per pixel table ---------- */
A.bpp=(()=>{ const rows=[...$("bpTable").querySelectorAll("tr")].slice(1), cv=$("bpCv"); let k=1;
  const TIP=["",
    `<span class="k">1 bpp</span>Each pixel is on or off. Two colors.`,
    `<span class="k">2 bpp · CGA</span>4 colors from a fixed set. The famous cyan + magenta look.`,
    `<span class="k">4 bpp · EGA</span>16 colors. Artists used dithering (patterns of dots) to fake more.`,
    `<span class="k">8 bpp · VGA</span>256 colors, picked from a <b>palette</b>. The pixel stores an index into the table.`,
    `<span class="k">16 bpp · High Color</span>5 bits red, <b>6 bits green</b>, 5 bits blue. Eyes see green best. <code>B5G6R5_UNORM</code>`,
    `<span class="k">24 bpp · True Color</span>8 bits per channel, 256 levels each. Most people can’t see the steps.`,
    `<span class="k">32 bpp</span>The same colors + 8 bits of <b>alpha</b>. The usual texture and swapchain format: <code>R8G8B8A8_UNORM</code>.`,
    `<span class="k">48 bpp and up</span>16 bits per channel for HDR and editing. SDL3 GPU has <code>R16G16B16A16_FLOAT</code> (64 bpp with alpha).`];
  function show(){ rows.forEach((r,i)=>{ r.classList.toggle("hide",i>=k); r.classList.toggle("on",i===k-1); }); $("bpTip").innerHTML=TIP[k]; draw(); }
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
    if(k<=4){ if(!MONKEY.complete||!MONKEY.naturalWidth) return; const r=contain(MONKEY.naturalWidth,MONKEY.naturalHeight,W,H); x.drawImage(MONKEY,r.x,r.y,r.w,r.h);
      const qx=r.x+((k-1)%2)*r.w/2, qy=r.y+Math.floor((k-1)/2)*r.h/2;
      x.fillStyle="rgba(13,13,15,.55)"; x.fillRect(r.x,r.y,r.w,r.h); x.drawImage(MONKEY,(k-1)%2*MONKEY.naturalWidth/2,Math.floor((k-1)/2)*MONKEY.naturalHeight/2,MONKEY.naturalWidth/2,MONKEY.naturalHeight/2,qx,qy,r.w/2,r.h/2);
      x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(qx+1.5,qy+1.5,r.w/2-3,r.h/2-3); return; }
    spectrum(cv,QUANT[{5:"565",6:"888",7:"888",8:"smooth"}[k]]);
    const x2=ctxOf(cv); x2.fillStyle="rgba(13,13,15,.8)"; x2.fillRect(10,H-42,250,32); label(x2,{5:"16 bpp (5,6,5)",6:"24 bpp (8,8,8)",7:"32 bpp (8,8,8,8)",8:"48 bpp (16,16,16)"}[k],20,H-20,INK,15); }
  whenLoaded(MONKEY,()=>{ if(slides[cur]&&slides[cur].dataset.id==="bpp") draw(); });
  return { enter(d){ k=d<0?8:1; show(); }, step(){ if(k>=8) return false; k++; show(); return true; }, back(){ if(k<=1) return false; k--; show(); return true; } }; })();

/* ---------- packing: quantize a spectrum ---------- */
A.packing=(()=>{ const cv=$("pkCv"); let mode="888", dirty=true;
  const B=(c,n)=>Array(n).fill(c);
  const INFO={
    "888":{bits:[...B("R",8),...B("G",8),...B("B",8)],cap:"24 bits · 16.7 million colors",tip:`<span class="k">8 + 8 + 8</span>256 levels per channel. No visible bands. With 8 more bits of alpha this is <code>SDL_GPU_TEXTUREFORMAT_R8G8B8A8_UNORM</code>.`},
    "565":{bits:[...B("R",5),...B("G",6),...B("B",5)],cap:"16 bits · 65,536 colors",tip:`<span class="k">5 + 6 + 5</span>Fits in 16 bits. Green gets the extra bit because our eyes are most sensitive to green. <code>SDL_GPU_TEXTUREFORMAT_B5G6R5_UNORM</code>`},
    "444":{bits:[...B("R",4),...B("G",4),...B("B",4)],cap:"12 bits · 4,096 colors",tip:`<span class="k">4 + 4 + 4</span>16 levels per channel. Bands are easy to see. Usually stored with 4 bits of alpha: <code>SDL_GPU_TEXTUREFORMAT_B4G4R4A4_UNORM</code>`},
    "332":{bits:[...B("R",3),...B("G",3),...B("B",2)],cap:"8 bits · 256 colors",tip:`<span class="k">3 + 3 + 2</span>One byte per pixel with fixed colors. Blue gets only 4 levels. Old hardware only, no SDL3 GPU format.`},
    "pal":{bits:B("I",8),cap:"8-bit index · 256 colors from a table",tip:`<span class="k">8-bit palette</span>The pixel stores an <b>index</b> (0–255) into a table of 256 colors. Pick the table well and the image looks better than 3-3-2. This table: a 6×6×6 color cube + 40 grays.`}};
  tabs($("pkMode"),k=>{ mode=k; sync(); })("888");
  function sync(){ const I=INFO[mode]; $("pkBits").innerHTML=I.bits.map(b=>`<span class="b${b}">${b}</span>`).join(""); $("pkTip").innerHTML=I.tip; $("pkCap").textContent=I.cap; dirty=true; }
  sync();
  return { enter(){ dirty=true; }, tick(){ if(dirty){ spectrum(cv,QUANT[mode]); dirty=false; } } }; })();

/* ---------- resolution ---------- */
A.resolution=(()=>{ const svg=$("rsSvg"); let pickR=null;
  const R=[["4K UHD",3840,2160,RED],["1600p",2560,1600,"#2bb3d9"],["1440p · QHD",2560,1440,BLUE],["1200p",1920,1200,"#8a6cf0"],["1080p · Full HD",1920,1080,PURPLE],["720p · HD",1280,720,GREEN],["480p · SD",640,480,"#b9b6ad"]];
  const s=960/3840;
  function draw(){ svg.innerHTML="";
    R.forEach((r,i)=>{ const w=r[1]*s, h=r[2]*s, on=pickR===i;
      const g=svgEl("g",{style:"cursor:pointer"},svg);
      svgEl("rect",{x:0,y:10,width:w,height:h,fill:r[3],"fill-opacity":on?.5:.16,stroke:on?Y:r[3],"stroke-width":on?3:1.5},g);
      textSvg(g,r[0],8,10+h-9,on?Y:INK,15,"start",600);
      g.addEventListener("pointerenter",()=>{ pickR=i; draw(); read(); }); });
  }
  function read(){ const El=$("rsRead"); if(pickR==null){ El.innerHTML=`<span class="k">hover a resolution</span><span class="muted">—</span>`; return; }
    const r=R[pickR], px=r[1]*r[2], mb=px*4/1048576;
    El.innerHTML=`<span class="k">${r[0]}</span><b>${r[1]} × ${r[2]}</b><br>${comma(px)} pixels<span class="k" style="margin-top:12px">memory</span>color RGBA8 · <b>${mb.toFixed(1)} MB</b><br>depth D32 · <b>${mb.toFixed(1)} MB</b><span class="k" style="margin-top:12px">at 60 fps</span><b>${(px*60/1e6).toFixed(0)} million</b> pixels per second<br><span class="muted">(each drawn once, no overdraw)</span>`; }
  return { enter(){ pickR=4; draw(); read(); } }; })();

/* ---------- color vs depth wipe ---------- */
A.wipe=(()=>{ const cv=$("wpCv"); let split=.5, hov=null, drag=false;
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ hov=localXY(e,cv); if(drag) move(e); });
  cv.addEventListener("pointerup",()=>drag=false); cv.addEventListener("pointerleave",()=>hov=null);
  function move(e){ const [mx]=localXY(e,cv); split=clamp(mx/cv.offsetWidth,0,1); }
  return { enter(){ split=.5; },
    tick(){ const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H); if(!DOOM_C.ready||!DOOM_D.ready) return;
      const r=cover(DOOM_C.w,DOOM_C.h,W,H), sx=W*split;
      x.save(); x.beginPath(); x.rect(0,0,sx,H); x.clip(); x.drawImage(DOOM_C.im,r.x,r.y,r.w,r.h); x.restore();
      x.save(); x.beginPath(); x.rect(sx,0,W-sx,H); x.clip(); x.drawImage(DOOM_D.im,r.x,r.y,r.w,r.h); x.restore();
      x.fillStyle=Y; x.fillRect(sx-1.5,0,3,H); dot(x,sx,H/2,14,Y); label(x,"⇔",sx,H/2+6,"#121214",17,"center");
      let txt=`<span class="k">depth under the mouse</span><span class="muted">—</span>`;
      if(hov){ const u=(hov[0]-r.x)/r.w, v=(hov[1]-r.y)/r.h, d=pixelAt(DOOM_D,u,v), c=pixelAt(DOOM_C,u,v);
        if(d&&c){ const dv=d[0]/255; txt=`<span class="k">pixel (${d[4]}, ${d[5]})</span>depth <b>${dv.toFixed(2)}</b><br><span class="muted">${dv<.2?"very near":dv<.6?"middle":dv<.9?"far":"very far"}</span><br>color <span style="display:inline-block;width:20px;height:20px;border-radius:5px;vertical-align:-4px;background:rgb(${c[0]},${c[1]},${c[2]})"></span>`;
          x.strokeStyle=Y; x.lineWidth=2; x.strokeRect(hov[0]-9,hov[1]-9,18,18); } }
      $("wpRead").innerHTML=txt; } }; })();

/* ---------- depth test code ---------- */
(()=>{ const imgEl=$("dpImg");
  const setM=tabs($("dpMode"),k=>{ imgEl.src=k==="on"?"{{IMG:cube-depth.png}}":"{{IMG:cube-nodepth.png}}"; });
  setM("on");
  codeSteps("depthcode",{pre:$("dpCode"),tip:$("dpTip"),steps:[
    {lines:[[1,10]],tip:`<span class="k">1 · a depth texture</span>One float per pixel: <code>D32_FLOAT</code>. Usage is <code>DEPTH_STENCIL_TARGET</code>. Make it the same size as the window, and remake it when the window resizes.`},
    {lines:[[12,18]],tip:`<span class="k">2 · the pipeline</span>Depth settings live in the <b>pipeline</b>. <code>enable_depth_write = false</code> tests without writing, which is good for transparent objects and skyboxes.`},
    {lines:[[20,26]],tip:`<span class="k">3 · every frame</span>Clear depth to <b>1.0</b> (farthest) when the pass begins, so the first fragment at every pixel passes. Pass the depth target as the last argument.`}]});
})();

/* ---------- compare ops ---------- */
A.compare=(()=>{ const cv=$("coCv"); let op=1, dz=.5, dirty=true;
  const OPS=[["NEVER","never",()=>false,"never passes"],["LESS","<",(a,b)=>a<b,"incoming &lt; stored"],["EQUAL","=",(a,b)=>Math.abs(a-b)<.004,"incoming = stored"],["LESS_OR_EQUAL","≤",(a,b)=>a<=b,"incoming ≤ stored"],
    ["GREATER",">",(a,b)=>a>b,"incoming &gt; stored"],["NOT_EQUAL","≠",(a,b)=>Math.abs(a-b)>=.004,"incoming ≠ stored"],["GREATER_OR_EQUAL","≥",(a,b)=>a>=b,"incoming ≥ stored"],["ALWAYS","always",()=>true,"always passes"]];
  const tb=$("coTable"); tb.innerHTML=`<tr><th>SDL_GPU_COMPAREOP_…</th><th>passes if</th></tr>`+OPS.map((o,i)=>`<tr class="pick" data-i="${i}"><td>${o[0]}${i===1?' <span class="tag t-y" style="font-size:12px">usual</span>':""}</td><td>${o[3]}</td></tr>`).join("");
  const trs=[...tb.querySelectorAll("tr.pick")]; trs.forEach(tr=>tr.onclick=()=>{ op=+tr.dataset.i; sync(); });
  slider("coD",v=>(v/100).toFixed(2),v=>{ dz=v/100; dirty=true; }).set(50);
  function sync(){ trs.forEach((t,i)=>t.classList.toggle("on",i===op)); dirty=true; }
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, b=4; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
    const wx0=W*.08, wx1=W*.92, wy0=H*.16, wy1=H*.84, cx=W*.5, cy=H*.5, rr=H*.3, f=OPS[op][2];
    for(let py=b/2;py<H;py+=b) for(let px=b/2;px<W;px+=b){
      let st=1, col=null; const inWall=px>=wx0&&px<=wx1&&py>=wy0&&py<=wy1;
      if(inWall){ st=.1+.8*(px-wx0)/(wx1-wx0); const v=1-st; col=`rgb(${Math.round(15+v*95)},${Math.round(45+v*140)},${Math.round(95+v*160)})`; }
      if(Math.hypot(px-cx,py-cy)<=rr && f(dz,st)) col=`rgb(255,${Math.round(194-dz*60)},${Math.round(14+dz*30)})`;
      if(col){ x.fillStyle=col; x.fillRect(px-b/2,py-b/2,b+.6,b+.6); } }
    x.setLineDash([6,6]); x.strokeStyle="rgba(255,194,14,.6)"; x.lineWidth=2; x.beginPath(); x.arc(cx,cy,rr,0,7); x.stroke(); x.setLineDash([]);
    label(x,"0.1",wx0+4,wy0-8,BLUE,14); label(x,"0.9",wx1-4,wy0-8,BLUE,14,"right"); label(x,"stored depth →",W/2,wy0-8,MUTE,14,"center");
    $("coCap").textContent=op===0||op===7?`${OPS[op][0]}: ${OPS[op][1]}`:`yellow passes where ${dz.toFixed(2)} ${OPS[op][1]} stored`;
    dirty=false; }
  return { enter(){ op=1; sync(); }, tick(){ if(dirty) draw(); } }; })();

/* ---------- depth range: 0 near, 1 far ---------- */
A.range=(()=>{ const cv=$("rgCv"); let n=5, z=30, drag=false; const f=100;
  slider("rgN",v=>v,v=>{ n=v; z=Math.max(z,n); });
  const depth=zz=>f/(f-n)*(1-n/zz);
  let geo=null;
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false);
  function move(e){ if(!geo) return; const [mx]=localXY(e,cv); z=clamp(geo.inv(mx),n,f); }
  return { enter(){ n=5; $("rgN").value=5; $("rgNO").textContent=5; z=30; },
    tick(){ const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      const l=90, r=W-50, X=zz=>l+zz/f*(r-l); geo={inv:mx=>(mx-l)/(r-l)*f};
      // side view
      const ay=150, sp=.9;
      label(x,"SIDE VIEW",20,30,MUTE,13);
      x.fillStyle="rgba(106,184,255,.06)"; x.beginPath(); x.moveTo(X(n),ay-(X(n)-l)*sp*.4-8); x.lineTo(X(f),ay-110); x.lineTo(X(f),ay+110); x.lineTo(X(n),ay+(X(n)-l)*sp*.4+8); x.closePath(); x.fill();
      x.strokeStyle="#3a3a44"; x.lineWidth=1.5; x.beginPath(); x.moveTo(l,ay); x.lineTo(X(f),ay-110); x.moveTo(l,ay); x.lineTo(X(f),ay+110); x.stroke();
      dot(x,l,ay,9,INK); label(x,"camera",l,ay+32,INK,13,"center");
      [[n,"near",GREEN],[f,"far",RED]].forEach(([zz,t,c])=>{ const px=X(zz), hh=zz===f?110:(px-l)*sp*.4+8; x.strokeStyle=c; x.lineWidth=3; x.beginPath(); x.moveTo(px,ay-hh); x.lineTo(px,ay+hh); x.stroke(); label(x,t,px,ay-hh-10,c,14,"center"); });
      // where depth = 0.1, 0.2 ... lands along the view axis
      for(let k=1;k<10;k++){ const d=k/10, zz=n/(1-d*(f-n)/f), px=X(zz); x.strokeStyle="rgba(255,194,14,.45)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(px,ay-7); x.lineTo(px,ay+7); x.stroke();
        if(k===5) label(x,"0.5",px,ay+24,Y,12,"center"); }
      const oz=X(z); x.fillStyle=Y; x.fillRect(oz-10,ay-28,20,56);
      // plot
      const py0=H-50, py1=300, PY=d=>py0-d*(py0-py1);
      x.strokeStyle=MUTE; x.lineWidth=1.5; x.beginPath(); x.moveTo(l,py1-10); x.lineTo(l,py0); x.lineTo(r,py0); x.stroke();
      label(x,"depth",l,py1-22,MUTE,13,"center"); label(x,"1.0",l-12,PY(1)+5,MUTE,13,"right"); label(x,"0.0",l-12,PY(0)+5,MUTE,13,"right"); label(x,"distance from the camera →",r,py0+30,MUTE,13,"right");
      x.setLineDash([5,6]); x.strokeStyle="#55545c"; x.beginPath(); x.moveTo(X(n),PY(0)); x.lineTo(X(f),PY(1)); x.stroke(); x.setLineDash([]);
      label(x,"if it were linear",X(f)-8,PY(.84),"#77757a",12,"right");
      x.strokeStyle=Y; x.lineWidth=3; x.beginPath(); for(let zz=n;zz<=f;zz+=.25){ const px=X(zz), yy=PY(depth(zz)); zz===n?x.moveTo(px,yy):x.lineTo(px,yy); } x.stroke();
      const dz=depth(z); x.setLineDash([4,5]); x.strokeStyle="rgba(255,194,14,.6)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(oz,ay+30); x.lineTo(oz,PY(dz)); x.lineTo(l,PY(dz)); x.stroke(); x.setLineDash([]); dot(x,oz,PY(dz),7,Y);
      const half=2*n*f/(f+n);
      $("rgRead").innerHTML=`<span class="k">object</span>distance <b>${z.toFixed(1)}</b> <span class="muted">(near ${n}, far ${f})</span><br>depth <b>${dz.toFixed(3)}</b><span class="k" style="margin-top:10px">half the depth range is used up by</span>distance <b>${half.toFixed(1)}</b> <span class="muted">of ${f}</span>`; } }; })();

/* ---------- painter's algorithm ---------- */
A.painter=(()=>{ const cv=$("ptCv"); let k=0;
  const lis=[...$("ptSteps").querySelectorAll("li")];
  const CAP=["an empty frame","1 · farthest first","2 · then nearer","3 · nearest last","A over B, B over C, C over A: no order works"];
  function show(){ lis.forEach((li,i)=>{ li.classList.toggle("on",i===k-1); li.classList.toggle("done",i<k-1); }); $("ptKey").classList.toggle("on",k>=4); $("ptCap").textContent=CAP[k]; draw(); }
  function bars(x,W,H){ const cx=W/2, cy=H/2+10, cols=["#e3b341","#5b9bd5","#d9534f"], names=["A","B","C"];
    const P=i=>{ const a=i*2*Math.PI/3, c=Math.cos(a), s=Math.sin(a); return [[-200,-104],[150,-104],[150,-36],[-200,-36]].map(([u,v])=>[cx+u*c-v*s,cy+u*s+v*c]); };
    const path=i=>{ const p=P(i); x.beginPath(); x.moveTo(...p[0]); p.slice(1).forEach(q=>x.lineTo(...q)); x.closePath(); };
    const paint=i=>{ path(i); x.fillStyle=cols[i]; x.fill(); x.strokeStyle="#333"; x.lineWidth=2; x.stroke(); };
    [0,1,2].forEach(paint);
    x.save(); x.beginPath(); x.arc(cx-121,cy-70,80,0,7); x.clip(); paint(0); x.restore();   // put A back on top of C where they cross
    [0,1,2].forEach(i=>{ const a=i*2*Math.PI/3, u=-160, v=-70; label(x,names[i],cx+u*Math.cos(a)-v*Math.sin(a),cy+u*Math.sin(a)+v*Math.cos(a)+8,"#121214",24,"center"); }); }
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight; x.fillStyle="#fff"; x.fillRect(0,0,W,H);
    if(k===0){ label(x,"far → near",W/2,H/2,"#999",22,"center"); return; }
    if(k>=4){ bars(x,W,H); return; }
    const im=PAINT[k-1]; if(!im.complete||!im.naturalWidth) return; const r=contain(im.naturalWidth,im.naturalHeight,W-40,H-60); x.imageSmoothingQuality="high"; x.drawImage(im,r.x+20,r.y+10,r.w,r.h); }
  PAINT.forEach(im=>whenLoaded(im,()=>{ if(slides[cur]&&slides[cur].dataset.id==="painter") draw(); }));
  return { enter(d){ k=d<0?4:0; show(); }, step(){ if(k>=4) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; } }; })();

/* ---------- stencil buffer: paint a mask, draw through it ---------- */
function stencilWindow(C,R){ const S=new Uint8Array(C*R);
  for(let j=0;j<R;j++) for(let i=0;i<C;i++){ const x=(i+.5)/C, y=(j+.5)/R, cx=.5, hw=.26, ay=.42, top=.14, bot=.88;
    let inside=(y>=ay&&y<=bot&&Math.abs(x-cx)<=hw)||(y<ay&&Math.hypot((x-cx)/hw,(y-ay)/(ay-top))<=1);
    if(inside&&(Math.abs(x-cx)<.016||Math.abs(y-.62)<.018)) inside=false; S[j*C+i]=inside?1:0; }
  return S; }
A.stencil=(()=>{ const cv=$("stCv"), C=40, R=32; let S=new Uint8Array(C*R), mode="paint", down=false, dirty=true;
  const TIP={paint:`<span class="k">pass 1 · write the mask</span>Draw with stencil op <b>REPLACE</b>: every pixel you touch gets the reference value <b>1</b>. Nothing shows up in the color buffer yet.`,
    erase:`<span class="k">write 0s</span>Same idea with reference value <b>0</b>. Clearing the stencil buffer sets every pixel back to 0.`,
    draw:`<span class="k">pass 2 · test the mask</span>Draw the scene with compare op <b>EQUAL</b> and reference 1. Fragments over a 0 are thrown away, so the picture only shows through the 1s.`};
  const setM=tabs($("stMode"),k=>{ mode=k; $("stTip").innerHTML=TIP[k]; dirty=true; });
  $("stClear").onclick=()=>{ S.fill(0); dirty=true; }; $("stShape").onclick=()=>{ S=stencilWindow(C,R); dirty=true; };
  function paintAt(e){ if(mode==="draw") return; const [mx,my]=localXY(e,cv), i=Math.floor(mx/cv.offsetWidth*C), j=Math.floor(my/cv.offsetHeight*R);
    for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++){ const a=i+di, b=j+dj; if(a>=0&&a<C&&b>=0&&b<R) S[b*C+a]=mode==="paint"?1:0; } dirty=true; }
  cv.addEventListener("pointerdown",e=>{ down=true; cv.setPointerCapture(e.pointerId); paintAt(e); });
  cv.addEventListener("pointermove",e=>{ if(down) paintAt(e); }); cv.addEventListener("pointerup",()=>down=false);
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, cw=W/C, ch=H/R; x.fillStyle="#000"; x.fillRect(0,0,W,H);
    if(mode==="draw"&&DOOM_C.ready){ x.save(); x.beginPath(); for(let j=0;j<R;j++) for(let i=0;i<C;i++) if(S[j*C+i]) x.rect(i*cw,j*ch,cw+.5,ch+.5); x.clip(); const r=cover(DOOM_C.w,DOOM_C.h,W,H); x.drawImage(DOOM_C.im,r.x,r.y,r.w,r.h); x.restore(); }
    x.font=`11px "JetBrains Mono",monospace`; x.textAlign="center";
    for(let j=0;j<R;j++) for(let i=0;i<C;i++){ const v=S[j*C+i];
      if(mode!=="draw"){ if(v){ x.fillStyle="#e8e6df"; x.fillRect(i*cw+.5,j*ch+.5,cw-1,ch-1); } x.fillStyle=v?"#121214":"#55534d"; x.fillText(v,i*cw+cw/2,j*ch+ch/2+4); }
      else if(!v){ x.fillStyle="#2a2a2e"; x.fillText("0",i*cw+cw/2,j*ch+ch/2+4); } }
    x.textAlign="left"; let n=0; S.forEach(v=>n+=v);
    $("stCap").textContent=mode==="draw"?`scene drawn where stencil = 1 · ${n} of ${C*R} pixels`:`stencil buffer · ${n} pixels = 1`; dirty=false; }
  return { enter(){ S=new Uint8Array(C*R); setM("paint"); mode="paint"; $("stTip").innerHTML=TIP.paint; dirty=true; }, tick(){ if(dirty) draw(); } }; })();

/* ---------- stencil code: drawing through a window ---------- */
(()=>{ const cv=$("scCv"), C=48, R=26, S=stencilWindow(C,R); let k=0;
  const CAP=["depth-stencil texture · stencil cleared to 0","mask pipeline · writes 1, no color","scene pipeline · EQUAL 1","the frame: the scene through the window"];
  function draw(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, cw=W/C, ch=H/R; x.fillStyle="#000"; x.fillRect(0,0,W,H);
    if(k>=2&&DOOM_C.ready){ x.save(); x.beginPath(); for(let j=0;j<R;j++) for(let i=0;i<C;i++) if(S[j*C+i]) x.rect(i*cw,j*ch,cw+.5,ch+.5); x.clip(); const r=cover(DOOM_C.w,DOOM_C.h,W,H); x.globalAlpha=k===2?.55:1; x.drawImage(DOOM_C.im,r.x,r.y,r.w,r.h); x.restore(); x.globalAlpha=1; }
    if(k<3){ x.font=`9px "JetBrains Mono",monospace`; x.textAlign="center";
      for(let j=0;j<R;j++) for(let i=0;i<C;i++){ const v=k>=1?S[j*C+i]:0; if(v&&k===1){ x.fillStyle="rgba(232,230,223,.9)"; x.fillRect(i*cw+.5,j*ch+.5,cw-1,ch-1); } x.fillStyle=v&&k===1?"#121214":v?"rgba(255,255,255,.6)":"#3c3a36"; x.fillText(v,i*cw+cw/2,j*ch+ch/2+3); }
      x.textAlign="left"; }
    $("scCap").textContent=CAP[k]; }
  codeSteps("stcode",{pre:$("scCode"),tip:$("scTip"),onStep:s=>{ k=s; draw(); },steps:[
    {lines:[[1,5]],tip:`<span class="k">1 · depth + stencil format</span>The stencil lives in the <b>same texture</b> as depth: 24 bits of depth + 8 bits of stencil. Not every GPU supports <code>D24_UNORM_S8_UINT</code>, so check and fall back.`},
    {lines:[[7,18]],tip:`<span class="k">2 · the mask pipeline</span>The test <b>always</b> passes and <b>REPLACE</b> writes the reference value into the stencil. A color write mask of 0 keeps the shape out of the color buffer.`},
    {lines:[[20,27]],tip:`<span class="k">3 · the scene pipeline</span>The test passes only where stencil <b>EQUAL</b> the reference. <b>KEEP</b> leaves the stencil as it is.`},
    {lines:[[29,35]],tip:`<span class="k">4 · every frame</span>Clear the stencil to 0 when the pass begins, set the reference to <b>1</b>, draw the mask first, then the scene.`}]});
  DOOM_C.im.addEventListener("load",()=>{ if(slides[cur]&&slides[cur].dataset.id==="stcode") draw(); });
})();

/* ---------- render targets ---------- */
A.targets=(()=>{ const svg=$("tgSvg"); let mode="swap";
  const TIP={swap:`<span class="k">drawing to the window</span>Color target 0 is the <b>swapchain texture</b> you get from <code>SDL_WaitAndAcquireGPUSwapchainTexture</code>. When the command buffer is submitted, it is shown in the window.`,
    rt:`<span class="k">drawing to a render target</span>Color target 0 is <b>your</b> texture. It was created with <code>COLOR_TARGET | SAMPLER</code> usage, so a later pass can bind it and sample it like any image.`};
  const setM=tabs($("tgMode"),k=>{ mode=k; draw(); });
  const box=(x,y,w,h,col,dash)=>svgEl("rect",{x,y,width:w,height:h,rx:14,fill:"#16161a",stroke:col,"stroke-width":2,"stroke-dasharray":dash||""},svg);
  function draw(){ svg.innerHTML=""; $("tgTip").innerHTML=TIP[mode]; const rt=mode==="rt";
    box(24,160,290,290,BLUE); svgEl("rect",{x:24,y:160,width:290,height:52,rx:14,fill:"rgba(106,184,255,.18)"},svg);
    textSvg(svg,"SDL_BeginGPURenderPass",169,193,BLUE,17,"middle",700);
    [[285,"color target 0","SDL_GPUColorTargetInfo"],[390,"depth-stencil target","SDL_GPUDepthStencilTargetInfo"]].forEach(([y,t,s2])=>{ textSvg(svg,t,44,y-22,INK,15); textSvg(svg,s2,44,y+26,MUTE,12); svgEl("circle",{cx:290,cy:y,r:9,fill:"#16161a",stroke:INK,"stroke-width":2},svg); });
    box(470,40,320,250,rt?GREEN:Y,rt?"8 6":"");
    svgEl("image",{href:"{{IMG:doom-color.jpg}}",x:490,y:58,width:280,height:158,preserveAspectRatio:"xMidYMid slice"},svg);
    textSvg(svg,rt?"colorTexture":"swapchain texture",490,246,rt?GREEN:Y,18,"start",600);
    textSvg(svg,rt?"COLOR_TARGET | SAMPLER":"shown in the window",490,270,MUTE,13);
    box(470,330,320,250,PURPLE);
    svgEl("image",{href:"{{IMG:doom-depth.png}}",x:490,y:348,width:280,height:158,preserveAspectRatio:"xMidYMid slice"},svg);
    textSvg(svg,"depthTexture",490,536,PURPLE,18,"start",600); textSvg(svg,"D32_FLOAT · DEPTH_STENCIL_TARGET",490,560,MUTE,13);
    arrowSvg(svg,300,285,462,170,rt?GREEN:Y,3); arrowSvg(svg,300,390,462,455,PURPLE,3);
    if(rt){ svgEl("path",{d:"M470,120 C 380,80 230,70 150,150",fill:"none",stroke:GREEN,"stroke-width":3,"stroke-dasharray":"8 7"},svg); arrowSvg(svg,160,138,148,154,GREEN,3); textSvg(svg,"bind + sample next pass",250,78,GREEN,14,"middle"); }
  }
  return { enter(){ setM("swap"); mode="swap"; draw(); } }; })();

/* ---------- two passes ---------- */
A.passes=(()=>{ let k=0;
  const r1=[...$("psRow1").children], r2=[...$("psRow2").children];
  const nodes=[...r1.filter(e=>e.classList.contains("fn")),...r2.filter(e=>e.classList.contains("fn"))];
  const TIP=[`<span class="k">pass 1</span>The scene: the same models and camera as always.`,
    `<span class="k">pass 1</span>The vertex shader transforms the vertices, nothing new.`,
    `<span class="k">pass 1</span>The fragment shader colors the pixels, nothing new.`,
    `<span class="k">pass 1</span>But the pixels land in <b>our color texture</b> (and our depth texture), not the window. <code>store_op = STORE</code> keeps them.`,
    `<span class="k">pass 2</span>Bind that color texture to a sampler slot, like any image from a file.`,
    `<span class="k">pass 2</span>Draw something that shows it: a cube (render to texture) or <b>one triangle that covers the screen</b> (post-processing).`,
    `<span class="k">pass 2</span>The fragment shader samples the texture. It can change the colors on the way.`,
    `<span class="k">pass 2</span>This pass draws into the <b>swapchain texture</b>, so the result is shown in the window.`];
  function show(){ nodes.forEach((n,i)=>{ n.classList.toggle("on",i<=k); n.classList.toggle("cur",i===k); });
    [r1,r2].forEach((row,ri)=>row.filter(e=>e.classList.contains("ar")).forEach((a,ai)=>a.classList.toggle("on",ri*4+ai+1<=k)));
    $("psTip").innerHTML=TIP[k]; }
  return { enter(d){ k=d<0?7:0; show(); }, step(){ if(k>=7) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; } }; })();

/* ---------- render target code ---------- */
codeSteps("rtcreate",{pre:$("rcCode"),tip:$("rcTip"),pipe:$("rcPipe"),steps:[
  {lines:[[1,10]],tip:`<span class="k">1 · the color texture</span>Two usage flags: <code>COLOR_TARGET</code> so a render pass can draw into it, and <code>SAMPLER</code> so a shader can read it later. 512×512 here; for post-processing, use the window size.`},
  {lines:[[12,16]],tip:`<span class="k">2 · the depth texture</span>Copy the description, change the format and usage. Without it, pass 1 has no depth test and the cube draws inside out.`},
  {lines:[[18,25]],tip:`<span class="k">3 · the pipeline</span>A pipeline is built for <b>specific target formats</b>. The one that draws into the render target must say <code>R8G8B8A8_UNORM</code>; the one for the window uses <code>SDL_GetGPUSwapchainTextureFormat()</code>.`}]});
codeSteps("rtframe",{pre:$("rfCode"),tip:$("rfTip"),pipe:$("rfPipe"),steps:[
  {lines:[[1,17]],tip:`<span class="k">pass 1</span>The color target is <b>our texture</b>. <code>STOREOP_STORE</code> keeps the pixels after the pass, because pass 2 needs them. Depth isn’t needed after, so <code>DONT_CARE</code>.`},
  {lines:[[19,23]],tip:`<span class="k">acquire the window</span>Get the swapchain texture. It can be <code>nullptr</code> (for example, the window is minimized), so check before drawing.`},
  {lines:[[24,34]],tip:`<span class="k">pass 2</span>A new render pass into the swapchain. Bind <code>colorTexture</code> with a sampler and draw: the texture shows up on the model.`},
  {lines:[[35,35]],tip:`<span class="k">submit</span>One command buffer, two passes. The GPU runs them in order, so pass 2 always sees what pass 1 drew this frame.`}]});

/* ---------- class sketch ---------- */
codeTips($("clCode"),$("clTip"),[
  [1,22,`<span class="k">RenderTarget</span>Owns the textures for one off-screen framebuffer.`],
  [4,4,`<span class="k">Create</span>Makes the color texture (<code>COLOR_TARGET | SAMPLER</code>) and, if asked, a <code>D32_FLOAT</code> depth texture of the same size. Returns false if SDL fails.`],
  [5,5,`<span class="k">Destroy</span><code>SDL_ReleaseGPUTexture</code> on both textures. Call it, then <code>Create</code> again, when the window is resized.`],
  [7,8,`<span class="k">Begin</span>Fills in <code>SDL_GPUColorTargetInfo</code> (clear, store) and <code>SDL_GPUDepthStencilTargetInfo</code>, then calls <code>SDL_BeginGPURenderPass</code>. The caller draws and ends the pass.`],
  [10,10,`<span class="k">GetTexture</span>Bind this in a later pass with <code>SDL_BindGPUFragmentSamplers</code>.`],
  [11,11,`<span class="k">GetFormat</span>A pipeline that draws into this target needs this format in its <code>target_info</code>.`],
  [12,13,`<span class="k">size</span>Use it for the viewport and the camera’s aspect ratio, and as <code>Resolution</code> in the post-process shader.`],
  [15,21,`<span class="k">members</span>Keep the device so <code>Destroy</code> can release the textures.`],
  [24,30,`<span class="k">using it</span>Create once. Every frame: <code>Begin</code>, draw, <code>SDL_EndGPURenderPass</code>, then sample <code>target.GetTexture()</code>.`]],
  `<span class="k">RenderTarget</span>Hover a line. This is a sketch: rename things to match your engine.`);

/* ---------- render to texture demo ---------- */
A.rttdemo=(()=>{ const cv=$("rdCv"), st=orbit(cv,{yaw:.6,pitch:-.35}); let size=128, t=0, rt=null;
  tabs($("rdSize"),k=>{ size=+k; })("128");
  return { enter(){ size=128; tabs($("rdSize"),k=>{ size=+k; })("128"); },
    tick(dt){ t+=dt/1000; if(!GL||!P.lit){ noGL(cv); return; } if(!rt) rt=GL.target();
      if(!st.moved) st.yaw+=dt*.0002;
      GL.render(cv,(w,h)=>{
        rt.size(size,size);
        // pass 1: the inner cube, into the render target
        GL.pass(rt,[.1,.11,.16]); GL.bind(0,TX.inner,SM.mip);
        const VPi=M4.mul(M4.persp(.8,1,.1,50),M4.lookAt([0,0,4.6],[0,0,0],[0,1,0]));
        GL.use(P.lit,{uModel:M4.chain(M4.RY(t*.9),M4.RX(t*.6)),uVP:VPi,uColor:[1,1,1],uLightDir:[.4,.8,.9],uAmb:.55,uUseTex:1,uTex:0,uUnlit:0,uFlip:0}); GL.draw(MESH.cube);
        // pass 2: the outer cube, textured with the render target
        GL.pass(null,[.051,.051,.059]); GL.bind(0,rt.tex,SM.lin);
        const VP=M4.mul(M4.persp(.8,w/h,.1,50),M4.lookAt(eyeOf(st,5.2),[0,0,0],[0,1,0]));
        GL.use(P.lit,{uModel:M4.S(1.2),uVP:VP,uColor:[1,1,1],uLightDir:[.5,.9,.6],uAmb:.55,uUseTex:1,uTex:0,uUnlit:.35,uFlip:1}); GL.draw(MESH.cube);
      });
      GL.render($("rdRT"),()=>{ GL.pass(null,[0,0,0]); GL.bind(0,rt.tex,SM.near); GL.use(P.copy,{uTex:0}); GL.fullscreen(); });
      $("rdCap").textContent=`render target ${size} × ${size}`; } }; })();

/* ---------- post-processing: pick one effect, drag the split ---------- */
A.post=(()=>{ const cv=$("poCv"), box=$("poFx"); let fx=1, split=.5, drag=false, t=0;
  box.innerHTML=FX.map(([n,b])=>`<button class="btn" data-b="${b}" data-n="${n}">${n}</button>`).join("");
  const btns=[...box.children]; btns.forEach(b=>b.onclick=()=>{ fx=+b.dataset.b; sync(); });
  function sync(){ btns.forEach(b=>b.classList.toggle("on",+b.dataset.b===fx)); const n=FX.find(f=>f[1]===fx)[0]; $("poTip").innerHTML=FXTIP[n]; $("poCap").textContent=n; }
  cv.addEventListener("pointerdown",e=>{ drag=true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener("pointermove",e=>{ if(drag) move(e); }); cv.addEventListener("pointerup",()=>drag=false);
  function move(e){ const [mx]=localXY(e,cv); split=clamp(mx/cv.offsetWidth,0,1); }
  return { enter(){ split=.5; sync(); },
    tick(dt){ t+=dt/1000; postFrame(cv,fx,split,t); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, sx=W*split;
      x.fillStyle=Y; x.fillRect(sx-1.5,0,3,H); dot(x,sx,H/2,14,Y); label(x,"⇔",sx,H/2+6,"#121214",17,"center"); } }; })();

/* ---------- post-process shader: one snippet per effect ---------- */
const SAMPLE="float3 color = base_texture.Sample(base_sampler, uv).rgb;";
const SNIP={
  grayscale:{c:[SAMPLE,"","// grayscale: replace the color with its brightness","color = dot(color, float3(0.299, 0.587, 0.114));"],hl:[3,4],
    tip:`<span class="k">dot product</span><code>0.299·r + 0.587·g + 0.114·b</code>: one number, the brightness. Assigning a float to a <code>float3</code> copies it into r, g and b, so the color turns gray.`},
  invert:{c:[SAMPLE,"","// invert: flip every channel","color = float3(1, 1, 1) - color;"],hl:[3,4],
    tip:`<span class="k">1 − color</span>Each channel runs from 0 to 1, so subtracting from 1 flips it: 0.2 becomes 0.8. Black ↔ white, blue ↔ orange.`},
  tint:{c:[SAMPLE,"","// tint: multiply by the material color","color *= material.baseColor.rgb;"],hl:[3,4],
    tip:`<span class="k">multiply</span>Multiplying can only keep or remove light. A <code>baseColor</code> of (1, 0.82, 0.55) keeps all the red and cuts the blue: warm. White (1, 1, 1) changes nothing.`},
  grain:{c:[SAMPLE,"","// grain: a random value per pixel, new every frame","float noise = Random(input.position.xy + frame.time);","color += (noise - 0.5) * 0.25;"],hl:[3,5],
    tip:`<span class="k">noise − 0.5</span><code>Random</code> gives 0 to 1. Subtracting 0.5 centers it on 0, so pixels get brighter <b>or</b> darker; 0.25 sets the strength. <code>frame.time</code> makes it change every frame. Next slide: how Random works.`},
  scanline:{c:[SAMPLE,"","// scanline: darken one row of pixels out of every 3","if (fmod(input.position.y, 3.0) < 1.0)","    color *= 0.75;"],hl:[3,5],
    tip:`<span class="k">SV_Position</span><code>input.position</code> is the pixel's position on screen, in <b>pixels</b>. <code>fmod(y, 3)</code> counts 0, 1, 2, 0, 1, 2… down the screen; every row that lands on 0 is darkened.`},
  vignette:{c:[SAMPLE,"","// vignette: darker the farther from the center","float d = distance(uv, float2(0.5, 0.5));","color *= 1.0 - smoothstep(0.3, 0.8, d);"],hl:[3,5],
    tip:`<span class="k">smoothstep(0.3, 0.8, d)</span>0 inside a distance of 0.3, 1 beyond 0.8, a smooth curve between. <code>1 −</code> that keeps the middle bright and fades the corners (a corner is about 0.71 from the center).`},
  posterize:{c:[SAMPLE,"","// posterize: round each channel to a few levels","float levels = max(2.0, (float) material.iparams[1]);","color = floor(color * (levels - 1.0) + 0.5) / (levels - 1.0);"],hl:[3,5],
    tip:`<span class="k">round to levels</span>With 4 levels each channel can only be 0, ⅓, ⅔ or 1. Scale up by 3, round with <code>floor(x + 0.5)</code>, scale back down. <code>max</code> keeps at least 2 levels (and no divide by zero).`},
  pixelate:{c:["float2 uv = input.texcoord;","","// pixelate: snap the uv to a 100 x 100 grid of blocks","uv = floor(uv * 100.0) / 100.0;","",SAMPLE],hl:[3,4],
    tip:`<span class="k">before Sample</span>This one changes <b>where</b> we read, not the color. Every uv inside a block rounds down to the same corner, so the whole block shows one texel.`},
  wave:{c:["float2 uv = input.texcoord;","","// wave: shift each row sideways with a moving sine wave","uv.x += sin(frame.time + uv.y * 40.0) * 0.01;","",SAMPLE],hl:[3,4],
    tip:`<span class="k">sin(time + uv.y · 40)</span>Each row gets a different sideways shift: 40 sets how many waves fit on the screen, 0.01 how far they push, and <code>frame.time</code> makes them roll.`}
};
A.postcode=(()=>{ const cv=$("pcCv"), box=$("pcFx"), pre=$("pcCode"); let fx="grayscale", t=0;
  box.innerHTML=FX.map(([n])=>`<button class="btn sm" data-n="${n}">${n}</button>`).join("");
  const btns=[...box.children]; btns.forEach(b=>b.onclick=()=>{ fx=b.dataset.n; sync(); });
  function sync(){ const s=SNIP[fx], uvFx=fx==="pixelate"||fx==="wave";
    btns.forEach(b=>b.classList.toggle("on",b.dataset.n===fx));
    setCode(pre,s.c.join("\n")); hlLines(pre,[s.hl]); $("pcTip").innerHTML=s.tip; $("pcCap").textContent=fx;
    $("pcWhere").innerHTML=uvFx?`<b class="y">uv effect:</b> runs <b>before</b> the texture is sampled. It moves where each pixel reads from.`:`<b class="y">color effect:</b> runs <b>after</b> the texture is sampled. It changes the color each pixel already has.`; }
  return { enter(){ fx="grayscale"; sync(); }, tick(dt){ t+=dt/1000; postFrame(cv,FX.find(f=>f[0]===fx)[1],-1,t); } }; })();

/* ---------- random numbers: hash the pixel position ---------- */
const f32=Math.fround, frac=x=>x-Math.floor(x);
function hashSteps(px,py){
  const p3=[frac(f32(px*.1031)),frac(f32(py*.1031)),frac(f32(px*.1031))].map(f32);
  const d=f32(p3[0]*(p3[1]+33.33)+p3[1]*(p3[2]+33.33)+p3[2]*(p3[0]+33.33));
  const q=p3.map(v=>f32(v+d)), r=frac(f32((q[0]+q[1])*q[2]));
  return {p3,d,q,r};
}
A.hash=(()=>{ const cv=$("hsCv"), tip=$("hsTip"); let useT=false, t=0, hov=[37,21], last="";
  const IDLE="Hover a line. A GPU has no <code>rand()</code>: every pixel runs at the same time, with no shared state. So we <b>scramble the input</b> into a number that <i>looks</i> random.";
  codeTips($("hsCode"),tip,[
    [1,2,"<span class='k'>pseudo-random</span>Not really random: a <b>hash</b>. The same <code>p</code> always gives the same value, but neighbors give very different ones. This one is Dave Hoskins' <i>Hash without Sine</i>, which gives the same answer on every GPU."],
    [4,5,"<span class='k'>scramble</span><code>p.xyx</code> makes three values from two. Multiplying by 0.1031 and keeping only the <code>frac</code> (the part after the decimal point) throws away the whole part."],
    [7,8,"<span class='k'>mix</span>The dot product adds every component times another one, so changing x changes all three. 33.33 keeps small values from multiplying down to 0."],
    [10,11,"<span class='k'>combine</span>Multiply the parts together and keep the fraction: a value from 0 up to (not including) 1."]],IDLE);
  codeTips($("hsUse"),tip,[
    [1,1,"<span class='k'>the input</span><code>input.position.xy</code> is different for every pixel. Adding <code>frame.time</code> changes the input every frame, so the grain moves. Try the button."],
    [2,2,"<span class='k'>−0.5, ×0.25</span>Center the noise on 0 and shrink it: each pixel is nudged at most 0.125 brighter or darker."]],IDLE);
  const cell=()=>Math.max(6,Math.round(cv.offsetWidth/64));
  cv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,cv), s=cell(); hov=[Math.floor(mx/s),Math.floor(my/s)]; });
  $("hsTime").onclick=()=>{ useT=!useT; $("hsTime").classList.toggle("on",useT); $("hsTime").textContent="+ frame.time: "+(useT?"on":"off"); };
  const v3=a=>`(${a.map(v=>v.toFixed(3)).join(", ")})`;
  return { enter(){ useT=false; $("hsTime").classList.remove("on"); $("hsTime").textContent="+ frame.time: off"; tip.innerHTML=IDLE; last=""; },
    tick(dt){ if(useT) t+=dt/1000; const tt=useT?Math.floor(t*30)/30:0;
      fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, s=cell(), nx=Math.ceil(W/s), ny=Math.ceil(H/s);
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const v=Math.round(hashSteps(i+.5+tt,j+.5+tt).r*255); x.fillStyle=`rgb(${v},${v},${v})`; x.fillRect(i*s,j*s,s,s); }
      const [hi,hj]=hov; x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(hi*s-1.5,hj*s-1.5,s+3,s+3);
      const px=hi+.5+tt, py=hj+.5+tt, k=hashSteps(px,py);
      const row=(a,b)=>`<div style="display:grid;grid-template-columns:220px 1fr"><span>${a}</span><span>${b}</span></div>`;
      const html=row("p",`<b>(${px.toFixed(2)}, ${py.toFixed(2)})</b>`)+row("frac(p.xyx · 0.1031)",v3(k.p3))+row("+ dot(…) = + "+k.d.toFixed(2),v3(k.q))+row("frac((x + y) · z)",`<b>${k.r.toFixed(4)}</b>`);
      if(html!==last){ $("hsRead").innerHTML=html; last=html; } } }; })();

/* ---------- perlin noise: the same math as noise.hlsli ---------- */
const FADES={ quintic:t=>t*t*t*(t*(t*6-15)+10), cubic:t=>t*t*(3-2*t), linear:t=>t };
function pGrad(gx,gy){ const a=frac(f32(Math.sin(gx*127.1+gy*311.7)*43758.5453))*6.2831853; return [Math.cos(a),Math.sin(a)]; }
function perlin(px,py,fade=FADES.quintic){
  const cx=Math.floor(px), cy=Math.floor(py), lx=px-cx, ly=py-cy, fx=fade(lx), fy=fade(ly);
  const g00=pGrad(cx,cy), g10=pGrad(cx+1,cy), g01=pGrad(cx,cy+1), g11=pGrad(cx+1,cy+1);
  const n00=g00[0]*lx+g00[1]*ly, n10=g10[0]*(lx-1)+g10[1]*ly, n01=g01[0]*lx+g01[1]*(ly-1), n11=g11[0]*(lx-1)+g11[1]*(ly-1);
  const b=lerp(n00,n10,fx), t=lerp(n01,n11,fx);
  return {cx,cy,lx,ly,fx,fy,g:[g00,g10,g01,g11],n:[n00,n10,n01,n11],b,t,v:lerp(b,t,fy)};
}
// the noise as gray pixels: map(x,y) gives the noise position of pixel (x,y)
function noiseCanvas(W,H,map,fade){ const c=document.createElement("canvas"); c.width=W; c.height=H;
  const x=c.getContext("2d"), id=x.createImageData(W,H), d=id.data;
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const [u,v]=map(i+.5,j+.5), g=Math.round(clamp(perlin(u,v,fade).v*.5+.5,0,1)*255), k=(j*W+i)*4; d[k]=d[k+1]=d[k+2]=g; d[k+3]=255; }
  x.putImageData(id,0,0); return c; }
const v2=(a,d=2)=>`(${a[0].toFixed(d)}, ${a[1].toFixed(d)})`;
const nCol=n=>n>=0?GREEN:RED;
const pRow=(a,b,w=210)=>`<div style="display:grid;grid-template-columns:${w}px 1fr"><span>${a}</span><span>${b}</span></div>`;

A.perlin=(()=>{ const cv=$("plCv"), steps=[...$("plSteps").children]; let k=0, P=[2.38,1.62], field=null, fkey="", last="";
  const C=150, OX=.55, OY=.6;   // cell size in px, where the grid starts (in cells)
  const toN=(x,y,H)=>[x/C-OX,(H-y)/C-OY];   // y up, like the code: n00 is bottom-left
  const toS=(u,v,H)=>[(u+OX)*C,H-(v+OY)*C];
  const CAPS=["cell = floor(p) · local = frac(p)","a random gradient at every corner","dot(gradient, point − corner)","fade + lerp: the noise"];
  const NM=["n00","n10","n01","n11"], CO=[[0,0],[1,0],[0,1],[1,1]];
  cv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,cv); P=toN(mx,my,cv.offsetHeight); });
  function show(){ steps.forEach((li,i)=>{ li.classList.toggle("on",i===k); li.classList.toggle("done",i<k); }); $("plCap").textContent=CAPS[k]; last=""; }
  return { enter(d){ k=d<0?3:0; P=[2.38,1.62]; show(); }, step(){ if(k>=3) return false; k++; show(); return true; }, back(){ if(k<=0) return false; k--; show(); return true; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, r=perlin(P[0],P[1]);
      x.fillStyle="#0d0d0f"; x.fillRect(0,0,W,H);
      if(k>=3){ const key=W+"x"+H; if(fkey!==key){ field=noiseCanvas(W,H,(i,j)=>toN(i,j,H)); fkey=key; } x.drawImage(field,0,0,W,H); x.fillStyle="rgba(13,13,15,.35)"; x.fillRect(0,0,W,H); }
      const u0=Math.floor(-OX), u1=Math.ceil(W/C-OX), w0=Math.floor(-OY), w1=Math.ceil(H/C-OY);
      x.strokeStyle=k>=3?"rgba(255,255,255,.22)":LINE; x.lineWidth=2; x.beginPath();
      for(let u=u0;u<=u1;u++){ const [sx]=toS(u,0,H); x.moveTo(sx,0); x.lineTo(sx,H); }
      for(let v=w0;v<=w1;v++){ const [,sy]=toS(0,v,H); x.moveTo(0,sy); x.lineTo(W,sy); }
      x.stroke();
      const [ax,ay]=toS(r.cx,r.cy+1,H); x.strokeStyle=Y; x.lineWidth=3; x.strokeRect(ax,ay,C,C);
      const [px,py]=toS(P[0],P[1],H);
      if(k>=1) for(let u=u0;u<=u1;u++) for(let v=w0;v<=w1;v++){ const g=pGrad(u,v), [sx,sy]=toS(u,v,H), mine=u>=r.cx&&u<=r.cx+1&&v>=r.cy&&v<=r.cy+1;
        x.globalAlpha=mine?1:.45; arrow2d(x,sx,sy,sx+g[0]*C*.42,sy-g[1]*C*.42,BLUE,mine?4:3,mine?14:11); dot(x,sx,sy,mine?5:4,BLUE); x.globalAlpha=1; }
      if(k===0){ const [sx,sy]=toS(r.cx,r.cy,H); arrow2d(x,sx,sy,px,py,Y,3,13); dot(x,sx,sy,6,Y); label(x,"cell "+`(${r.cx}, ${r.cy})`,sx+8,sy+22,Y,15); }
      if(k>=2) CO.forEach(([i,j],q)=>{ const [sx,sy]=toS(r.cx+i,r.cy+j,H), n=r.n[q];
        x.setLineDash([6,6]); x.strokeStyle=INK; x.lineWidth=2; x.beginPath(); x.moveTo(sx,sy); x.lineTo(px,py); x.stroke(); x.setLineDash([]);
        const lx=sx+(i?12:-12), ly=sy+(j?-12:24);
        x.font='600 16px "JetBrains Mono",monospace'; x.textAlign=i?"left":"right"; const t=`${NM[q]} ${n>=0?"+":""}${n.toFixed(2)}`, tw=x.measureText(t).width;
        x.fillStyle="rgba(13,13,15,.85)"; x.fillRect(i?lx-4:lx-tw-4,ly-17,tw+8,24); x.fillStyle=nCol(n); x.fillText(t,lx,ly); x.textAlign="left"; });
      dot(x,px,py,8,Y,"#0d0d0f");
      let html;
      if(k===0) html=pRow("p",`<b>${v2(P)}</b>`)+pRow("cell = floor(p)",v2([r.cx,r.cy],0))+pRow("local = frac(p)",`<b>${v2([r.lx,r.ly])}</b>`)+`<div class="muted" style="margin-top:6px">local runs 0 → 1 across the cell, on each axis</div>`;
      else if(k===1) html=NM.map((m,q)=>pRow(`gradient at ${v2([r.cx+CO[q][0],r.cy+CO[q][1]],0)}`,`<span style="color:${BLUE}">${v2(r.g[q])}</span>`,250)).join("")+`<div class="muted" style="margin-top:6px">length 1: only the direction is random</div>`;
      else if(k===2) html=NM.map((m,q)=>pRow(`${m} = dot(g, local − ${v2(CO[q],0)})`,`<b style="color:${nCol(r.n[q])}">${r.n[q].toFixed(3)}</b>`,330)).join("")+`<div class="muted" style="margin-top:6px">gradient points at p: <span style="color:${GREEN}">+</span> · away: <span style="color:${RED}">−</span></div>`;
      else html=pRow("fade(local)",v2([r.fx,r.fy]),250)+pRow("bottom = lerp(n00, n10)",r.b.toFixed(3),250)+pRow("top = lerp(n01, n11)",r.t.toFixed(3),250)+pRow("lerp(bottom, top)",`<b>${r.v.toFixed(3)}</b>`,250)+pRow("* 0.5 + 0.5",`<b>${(r.v*.5+.5).toFixed(3)}</b>`,250);
      if(html!==last){ $("plRead").innerHTML=html; last=html; } } }; })();

A.perlincode=(()=>{ const cv=$("pnCv"), tip=$("pnTip"); let fade="quintic", scale=6, P=[2.4,3.6], field=null, fkey="", last="";
  const IDLE="Hover a line, or a pixel. Drag <b>scale</b> for more, smaller blobs, and switch the <b>fade</b> to see why it matters.";
  codeTips($("pnCode"),tip,[
    [1,6,"<span class='k'>PerlinGradient2D</span>A random <b>direction</b> for one grid corner. The same corner always gets the same direction, so the noise never changes from frame to frame."],
    [3,3,"<span class='k'>hash → angle</span>The classic sine hash: <code>dot</code> mixes x and y, <code>sin</code> × a big number scrambles it, <code>frac</code> keeps 0–1. × 2π (6.2831853) turns it into an angle."],
    [5,5,"<span class='k'>unit vector</span>cos and sin of an angle always give length 1. Only the direction is random."],
    [10,11,"<span class='k'>cell, local</span><code>floor</code> is the bottom-left corner of the cell. <code>frac</code> is the position inside the cell, 0 to 1 on each axis."],
    [13,14,"<span class='k'>quintic fade</span>6t⁵ − 15t⁴ + 10t³ goes 0 → 1 and is flat at both ends, so there are no creases at the cell edges. Try <b>none</b>."],
    [16,19,"<span class='k'>four corners</span>Each corner’s gradient, dotted with the vector from that corner to the point. Pointing at the point: positive. Away: negative. On a corner the vector is 0, so the noise is always 0 at grid points."],
    [21,22,"<span class='k'>blend along x</span>Mix the bottom pair, then the top pair, by <code>fade.x</code>."],
    [24,24,"<span class='k'>blend along y</span>Mix the two rows by <code>fade.y</code>. Bilinear interpolation, with a smooth curve instead of a straight line."]],IDLE);
  codeTips($("pnUse"),tip,[[1,2,"<span class='k'>remap</span>The result is centered on 0 and stays within about ±0.7. <code>* 0.5 + 0.5</code> moves it into 0–1. <code>scale</code> is how many cells fit across the texture."]],IDLE);
  const setFade=tabs($("pnFade"),f=>{ fade=f; });
  const sl=slider("pnS",v=>v,v=>{ scale=v; });
  const toN=(x,y,H)=>[x/H*scale,(H-y)/H*scale];
  cv.addEventListener("pointermove",e=>{ const [mx,my]=localXY(e,cv); P=toN(mx,my,cv.offsetHeight); });
  return { enter(){ fade="quintic"; setFade("quintic"); sl.set(6); P=[2.4,3.6]; tip.innerHTML=IDLE; last=""; },
    tick(){ fitCanvas(cv); const x=ctxOf(cv), W=cv.offsetWidth, H=cv.offsetHeight, key=[W,H,scale,fade].join();
      if(fkey!==key){ field=noiseCanvas(W,H,(i,j)=>toN(i,j,H),FADES[fade]); fkey=key; }
      x.drawImage(field,0,0,W,H);
      const r=perlin(P[0],P[1],FADES[fade]), c=H/scale, sx=r.cx*c, sy=H-(r.cy+1)*c, px=P[0]*c, py=H-P[1]*c;
      x.strokeStyle=Y; x.lineWidth=2; x.strokeRect(sx,sy,c,c); dot(x,px,py,6,Y,"#0d0d0f");
      $("pnCap").textContent=`PerlinNoise2D(uv * ${scale}) · ${fade==="linear"?"no fade":fade+" fade"}`;
      const n=r.n.map(v=>`<span style="color:${nCol(v)}">${v>=0?"+":""}${v.toFixed(2)}</span>`);
      const html=pRow("position",v2(P),130)+pRow("cell · local",`${v2([r.cx,r.cy],0)} · ${v2([r.lx,r.ly])}`,130)+pRow("fade",v2([r.fx,r.fy]),130)
        +pRow("n00 n10",`${n[0]}  ${n[1]}`,130)+pRow("n01 n11",`${n[2]}  ${n[3]}`,130)+pRow("result",`<b>${r.v.toFixed(3)}</b> → ${(r.v*.5+.5).toFixed(3)}`,130);
      if(html!==last){ $("pnRead").innerHTML=html; last=html; } } }; })();

/* ---------- bit flags: postprocess.hlsli ---------- */
A.bitflags=(()=>{ const cv=$("flgCv"), box=$("flgFx"), pre=$("flgCode"), tip=$("flgTip"); let fx=1|32, t=0;
  const LN={pixelate:[8,8],wave:[9,9],grayscale:[13,13],invert:[14,14],tint:[15,15],posterize:[16,20],grain:[21,22],scanline:[23,23],vignette:[24,25]};
  const IDLE="Hover a line, or switch effects on and off. Each effect owns one <b>bit</b>, so any mix fits in one <code>uint</code>.";
  codeTips($("flgHlsli"),tip,[
    [1,1,"<span class='k'>#pragma once</span>The file is only included once, even if two shaders include it."],
    [3,6,"<span class='k'>powers of two</span>1, 2, 4, 8… each has exactly <b>one</b> bit set. Add them up and every combination gives a different number. <code>static const</code> makes them compile-time constants, not uniforms."]],IDLE);
  codeTips(pre,tip,[
    [1,1,"<span class='k'>#include</span>The fragment shader gets the flag names. Your C++ code needs the same values (an <code>enum</code> with the same numbers)."],
    [5,5,"<span class='k'>iparams[0]</span>The material's first integer parameter holds the flags. C++ sets it: <code>material.iparams[0] = GRAYSCALE | VIGNETTE;</code>"],
    [8,9,"<span class='k'>uv effects first</span>They change where we sample, so they must run before <code>Sample</code>."],
    [13,13,"<span class='k'>effects &amp; GRAYSCALE</span>Bitwise AND keeps only the GRAYSCALE bit. Nonzero means it was set: the <code>if</code> runs."],
    [16,20,"<span class='k'>iparams[1]</span>Posterize reads its number of levels from the next slot, because slot 0 is taken by the flags."],
    [23,23,"<span class='k'>(effects &amp; SCANLINE) &amp;&amp; …</span>Test the flag <b>and</b> the row. The parentheses make the order obvious: check the bit first, then combine with <code>&amp;&amp;</code>."]],IDLE);
  box.innerHTML=FX.map(([n,b])=>`<button class="btn sm" data-b="${b}" data-n="${n}" style="padding:7px 6px;font-size:15px">${n}</button>`).join("");
  const btns=[...box.children]; btns.forEach(b=>b.onclick=()=>{ fx^=+b.dataset.b; sync(); });
  function sync(){ btns.forEach(b=>b.classList.toggle("on",!!(fx&+b.dataset.b)));
    const on=FX.filter(f=>fx&f[1]); hlLines(pre,[[5,5],...on.map(f=>LN[f[0]])]);
    const bits=[...Array(9)].map((_,i)=>{ const b=1<<(8-i); return `<span style="color:${fx&b?"var(--y)":"#55555e"};font-weight:${fx&b?700:400}">${fx&b?1:0}</span>`; }).join("");
    $("flgRead").innerHTML=`<div>iparams[0] = <b>${on.length?on.map(f=>f[0].toUpperCase()).join(" | "):"0"}</b></div><div>= ${on.length?on.map(f=>f[1]).join(" + ")+" = <b>"+fx+"</b>":"<b>0</b>"}</div><div>binary <span style="letter-spacing:3px">${bits}</span> <span class="muted" style="font-size:13px">(WAVE … GRAYSCALE)</span></div>`; }
  return { enter(){ fx=1|32; sync(); }, tick(dt){ t+=dt/1000; postFrame(cv,fx,-1,t); } }; })();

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
