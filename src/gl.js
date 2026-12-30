// A small WebGL2 sprite renderer that lights flat paper like paper: point lights, rim-lit edges, burning, bloom, grain.
const VS = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 c; layout(location=2) in vec4 f; layout(location=3) in vec4 g;
uniform vec2 R; uniform vec4 cam; out vec2 uv; out vec4 col; out vec4 fx; out vec4 gx; out vec2 wp;
void main(){ uv=a.zw; col=c; fx=f; gx=g; wp=a.xy; vec2 p=(a.xy-cam.xy)*cam.z; float s=sin(cam.w),k=cos(cam.w); p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+R*.5; gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1); }`;
const FS = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec4 L[14]; uniform vec3 LC[14]; uniform int LN; uniform vec3 amb; uniform float time; uniform float px; uniform vec3 fcol;
in vec2 uv; in vec4 col; in vec4 fx; in vec4 gx; in vec2 wp; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 q=uv; float gh=fx.z; vec2 dx=dFdx(uv),dy=dFdy(uv);
  if(gh>0.){ q.x+=sin(uv.y*15.+time*2.2+gx.z*6.)*.007*gh; }
  vec4 t=texture(T,q,gx.x);
  if(gx.w>1.5){ // windows: each pane has its own moment to light up
    vec2 cell=floor(uv*vec2(26.,30.)); float k=h(cell+7.); float on=smoothstep(k*.92,k*.92+.05,col.a); float fl=.88+.12*sin(time*(3.+k*5.)+k*40.); o=vec4(t.rgb*t.rgb*vec3(1.5,1.15,.8)*on*fl*col.rgb,0.); return; }
  t.rgb*=col.rgb;
  if(gh>0.){ float l=dot(t.rgb,vec3(.3,.55,.15)); vec3 b=mix(vec3(.02,.05,.13)*t.a,vec3(.62,.86,1.05)*t.a,smoothstep(.02,.95,l/max(t.a,.01))); float sc=.93+.07*sin(uv.y*230.+time*3.); t.rgb=mix(t.rgb,b*sc*1.05,gh); }
  vec3 li=vec3(1.); 
  if(fx.x>0.){ li=amb; vec2 ld=vec2(0.); float best=0.; vec3 rc=vec3(0.);
    for(int i=0;i<LN;i++){ vec2 d=L[i].xy-wp; float r=length(d)/L[i].z; float a=1./(1.+r*r*3.2)-.055; if(a<=0.) continue; a*=1.06; li+=LC[i]*a; float w=a*(LC[i].r+LC[i].g); ld+=d/max(length(d),1.)*w; rc+=LC[i]*a; }
    float m=length(ld); if(m>.001&&gx.y>0.){ ld/=m; vec2 of=(dx*ld.x-dy*ld.y)*gx.y*px; float a2=texture(T,q+of,gx.x).a; float rim=t.a*clamp(t.a-a2,0.,1.); float in2=clamp((dot(texture(T,q-of*.6,gx.x).rgb,vec3(.33))-dot(texture(T,q+of*.6,gx.x).rgb,vec3(.33))),-1.,1.); li+=rc*in2*.35; t.rgb+=rim*min(rc,vec3(1.4))*.95*min(1.,m)*fx.x; }
    li=li/(1.+max(vec3(0.),li-.8)*.75); li=mix(vec3(1.),li,fx.x); }
  t.rgb*=li; t.rgb=mix(t.rgb,fcol*t.a*1.35,fx.y);
  if(fx.w>0.){ float v=n(uv*vec2(9.,11.)+gx.z*9.)*.6+n(uv*31.+gx.z)*.28+(1.-uv.y)*.12; float d=fx.w*1.12-.06; float e=v-d; if(e<0.) discard; vec3 ec=mix(vec3(2.6,.95,.2),vec3(.7,1.5,2.6),gh); t.rgb+=ec*t.a*smoothstep(.09,0.,e)*step(.001,fx.w); t.rgb*=mix(1.,smoothstep(.0,.16,e),.4); }
  t*=col.a; t.a*=1.-gx.w; o=t; }`;
