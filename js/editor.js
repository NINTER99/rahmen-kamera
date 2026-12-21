// Entwickeln: WebGL-Shader für Looks, Anpassen, Effekte. Rahmen werden danach in 2D gezeichnet.

export const ADJ = [
  ['exp', 'Belichtung', '☀', -2, 2, 0.05], ['temp', 'Wärme', '🌡', -1, 1, 0.02], ['tint', 'Tönung', '◐', -1, 1, 0.02],
  ['con', 'Kontrast', '◑', -1, 1, 0.02], ['hi', 'Lichter', '◒', -1, 1, 0.02], ['sh', 'Tiefen', '◓', -1, 1, 0.02],
  ['wh', 'Weiß', '○', -1, 1, 0.02], ['bl', 'Schwarz', '●', -1, 1, 0.02], ['fade', 'Verblassen', '▤', 0, 1, 0.02],
  ['sat', 'Sättigung', '◍', -1, 1, 0.02], ['vib', 'Lebendigkeit', '✺', -1, 1, 0.02],
];
export const FX = [
  ['grain', 'Körnung', '⁘', 0, 1, 0.01], ['hal', 'Halation', '◉', 0, 1, 0.01], ['glow', 'Glühen', '✷', 0, 1, 0.01],
  ['leak', 'Lichtleck', '☄', 0, 1, 0.01], ['scr', 'Kratzer', '⟋', 0, 1, 0.01], ['dust', 'Staub', '∴', 0, 1, 0.01],
  ['vig', 'Vignette', '◎', 0, 1, 0.01], ['mot', 'Bewegung', '⇄', 0, 1, 0.01],
];
export const NEUTRAL = {
  exp: 0, temp: 0, tint: 0, con: 0, hi: 0, sh: 0, wh: 0, bl: 0, fade: 0, sat: 0, vib: 0, mono: 0,
  shc: [0.5, 0.5, 0.5], hic: [0.5, 0.5, 0.5], sha: 0, hia: 0,
  grain: 0, gsize: 1, hal: 0, glow: 0, leak: 0, leakPos: 0, scr: 0, dust: 0, vig: 0, mot: 0, seed: 1,
};
// Looks = Startwerte der Regler
export const LOOKS = [
  { id: 'klar', n: 'KLAR', p: {} },
  { id: 'w400', n: 'WARM 400', p: { exp: 0.1, temp: 0.28, con: 0.18, hi: -0.25, sh: 0.15, fade: 0.12, sat: -0.05, vib: 0.1, shc: [0.47, 0.5, 0.56], hic: [0.58, 0.53, 0.44], sha: 0.08, hia: 0.1, grain: 0.22, gsize: 1, hal: 0.15 } },
  { id: 'n1600', n: 'NACHT 1600', p: { exp: 0.15, temp: -0.1, tint: -0.15, con: 0.3, sh: 0.2, fade: 0.15, sat: -0.15, shc: [0.42, 0.56, 0.52], hic: [0.56, 0.54, 0.46], sha: 0.16, hia: 0.08, grain: 0.55, gsize: 1.6, hal: 0.35, vig: 0.25 } },
  { id: 'hafen', n: 'HAFEN', p: { temp: -0.22, con: 0.12, hi: -0.2, fade: 0.18, sat: -0.2, shc: [0.42, 0.5, 0.6], hic: [0.52, 0.53, 0.5], sha: 0.14, hia: 0.05, grain: 0.2 } },
  { id: 'dusk', n: 'DÄMMERUNG', p: { exp: -0.1, temp: 0.12, tint: 0.12, con: 0.22, hi: -0.3, sh: 0.1, fade: 0.1, sat: -0.1, shc: [0.48, 0.45, 0.58], hic: [0.6, 0.5, 0.42], sha: 0.12, hia: 0.12, grain: 0.25, hal: 0.25, vig: 0.2 } },
  { id: 'presse', n: 'PRESSE', p: { mono: 1, con: 0.55, bl: -0.2, wh: 0.15, grain: 0.45, gsize: 1.3, vig: 0.25 } },
  { id: 'mono', n: 'MONO', p: { mono: 1, con: 0.15, fade: 0.15, sh: 0.15, grain: 0.3 } },
  { id: 'relikt', n: 'RELIKT', p: { exp: 0.05, temp: 0.3, con: -0.1, fade: 0.45, sat: -0.3, shc: [0.5, 0.48, 0.42], hic: [0.6, 0.56, 0.44], sha: 0.12, hia: 0.15, grain: 0.4, gsize: 1.4, dust: 0.35, scr: 0.25, vig: 0.35, leak: 0.25, leakPos: 1 } },
  { id: 'sommer', n: 'SOMMER', p: { exp: 0.2, temp: 0.2, con: 0.1, hi: -0.15, sh: 0.25, sat: 0.12, vib: 0.25, hic: [0.6, 0.55, 0.45], hia: 0.08, glow: 0.2, grain: 0.12 } },
  { id: 'kino', n: 'KINO', p: { temp: -0.05, con: 0.3, hi: -0.35, sh: 0.1, sat: -0.1, shc: [0.4, 0.52, 0.6], hic: [0.62, 0.53, 0.42], sha: 0.2, hia: 0.15, grain: 0.18, hal: 0.2, vig: 0.3 } },
];
export const FRAMES = [['orig', 'Original'], ['schlicht', 'Schlicht'], ['weiss', 'Weiß'], ['papier', 'Papier'], ['schwarz', 'Schwarz'], ['negativ', 'Negativ'], ['daten', 'Daten']];

