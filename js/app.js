import * as V from './vision.js';
import { pickSubject, describe, objectAt, idealFrame, guidance, explain, relate, applyRel, overlap } from './compose.js';
import { TABS, CATS, posesFor, findPose, posePoints, fitPoints, drawFigure, compareBody } from './poses.js';
import { poseBild, fitBild } from './posebilder.js';
import { Developer, composeFrame, ADJ, FX, LOOKS, FRAMES, FRAME_SWATCH, lookParams, NEUTRAL } from './editor.js';
import * as store from './store.js';

const $ = id => document.getElementById(id);
const AR = { '9:16': 9 / 16, '3:4': 3 / 4, '4:5': 4 / 5, '1:1': 1 };

// ---------- Einstellungen ----------
const DEF = { aspect: '9:16', grid: true, level: true, editAfter: true, look: 'klar', timer: 0, flash: false, custom: [], poseTab: 'sie', poseCat: 'alle' };
const S = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('rahmen') || '{}') }; } catch { return { ...DEF }; } })();
const save = () => { try { localStorage.setItem('rahmen', JSON.stringify(S)); } catch { } };

let toastT;
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
function show(id) { for (const v of document.querySelectorAll('.view')) v.classList.toggle('on', v.id === id); }

// ---------- Kamera ----------
const video = $('video'), vf = $('vf'), ov = $('ov'), octx = ov.getContext('2d');
const C = { stream: null, track: null, devs: {}, facing: 'back', kind: 'wide', dz: 1, torch: false, W: 0, H: 0, started: false };

async function openStream(constraints) {
  if (C.stream) C.stream.getTracks().forEach(t => t.stop());
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 3840 }, height: { ideal: 2160 }, ...constraints } });
  C.stream = s; C.track = s.getVideoTracks()[0];
  video.srcObject = s; await video.play().catch(() => { });
  const caps = C.track.getCapabilities?.() || {};
  C.torch = !!caps.torch;
  updateFlashBtn();
  video.style.transform = `${C.facing === 'front' ? 'scaleX(-1) ' : ''}scale(${C.dz})`;
}

async function classify() {
  const list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const d = {};
  for (const x of list) {
    const l = x.label.toLowerCase();
    if (/front|vorder|user|facetime/.test(l)) d.front ||= x.deviceId;
    else if (/ultra/.test(l)) d.ultra ||= x.deviceId;
    else if (/tele/.test(l)) d.tele ||= x.deviceId;
    else if (/dual|triple|dreifach/.test(l)) d.virtual ||= x.deviceId;
    else d.wide ||= x.deviceId;
  }
  C.devs = d;
}

async function startCamera() {
  await openStream({ facingMode: { ideal: 'environment' } });
  await classify();
  C.started = true;
  buildZooms();
}

async function setLens(kind) {
  const id = C.devs[kind];
  C.kind = kind; C.dz = kind === 'wide2' ? 2 : 1;
  const dev = kind === 'wide2' ? C.devs.wide : id;
  try { await openStream(dev ? { deviceId: { exact: dev } } : { facingMode: { ideal: C.facing === 'front' ? 'user' : 'environment' } }); }
  catch { await openStream({ facingMode: { ideal: 'environment' } }); }
  buildZooms(); resetTracking();
}

function buildZooms() {
  const z = $('zooms'), opts = [];
  if (C.facing === 'back') {
    if (C.devs.ultra) opts.push(['ultra', '.5']);
    opts.push(['wide', '1x'], ['wide2', '2x']);
    if (C.devs.tele) opts.push(['tele', 'Tele']);
  }
  z.innerHTML = opts.map(([k, l]) => `<button data-k="${k}" class="${C.kind === k ? 'on' : ''}">${l}</button>`).join('');
}
$('zooms').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k && k !== C.kind) setLens(k); });

$('flipBtn').onclick = async () => {
  C.facing = C.facing === 'back' ? 'front' : 'back';
  C.kind = C.facing === 'front' ? 'front' : 'wide'; C.dz = 1;
  const id = C.facing === 'front' ? C.devs.front : C.devs.wide;
  try { await openStream(id ? { deviceId: { exact: id } } : { facingMode: { ideal: C.facing === 'front' ? 'user' : 'environment' } }); }
  catch { await openStream({ facingMode: C.facing === 'front' ? 'user' : 'environment' }); }
  buildZooms(); resetTracking();
};

function updateFlashBtn() {
  const can = C.facing === 'front' || C.torch;
  $('flashBtn').classList.toggle('on', S.flash && can);
  $('flashOff').style.display = S.flash && can ? 'none' : '';
  $('flashBtn').style.opacity = can ? 1 : 0.4;
}
$('flashBtn').onclick = () => {
  if (C.facing !== 'front' && !C.torch) { toast('Blitz für die Rückkamera lässt Safari hier nicht zu. Vorne gibt es Bildschirm-Blitz.'); return; }
  S.flash = !S.flash; save(); updateFlashBtn();
};

// Sucher-Größe
function layout() {
  const wrap = $('vfWrap'), ar = AR[S.aspect];
  const ww = wrap.clientWidth, wh = wrap.clientHeight;
  let W = Math.min(ww, wh * ar), H = W / ar;
  W = Math.floor(W); H = Math.floor(H);
  vf.style.width = W + 'px'; vf.style.height = H + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 3);
  ov.width = W * dpr; ov.height = H * dpr; octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  C.W = W; C.H = H;
  $('aspectLbl').textContent = S.aspect;
  poseCache = null;
}
addEventListener('resize', () => { layout(); resetTracking(); });

// sichtbarer Bereich in Video-Pixeln
function visibleRect() {
  const vw = video.videoWidth, vh = video.videoHeight;
  const s = Math.max(C.W / vw, C.H / vh) * C.dz;
  const w = C.W / s, h = C.H / s;
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h, s };
}
const mirror = () => C.facing === 'front';
function toVF(x, y) { const r = visibleRect(); let X = (x - r.x) * r.s; if (mirror()) X = C.W - X; return [X, (y - r.y) * r.s]; }
function boxToVF(o) { const a = toVF(o.x, o.y), b = toVF(o.x + o.w, o.y + o.h); return { ...o, x: Math.min(a[0], b[0]), y: a[1], w: Math.abs(b[0] - a[0]), h: b[1] - a[1] }; }

