// Posen als Skelette (14 Punkte), gebaut aus Winkeln.
// Winkel in Grad: 0 = nach unten, 90 = nach rechts im Bild, 180 = nach oben, -90 = nach links.
// Punkte: 0 Kopf, 1 Hals, 2 Schulter li, 3 Schulter re, 4 Ellbogen li, 5 Ellbogen re, 6 Hand li, 7 Hand re,
//         8 Hüfte li, 9 Hüfte re, 10 Knie li, 11 Knie re, 12 Fuß li, 13 Fuß re   (li/re = im Bild)

const D = a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];

export function skeleton(s) {
  const k = s.sc ?? 1, t = s.t ?? 0, sw = s.sw ?? 0.1, hw = s.hw ?? 0.075;
  const add = (p, a, l) => { const d = D(a); return [p[0] + d[0] * l * k, p[1] + d[1] * l * k]; };
  const neck = [s.x ?? 0.5, s.y ?? 0.2];
  const head = add(neck, 180 + t + (s.h ?? 0), 0.11);
  const lS = add(neck, t - 90, sw), rS = add(neck, t + 90, sw);
  const mh = add(neck, t, 0.3);
  const lH = add(mh, t - 90, hw), rH = add(mh, t + 90, hw);
  const la = s.la ?? [-8, -4], ra = s.ra ?? [8, 4], ll = s.ll ?? [-3, -1], rl = s.rl ?? [3, 1];
  const lE = add(lS, la[0], 0.16), rE = add(rS, ra[0], 0.16);
  const lW = add(lE, la[1], 0.15), rW = add(rE, ra[1], 0.15);
  const lK = add(lH, ll[0], 0.23), rK = add(rH, rl[0], 0.23);
  const lA = add(lK, ll[1], 0.23), rA = add(rK, rl[1], 0.23);
  return [head, neck, lS, rS, lE, rE, lW, rW, lH, rH, lK, rK, lA, rA];
}

const neg = a => a && a.map(x => -x);
export const mirrorSpec = s => ({ ...s, x: 1 - (s.x ?? 0.5), t: -(s.t ?? 0), h: -(s.h ?? 0), la: neg(s.ra ?? [8, 4]), ra: neg(s.la ?? [-8, -4]), ll: neg(s.rl ?? [3, 1]), rl: neg(s.ll ?? [-3, -1]) });
const prof = { sw: 0.03, hw: 0.03 };

