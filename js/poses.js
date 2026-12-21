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

// Mannequin zeichnen
export function drawFigure(ctx, bodies, sc, style) {
  const st = style === 'live'
    ? { fill: '#ffffff', edge: 'rgba(0,0,0,.25)' }
    : { fill: '#ecdcc2', edge: '#cdb38b', shade: '#dcc6a3' };
  const W = u => u * sc;
  for (const b of bodies) {
    const seg = (a, c, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = W(w); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...b[a]); ctx.lineTo(...b[c]); ctx.stroke(); };
    const torso = (grow, col) => {
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineWidth = W(0.07 + grow);
      ctx.beginPath(); ctx.moveTo(...b[2]); ctx.lineTo(...b[3]); ctx.lineTo(...b[9]); ctx.lineTo(...b[8]); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    const head = (grow, col) => {
      const [hx, hy] = b[0], [nx, ny] = b[1];
      const ang = Math.atan2(hx - nx, ny - hy);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang); ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, W(0.052 + grow / 2), W(0.066 + grow / 2), 0, 0, 7); ctx.fill(); ctx.restore();
    };
    const limbs = (grow, col) => {
      seg(1, 0, 0.045 + grow, col);
      seg(8, 10, 0.075 + grow, col); seg(10, 12, 0.055 + grow, col);
      seg(9, 11, 0.075 + grow, col); seg(11, 13, 0.055 + grow, col);
      seg(2, 4, 0.05 + grow, col); seg(4, 6, 0.04 + grow, col);
      seg(3, 5, 0.05 + grow, col); seg(5, 7, 0.04 + grow, col);
    };
    // Umriss, dann Füllung
    limbs(0.014, st.edge); torso(0.014, st.edge); head(0.014, st.edge);
    limbs(0, st.fill); torso(0, st.fill); head(0, st.fill);
    if (st.shade) { ctx.globalAlpha = 0.5; seg(4, 6, 0.012, st.shade); seg(5, 7, 0.012, st.shade); ctx.globalAlpha = 1; }
  }
}

// Vergleich: Glieder als Vektoren (Indexpaare). 'mh' = Hüftmitte
export const LIMBS = [[2, 4, 'Arm links oben'], [4, 6, 'Arm links'], [3, 5, 'Arm rechts oben'], [5, 7, 'Arm rechts'], [8, 10, 'Bein links oben'], [10, 12, 'Bein links'], [9, 11, 'Bein rechts oben'], [11, 13, 'Bein rechts'], [1, 'mh', 'Oberkörper']];
const pt = (b, i) => i === 'mh' ? [(b[8][0] + b[9][0]) / 2, (b[8][1] + b[9][1]) / 2] : b[i];

// live: Skelett mit null für unsichtbare Punkte. Ergebnis: {score 0..100, worst}
export function compareBody(target, live) {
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