// Format-Menü
$('aspectBtn').onclick = () => { $('aspectMenu').hidden = !$('aspectMenu').hidden; $('moreMenu').hidden = true; markAspect(); };
function markAspect() { for (const b of $('aspectMenu').children) b.classList.toggle('on', b.dataset.ar === S.aspect); }
$('aspectMenu').onclick = e => { const a = e.target.dataset.ar; if (!a) return; S.aspect = a; save(); $('aspectMenu').hidden = true; layout(); resetTracking(); };
$('moreBtn').onclick = () => { $('moreMenu').hidden = !$('moreMenu').hidden; $('aspectMenu').hidden = true; };
for (const [id, k] of [['optGrid', 'grid'], ['optLevel', 'level'], ['optEdit', 'editAfter']]) { $(id).checked = S[k]; $(id).onchange = () => { S[k] = $(id).checked; save(); }; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu,#aspectBtn,#moreBtn')) { $('aspectMenu').hidden = true; $('moreMenu').hidden = true; } });

// Belichtung (digital, wird ins Foto übernommen)
let EV = 0;
$('evBtn').onclick = () => { $('ev').hidden = !$('ev').hidden; };
$('ev').oninput = () => { EV = +$('ev').value; $('evLbl').textContent = (EV > 0 ? '+' : '') + EV.toFixed(1).replace('.0', '').replace('.', ','); $('evBtn').classList.toggle('on', EV !== 0); video.style.filter = EV ? `brightness(${Math.pow(2, EV * 0.8).toFixed(2)})` : ''; };

// Timer
function timerLbl() { $('timerLbl').textContent = S.timer ? S.timer + 's' : ''; $('timerBtn').classList.toggle('on', !!S.timer); }
$('timerBtn').onclick = () => { S.timer = S.timer === 0 ? 3 : S.timer === 3 ? 10 : 0; save(); timerLbl(); };

// ---------- Wasserwaage ----------
const L = { roll: null, flat: false, gx: 0, gy: 0, gz: null };
function onOrient(e) {
  if (e.beta == null) return;
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
  const gx = -Math.cos(b) * Math.sin(g), gy = Math.sin(b), gz = Math.cos(b) * Math.cos(g);
  L.flat = Math.abs(gz) > 0.86; L.gx = gx; L.gy = gy; L.gz = gz;
  let roll = Math.atan2(-gx, gy) * 180 / Math.PI;
  if (screen.orientation && screen.orientation.angle) roll -= screen.orientation.angle;
  L.roll = roll;
  if (!S.level) { $('level').style.display = 'none'; $('flat').style.display = 'none'; return; }
  if (L.flat) {
    $('level').style.display = 'none'; const f = $('flat'); f.style.display = 'block';
    f.querySelector('.dot').style.transform = `translate(${(-gx * 300).toFixed(1)}px,${(gy * 300).toFixed(1)}px)`;
    f.classList.toggle('ok', Math.hypot(gx, gy) < 0.026);
  } else {
    $('flat').style.display = 'none'; const l = $('level'); l.style.display = '';
    const r = Math.abs(roll) > 45 ? 0 : roll;
    l.querySelector('.c').style.transform = `rotate(${(-r).toFixed(1)}deg)`;
    l.classList.toggle('ok', Math.abs(r) < 1);
  }
}
// Kamera zielt nach unten (Grad, + = von oben herab). Nur bei aufrecht gehaltenem Handy.
const pitchNow = () => (L.gz == null || L.flat || C.facing === 'front') ? null : Math.asin(Math.max(-1, Math.min(1, L.gz))) * 180 / Math.PI;
const tiltNow = () => (L.roll == null || L.flat || Math.abs(L.roll) > 45) ? null : L.roll;

// ---------- Scan, eigener Rahmen, Tracking ----------
const T = {
  scan: false,       // Auto-Scan aktiv
  custom: null,      // eigener Rahmen {rect, rel, label, lastBox}
  lock: null,        // angetipptes Objekt {label, box, lost}
  tapFx: null,
  target: null,      // Zielrahmen in Sucher-Pixeln
  shown: null,       // geglätteter Rahmen
  g: null, sub: null, poses: [], busy: false, timer: 0,
};
function resetTracking() { T.target = null; T.shown = null; T.g = null; T.custom = null; T.lock = null; setPill(null); }

// Hinweis nicht flackern lassen: erst wechseln, wenn er 2x hintereinander gleich ist
let hintNext = '', hintSeen = 0;
function setHint(t, ok) {
  if (t === $('hint').textContent) { hintSeen = 0; return; }
  if (t === hintNext) hintSeen++; else { hintNext = t; hintSeen = 1; }
  if (hintSeen >= 2 || ok) { $('hint').textContent = t; $('hint').classList.toggle('y', !!ok); hintSeen = 0; }
}
function setPill(name, state) {
  const p = $('pill');
  if (!name) { p.hidden = true; $('shutter').classList.remove('ready'); return; }
  p.hidden = false; $('pillName').textContent = name; $('pillState').textContent = state || '';
}

$('scanBtn').onclick = async () => {
  $('tip').hidden = true; localStorage.setItem('rahmen-tip', '1');
  if (T.scan || T.custom || T.lock) { T.scan = false; resetTracking(); $('scanBtn').classList.remove('on'); $('hint').textContent = 'Tippe auf ✦, tippe ein Objekt an oder zieh einen eigenen Rahmen.'; return; }
  if (!await ensureVision()) return;
  T.scan = true; $('scanBtn').classList.add('on');
  setPill('Suche Motiv …', '');
  loop();
};

async function ensureVision() {
  if (V.ready()) return true;
  const b = $('scanBtn'); b.classList.add('busy');
  toast('Scan wird geladen (nur beim ersten Mal, ca. 20 MB) …', 15000);
  try { await V.loadVision(); $('toast').hidden = true; return true; }
  catch (e) { console.error(e); toast('Scan konnte nicht geladen werden: ' + (e.message || e)); return false; }
  finally { b.classList.remove('busy'); }
}

function needLoop() { return C.started && $('cam').classList.contains('on') && (T.scan || T.custom || T.lock || P.active); }
async function loop() {
  clearTimeout(T.timer);
  if (!needLoop()) return;
  if (!T.busy && video.readyState >= 2 && V.ready()) {
    T.busy = true;
    try {
      const { objs, poses } = await runDetect(!!P.active || T.scan || !!T.lock);
      T.poses = poses;
      update(objs, poses);
    } catch (e) { console.warn(e); }
    T.busy = false;
  }
  T.timer = setTimeout(loop, 160);
}

async function runDetect(withPose) {
  const r = await V.detectVideo(video, withPose);
  const objs = r.objs.map(boxToVF);
  const poses = r.poses.map(p => ({ ...p, pts: p.pts.map(q => q && toVF(...q)), eyes: p.eyes && toVF(...p.eyes), nose: p.nose && toVF(...p.nose) }));
  return { objs, poses };
}

function pulseZoom(g) { for (const b of $('zooms').children) b.classList.toggle('pulse', (g?.act === 'zoom2' && b.dataset.k === 'wide2') || (g?.act === 'wide' && b.dataset.k === 'ultra')); }

function update(objs, poses) {
  const W = C.W, H = C.H, ar = W / H;
  const ctx = { canZoom2: C.facing === 'back' && C.kind === 'wide', canWide: C.facing === 'back' && !!C.devs.ultra && C.kind !== 'ultra', tilt: tiltNow(), pitch: pitchNow() };
  if (T.lock) {
    const lk = T.lock;
    let best = null, bs = 0;
    for (const o of objs) { if (o.label !== lk.label) continue; const s = overlap(o, lk.box) + overlap(lk.box, o); if (s > bs) { bs = s; best = o; } }
    if (best && bs > 0.15) { lk.box = best; lk.lost = 0; } else lk.lost++;
    if (lk.lost > 12) { T.target = null; T.g = null; setPill('Motiv verloren', 'Neu antippen'); $('shutter').classList.remove('ready'); pulseZoom(null); }
    else if (lk.lost === 0) {
      const sub = describe(lk.box, poses, W, H); T.sub = sub;
      const f = idealFrame(sub, W, H, ar), g = guidance(f, W, H, ctx, sub);
      T.target = f; T.g = g;
      setPill('◎ ' + sub.label, g.text);
      $('shutter').classList.toggle('ready', g.ok);
      setHint(explain(g, sub, f, W), g.ok);
      pulseZoom(g);
    }
  } else if (T.custom) {
    const cu = T.custom;
    if (!cu.rel) { // Motiv im eigenen Rahmen suchen
      let best = null, ba = 0;
      for (const o of objs) { const sc = Math.max(overlap(cu.rect, o), overlap(o, cu.rect) * 0.9) * o.score; if (sc > 0.35 && sc > ba) { ba = sc; best = o; } }
      if (best) { cu.rel = relate(cu.rect, best); cu.label = best.label; cu.lastBox = best; }
    } else {
      let best = null, bs = 0;
      for (const o of objs) { if (o.label !== cu.label) continue; const s = overlap(o, cu.lastBox) + overlap(cu.lastBox, o); if (s > bs) { bs = s; best = o; } }
      if (best && bs > 0.2) { cu.lastBox = best; cu.rect = applyRel(cu.rel, best, W, H); }
    }
    T.target = cu.rect;
    const g = guidance({ ...cu.rect, tooBig: false }, W, H, ctx);
    T.g = g; setHint(explain(g, null, null, W), g.ok); setPill(cu.rel ? 'Eigener Rahmen · folgt' : 'Eigener Rahmen', g.text);
    $('shutter').classList.toggle('ready', g.ok);
  } else if (T.scan) {
    const sub = pickSubject(objs, poses, W, H);
    T.sub = sub;
    if (!sub) { T.target = null; T.g = null; setPill('Suche Motiv …', ''); $('hint').textContent = 'Ich finde kein klares Motiv. Geh näher ran, tippe ein Objekt an oder zieh selbst einen Rahmen.'; return; }
    const f = idealFrame(sub, W, H, ar);
    const g = guidance(f, W, H, ctx, sub);
    T.target = f; T.g = g;
    setPill(sub.label, g.text);
    $('shutter').classList.toggle('ready', g.ok);
    setHint(explain(g, sub, f, W), g.ok);
    pulseZoom(g);
  }
  if (P.active) poseMatch(poses);
}

// eigenen Rahmen ziehen / verschieben
let drag = null;
vf.addEventListener('pointerdown', e => {
  if (e.target.closest('button,input')) return;
  const r = vf.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const f = T.custom?.rect;
  if (f && x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h) {
    const nearCorner = Math.hypot(x - (f.x + f.w), y - (f.y + f.h)) < 40;
    drag = { mode: nearCorner ? 'size' : 'move', x0: x, y0: y, f0: { ...f } };
  } else drag = { mode: 'draw', x0: x, y0: y };
  vf.setPointerCapture(e.pointerId);
});
vf.addEventListener('pointermove', e => {
  if (!drag) return;
  const r = vf.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, ar = C.W / C.H;
  if (Math.hypot(x - drag.x0, y - drag.y0) > 10) drag.moved = true;
  if (!drag.moved) return;
  if (drag.mode === 'draw') {
    const w = Math.abs(x - drag.x0); if (w < 12) return;
    const h = w / ar;
    drag.rect = { x: Math.min(x, drag.x0), y: y < drag.y0 ? drag.y0 - h : drag.y0, w, h };
  } else if (drag.mode === 'move') {
    const f = drag.f0; T.custom.rect = { ...f, x: f.x + x - drag.x0, y: f.y + y - drag.y0 }; T.custom.rel = null;
  } else {
    const f = drag.f0, w = Math.max(50, f.w + x - drag.x0); T.custom.rect = { ...f, w, h: w / ar }; T.custom.rel = null;
  }
});
vf.addEventListener('pointerup', async () => {
  const d = drag; drag = null;
  if (!d) return;
  if (!d.moved) { tapSelect(d.x0, d.y0); return; }
  if (d.mode === 'draw' && d.rect && d.rect.w > 40) {
    T.scan = false; T.lock = null; T.custom = { rect: d.rect, rel: null }; T.shown = { ...d.rect };
    $('scanBtn').classList.add('on'); $('tip').hidden = true;
    setPill('Eigener Rahmen', 'Verfolge …');
    $('hint').textContent = 'Der Rahmen folgt deinem Motiv. Ecke unten rechts ziehen = Größe.';
    if (await ensureVision()) loop();
  }
  if (d.mode !== 'draw' && T.custom) { T.custom.rel = null; }
});

// Objekt antippen -> Rahmen richtet sich darauf aus und folgt ihm
async function tapSelect(x, y) {
  T.tapFx = { x, y, t: performance.now() };
  $('tip').hidden = true; localStorage.setItem('rahmen-tip', '1');
  if (!await ensureVision()) return;
  for (let i = 0; T.busy && i < 40; i++) await sleep(50);
  T.busy = true;
  let r;
  try { r = await runDetect(true); } catch (e) { console.warn(e); return; } finally { T.busy = false; }
  const o = objectAt(r.objs, x, y, C.W, C.H);
  if (!o) { toast('Da erkenne ich kein Objekt. Zieh stattdessen einen Rahmen darum.'); return; }
  T.scan = false; T.custom = null; T.shown = null;
  T.lock = { label: o.label, box: o, lost: 0 };
  $('scanBtn').classList.add('on');
  T.poses = r.poses; update(r.objs, r.poses);
  loop();
}

// ---------- Overlay zeichnen ----------
let poseCache = null;
function draw() {
  requestAnimationFrame(draw);
  if (!$('cam').classList.contains('on')) return;
  const W = C.W, H = C.H, x = octx;
  x.clearRect(0, 0, W, H);
  if (S.grid) {
    x.strokeStyle = 'rgba(255,255,255,.38)'; x.lineWidth = 1; x.beginPath();
    for (const k of [1, 2]) { x.moveTo(W * k / 3, 0); x.lineTo(W * k / 3, H); x.moveTo(0, H * k / 3); x.lineTo(W, H * k / 3); }
    x.stroke();
  }
  // Pose
  if (P.active) {
    if (!poseCache) poseCache = renderPoseOverlay(W, H);
    x.globalAlpha = 0.5; x.drawImage(poseCache.cv, 0, 0, W, H); x.globalAlpha = 1;
    // erkannte Person als weiche Linien (Ketten mit runden Gelenken)
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 4;
    const col = P.score >= 80 ? 'rgba(255,214,10,.95)' : 'rgba(255,255,255,.75)';
    x.strokeStyle = col; x.fillStyle = col;
    for (const p of T.poses) {
      const mid = p.pts[8] && p.pts[9] ? [(p.pts[8][0] + p.pts[9][0]) / 2, (p.pts[8][1] + p.pts[9][1]) / 2] : null;
      for (const ch of [[6, 4, 2, 3, 5, 7], [12, 10, 8, 9, 11, 13], [0, 1, 'm']]) {
        x.beginPath(); let on = false;
        for (const i of ch) { const q = i === 'm' ? mid : p.pts[i]; if (!q) { on = false; continue; } if (on) x.lineTo(...q); else { x.moveTo(...q); on = true; } }
        x.stroke();
      }
      for (const q of p.pts) if (q) { x.beginPath(); x.arc(q[0], q[1], 3.5, 0, 7); x.fill(); }
    }
  }
  // Rahmen
  const t = T.target;
  if (t) {
    const s = T.shown ||= { ...t };
    for (const k of ['x', 'y', 'w', 'h']) s[k] += (t[k] - s[k]) * 0.22;
    const ok = T.g?.ok;
    x.fillStyle = 'rgba(0,0,0,.28)';
    x.beginPath(); x.rect(0, 0, W, H); x.rect(s.x + s.w, s.y, -s.w, s.h); x.fill('evenodd');
    x.strokeStyle = '#ffd60a'; x.lineWidth = ok ? 3 : 2.2; x.strokeRect(s.x, s.y, s.w, s.h);
    const c = Math.min(22, s.w / 4); x.lineWidth = 5; x.beginPath();
    for (const [px, py, dx, dy] of [[s.x, s.y, 1, 1], [s.x + s.w, s.y, -1, 1], [s.x, s.y + s.h, 1, -1], [s.x + s.w, s.y + s.h, -1, -1]]) { x.moveTo(px + dx * c, py); x.lineTo(px, py); x.lineTo(px, py + dy * c); }
    x.stroke();
    if (T.custom) { x.fillStyle = '#ffd60a'; x.beginPath(); x.arc(s.x + s.w, s.y + s.h, 7, 0, 7); x.fill(); }
  } else T.shown = null;
  // angetipptes Objekt markieren
  if (T.lock && T.lock.lost === 0) {
    const b = T.lock.box; x.setLineDash([5, 5]); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5;
    x.strokeRect(b.x, b.y, b.w, b.h); x.setLineDash([]);
    x.fillStyle = '#ffd60a'; x.beginPath(); x.arc(b.x + b.w / 2, b.y + b.h / 2, 5, 0, 7); x.fill();
  }
  if (T.tapFx) {
    const k = (performance.now() - T.tapFx.t) / 600;
    if (k > 1) T.tapFx = null;
    else { x.strokeStyle = `rgba(255,214,10,${1 - k})`; x.lineWidth = 2.5; x.beginPath(); x.arc(T.tapFx.x, T.tapFx.y, 14 + k * 36, 0, 7); x.stroke(); }
  }
  if (drag?.rect) { x.setLineDash([8, 6]); x.strokeStyle = '#ffd60a'; x.lineWidth = 2; x.strokeRect(drag.rect.x, drag.rect.y, drag.rect.w, drag.rect.h); x.setLineDash([]); }
}

// ---------- Posen ----------
const P = { active: null, mirror: false, score: 0, tab: S.poseTab, cat: S.poseCat };
function renderPoseOverlay(W, H) {
  const p = findPose(P.active, S.custom); if (!p) return null;
  const cv = document.createElement('canvas'); const k = 2; cv.width = W * k; cv.height = H * k;
  const g = cv.getContext('2d'); g.scale(k, k);
  const bild = poseBild(p, genderOf(p));
  if (bild) {
    const f = fitBild(bild, W, H, p.up, P.mirror), im = new Image();
    im.onload = () => { if (P.mirror) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(im, f.x, f.y, f.w, f.h); };
    im.src = bild.src;
    return { cv, bodies: f.bodies };
  }
  const fit = fitPoints(posePoints(p, P.mirror), W, H, p.up);
  drawFigure(g, fit.bodies, fit.sc, 'live', genderOf(p));
  return { cv, bodies: fit.bodies };
}
function poseMatch(poses) {
  const tg = poseCache?.bodies; if (!tg) return;
  if (!poses.length) { P.score = 0; $('poseScore').textContent = 'Keine Person'; $('shutter').classList.remove('ready'); return; }
  const used = new Set(); let sum = 0, worst = null;
  for (const b of tg) {
    let bi = -1, bd = Infinity;
    poses.forEach((p, i) => { if (used.has(i) || !p.pts[1]) return; const d = Math.abs(p.pts[1][0] - b[1][0]); if (d < bd) { bd = d; bi = i; } });
    if (bi < 0) continue; used.add(bi);
    const r = compareBody(b, poses[bi].pts); sum += r.score; worst ||= r.worst;
  }
  // Eng umschlungene Paare erkennt das Modell oft nur als eine Person: dann zählt die besser passende Figur
  const eng = tg.length === 2 && Math.abs(tg[0][1][0] - tg[1][1][0]) < 0.6 * Math.abs((tg[0][8][1] + tg[0][9][1]) / 2 - tg[0][1][1]);
  if (eng && poses.length === 1) {
    const r = tg.map(b => compareBody(b, poses[0].pts)).sort((a, b) => b.score - a.score)[0];
    sum = r.score * 2; worst = r.worst;
  }
  P.score = Math.round(sum / tg.length);
  const ok = P.score >= 80;
  $('poseScore').textContent = ok ? `${P.score} % · Passt!` : `${P.score} %`;
  if (!T.scan && !T.custom) { $('shutter').classList.toggle('ready', ok); $('hint').textContent = ok ? 'Jetzt auslösen.' : worst ? `Passe ${worst} an.` : 'Stell dich in die Figur.'; }
}

function openPoses() {
  const sh = $('poses'); sh.hidden = false;
  $('poseTabs').innerHTML = TABS.map(([k, l]) => `<button data-k="${k}" class="${P.tab === k ? 'on' : ''}">${l}</button>`).join('');
  $('poseCats').innerHTML = CATS.map(([k, l]) => `<button data-k="${k}" class="${P.cat === k ? 'on' : ''}">${l}</button>`).join('');
  const list = posesFor(P.tab, S.custom).filter(p => P.cat === 'alle' || p.c === P.cat);
  const g = $('poseGrid');
  g.innerHTML = `<button class="pcard add" id="poseCopy"><svg viewBox="0 0 24 24" style="width:34px;height:34px"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="9.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 16l5-5 5 5 2-2 6 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>Pose kopieren</button>`
    + list.map(p => `<button class="pcard${P.active === p.id ? ' on' : ''}" data-id="${p.id}">${poseBild(p, genderOf(p)) ? `<img class="${p.up ? 'up' : ''}" src="${poseBild(p, genderOf(p)).src}" alt="" loading="lazy">` : '<canvas width="240" height="320"></canvas>'}<span>${esc(p.n)}</span>${p.pts ? '<small class="del" data-del="' + p.id + '">entfernen</small>' : ''}</button>`).join('')
    + (P.tab === 'eigene' && !list.length ? '<p style="grid-column:1/-1;color:#8a847b;text-align:center">Tippe auf „Pose kopieren“ und wähle ein Foto mit einer Pose, die du nachstellen willst.</p>' : '');
  for (const b of g.querySelectorAll('[data-id]')) {
    const p = findPose(b.dataset.id, S.custom), cv = b.querySelector('canvas'); if (!cv) continue;
    const x = cv.getContext('2d');
    x.fillStyle = '#fbf8f3'; x.fillRect(0, 0, 240, 320);
    const fit = fitPoints(posePoints(p, false), 240, 320, p.up);
    drawFigure(x, fit.bodies, fit.sc, 'card', genderOf(p));
  }
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$('poseBtn').onclick = openPoses;
$('posesClose').onclick = () => $('poses').hidden = true;
$('poses').addEventListener('click', async e => {
  if (e.target === $('poses')) { $('poses').hidden = true; return; }
  const tab = e.target.closest('#poseTabs button'), cat = e.target.closest('#poseCats button');
  if (tab) { P.tab = S.poseTab = tab.dataset.k; save(); return openPoses(); }
  if (cat) { P.cat = S.poseCat = cat.dataset.k; save(); return openPoses(); }
  const del = e.target.closest('[data-del]');
  if (del) { S.custom = S.custom.filter(p => p.id !== del.dataset.del); save(); if (P.active === del.dataset.del) stopPose(); return openPoses(); }
  if (e.target.closest('#poseCopy')) return copyPose();
  const card = e.target.closest('[data-id]');
  if (card) {
    P.active = card.dataset.id; P.mirror = false; poseCache = null;
    $('poses').hidden = true;
    $('poseBadge').hidden = false; $('poseName').textContent = findPose(P.active, S.custom).n; $('poseScore').textContent = '…';
    $('poseBtn').classList.add('on');
    if (await ensureVision()) loop();
  }
});
function genderOf(p) { return p.g === 's' ? 'sie' : p.g === 'e' ? 'er' : p.g === 'se' ? (P.tab === 'er' ? 'er' : 'sie') : null; }
function stopPose() { P.active = null; poseCache = null; $('poseBadge').hidden = true; $('poseBtn').classList.remove('on'); $('shutter').classList.remove('ready'); }
$('poseClose').onclick = stopPose;
$('poseMirror').onclick = () => { P.mirror = !P.mirror; poseCache = null; };

function copyPose() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (!await ensureVision()) return;
    const img = await loadImg(f);
    const cv = document.createElement('canvas'); const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const r = await V.detectImage(cv, cv.width, cv.height);
    const bodies = r.poses.slice(0, 2).map(p => completeBody(p.pts, cv.height)).filter(Boolean);
    if (!bodies.length) { toast('Keine Person mit Schultern und Hüfte erkannt. Nimm ein Foto mit ganzer Figur.'); return; }
    const id = 'c' + Date.now().toString(36);
    const up = bodies.every(b => b.missLegs);
    S.custom.push({ id, n: 'Eigene Pose ' + (S.custom.length + 1), c: up ? 'nah' : 'stehend', up: up ? 1 : 0, pts: bodies.map(b => b.pts) });
    save(); P.tab = 'eigene'; openPoses(); toast('Pose gespeichert. Tippe sie an für den Live-Guide.');
  };
  inp.click();
}
// fehlende Punkte ergänzen, auf Bildhöhe normieren
function completeBody(pts, H) {
  const p = pts.map(q => q && [q[0] / H, q[1] / H]);
  if (!p[2] || !p[3] || !p[8] || !p[9]) return null;
  p[1] ||= [(p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2];
  const torso = Math.hypot((p[8][0] + p[9][0]) / 2 - p[1][0], (p[8][1] + p[9][1]) / 2 - p[1][1]);
  p[0] ||= [p[1][0], p[1][1] - torso * 0.37];
  const down = (a, l) => [a[0], a[1] + torso * l];
  let missLegs = !p[10] && !p[11];
  p[4] ||= down(p[2], 0.53); p[5] ||= down(p[3], 0.53); p[6] ||= down(p[4], 0.5); p[7] ||= down(p[5], 0.5);
  p[10] ||= down(p[8], 0.77); p[11] ||= down(p[9], 0.77); p[12] ||= down(p[10], 0.77); p[13] ||= down(p[11], 0.77);
  return { pts: p, missLegs };
}

// ---------- Aufnahme ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
let shooting = false;
$('shutter').onclick = async () => {
  if (shooting || !C.started || !video.videoWidth) return;
  shooting = true;
  try {
    if (S.timer) for (let i = S.timer; i > 0; i--) { $('count').hidden = false; $('count').textContent = i; await sleep(1000); }
    $('count').hidden = true;
    const flash = S.flash && (C.facing === 'front' || C.torch);
    if (flash && C.facing === 'front') { $('flashScreen').hidden = false; await sleep(280); }
    if (flash && C.torch) { await C.track.applyConstraints({ advanced: [{ torch: true }] }).catch(() => { }); await sleep(450); }
    const r = visibleRect();
    const k = Math.min(1, 4096 / Math.max(r.w, r.h));
    const cv = document.createElement('canvas'); cv.width = Math.round(r.w * k); cv.height = Math.round(r.h * k);
    const g = cv.getContext('2d');
    if (mirror()) { g.translate(cv.width, 0); g.scale(-1, 1); }
    g.drawImage(video, r.x, r.y, r.w, r.h, 0, 0, cv.width, cv.height);
    $('flashScreen').hidden = true;
    if (flash && C.torch) C.track.applyConstraints({ advanced: [{ torch: false }] }).catch(() => { });
    vf.animate?.([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220 });
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.95));
    // Rahmen nicht erreicht -> automatisch auf den Rahmen zuschneiden
    let crop = { x: 0, y: 0, w: 1, h: 1 }, cropped = false;
    const t = T.target;
    if (t && !T.g?.ok) {
      const x0 = Math.max(0, t.x / C.W), y0 = Math.max(0, t.y / C.H), x1 = Math.min(1, (t.x + t.w) / C.W), y1 = Math.min(1, (t.y + t.h) / C.H);
      if (x1 - x0 > 0.15 && y1 - y0 > 0.15) { crop = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; cropped = true; }
    }
    const params = { ...lookParams(S.look), crop, frame: 'orig', stamp: false, aspect: S.aspect };
    params.exp += EV * 0.8;
    const zoomLbl = { ultra: '.5x', wide: '1x', wide2: '2x', tele: 'Tele', front: 'Front' }[C.kind] || '1x';
    const rec = { id: Date.now().toString(36), created: Date.now(), blob, params, meta: { zoom: zoomLbl, cam: C.facing === 'front' ? 'Frontkamera' : 'Rückkamera', subject: T.sub?.label || '' } };
    await store.savePhoto(rec);
    setLibThumb(blob);
    if (cropped) toast('Auf deinen Rahmen zugeschnitten – im Editor unter „Zuschnitt“ änderbar.');
    if (S.editAfter) openEditor(rec);
  } catch (e) { console.error(e); toast('Aufnahme fehlgeschlagen: ' + (e.message || e)); }
  finally { shooting = false; $('flashScreen').hidden = true; $('count').hidden = true; }
};