export function lookParams(id) {
  const l = LOOKS.find(x => x.id === id) || LOOKS[0];
  return { ...structuredClone(NEUTRAL), ...structuredClone(l.p) };
}

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D img,blr;
uniform vec4 crop;uniform vec2 res;
uniform float uExp,temp,tint,con,hi,sh,wh,bl,fade,sat,vib,mono,sha,hia,grain,gsize,hal,glow,leak,scr,dust,vig,mot,seed;
uniform vec3 shc,hic;uniform vec2 leakp;
float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 uv=crop.xy+v*crop.zw;
  vec3 c=vec3(0.);
  if(mot>.001){for(int i=0;i<12;i++){float o=(float(i)/11.-.5)*mot*.05*crop.z;c+=texture2D(img,uv+vec2(o,0.)).rgb;}c/=12.;}
  else c=texture2D(img,uv).rgb;
  c=pow(max(c,0.),vec3(2.2));
  c*=exp2(uExp);
  c*=vec3(1.+temp*.2,1.-tint*.12,1.-temp*.2);
  c=pow(max(c,0.),vec3(1./2.2));
  float L=lu(c);
  float sw=1.-smoothstep(0.,.55,L),hw=smoothstep(.45,1.,L);
  c+=c*sh*.8*sw;
  c*=1.+hi*.45*hw;
  float bp=-bl*.07,wp=1.-wh*.14;
  c=clamp((c-bp)/(wp-bp),0.,1.);
  vec3 s=c*c*(3.-2.*c);
  c=con>=0.?mix(c,s,con):mix(c,.5+(c-.5)*.55,-con);
  c=mix(c,c*.8+.11,fade);
  L=lu(c);
  c+=(shc-.5)*sha*2.*(1.-smoothstep(0.,.6,L));
  c+=(hic-.5)*hia*2.*smoothstep(.4,1.,L);
  L=lu(c);
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  c=mix(vec3(L),c,1.+sat);
  c=mix(vec3(L),c,1.+vib*(1.-(mx-mn))*.9);
  if(mono>.5)c=vec3(lu(c));
  vec3 b=texture2D(blr,uv).rgb;
  float bL=lu(b);
  c=1.-(1.-c)*(1.-b*b*glow*.8);
  c+=vec3(1.,.28,.1)*smoothstep(.5,1.,bL)*hal*.55;
  vec2 asp=vec2(res.x/res.y,1.);
  float d=length((v-leakp)*asp);
  vec3 lc=mix(vec3(1.,.5,.12),vec3(1.,.18,.22),clamp(d,0.,1.));
  float lk=leak*exp(-d*d*2.5)*.9;
  c=1.-(1.-clamp(c,0.,1.))*(1.-lc*lk);
  c*=1.-vig*.85*smoothstep(.3,.95,length(v-.5)*1.414);
  float gs=max(gsize,.4)*max(res.x,res.y)/1920.*1.6;
  vec2 gp=floor(v*res/gs);
  float n=h12(gp+seed*17.)+h12(gp+vec2(5.3,1.7)+seed*31.)-1.;
  c+=n*grain*.22*(1.1-abs(lu(c)-.5)*1.4);
  float cs=max(res.x,res.y)/70.;
  vec2 cell=floor(v*res/cs);
  float r=h12(cell+seed*3.);
  if(r>1.-dust*.06){
    vec2 cc=(cell+.5+(vec2(h12(cell+1.1),h12(cell+2.2))-.5)*.6)*cs;
    float px=max(res.x,res.y)/1920.;
    float dd=length(v*res-cc)/px;float sz=1.+3.5*h12(cell+5.5);
    c=mix(c,h12(cell+9.)>.4?vec3(.96):vec3(.04),(1.-smoothstep(sz*.5,sz,dd))*.85);
  }
  float ci=floor(v.x*36.);float rr=h12(vec2(ci,seed+11.));
  if(rr>1.-scr*.3){
    float xx=(ci+h12(vec2(ci,4.)))/36.;
    float lx=abs(v.x-xx)*res.x/(max(res.x,res.y)/1920.);
    float seg=step(.35,fract(v.y*(1.+2.*h12(vec2(ci,8.)))+rr));
    c=mix(c,vec3(.93),(1.-smoothstep(.4,1.6,lx))*.75*seg);
  }
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