// Einzelposen
const S = [
  // stehend
  { id: 'lassig', n: 'Lässig stehen', c: 'stehend', g: 'se', b: [{ t: 2, ll: [-2, -1], rl: [10, -8] }] },
  { id: 'taschen', n: 'Hände in Taschen', c: 'stehend', g: 'se', b: [{ la: [-14, 32], ra: [14, -32], rl: [6, 0] }] },
  { id: 'verschr', n: 'Arme verschränkt', c: 'stehend', g: 'se', b: [{ la: [-18, 82], ra: [18, -82], ll: [-6, -2], rl: [6, 2] }] },
  { id: 'lachen', n: 'Spontanes Lachen', c: 'stehend', g: 's', b: [{ t: -5, h: -12, ra: [150, -160], la: [-6, 0], rl: [6, -6] }] },
  { id: 'strecker', n: 'Seitlicher Strecker', c: 'stehend', g: 's', b: [{ t: -4, la: [80, 86], ra: [96, 92], ll: [-16, -10], rl: [14, 8] }] },
  { id: 'huefte', n: 'Hände in die Hüften', c: 'stehend', g: 'se', b: [{ la: [-42, 42], ra: [42, -42], ll: [-7, -3], rl: [7, 3] }] },
  { id: 'offduty', n: 'Off-Duty', c: 'stehend', g: 'se', b: [{ ra: [140, -90], ll: [6, 2], rl: [-6, -2] }] },
  { id: 'seitbeuge', n: 'Seitbeuge', c: 'stehend', g: 's', b: [{ t: -12, ra: [172, -158], la: [-22, -10], rl: [8, 2] }] },
  { id: 'ferse', n: 'Ferse hoch', c: 'stehend', g: 's', b: [{ la: [-12, -5], ra: [14, 8], rl: [-12, 38] }] },
  { id: 'schulter', n: 'Schulterblick', c: 'stehend', g: 'se', b: [{ ...prof, h: -22, la: [-2, 0], ra: [4, 2], ll: [0, 0], rl: [6, -6] }] },
  { id: 'wand', n: 'An die Wand lehnen', c: 'stehend', g: 'e', b: [{ t: -6, ra: [30, -25], la: [-10, -4], ll: [12, -14], rl: [4, 2] }] },
  { id: 'hand', n: 'Hand ausstrecken', c: 'stehend', g: 'se', b: [{ ra: [60, 75], la: [-8, -4] }] },
  // sitzend
  { id: 'kante', n: 'Auf der Kante', c: 'sitzend', g: 'se', b: [{ ...prof, y: 0.28, la: [22, 72], ra: [26, 76], ll: [88, 4], rl: [84, 0] }] },
  { id: 'knie', n: 'Knie angezogen', c: 'sitzend', g: 's', b: [{ ...prof, y: 0.3, t: 12, h: 10, la: [52, 100], ra: [60, 96], ll: [122, -12], rl: [116, -8] }] },
  { id: 'ueber', n: 'Beine überschlagen', c: 'sitzend', g: 's', b: [{ ...prof, y: 0.28, t: -4, la: [24, 80], ra: [28, 84], ll: [90, 2], rl: [98, 32] }] },
  { id: 'boden', n: 'Am Boden zurücklehnen', c: 'sitzend', g: 'se', b: [{ ...prof, x: 0.35, y: 0.38, t: 40, la: [-18, -6], ra: [-10, -2], ll: [86, 90], rl: [70, 112] }] },
  { id: 'hocke', n: 'Greifen / Hocke', c: 'sitzend', g: 's', b: [{ ...prof, y: 0.3, t: -28, h: 10, ra: [38, 14], la: [30, 22], ll: [104, -14], rl: [96, -20] }] },
  { id: 'schreib', n: 'Am Schreibtisch', c: 'sitzend', g: 'e', b: [{ ...prof, y: 0.28, t: -10, la: [58, 92], ra: [54, 94], ll: [90, 0], rl: [88, -2] }] },
  // gehend
  { id: 'zukamera', n: 'Auf die Kamera zu', c: 'gehend', g: 'se', b: [{ la: [-12, -2], ra: [14, 18], ll: [-2, 6], rl: [4, -4] }] },
  { id: 'seitlich', n: 'Seitlich gehen', c: 'gehend', g: 'se', b: [{ ...prof, la: [-22, -30], ra: [22, 42], ll: [-24, -14], rl: [22, 6] }] },
  { id: 'zurueck', n: 'Blick zurück', c: 'gehend', g: 's', b: [{ ...prof, h: -28, la: [-18, -24], ra: [18, 34], ll: [20, 4], rl: [-22, -12] }] },
  // nah
  { id: 'kinn', n: 'Hand am Kinn', c: 'nah', g: 'se', up: 1, b: [{ ra: [-24, -178], la: [-6, 30] }] },
  { id: 'haar', n: 'Hände im Haar', c: 'nah', g: 's', up: 1, b: [{ h: 8, la: [-150, 150], ra: [150, -150] }] },
  { id: 'buch', n: 'Buch an der Brust', c: 'nah', g: 'se', up: 1, b: [{ la: [-14, 70], ra: [14, -70] }] },
  { id: 'ueberschulter', n: 'Über die Schulter', c: 'nah', g: 'se', up: 1, b: [{ ...prof, h: -32, la: [-4, 0], ra: [6, 2] }] },
];