let thumbURL;
function setLibThumb(blob) { if (thumbURL) URL.revokeObjectURL(thumbURL); thumbURL = URL.createObjectURL(blob); $('libImg').src = thumbURL; }

// Import / iPhone-Kamera
$('hqBtn').onclick = () => { $('moreMenu').hidden = true; $('fileHQ').click(); };
$('importBtn').onclick = () => { $('moreMenu').hidden = true; $('fileImp').click(); };
$('libImport').onclick = () => $('fileImp').click();
$('fileHQ').onchange = () => importFiles($('fileHQ').files, true);
$('fileImp').onchange = () => importFiles($('fileImp').files, false);
async function importFiles(files, open) {
  const arr = [...files]; if (!arr.length) return;
  let last;
  for (const f of arr) {
    const img = await loadImg(f);
    const params = { ...lookParams(S.look), crop: centerCrop(img.naturalWidth, img.naturalHeight, AR[S.aspect]), frame: 'orig', stamp: false, aspect: S.aspect };
    last = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), created: f.lastModified || Date.now(), blob: f, params, meta: { zoom: '', cam: 'iPhone-Kamera', subject: '' } };
    await store.savePhoto(last);
  }
  $('fileHQ').value = ''; $('fileImp').value = '';
  setLibThumb(last.blob);
  if (open || arr.length === 1) { await openEditor(last); edTab('crop'); toast('Tipp: „Auto ✦“ schneidet das Motiv nach den Drittel-Regeln zu.'); }
  else openLib();
}
function centerCrop(w, h, ar) {
  if (!ar) return { x: 0, y: 0, w: 1, h: 1 };
  const img = w / h;
  if (img > ar) { const cw = ar / img; return { x: (1 - cw) / 2, y: 0, w: cw, h: 1 }; }
  const ch = img / ar; return { x: 0, y: (1 - ch) / 2, w: 1, h: ch };
}
function loadImg(blob) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild nicht lesbar')); i.src = u; });
}