const QV = `#version 300 es
layout(location=0) in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0,1); }`;
const DOWN = `#version 300 es
precision mediump float; uniform sampler2D T; uniform vec2 s; uniform float th; in vec2 uv; out vec4 o;
void main(){ vec3 c=(texture(T,uv+s*vec2(-.5,-.5)).rgb+texture(T,uv+s*vec2(.5,-.5)).rgb+texture(T,uv+s*vec2(-.5,.5)).rgb+texture(T,uv+s*vec2(.5,.5)).rgb)*.25; float m=max(c.r,max(c.g,c.b)); c*=th>0.?smoothstep(th,th+.55,m):1.; o=vec4(min(c,vec3(6.)),1.); }`;
const BLUR = `#version 300 es
precision mediump float; uniform sampler2D T; uniform vec2 s; in vec2 uv; out vec4 o;
void main(){ vec3 c=texture(T,uv).rgb*.227; c+=(texture(T,uv+s*1.385).rgb+texture(T,uv-s*1.385).rgb)*.316; c+=(texture(T,uv+s*3.231).rgb+texture(T,uv-s*3.231).rgb)*.0703; o=vec4(c,1.); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D T,B1,B2,B3; uniform vec2 R; uniform float time,ab,cold,fade,bl,vig,wh,sat; in vec2 uv; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 d=uv-.5; vec3 c; if(ab>0.){ c=vec3(texture(T,uv+d*ab*.012).r,texture(T,uv).g,texture(T,uv-d*ab*.012).b); } else c=texture(T,uv).rgb;
  c+=(texture(B1,uv).rgb*.42+texture(B2,uv).rgb*.42+texture(B3,uv).rgb*.4)*bl;
  c=c/(1.+max(vec3(0.),c-.72)*.62);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=mix(c,l*vec3(.62,.86,1.22)+c*vec3(.08,.12,.2),cold);
  vec2 v=d*vec2(R.x/R.y>1.?1.15:.95,1.0); c*=1.-vig*smoothstep(.16,.62,dot(v,v)*1.6);
  float g=h(floor(uv*R*.7)+fract(time*7.)*91.); c+=(g-.5)*.035*(.4+l); c+=vec3(.012,.008,.03)*(1.-l);
  c=mix(c,vec3(1.,.96,.86),wh); o=vec4(c*(1.-fade),1.); }`;