const m = mirrorSpec;
// Paare
const P = [
  { id: 'p-hand', n: 'Folge mir', c: 'gehend', b: [{ ...prof, x: 0.36, ra: [42, 62], la: [-18, -24], ll: [-20, -10], rl: [18, 4] }, { ...prof, x: 0.64, la: [-40, -58], ra: [18, 30], ll: [16, 4], rl: [-18, -10] }] },
  { id: 'p-stirn', n: 'Stirnberührung', c: 'stehend', b: [{ ...prof, x: 0.42, t: -6, h: 14, ra: [52, 100] }, { ...prof, x: 0.58, t: 6, h: -14, la: [-52, -100] }] },
  { id: 'p-hinten', n: 'Umarmung von hinten', c: 'stehend', b: [{ x: 0.53, y: 0.15, sc: 1.04, la: [-30, 72], ra: [30, -72] }, { x: 0.49, y: 0.22, la: [-10, 30], ra: [10, -30] }] },
  { id: 'p-dreh', n: 'Die Drehung', c: 'stehend', b: [{ x: 0.38, t: -4, ra: [150, 172], ll: [4, 0], rl: [-6, 28] }, { x: 0.64, la: [-150, -172] }] },
  { id: 'p-sitz', n: 'Nebeneinander sitzen', c: 'sitzend', b: [{ ...prof, x: 0.32, y: 0.32, la: [22, 70], ll: [88, 2], rl: [86, 0] }, { ...prof, x: 0.6, y: 0.31, t: -8, h: -10, la: [-30, 40], ll: [88, 2], rl: [86, 0] }] },
  { id: 'p-kuss', n: 'Wangenkuss', c: 'nah', up: 1, b: [{ x: 0.4, h: 8, ra: [30, 40] }, { ...prof, x: 0.6, t: 8, h: -18, la: [-40, -110] }] },
  { id: 'p-gross', n: 'Große Umarmung', c: 'stehend', b: [{ x: 0.5, y: 0.2, la: [-40, 60], ra: [40, -60] }] },
  { id: 'p-huckepack', n: 'Huckepack', c: 'stehend', b: [{ x: 0.48, y: 0.22, la: [-12, 20], ra: [12, -20] }, { x: 0.54, y: 0.15, la: [-40, 60], ra: [40, -60], ll: [-60, 10], rl: [60, -10] }] },
];
// Freunde
const F = [
  { id: 'f-eingehakt', n: 'Eingehakt', c: 'gehend', b: [{ x: 0.37, ra: [26, -18], ll: [-4, 4], rl: [4, -4] }, { x: 0.63, la: [-14, 40], ll: [-4, -2], rl: [6, 4] }] },
  { id: 'f-schulter', n: 'Arm um die Schulter', c: 'stehend', b: [{ x: 0.38, ra: [118, 96] }, { x: 0.62, la: [-10, -4], ra: [40, -40] }] },
  { id: 'f-formation', n: 'In Formation', c: 'stehend', b: [{ x: 0.36, la: [-18, 82], ra: [18, -82] }, { x: 0.64, la: [-150, 150], ra: [150, -150], rl: [10, -6] }] },
  { id: 'f-gegen', n: 'Einander gegenüber', c: 'sitzend', b: [{ ...prof, x: 0.3, y: 0.34, t: 8, la: [50, 98], ra: [56, 94], ll: [120, -12], rl: [114, -8] }, m({ ...prof, x: 0.3, y: 0.34, t: 8, la: [50, 98], ra: [56, 94], ll: [120, -12], rl: [114, -8] })] },
  { id: 'f-ruecken', n: 'Rücken an Rücken', c: 'stehend', b: [{ ...prof, x: 0.45, t: 4, la: [-30, 60] }, m({ ...prof, x: 0.45, t: 4, la: [-30, 60] })] },
  { id: 'f-selfie', n: 'Selfie von oben', c: 'nah', up: 1, b: [{ x: 0.4, h: 10, ra: [150, 160] }, { x: 0.62, h: -10, la: [-20, 30] }] },
  { id: 'f-lehn', n: 'Lehn dich an', c: 'stehend', b: [{ x: 0.42, t: 6, h: 10, la: [-10, 0] }, { x: 0.6, t: -2, la: [-40, -20] }] },
  { id: 'f-wange', n: 'Wangen aneinander', c: 'nah', up: 1, b: [{ x: 0.4, h: 10 }, { x: 0.62, h: -10 }] },
];

export const TABS = [['sie', 'Sie'], ['er', 'Er'], ['paare', 'Paare'], ['freunde', 'Freunde'], ['eigene', 'Eigene']];
export const CATS = [['alle', 'Alle'], ['stehend', 'Stehend'], ['sitzend', 'Sitzend'], ['gehend', 'Gehend'], ['nah', 'Nahaufnahmen']];

export function posesFor(tab, custom) {
  if (tab === 'sie') return S.filter(p => p.g.includes('s'));
  if (tab === 'er') return S.filter(p => p.g.includes('e'));
  if (tab === 'paare') return P;
  if (tab === 'freunde') return F;
  return custom;
}
export function findPose(id, custom) { return [...S, ...P, ...F, ...custom].find(p => p.id === id); }