// ---------- Kontaktbogen ----------
$('libBtn').onclick = openLib;
$('libBack').onclick = () => goCam();
const libURLs = [];
async function openLib() {
  show('lib');
  libURLs.splice(0).forEach(u => URL.revokeObjectURL(u));
  const all = await store.listPhotos();
  $('libEmpty').hidden = all.length > 0;
  $('libGrid').innerHTML = all.map(r => { const u = URL.createObjectURL(r.thumb || r.blob); libURLs.push(u); const d = new Date(r.created); return `<button data-id="${r.id}"><img src="${u}" alt="" loading="lazy"><small>${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</small></button>`; }).join('');
}
$('libGrid').onclick = async e => { const b = e.target.closest('[data-id]'); if (!b) return; const r = await store.getPhoto(b.dataset.id); if (r) openEditor(r); };
function goCam() { show('cam'); requestAnimationFrame(() => { layout(); loop(); }); }

// ---------- Editor ----------
let dev, E = null; // E = {rec, img, p, tab, tool}
const edCv = $('edCanvas'), edx = edCv.getContext('2d');
async function openEditor(rec) {
  show('ed');
  dev ||= new Developer(document.createElement('canvas'));
  const img = await loadImg(rec.blob);
  const size = dev.setSource(img);
  const p = { ...structuredClone(NEUTRAL), crop: { x: 0, y: 0, w: 1, h: 1 }, frame: 'orig', stamp: false, ...structuredClone(rec.params || {}) };
  E = { rec, p, size, tab: E?.tab === 'crop' ? 'looks' : (E?.tab || 'looks'), tool: E?.tool || 'exp', fxTool: E?.fxTool || 'grain', sub: 'a', look: p.look || null };
  edTab(E.tab);
  $('edDel').textContent = 'Löschen';
}
function outSize(p, max) {
  const cw = p.crop.w * E.size.w, ch = p.crop.h * E.size.h;
  const k = Math.min(1, max / Math.max(cw, ch));
  return [Math.max(1, Math.round(cw * k)), Math.max(1, Math.round(ch * k))];
}
let rq = 0;
function preview() { cancelAnimationFrame(rq); rq = requestAnimationFrame(renderPreview); markTabs(); }
function renderPreview(neutral) {
  if (!E) return;
  const st = $('edStage'), maxW = st.clientWidth - 36, maxH = st.clientHeight - 16;
  const full = E.tab === 'crop';
  const p = neutral === true ? { ...structuredClone(NEUTRAL), crop: E.p.crop } : E.p;
  const crop = full ? { x: 0, y: 0, w: 1, h: 1 } : p.crop;
  const cw = crop.w * E.size.w, ch = crop.h * E.size.h;
  const s = Math.min(maxW / cw, maxH / ch);
  const dw = Math.round(cw * s), dh = Math.round(ch * s);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const pw = Math.min(Math.round(dw * dpr), 1800), ph = Math.round(pw * dh / dw);
  const gl = dev.render(p, crop, pw, ph);
  const out = full || neutral === true ? gl : composeFrame(gl, p.frame, p.stamp, metaOf(E.rec));
  edCv.width = pw; edCv.height = ph; edCv.style.width = dw + 'px'; edCv.style.height = dh + 'px';
  edx.drawImage(out, 0, 0);
  const box = $('cropBox');
  if (full) {
    const r = edCv.getBoundingClientRect(), sr = st.getBoundingClientRect();
    box.hidden = false;
    Object.assign(box.style, { left: (r.left - sr.left + E.p.crop.x * dw) + 'px', top: (r.top - sr.top + E.p.crop.y * dh) + 'px', width: E.p.crop.w * dw + 'px', height: E.p.crop.h * dh + 'px' });
  } else box.hidden = true;
}
function metaOf(rec) {
  const d = new Date(rec.created);
  const look = LOOKS.find(l => l.id === E?.p.look)?.n;
  return {
    when: rec.created, no: (rec.created / 1000 | 0) % 36 + 1, title: rec.meta?.subject || 'Rahmen',
    specs: [rec.meta?.cam, rec.meta?.zoom, look].filter(Boolean).join(' · '),
    date: d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    time: d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
  };
}
function markTabs() {
  if (!E) return; const p = E.p;
  const mod = {
    adj: ADJ.some(([k]) => Math.abs((p[k] ?? 0) - (NEUTRAL[k] ?? 0)) > 0.001),
    fx: FX.some(([k]) => (p[k] ?? 0) > 0.001),
    frame: p.frame !== 'orig' || p.stamp,
    crop: !(p.crop.x === 0 && p.crop.y === 0 && p.crop.w === 1 && p.crop.h === 1),
    looks: !!p.look && p.look !== 'klar',
  };
  for (const b of $('edTabs').children) b.classList.toggle('mod', !!mod[b.dataset.t]);
}
$('edTabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) edTab(t); };
function edTab(t) {
  E.tab = t;
  for (const b of $('edTabs').children) b.classList.toggle('on', b.dataset.t === t);
  const P2 = $('edPanel');
  if (t === 'looks') {
    P2.innerHTML = `<div class="looks">${LOOKS.map(l => `<button data-l="${l.id}" class="${E.p.look === l.id ? 'on' : ''}"><canvas width="172" height="220"></canvas>${l.n}</button>`).join('')}</div>`;
    const [w, h] = outSize(E.p, 1); // nur Seitenverhältnis
    for (const b of P2.querySelectorAll('[data-l]')) {
      const lp = { ...lookParams(b.dataset.l), crop: E.p.crop };
      const cv = b.querySelector('canvas'), x = cv.getContext('2d');
      const ar = (E.p.crop.w * E.size.w) / (E.p.crop.h * E.size.h);
      const gw = ar > 172 / 220 ? Math.round(220 * ar) : 172, gh = ar > 172 / 220 ? 220 : Math.round(172 / ar);
      const g = dev.render(lp, E.p.crop, gw, gh);
      x.drawImage(g, (172 - gw) / 2, (220 - gh) / 2);
    }
    P2.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  } else if (t === 'adj' || t === 'fx') {
    const list = t === 'adj' ? ADJ : FX, key = t === 'adj' ? 'tool' : 'fxTool';
    P2.innerHTML = `<div class="sl" id="slBox"></div><div class="tools2">${list.map(([k, n, ic]) => `<button data-k="${k}" class="${E[key] === k ? 'on' : ''}"><i>${ic}</i>${n}</button>`).join('')}</div>`;
    P2.querySelector('.tools2').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; E[key] = k; E.sub = 'a'; edTab(t); };
    slider(list.find(x => x[0] === E[key]));
  } else if (t === 'frame') {
    P2.innerHTML = `<div class="frames">${FRAMES.map(([k, n]) => `<button data-f="${k}" class="${E.p.frame === k ? 'on' : ''}"><i style="${FRAME_SWATCH[k]}"></i>${n}</button>`).join('')}</div>
      <label class="toggle">Datumsstempel <input type="checkbox" id="stamp" ${E.p.stamp ? 'checked' : ''}></label>`;
    P2.querySelector('.frames').onclick = e => { const f = e.target.closest('button')?.dataset.f; if (!f) return; E.p.frame = f; for (const b of P2.querySelectorAll('[data-f]')) b.classList.toggle('on', b.dataset.f === f); preview(); };
    $('stamp').onchange = () => { E.p.stamp = $('stamp').checked; preview(); };
  } else if (t === 'crop') {
    const cur = E.p.aspect || 'frei';
    P2.innerHTML = `<div class="crops">${[['9:16', '9:16'], ['3:4', '3:4'], ['4:5', '4:5'], ['1:1', '1:1'], ['frei', 'Ganz']].map(([k, l]) => `<button data-a="${k}" class="${cur === k ? 'on' : ''}">${l}</button>`).join('')}<button id="autoCrop" class="y">Auto ✦</button></div>
      <div class="sl" style="margin-top:12px"><div class="val">Größe</div><div class="ruler"><input type="range" id="cropZ" min="0.25" max="1" step="0.01" value="${cropScale()}"></div></div>
      <p class="note">Objekt antippen = darauf ausrichten · Ziehen = verschieben.</p>`;
    P2.querySelector('.crops').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; setAspect(a); edTab('crop'); };
    $('cropZ').oninput = () => scaleCrop(+$('cropZ').value);
    $('autoCrop').onclick = autoCrop;
  }
  preview();
}
function slider(def) {
  const [k, n, , min, max, step] = def;
  const box = $('slBox');
  const subs = k === 'grain' ? [['a', 'Körnung'], ['g', 'Größe']] : k === 'leak' ? [['a', 'Stärke'], ['p', 'Position']] : null;
  let key = k, mn = min, mx = max, st = step;
  if (E.sub === 'g') { key = 'gsize'; mn = 0.4; mx = 3; st = 0.05; }
  if (E.sub === 'p') { key = 'leakPos'; mn = 0; mx = 3; st = 1; }
  const fmt = v => key === 'exp' ? (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ',') : key === 'gsize' ? v.toFixed(1).replace('.', ',') : key === 'leakPos' ? ['oben links', 'oben rechts', 'unten links', 'unten rechts'][v | 0] : Math.round(v * 100);
  box.innerHTML = `<div class="val">${subs ? subs.map(([s, l]) => `<button data-s="${s}" class="${E.sub === s ? 'on' : ''}">${l}${E.sub === s ? ' <b id="slv"></b>' : ''}</button>`).join('') : `${n} <b id="slv"></b>`}</div>
    <div class="ruler"><input type="range" id="slr" min="${mn}" max="${mx}" step="${st}" value="${E.p[key] ?? 0}" aria-label="${n}"></div>`;
  const inp = $('slr'), lbl = $('slv');
  lbl.textContent = fmt(+inp.value);
  inp.oninput = () => { E.p[key] = +inp.value; lbl.textContent = fmt(+inp.value); preview(); };
  inp.ondblclick = () => { inp.value = NEUTRAL[key] ?? 0; inp.oninput(); };
  if (subs) box.querySelector('.val').onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) { E.sub = s; slider(def); } };
}