export class Developer {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!gl) throw new Error('WebGL fehlt');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = this.pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); this.u[a.name] = gl.getUniformLocation(pr, a.name); }
    this.maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096);
    this.tex = [gl.createTexture(), gl.createTexture()];
    gl.uniform1i(this.u.img, 0); gl.uniform1i(this.u.blr, 1);
  }
  // Quelle setzen (Canvas oder Bild). Gibt Größe zurück.
  setSource(src) {
    const gl = this.gl;
    let w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height;
    const k = Math.min(1, this.maxTex / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    this.W = c.width; this.H = c.height; this.src = c;
    // weich gezeichnete Kleinversion für Glühen/Halation
    let s = c; while (Math.max(s.width, s.height) > 64) { const d = document.createElement('canvas'); d.width = Math.max(1, s.width >> 1); d.height = Math.max(1, s.height >> 1); d.getContext('2d').drawImage(s, 0, 0, d.width, d.height); s = d; }
    const up = (t, im) => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    };
    gl.activeTexture(gl.TEXTURE0); up(this.tex[0], c);
    gl.activeTexture(gl.TEXTURE1); up(this.tex[1], s);
    return { w: this.W, h: this.H };
  }
  // In die eigene Canvas rendern (w×h Pixel)
  render(p, crop, w, h) {
    const gl = this.gl, u = this.u;
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform4f(u.crop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.uExp, p.exp);
    for (const k of ['temp', 'tint', 'con', 'hi', 'sh', 'wh', 'bl', 'fade', 'sat', 'vib', 'mono', 'sha', 'hia', 'grain', 'gsize', 'hal', 'glow', 'leak', 'scr', 'dust', 'vig', 'mot', 'seed']) gl.uniform1f(u[k], p[k] ?? 0);
    gl.uniform3fv(u.shc, p.shc); gl.uniform3fv(u.hic, p.hic);
    const lp = [[0.05, 0.1], [0.95, 0.05], [0.0, 0.85], [1.0, 0.9]][p.leakPos | 0];
    gl.uniform2f(u.leakp, lp[0], lp[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.cv;
  }
}

// Rahmen + Datumsstempel um das entwickelte Bild legen. out: Ziel-Canvas gleicher Größe.
export function composeFrame(img, frame, stamp, meta) {
  const W = img.width, H = img.height;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const x = out.getContext('2d');
  const u = Math.max(W, H) / 1000;
  const cover = (dx, dy, dw, dh) => { // Bild in Fläche einpassen (zuschneiden)
    const s = Math.max(dw / W, dh / H), sw = dw / s, sh = dh / s;
    x.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh, dx, dy, dw, dh);
  };
  const rough = (dx, dy, dw, dh, amp, seed) => { // unruhige Kante
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    x.beginPath(); const st = 14 * u;
    for (let i = 0; i <= dw; i += st) x.lineTo(dx + i, dy + (rnd() - 0.5) * amp);
    for (let i = 0; i <= dh; i += st) x.lineTo(dx + dw + (rnd() - 0.5) * amp, dy + i);
    for (let i = dw; i >= 0; i -= st) x.lineTo(dx + i, dy + dh + (rnd() - 0.5) * amp);
    for (let i = dh; i >= 0; i -= st) x.lineTo(dx + (rnd() - 0.5) * amp, dy + i);
    x.closePath();
  };
  const paperNoise = (col, amt) => {
    x.fillStyle = col; x.fillRect(0, 0, W, H);
    const n = document.createElement('canvas'); n.width = 256; n.height = 256; const nx = n.getContext('2d'); const id = nx.createImageData(256, 256);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 255 * amt; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 22; }
    nx.putImageData(id, 0, 0); x.fillStyle = x.createPattern(n, 'repeat'); x.fillRect(0, 0, W, H);
  };
  if (frame === 'orig' || !frame) x.drawImage(img, 0, 0);
  else if (frame === 'schlicht') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const b = 28 * u; cover(b, b, W - 2 * b, H - 2 * b); }
  else if (frame === 'weiss') {
    x.fillStyle = '#f6f3ee'; x.fillRect(0, 0, W, H); const b = 14 * u;
    x.save(); rough(b, b, W - 2 * b, H - 2 * b, 3 * u, 7); x.clip(); cover(b - 3 * u, b - 3 * u, W - 2 * b + 6 * u, H - 2 * b + 6 * u); x.restore();
  } else if (frame === 'papier') {
    paperNoise('#efe8dc', 0.6); const b = 52 * u;
    x.save(); rough(b, b, W - 2 * b, H - 2 * b, 5 * u, 13); x.clip(); cover(b - 4 * u, b - 4 * u, W - 2 * b + 8 * u, H - 2 * b + 8 * u); x.restore();
  } else if (frame === 'schwarz') { x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W, H); const b = 30 * u; cover(b, b, W - 2 * b, H - 2 * b); }
  else if (frame === 'negativ') {
    x.fillStyle = '#121010'; x.fillRect(0, 0, W, H); const sx = 46 * u, sy = 70 * u;
    x.save(); rough(sx, sy, W - 2 * sx, H - 2 * sy, 2 * u, 3); x.clip(); cover(sx, sy, W - 2 * sx, H - 2 * sy); x.restore();
    x.fillStyle = '#e8a33c'; x.font = `600 ${16 * u}px ui-monospace,Menlo,monospace`; x.textBaseline = 'middle';
    const n = String(meta.no || 1).padStart(2, '0');
    x.fillText(`▸ ${n}   RAHMEN 400`, sx, sy / 2); x.textAlign = 'right'; x.fillText(`${n}A ◂`, W - sx, sy / 2);
    x.textAlign = 'left'; x.fillText(`${n}  ▸`, sx, H - sy / 2);
    x.fillStyle = '#2a2624'; for (let i = sx; i < W - sx; i += 34 * u) { x.fillRect(i, H - sy / 2 - 9 * u, 16 * u, 18 * u); }
  } else if (frame === 'daten') {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const b = 22 * u, bot = 120 * u;
    cover(b, b, W - 2 * b, H - b - bot);
    x.fillStyle = '#111'; x.textBaseline = 'middle';
    x.font = `600 ${22 * u}px -apple-system,system-ui,sans-serif`; x.fillText(meta.title || 'iPhone', b, H - bot / 2 - 14 * u);
    x.fillStyle = '#777'; x.font = `${17 * u}px -apple-system,system-ui,sans-serif`; x.fillText(meta.specs || '', b, H - bot / 2 + 16 * u);
    x.textAlign = 'right'; x.fillStyle = '#111'; x.font = `600 ${20 * u}px -apple-system,system-ui,sans-serif`; x.fillText(meta.date || '', W - b, H - bot / 2 - 14 * u);
    x.fillStyle = '#777'; x.font = `${17 * u}px -apple-system,system-ui,sans-serif`; x.fillText(meta.time || '', W - b, H - bot / 2 + 16 * u);
  }
  if (stamp) {
    const d = meta.when ? new Date(meta.when) : new Date();
    const s = `'${String(d.getFullYear()).slice(2)} ${String(d.getMonth() + 1).padStart(2, ' ')} ${String(d.getDate()).padStart(2, '0')}`;
    x.save(); x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    x.font = `700 ${34 * u}px "Courier New",ui-monospace,monospace`;
    const inset = frame === 'daten' ? 150 * u : frame === 'negativ' ? 100 * u : frame && frame !== 'orig' ? 70 * u : 46 * u;
    x.shadowColor = 'rgba(255,120,20,.9)'; x.shadowBlur = 14 * u; x.fillStyle = '#ff9a2e';
    x.fillText(s, W - inset, H - inset); x.shadowBlur = 0; x.globalAlpha = 0.85; x.fillStyle = '#ffd39a'; x.fillText(s, W - inset, H - inset);
    x.restore();
  }
  return out;
}

export const FRAME_SWATCH = {
  orig: 'background:#3a3a3c', schlicht: 'background:#fff;box-shadow:inset 0 0 0 10px #fff,inset 0 0 0 40px #48484a',
  weiss: 'background:#f6f3ee;box-shadow:inset 0 0 0 5px #f6f3ee,inset 0 0 0 40px #48484a', papier: 'background:#efe8dc;box-shadow:inset 0 0 0 11px #efe8dc,inset 0 0 0 40px #48484a',
  schwarz: 'background:#0b0b0b;box-shadow:inset 0 0 0 9px #111,inset 0 0 0 40px #48484a;outline:1px solid #333', negativ: 'background:#f1ede6;box-shadow:inset 0 0 0 8px #f1ede6,inset 0 0 0 16px #111,inset 0 0 0 40px #48484a',
  daten: 'background:linear-gradient(#48484a 0 70%,#fff 70%);box-shadow:inset 0 0 0 6px #fff',
};