// Punkte einer Pose (Liste von Skeletten); eigene Posen haben schon Punkte (pts)
export function posePoints(p, mirror) {
  let bodies = p.pts ? p.pts.map(b => b.map(q => [...q])) : p.b.map(s => skeleton(s));
  if (mirror) bodies = bodies.map(b => { const r = b.map(q => [1 - q[0], q[1]]); return SWAP.map(i => r[i]); });
  return bodies;
}
const SWAP = [0, 1, 3, 2, 5, 4, 7, 6, 9, 8, 11, 10, 13, 12];

// In ein Rechteck einpassen. up = nur Oberkörper (Nahaufnahme)
export function fitPoints(bodies, W, H, up) {
  const all = bodies.flat();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of all) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  minY -= 0.07; // Kopf
  if (up) { const hipY = Math.max(...bodies.map(b => (b[8][1] + b[9][1]) / 2)); maxY = hipY + 0.05; }
  const bw = maxX - minX, bh = maxY - minY;
  const sc = up ? Math.min(W * 0.72 / bw, H * 0.8 / bh) : Math.min(W * 0.84 / bw, H * 0.8 / bh);
  const ox = W / 2 - (minX + bw / 2) * sc;
  const oy = up ? H * 1.02 - maxY * sc : H * 0.94 - maxY * sc;
  return { bodies: bodies.map(b => b.map(([x, y]) => [ox + x * sc, oy + y * sc])), sc };
}

// Mannequin zeichnen: weiche, verjüngte Formen, schichtweise mit Schatten (wie Gliederpuppen)
// gender: 'sie' | 'er' | null (neutral)
let tmpCv = null;
function tmp(w, h) {
  tmpCv ||= document.createElement('canvas');
  if (tmpCv.width !== w || tmpCv.height !== h) { tmpCv.width = w; tmpCv.height = h; }
  return tmpCv;
}
// verjüngte Kapsel von A (Radius ra) nach B (Radius rb); Füllung kommt von fill(g)
function capsule(g, A, B, ra, rb, fill) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
  if (fill) g.fillStyle = fill(A, B, Math.max(ra, rb));
  g.beginPath();
  if (L <= Math.abs(ra - rb) + 1e-6) { g.arc(A[0], A[1], Math.max(ra, rb), 0, Math.PI * 2); g.fill(); return; }
  const ang = Math.atan2(dy, dx), phi = Math.acos((ra - rb) / L);
  g.arc(A[0], A[1], ra, ang + phi, ang + Math.PI * 2 - phi);
  g.arc(B[0], B[1], rb, ang - phi, ang + phi);
  g.closePath(); g.fill();
}
// glatte Kurve durch Punkte (geschlossen)
function smoothClosed(g, pts) {
  const n = pts.length, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  g.beginPath(); g.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  g.closePath(); g.fill();
}
const TONE = ['#fbf5ec', '#f1e5d1', '#e3cfae', '#ccb187'];