// Zuschnitt
function maxCrop() { const c = E.p.crop; return centerCrop(E.size.w, E.size.h, (c.w * E.size.w) / (c.h * E.size.h)); }
function cropScale() { return (E.p.crop.w / maxCrop().w).toFixed(2); }
function setAspect(a) {
  E.p.aspect = a === 'frei' ? null : a;
  E.p.crop = a === 'frei' ? { x: 0, y: 0, w: 1, h: 1 } : centerCrop(E.size.w, E.size.h, AR[a]);
}
function scaleCrop(s) {
  const c = E.p.crop, m = maxCrop(), w = m.w * s, h = m.h * s;
  E.p.crop = clampCrop({ x: c.x + c.w / 2 - w / 2, y: c.y + c.h / 2 - h / 2, w, h });
  preview();
}
function clampCrop(c) { c.w = Math.min(1, c.w); c.h = Math.min(1, c.h); c.x = Math.max(0, Math.min(1 - c.w, c.x)); c.y = Math.max(0, Math.min(1 - c.h, c.y)); return c; }
// Erkennung fürs aktuelle Foto (einmal pro Foto)
async function detectPhoto() {
  if (E.det) return E.det;
  const src = dev.src;
  E.det = { ...(await V.detectImage(src, src.width, src.height)), W: src.width, H: src.height };
  return E.det;
}
function cropTo(sub, W, H) {
  const ar = E.p.aspect ? AR[E.p.aspect] : AR[S.aspect];
  E.p.aspect ||= S.aspect;
  const f = idealFrame(sub, W, H, ar);
  E.p.crop = clampCrop({ x: f.x / W, y: f.y / H, w: f.w / W, h: f.h / H });
  E.rec.meta.subject ||= sub.label;
  toast(`${sub.label} – Ausschnitt nach der Drittel-Regel gesetzt.`);
  edTab('crop');
}
async function autoCrop() {
  if (!await ensureVision()) return;
  $('edBusy').hidden = false; $('edBusy').textContent = 'Scanne Motiv …';
  try {
    const { objs, poses, W, H } = await detectPhoto();
    const sub = pickSubject(objs, poses, W, H);
    if (!sub) { toast('Kein klares Motiv gefunden. Tippe ein Objekt im Bild an.'); return; }
    cropTo(sub, W, H);
  } finally { $('edBusy').hidden = true; }
}
// Objekt im Foto antippen -> Ausschnitt darauf ausrichten
async function cropAtPoint(cx, cy) {
  const r = edCv.getBoundingClientRect();
  const nx = (cx - r.left) / r.width, ny = (cy - r.top) / r.height;
  if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
  if (!await ensureVision()) return;
  $('edBusy').hidden = false; $('edBusy').textContent = 'Suche Objekt …';
  try {
    const { objs, poses, W, H } = await detectPhoto();
    const o = objectAt(objs, nx * W, ny * H, W, H);
    if (!o) { toast('Da erkenne ich kein Objekt. Verschiebe den Ausschnitt per Ziehen.'); return; }
    cropTo(describe(o, poses, W, H), W, H);
  } finally { $('edBusy').hidden = true; }
}
let pan = null;
$('edStage').addEventListener('pointerdown', e => {
  if (!E) return;
  if (E.tab === 'crop') { pan = { x: e.clientX, y: e.clientY, c: { ...E.p.crop } }; $('edStage').setPointerCapture(e.pointerId); }
  else { pan = { cmp: true }; renderPreview(true); }
});
$('edStage').addEventListener('pointermove', e => {
  if (!pan || pan.cmp) return;
  if (!pan.moved && Math.hypot(e.clientX - pan.x, e.clientY - pan.y) < 8) return;
  pan.moved = true;
  const r = edCv.getBoundingClientRect();
  E.p.crop = clampCrop({ ...pan.c, x: pan.c.x + (e.clientX - pan.x) / r.width, y: pan.c.y + (e.clientY - pan.y) / r.height });
  preview();
});
const endPan = e => { const p0 = pan; pan = null; if (p0?.cmp) renderPreview(); else if (p0 && !p0.moved && e.type === 'pointerup' && E?.tab === 'crop') cropAtPoint(e.clientX, e.clientY); };
$('edStage').addEventListener('pointerup', endPan); $('edStage').addEventListener('pointercancel', endPan);

