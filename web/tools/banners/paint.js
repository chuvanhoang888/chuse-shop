// A small path tracer: every shape is a distance function, light bounces up to three times.
import { SCENES } from './scenes.js';
const say = document.querySelector('#say'), cv = document.querySelector('#c'), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float');
const hex = s => s.replace(/#([0-9a-f]{6})/gi, (_, h) => `vec3(${[0, 2, 4].map(i => ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(5)).join()})`);
const VIEW = { wide: { w: 1740, h: 840, cx: .74, lo: -.42, high: 5 }, tall: { w: 760, h: 1060, cx: 3.1, lo: -.75, high: 7.9 } };
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const LIB = `
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float el(vec3 p,vec3 r){float k=length(p/r),g=length(p/(r*r));return g<1e-5?-min(r.x,min(r.y,r.z)):k*(k-1.)/g;}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float cp2(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);return length(q-e*h)-mix(r,s,h);}
float cy(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float cn(vec3 p,float a,float b,float h,float e){float y=clamp((p.y+h)/(2.*h),0.,1.);vec2 d=vec2((length(p.xz)-mix(a,b,y))*.9,abs(p.y)-h)+e;return (min(max(d.x,d.y),0.)+length(max(d,0.))-e)*.8;}
float tz(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float ty(vec3 p,float R,float r){return length(vec2(length(p.xz)-R,p.y))-r;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 rt(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
float b2(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float ex(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
void U(inout vec2 r,float d,float m){if(d<r.x)r=vec2(d,m);}
// Clothes, about 1.4 wide and 1.4 tall. 0 jumper, 1 dress, 2 trousers, 3 ao dai, 4 T-shirt
float wear(vec3 p,int k){
  float far=length(p-vec3(0,-.15,0))-1.35;if(far>.4)return far;
  float x=abs(p.x),y=p.y,d;vec2 q=vec2(x,y);p.z+=.035*sin(p.x*11.+y*3.)*smoothstep(.5,-.6,y);
  if(k==0){d=b2(q-vec2(0,-.08),vec2(.4,.5))-.05;d=sm(d,sg(q,vec2(.38,.38),vec2(.78,-.28))-.165,.07);}
  else if(k==4){d=b2(q-vec2(0,-.08),vec2(.4,.5))-.05;d=sm(d,sg(q,vec2(.36,.36),vec2(.68,.12))-.19,.06);}
  else if(k==1){d=b2(q-vec2(0,.28),vec2(.3,.26))-.04;d=min(d,sg(q,vec2(.33,.42),vec2(.52,.3))-.15);float s=max(max((x-mix(.3,.78,clamp((.1-y)/.85,0.,1.)))*.87,y-.12),-.72-y+.03*cos(p.x*16.));d=sm(d,s,.05);}
  else if(k==2){d=b2(q-vec2(0,.42),vec2(.36,.14))-.03;d=sm(d,sg(q,vec2(.2,.36),vec2(.25,-.55))-.175,.06);}
  else {d=max((x-mix(.36,.58,clamp((.5-y)/1.5,0.,1.)))*.95,max(y-.52,-1.02-y));d=sm(d,sg(q,vec2(.34,.4),vec2(.8,-.42))-.125,.07);}
  if(k!=2)d=max(d,-(length(q-vec2(0,.62))-(k==3?.13:.2)));
  float r=ex(d,p.z,.085,.075);
  if(k==3)r=min(r,ex(max(b2(q-vec2(0,.55),vec2(.13,.07))-.02,-(length(q-vec2(0,.66))-.09)),p.z,.1,.04));
  return r*.8;
}
float hang(vec3 p){float d=cp(vec3(abs(p.x),p.yz),vec3(0,.66,0),vec3(.4,.48,0),.028);d=min(d,cp(p,vec3(0,.66,0),vec3(0,.8,0),.018));return min(d,max(tz(p-vec3(0,.9,0),.1,.018),-(p.x+.02)*step(p.y,.9)));}
float fir(vec3 p,float s){p/=s;float d=cy(p-vec3(0,.2,0),.11,.25,.03),a=atan(p.z,p.x),w=.045*sin(a*9.);for(int i=0;i<3;i++){float f=float(i);d=min(d,cn(p-vec3(0,.78+f*.52,0),.82-f*.2+w,.12-f*.03,.4,.07));}return d*s*.85;}
float cake(vec3 p){return bx(p,vec3(.4,.4,.2),.07)-.012*(smoothstep(.05,.03,abs(abs(p.x)-.14))+smoothstep(.05,.03,abs(abs(p.y)-.14)));}
float gift(vec3 p,vec3 b){return bx(p,b,.05);}
float bow(vec3 p,vec3 b){float d=bx(p,vec3(.07,b.y+.02,b.z+.02),.02);d=min(d,bx(p,vec3(b.x+.02,b.y+.02,.07),.02));vec3 q=vec3(abs(p.x)-.14,p.y-b.y-.1,p.z);q.xy=rt(q.xy,.5);return min(d,max(el(q,vec3(.17,.1,.09)),-el(q-vec3(.02,0,0),vec3(.1,.05,.2))));}
float lamp(vec3 p){float a=atan(p.z,p.x);return (el(p,vec3(.42,.36,.42))-.014*cos(a*14.))*.85;}
float lampG(vec3 p){vec3 q=vec3(p.x,abs(p.y)-.33,p.z);float d=cy(q,.2,.05,.02);d=min(d,cp(p,vec3(0,.36,0),vec3(0,uV.z>6.?.62:9.,0),.012));return min(d,cn(p-vec3(0,-.6,0),.09,.05,.18,.02));}
float bloom(vec3 p,float s){p/=s;float a=atan(p.y,p.x),k=6.28318/5.;a=mod(a+k*.5,k)-k*.5;float l=length(p.xy);vec3 q=vec3(l*cos(a),l*sin(a),p.z-.25*l*l);return el(q-vec3(.55,0,0),vec3(.5,.4,.13))*s*.8;}
float bloomC(vec3 p,float s){return el(p-vec3(0,0,.05*s),vec3(.24,.24,.18)*s);}
float cloud(vec3 p,float s){p/=s;float d=el(p,vec3(1.,.36,.5));d=sm(d,length(p-vec3(-.3,.3,0))-.42,.12);d=sm(d,length(p-vec3(.32,.24,.05))-.34,.12);d=sm(d,length(p-vec3(-.78,.08,0))-.28,.12);return sm(d,length(p-vec3(.8,.04,0))-.26,.12)*s;}
float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355;vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float star(vec2 p,float r){float a=atan(p.x,p.y),k=6.28318/5.;a=abs(mod(a+k*.5,k)-k*.5);p=length(p)*vec2(sin(a),cos(a));vec2 A=vec2(0,r),B=r*.5*vec2(sin(k*.5),cos(k*.5)),e=B-A,q=p-A;float d=length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));return d*sign(q.x*-e.y+q.y*e.x);}
float bear(vec3 p,out float m){m=0.;vec3 q=vec3(abs(p.x),p.yz);float d=el(p-vec3(0,.52,0),vec3(.42,.48,.38));d=sm(d,el(p-vec3(0,1.25,.05),vec3(.44,.39,.38)),.08);d=sm(d,length(q-vec3(.34,1.56,.02))-.15,.04);d=sm(d,cp(q,vec3(.34,.78,.08),vec3(.52,.42,.3),.13),.05);d=sm(d,cp(q,vec3(.25,.14,.2),vec3(.34,.13,.55),.16),.05);
  float e=el(p-vec3(0,1.15,.38),vec3(.19,.15,.13));if(e<d){d=e;m=1.;}e=el(q-vec3(.34,.13,.7),vec3(.11,.11,.04));if(e<d){d=e;m=1.;}e=min(el(p-vec3(0,1.21,.51),vec3(.07,.05,.04)),length(q-vec3(.16,1.33,.4))-.045);if(e<d){d=e;m=2.;}return d*.9;}
float fold(vec3 p){return bx(p,vec3(.3,.42,.035),.03);}
`;
const FS = s => hex(`#version 300 es
precision highp float;precision highp int;
layout(location=0)out vec4 oA;layout(location=1)out vec4 oB;
uniform int uF;uniform vec2 uR;uniform vec3 uV;uniform sampler2D uD;
bool SEC=false;uint S;
float rn(){S=S*747796405u+2891336453u;uint w=((S>>((S>>28u)+4u))^S)*277803737u;return float((w>>22u)^w)/4294967296.;}
${LIB}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
const vec3 DK=vec3(${s.duck.at.map(x => x.toFixed(3)).join()});const float DH=${s.duck.h.toFixed(3)};
${s.head || ''}
vec2 map(vec3 p){vec2 r=vec2(1e3,0);
  {float f=p.y${s.ground ? `-(${s.ground})` : ''},w=p.z+${(s.back || 4).toFixed(2)};U(r,sm(f,w,2.4),0.);}
  if(SEC){vec3 q=(p-DK)/(DH/3.);float d=el(q-vec3(0,.74,0),vec3(.52,.5,.5));d=min(d,length(q-vec3(.05,1.66,0))-.5);d=min(d,el(q-vec3(.02,.13,.05),vec3(.3,.07,.2)));U(r,d*(DH/3.),99.);}
  ${s.map}
  return r;}
void mat(int id,vec3 p,inout vec3 c,inout float g,inout vec3 e){
  if(id==0){c=mix(${s.low},${s.top},smoothstep(-.2,5.,p.y));${s.floor || ''}}
  else if(id==99)c=vec3(.8);
  ${s.mat}
}
float mar(vec3 o,vec3 d,float T,int N,out float m){float t=.01;m=-1.;for(int i=min(uF,0);i<N;i++){vec2 h=map(o+d*t);if(h.x<.0016+.00006*t){m=h.y;return t;}t+=h.x*.88;if(t>T)break;}return T;}
vec3 nrm(vec3 p){vec3 n=vec3(0);for(int i=min(uF,0);i<4;i++){vec3 e=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=e*map(p+e*.0022).x;}return normalize(n);}
const vec3 KEY=normalize(vec3(-.62,.95,.8));
vec3 env(vec3 d){float k=max(dot(d,KEY),0.);return mix(${s.fill || 'vec3(.62,.58,.56)'},${s.sky || 'vec3(.95,.97,1.05)'},smoothstep(-.3,.9,d.y))+vec3(1.6,1.45,1.25)*smoothstep(.86,.98,k);}
vec3 hemi(vec3 n){float a=6.28318*rn(),z=2.*rn()-1.,r=sqrt(max(0.,1.-z*z));return normalize(n*1.0005+vec3(r*cos(a),r*sin(a),z));}
void main(){
  S=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uF)*26699u+1u;rn();rn();
  vec2 uv=(gl_FragCoord.xy-.5+vec2(rn(),rn()))/uR;float vw=uV.z*uR.x/uR.y;
  vec3 eye=vec3(2.4,3.1,19),P=vec3(uV.x+(uv.x-.5)*vw,uV.y+uv.y*uV.z,0),ro=eye,rd=normalize(P-eye),L=vec3(0),T=vec3(1);
  ro+=rd*9.;
  for(int b=min(uF,0);b<3;b++){
    float m,t;SEC=b>0;t=mar(ro,rd,b==0?26.:9.,b==0?170:70,m);
    if(b==0){float s=(DK.z-ro.z)/rd.z;if(s<t){vec3 q=ro+rd*s;float w=DH*560./711.;vec2 u=vec2((q.x-DK.x)/w+.517,1.-((q.y-DK.y)/DH+18./711.));if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))){vec4 k=texture(uD,u);if(rn()<k.a){oA=vec4(0);oB=vec4(k.rgb,1);return;}}}}
    if(m<-.5){L+=T*env(rd);break;}
    vec3 p=ro+rd*t,n=nrm(p),c=vec3(.8),e=vec3(0);float g=.35;mat(int(m+.5),p,c,g,e);
    L+=T*e*(b==0?1.:.75);float F=(.04+.96*pow(1.-max(dot(n,-rd),0.),5.))*g;ro=p+n*.006;
    if(rn()<F){rd=normalize(reflect(rd,n)+.12*(vec3(rn(),rn(),rn())-.5));if(dot(rd,n)<0.)break;continue;}
    T*=c;SEC=true;vec3 l=normalize(KEY+.17*(vec3(rn(),rn(),rn())-.5)*2.);float k=dot(n,l),mm;
    if(k>0.){mar(ro,l,9.,60,mm);if(mm<-.5)L+=T*k*${s.sun || 'vec3(1.75,1.62,1.42)'};}
    rd=hemi(n);
  }
  oA=vec4(min(L,vec3(3)),1);oB=vec4(0);
}`);
const SHOW = `#version 300 es
precision highp float;uniform sampler2D uA,uB;uniform float uN,uE;out vec4 o;
vec3 col(ivec2 p){vec4 a=texelFetch(uA,p,0);vec3 c=a.rgb/max(a.a,1.);c*=uE;c=mix(c,.66+(1.-exp(-(c-.66)/.34))*.34,step(.66,c));return pow(clamp(c,0.,1.),vec3(1./2.2));}
// The scene is smoothed a little where neighbours are nearly the same colour; the duck is left alone.
void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(uA,0)-1;vec4 a=texelFetch(uA,p,0),b=texelFetch(uB,p,0);vec3 m=col(p),c=vec3(0);float w=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),z);if(texelFetch(uB,q,0).a>0.)continue;vec3 k=col(q),d=k-m;float g=exp(-float(x*x+y*y)/9.-dot(d,d)/.0075);c+=k*g;w+=g;}c=w>0.?c/w:m;o=vec4((c*a.a+b.rgb)/uN,1);}`;
const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
const tex = (w, h, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); const f = data ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
const wait = async () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); gl.deleteSync(s); };
window.draw = async (name, view = 'wide', spp = 24, scale = 1, trial = false) => {
  const s = SCENES[name], v = VIEW[view], w = Math.round(v.w * scale), h = Math.round(v.h * scale), t0 = performance.now(); cv.width = w; cv.height = h;
  const img = new Image(); img.src = `/duck/${s.duck.look}.webp`; await img.decode(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const D = tex(0, 0, img);
  const p = prog(VS, FS(s)), q = prog(VS, SHOW), A = tex(w, h), B = tex(w, h), fb = gl.createFramebuffer(), t1 = performance.now(), u = (x, n) => gl.getUniformLocation(x, n);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, A, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, B, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const show = n => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h); gl.useProgram(q); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B); gl.uniform1i(u(q, 'uA'), 0); gl.uniform1i(u(q, 'uB'), 1); gl.uniform1f(u(q, 'uN'), n); gl.uniform1f(u(q, 'uE'), s.bright || .62); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  gl.getExtension('EXT_float_blend'); const tile = 220;
  for (let f = 0; f < spp; f++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D); gl.uniform1i(u(p, 'uD'), 0); gl.uniform2f(u(p, 'uR'), w, h); gl.uniform3f(u(p, 'uV'), v.cx, v.lo, v.high); gl.uniform1i(u(p, 'uF'), f);
    for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) { gl.scissor(x, y, tile, tile); gl.drawArrays(gl.TRIANGLES, 0, 3); if ((x / tile) % 3 === 2) await wait(); }
    await wait(); if (f % 8 === 7) { show(f + 1); say.textContent = `${name} ${view} ${f + 1}/${spp}`; }
  }
  show(spp); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); [D, A, B].forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(fb); gl.deleteProgram(p); gl.deleteProgram(q); const err = gl.getError();
  const size = await (await fetch(`/save/${name}-${view}${trial ? '-try' : ''}?w=${w}&h=${h}`, { method: 'POST', body: px })).text(); say.textContent = `${name} ${view} xong, ${size} byte`;
  return { name, view, compile: Math.round(t1 - t0), ms: Math.round(performance.now() - t1), size, err };
};
window.all = async (spp = 200, list = Object.keys(SCENES)) => { window.log = []; for (const n of list) for (const v of ['wide', 'tall']) try { log.push(await draw(n, v, spp)); } catch (e) { log.push({ n, v, e: e.message.slice(0, 300) }); } log.push('HET'); return log; };