export function drawFigure(ctx, bodies, sc, style, gender) {
  const live = style === 'live';
  const k = ctx.getTransform().a || 1; // Gerätepixel je Einheit
  const U = u => u * sc;
  // Zylinder-Schattierung quer zur Achse, Licht von oben links
  const cyl = g => (A, B, r) => {
    if (live) return '#fff';
    let px = -(B[1] - A[1]), py = B[0] - A[0]; const l = Math.hypot(px, py) || 1; px /= l; py /= l;
    if (px + py * 0.6 > 0) { px = -px; py = -py; }
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    const gr = g.createLinearGradient(mx + px * r, my + py * r, mx - px * r, my - py * r);
    gr.addColorStop(0, TONE[0]); gr.addColorStop(0.3, TONE[1]); gr.addColorStop(0.72, TONE[2]); gr.addColorStop(1, TONE[3]);
    return gr;
  };
  for (const [bi, b] of bodies.entries()) {
    const sie = gender === 'sie', er = gender === 'er';
    const thick = er ? 1.1 : sie ? 0.94 : 1;
    const paint = shapes => {
      const cv = ctx.canvas, t = tmp(cv.width, cv.height), g = t.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, t.width, t.height);
      g.setTransform(ctx.getTransform());
      g.fillStyle = '#fff'; shapes(g, cyl(g));
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.shadowColor = live ? 'rgba(0,0,0,.35)' : 'rgba(110,80,40,.28)';
      ctx.shadowBlur = U(0.02) * k; ctx.shadowOffsetX = U(0.005) * k; ctx.shadowOffsetY = U(0.01) * k;
      ctx.drawImage(t, 0, 0); ctx.restore();
    };
    const [head, neck, lS, rS, lE, rE, lW, rW, lH, rH, lK, rK, lA, rA] = b;
    const mh = [(lH[0] + rH[0]) / 2, (lH[1] + rH[1]) / 2];
    const prof = Math.hypot(lS[0] - rS[0], lS[1] - rS[1]) / 2 < U(0.05);
    // Bodenschatten
    if (!live && bi === 0) {
      const xs = bodies.flatMap(q => [q[12][0], q[13][0]]);
      const fy = Math.max(...bodies.flatMap(q => [q[12][1], q[13][1]])) + U(0.03);
      const fx = (Math.min(...xs) + Math.max(...xs)) / 2, fw = (Math.max(...xs) - Math.min(...xs)) * 0.7 + U(0.14);
      ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 0.14);
      const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, fw);
      sh.addColorStop(0, 'rgba(140,110,70,.3)'); sh.addColorStop(1, 'rgba(140,110,70,0)');
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, fw, 0, 7); ctx.fill(); ctx.restore();
    }
    const leg = (H, K, A, side) => (g, f) => {
      capsule(g, H, K, U(0.044 * thick), U(0.029 * thick), f);
      capsule(g, K, A, U(0.029 * thick), U(0.018 * thick), f);
      const kx = (lK[0] + rK[0]) / 2 - mh[0], dir = Math.abs(kx) > U(0.03) ? Math.sign(kx) : 1;
      const toe = prof ? [A[0] + dir * U(0.055), A[1] + U(0.012)] : [A[0] + side * U(0.02), A[1] + U(0.035)];
      capsule(g, A, toe, U(0.02 * thick), U(0.014 * thick), f);
    };
    // hinteres Bein, vorderes Bein, dann Rumpf + Kopf
    paint(leg(lH, lK, lA, -1));
    paint(leg(rH, rK, rA, 1));
    paint((g, f) => {
      const ax = mh[0] - neck[0], ay = mh[1] - neck[1], L = Math.hypot(ax, ay) || 1;
      const a = [ax / L, ay / L], n = [-a[1], a[0]];
      const P = (t, side, w) => [neck[0] + a[0] * t * L + n[0] * side * w, neck[1] + a[1] * t * L + n[1] * side * w];
      const sw = Math.hypot(lS[0] - rS[0], lS[1] - rS[1]) / 2;
      const chest = prof ? U(0.056) : sw * (er ? 1.02 : 0.96);
      const waist = prof ? U(0.046) : chest * (sie ? 0.7 : er ? 0.84 : 0.77);
      const hipW = prof ? U(0.056) : Math.hypot(lH[0] - rH[0], lH[1] - rH[1]) / 2 + U(sie ? 0.024 : 0.016);
      const sideOf = (p, side, w, t) => [p[0] + n[0] * side * w + a[0] * t, p[1] + n[1] * side * w + a[1] * t];
      const contour = (S0, Hh, side) => {
        const hd = Math.hypot(Hh[0] - mh[0], Hh[1] - mh[1]);
        return [P(0.0, side, U(0.026)), prof ? P(0.08, side, U(0.05)) : sideOf(S0, side, 0, -U(0.02)), prof ? P(0.2, side, U(0.056)) : sideOf(S0, side, U(0.026), U(0.03)),
          P(0.4, side, chest), P(0.7, side, waist), sideOf(Hh, side, Math.max(0, hipW - hd), 0), sideOf(Hh, side, prof ? 0 : U(0.006), U(0.07))];
      };
      const left = contour(lS, lH, 1), right = contour(rS, rH, -1);
      const crotch = [mh[0] + a[0] * U(0.06), mh[1] + a[1] * U(0.06)];
      // Rumpf: Schattierung quer zur Körperachse
      if (live) g.fillStyle = '#fff';
      else {
        const lit = n[0] + n[1] * 0.6 < 0 ? 1 : -1, w = Math.max(chest, hipW) * 1.15, m = P(0.5, 0, 0);
        const gr = g.createLinearGradient(m[0] + n[0] * lit * w, m[1] + n[1] * lit * w, m[0] - n[0] * lit * w, m[1] - n[1] * lit * w);
        gr.addColorStop(0, TONE[0]); gr.addColorStop(0.32, TONE[1]); gr.addColorStop(0.75, TONE[2]); gr.addColorStop(1, TONE[3]);
        g.fillStyle = gr;
      }
      smoothClosed(g, [...left, crotch, ...right.reverse()]);
      // runde Schultern
      if (!prof) { capsule(g, lS, lS, U(0.034), U(0.034), f); capsule(g, rS, rS, U(0.034), U(0.034), f); }
      // Hals
      const hx = head[0] - neck[0], hy = head[1] - neck[1], HL = Math.hypot(hx, hy) || 1;
      const chin = [neck[0] + hx / HL * U(0.055), neck[1] + hy / HL * U(0.055)];
      capsule(g, [neck[0] + a[0] * U(0.012), neck[1] + a[1] * U(0.012)], chin, U(0.025), U(0.02), f);
      // Kopf (Ei-Form, zum Hals gedreht), Licht oben links
      const ang = Math.atan2(hx, -hy);
      if (live) g.fillStyle = '#fff';
      else {
        const hr = g.createRadialGradient(head[0] - U(0.018), head[1] - U(0.024), U(0.005), head[0], head[1], U(0.07));
        hr.addColorStop(0, TONE[0]); hr.addColorStop(0.5, TONE[1]); hr.addColorStop(0.85, TONE[2]); hr.addColorStop(1, TONE[3]);
        g.fillStyle = hr;
      }
      g.beginPath(); g.ellipse(head[0], head[1], U(0.046), U(0.06), ang, 0, Math.PI * 2); g.fill();
    });
    // Arme mit Hand
    const arm = (S0, E, W) => (g, f) => {
      capsule(g, S0, E, U(0.03 * thick), U(0.022 * thick), f);
      capsule(g, E, W, U(0.022 * thick), U(0.016 * thick), f);
      const dx = W[0] - E[0], dy = W[1] - E[1], L = Math.hypot(dx, dy) || 1;
      capsule(g, W, [W[0] + dx / L * U(0.045), W[1] + dy / L * U(0.045)], U(0.017), U(0.011), f);
    };
    paint(arm(lS, lE, lW));
    paint(arm(rS, rE, rW));
  }
}