$('edPanel').addEventListener('click', e => {
  const l = e.target.closest('[data-l]'); if (!l || !E) return;
  const keep = { crop: E.p.crop, frame: E.p.frame, stamp: E.p.stamp, aspect: E.p.aspect };
  E.p = { ...lookParams(l.dataset.l), ...keep, look: l.dataset.l };
  S.look = l.dataset.l; save();
  for (const b of $('edPanel').querySelectorAll('[data-l]')) b.classList.toggle('on', b === l);
  preview();
});
$('edReset').onclick = () => { if (!E) return; E.p = { ...lookParams('klar'), crop: { x: 0, y: 0, w: 1, h: 1 }, frame: 'orig', stamp: false, aspect: null, look: 'klar' }; edTab(E.tab); };
$('edBack').onclick = async () => { if (E) { E.rec.params = E.p; await store.savePhoto(E.rec); } goCam(); };
$('edDel').onclick = async () => {
  const b = $('edDel');
  if (b.textContent !== 'Wirklich?') { b.textContent = 'Wirklich?'; setTimeout(() => b.textContent = 'Löschen', 3000); return; }
  await store.delPhoto(E.rec.id); E = null; toast('Gelöscht.'); openLib();
};

// Fertig: in voller Größe entwickeln
let outBlob = null, outURL = null;
$('edDone').onclick = async () => {
  if (!E) return;
  $('edBusy').hidden = false; $('edBusy').textContent = 'Entwickle in voller Größe …';
  await sleep(30);
  try {
    const [w, h] = outSize(E.p, dev.maxTex);
    const gl = dev.render(E.p, E.p.crop, w, h);
    const fin = composeFrame(gl, E.p.frame, E.p.stamp, metaOf(E.rec));
    outBlob = await new Promise(r => fin.toBlob(r, 'image/jpeg', 0.93));
    // kleines Vorschaubild für den Kontaktbogen
    const t = document.createElement('canvas'); const k = 360 / Math.max(w, h); t.width = Math.round(w * k); t.height = Math.round(h * k);
    t.getContext('2d').drawImage(fin, 0, 0, t.width, t.height);
    E.rec.thumb = await new Promise(r => t.toBlob(r, 'image/jpeg', 0.8));
    E.rec.params = E.p; await store.savePhoto(E.rec);
    setLibThumb(E.rec.thumb);
    if (outURL) URL.revokeObjectURL(outURL); outURL = URL.createObjectURL(outBlob);
    $('saveImg').src = outURL; $('saveDl').href = outURL; $('saveDl').download = `rahmen-${E.rec.id}.jpg`;
    $('saveShare').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([outBlob], 'a.jpg', { type: 'image/jpeg' })] }));
    $('saveDlg').hidden = false;
  } catch (e) { console.error(e); toast('Entwickeln fehlgeschlagen: ' + (e.message || e)); }
  finally { $('edBusy').hidden = true; renderPreview(); }
};
$('saveShare').onclick = async () => {
  try { await navigator.share({ files: [new File([outBlob], `rahmen-${E?.rec.id || 'foto'}.jpg`, { type: 'image/jpeg' })] }); }
  catch (e) { if (e.name !== 'AbortError') toast('Teilen ging nicht – nutze „Herunterladen“.'); }
};
$('saveClose').onclick = () => { $('saveDlg').hidden = true; goCam(); };