const F = 16, MAX = 1600;
export class GL {
  constructor(cv) {
    const g = this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); if (!g) throw new Error('nogl');
    this.cv = cv; this.T = {}; this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('OES_texture_half_float_linear'); this.setup(); this.lights = []; this.amb = [.2, .2, .34]; this.cam = [0, 0, 1, 0]; this.post = { ab: 0, cold: 0, fade: 0, bl: 1, vig: .8, wh: 0, sat: 1.06 }; this.fcol = [1, .96, .86]; this.scale = 1; this.draws = 0;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; const old = this.T; this.T = {}; this.setup(); this.resize(this.W, this.H, this.dpr, true); for (const k in old) if (old[k].src) this.up(k, old[k].src, old[k].o); });
  }
  setup() {
    const g = this.g, sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); return x; };
    const pr = (v, f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); const u = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = g.getUniformLocation(p, a.name); } return { p, u }; };
    this.main = pr(VS, FS); this.down = pr(QV, DOWN); this.blur = pr(QV, BLUR); this.fin = pr(QV, POST);
    this.buf = new Float32Array(MAX * 4 * F); this.n = 0; this.vb = g.createBuffer(); this.va = g.createVertexArray(); g.bindVertexArray(this.va); g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, this.buf.byteLength, g.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, F * 4, i * 16); }
    const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); this.ib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
    this.qa = g.createVertexArray(); g.bindVertexArray(this.qa); const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); this.cur = null;
  }
  up(name, src, o = {}) { const g = this.g, t = g.createTexture(); this.cur = null; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, o.rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (this.T[name]) g.deleteTexture(this.T[name].t); return this.T[name] = { t, w: src.width, h: src.height, src, o }; }
  drop(name) { if (this.T[name]) { this.g.deleteTexture(this.T[name].t); delete this.T[name]; } }
  resize(W, H, dpr, force) {
    const g = this.g; if (!force && W === this.W && H === this.H && dpr === this.dpr) return; this.W = W; this.H = H; this.dpr = dpr; const w = this.cv.width = Math.round(W * dpr), h = this.cv.height = Math.round(H * dpr); this.w = w; this.h = h;
    for (const f of this.fb || []) { g.deleteTexture(f.t); g.deleteFramebuffer(f.f); }
    const mk = (w, h) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, this.hdr ? g.RGBA16F : g.RGBA8, w, h, 0, g.RGBA, this.hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE, null); for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const s = k => [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))]; this.fb = [mk(w, h), mk(...s(4)), mk(...s(4)), mk(...s(9)), mk(...s(9)), mk(...s(22)), mk(...s(22))];
    if (this.hdr && g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE && !g.isContextLost()) { this.hdr = false; this.resize(W, H, dpr, true); } this.cur = null;
  }
  begin(time) {
    const g = this.g, M = this.main; this.time = time; this.n = 0; this.cur = null; this.draws = 0; g.bindFramebuffer(g.FRAMEBUFFER, this.fb[0].f); g.viewport(0, 0, this.w, this.h); g.clearColor(.02, .02, .05, 1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(M.p); g.bindVertexArray(this.va); g.activeTexture(g.TEXTURE0);
    const n = Math.min(14, this.lights.length), a = new Float32Array(56), c = new Float32Array(42); for (let i = 0; i < n; i++) { const l = this.lights[i]; a.set([l.x, l.y, l.r, 0], i * 4); c.set([l.c[0] * l.i, l.c[1] * l.i, l.c[2] * l.i], i * 3); }
    g.uniform4fv(M.u.L, a); g.uniform3fv(M.u.LC, c); g.uniform1i(M.u.LN, n); g.uniform3fv(M.u.amb, this.amb); g.uniform1f(M.u.time, time % 1000); g.uniform1f(M.u.px, this.dpr); g.uniform2f(M.u.R, this.W, this.H); g.uniform4fv(M.u.cam, [this.cam[0] + this.W / 2, this.cam[1] + this.H / 2, this.cam[2], this.cam[3]]); g.uniform3fv(M.u.fcol, this.fcol); g.uniform1i(M.u.T, 0);
  }
  flush() { if (!this.n) return; const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferSubData(g.ARRAY_BUFFER, 0, this.buf.subarray(0, this.n * 4 * F)); g.drawElements(g.TRIANGLES, this.n * 6, g.UNSIGNED_SHORT, 0); this.n = 0; this.draws++; }
  // m = [a,b,c,d,tx,ty] maps the unit square's (0..1) corners; u = [u0,v0,u1,v1]
  quad(tex, m, u, c, lit = 0, flash = 0, ghost = 0, dis = 0, bias = 0, rim = 0, seed = 0, add = 0) {
    const t = typeof tex === 'string' ? this.T[tex] : tex; if (!t) return; if (this.cur !== t.t) { this.flush(); this.g.bindTexture(this.g.TEXTURE_2D, t.t); this.cur = t.t; } if (this.n >= MAX) this.flush();
    const b = this.buf; let k = this.n * 4 * F; for (let i = 0; i < 4; i++) { const x = i === 1 || i === 2 ? 1 : 0, y = i > 1 ? 1 : 0; b[k++] = m[0] * x + m[2] * y + m[4]; b[k++] = m[1] * x + m[3] * y + m[5]; b[k++] = x ? u[2] : u[0]; b[k++] = y ? u[3] : u[1]; b[k++] = c[0]; b[k++] = c[1]; b[k++] = c[2]; b[k++] = c[3]; b[k++] = lit; b[k++] = flash; b[k++] = ghost; b[k++] = dis; b[k++] = bias; b[k++] = rim; b[k++] = seed; b[k++] = add; } this.n++;
  }
  end() {
    const g = this.g; this.flush(); g.disable(g.BLEND); g.bindVertexArray(this.qa); const fb = this.fb, pass = (p, src, dst, f) => { g.bindFramebuffer(g.FRAMEBUFFER, dst ? dst.f : null); g.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h); g.useProgram(p.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, src.t); g.uniform1i(p.u.T, 0); f(p.u); g.drawArrays(g.TRIANGLES, 0, 3); };
    const D = (a, b, th) => pass(this.down, a, b, u => { g.uniform2f(u.s, 2 / b.w * .5, 2 / b.h * .5); g.uniform1f(u.th, th); }), B = (a, b) => { pass(this.blur, a, b, u => g.uniform2f(u.s, 1 / a.w, 0)); pass(this.blur, b, a, u => g.uniform2f(u.s, 0, 1 / a.h)); };
    D(fb[0], fb[1], this.hdr ? .72 : .6); B(fb[1], fb[2]); D(fb[1], fb[3], 0); B(fb[3], fb[4]); D(fb[3], fb[5], 0); B(fb[5], fb[6]);
    pass(this.fin, fb[0], null, u => { [[1, 'B1', 1], [2, 'B2', 3], [3, 'B3', 5]].forEach(([k, n, i]) => { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, fb[i].t); g.uniform1i(u[n], k); }); g.uniform2f(u.R, this.W, this.H); g.uniform1f(u.time, this.time % 100); const p = this.post; for (const k of ['ab', 'cold', 'fade', 'bl', 'vig', 'wh', 'sat']) g.uniform1f(u[k], p[k]); }); this.cur = null;
  }
}