// Vergleich: Glieder als Vektoren (Indexpaare). 'mh' = Hüftmitte
export const LIMBS = [[2, 4, 'Arm links oben'], [4, 6, 'Arm links'], [3, 5, 'Arm rechts oben'], [5, 7, 'Arm rechts'], [8, 10, 'Bein links oben'], [10, 12, 'Bein links'], [9, 11, 'Bein rechts oben'], [11, 13, 'Bein rechts'], [1, 'mh', 'Oberkörper']];
const pt = (b, i) => i === 'mh' ? [(b[8][0] + b[9][0]) / 2, (b[8][1] + b[9][1]) / 2] : b[i];

// live: Skelett mit null für unsichtbare Punkte. Ergebnis: {score 0..100, worst}
// Links/rechts wird in beiden Zuordnungen geprüft: Puppen ohne Gesicht und Personen von hinten sind da nicht eindeutig.
export function compareBody(target, live) {
  const a = compareOne(target, live), b = compareOne(target, SWAP.map(i => live[i]));
  const r = b.score > a.score ? b : a;
  // „links/rechts“ im Hinweis meint die Bildseite
  if (r.worst && target[2][0] > target[3][0]) r.worst = r.worst.replace(/links|rechts/, m => m === 'links' ? 'rechts' : 'links');
  return r;
}
function compareOne(target, live) {
  let sum = 0, n = 0, worst = null, wd = 0;
  for (const [a, c, name] of LIMBS) {
    const la = pt(live, a), lc = pt(live, c);
    if (!la || !lc || (a === 1 && c === 'mh' && (!live[8] || !live[9]))) continue;
    const ta = pt(target, a), tc = pt(target, c);
    const t1 = Math.atan2(tc[1] - ta[1], tc[0] - ta[0]), l1 = Math.atan2(lc[1] - la[1], lc[0] - la[0]);
    let d = Math.abs(t1 - l1) * 180 / Math.PI; if (d > 180) d = 360 - d;
    sum += Math.max(0, 1 - d / 60); n++;
    if (d > wd) { wd = d; worst = name; }
  }
  if (n < 3) return { score: 0, worst: null, few: true };
  return { score: Math.round(sum / n * 100), worst: wd > 30 ? worst : null };
}