// ---------- Start ----------
async function begin(withCam) {
  $('startErr').textContent = '';
  let ori = null;
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) ori = DeviceOrientationEvent.requestPermission(); } catch { }
  if (withCam) {
    if (!navigator.mediaDevices?.getUserMedia) { $('startErr').textContent = 'Kamera ist hier nicht verfügbar. Öffne die Seite in Safari über https.'; return; }
    try { await startCamera(); }
    catch (e) { $('startErr').textContent = 'Kamera-Zugriff verweigert oder nicht möglich: ' + (e.message || e.name); return; }
  }
  try { if (ori && (await ori) !== 'granted') S.level = false; } catch { }
  addEventListener('deviceorientation', onOrient);
  sessionStorage.setItem('rahmen-started', '1');
  if (withCam) { goCam(); if (!localStorage.getItem('rahmen-tip')) $('tip').hidden = false; }
  else openLib();
  const all = await store.listPhotos().catch(() => []);
  if (all[0]) setLibThumb(all[0].thumb || all[0].blob);
}
$('startBtn').onclick = () => begin(true);
$('startLib').onclick = () => begin(false);
timerLbl();
requestAnimationFrame(draw);
document.addEventListener('visibilitychange', () => { if (!document.hidden && C.started && C.track?.readyState === 'ended') setLens(C.kind).catch(() => { }); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
