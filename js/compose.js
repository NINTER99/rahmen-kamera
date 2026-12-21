// Bildaufbau: Hauptmotiv wählen, idealen Rahmen berechnen, Hinweise geben.

const DE = {
  person: 'Person', bicycle: 'Fahrrad', car: 'Auto', motorcycle: 'Motorrad', bus: 'Bus', train: 'Zug', truck: 'LKW', boat: 'Boot',
  'traffic light': 'Ampel', bench: 'Bank', bird: 'Vogel', cat: 'Katze', dog: 'Hund', horse: 'Pferd', backpack: 'Rucksack', umbrella: 'Schirm',
  handbag: 'Tasche', tie: 'Krawatte', suitcase: 'Koffer', frisbee: 'Frisbee', skis: 'Ski', snowboard: 'Snowboard', 'sports ball': 'Ball',
  skateboard: 'Skateboard', surfboard: 'Surfbrett', 'tennis racket': 'Schläger', bottle: 'Flasche', 'wine glass': 'Glas', cup: 'Tasse',
  fork: 'Gabel', knife: 'Messer', spoon: 'Löffel', bowl: 'Schüssel', banana: 'Banane', apple: 'Apfel', sandwich: 'Sandwich', orange: 'Orange',
  broccoli: 'Brokkoli', carrot: 'Karotte', pizza: 'Pizza', donut: 'Donut', cake: 'Kuchen', chair: 'Stuhl', couch: 'Sofa',
  'potted plant': 'Pflanze', bed: 'Bett', 'dining table': 'Tisch', toilet: 'Toilette', tv: 'Bildschirm', laptop: 'Laptop', mouse: 'Maus',
  remote: 'Fernbedienung', keyboard: 'Tastatur', 'cell phone': 'Handy', microwave: 'Mikrowelle', oven: 'Ofen', sink: 'Waschbecken',
  refrigerator: 'Kühlschrank', book: 'Buch', clock: 'Uhr', vase: 'Vase', scissors: 'Schere', 'teddy bear': 'Teddy', 'hair drier': 'Föhn',
  toothbrush: 'Zahnbürste',
};
// Zusatz-Tipps pro Motiv (nur wenn der Rahmen schon passt)
const TIPS = {
  laptop: 'Tipp: Halte das Handy leicht schräg zum Bildschirm, dann spiegelt er weniger.',
  tv: 'Tipp: Leicht schräg statt frontal fotografieren, dann gibt es keine Spiegelung von dir.',
  keyboard: 'Tipp: Von schräg oben mit Licht von der Seite sehen die Tasten plastischer aus.',
  book: 'Tipp: Für Seiten von oben fotografieren – die Wasserwaage zeigt dann einen Kreis zum Ausrichten.',
  'dining table': 'Tipp: Tische wirken von oben am aufgeräumtesten – Wasserwaage flach halten.',
  cup: 'Tipp: Nah ran und den Hintergrund ruhig halten, dann wirkt die Tasse edel.',
  bottle: 'Tipp: Licht von der Seite lässt Glas und Etikett besser leuchten.',
  'cell phone': 'Tipp: Bildschirm hell, Raum eher dunkel – dann ist das Display gut lesbar.',
  'potted plant': 'Tipp: Mit Gegenlicht leuchten die Blätter.',
  dog: 'Tipp: Geh auf die Augenhöhe des Tieres.', cat: 'Tipp: Geh auf die Augenhöhe des Tieres.',
  car: 'Tipp: Tief runter gehen und das Auto leicht schräg fotografieren.',
};

// Erklärung zum aktuellen Schritt: was tun + warum
export function explain(g, sub, f, W) {
  const who = !sub ? 'dein Motiv' : sub.kind === 'person' ? 'die Person' : sub.kind === 'group' ? 'die Gruppe' : (sub.label || 'das Motiv');
  switch (g.step) {
    case 'wide': return `${cap(who)} passt nicht ganz ins Bild und würde angeschnitten. Tippe unten auf .5 für mehr Weitwinkel.`;
    case 'back': return `${cap(who)} passt nicht ganz ins Bild und würde angeschnitten. Geh ein, zwei Schritte zurück.`;
    case 'right': case 'left': return `Dreh das Handy langsam nach ${g.step === 'right' ? 'rechts' : 'links'}, bis der gelbe Rahmen mittig im Sucher sitzt.`;
    case 'down': return 'Ziel mit dem Handy etwas tiefer, bis der gelbe Rahmen mittig im Sucher sitzt.';
    case 'up': return 'Ziel mit dem Handy etwas höher, bis der gelbe Rahmen mittig im Sucher sitzt.';
    case 'zoom2': return `${cap(who)} ist noch klein im Bild. Tippe unten auf 2x – dann passt der Ausschnitt fast von allein.`;
    case 'closer': return `${cap(who)} ist noch zu klein im Bild. Geh näher ran, bis der gelbe Rahmen den ganzen Sucher ausfüllt.`;
    case 'eye': return `Du fotografierst von oben herab (ca. ${Math.round(g.pitch)}°). Geh in die Knie bis auf Augenhöhe – sonst wirkt ${who} klein und gedrückt.`;
    case 'level': return 'Das Bild ist schief. Dreh das Handy, bis die Linie in der Mitte gelb wird.';
    case 'ok': {
      const why = !sub ? 'Dein Rahmen sitzt.'
        : sub.kind === 'person' || sub.kind === 'group'
          ? `Die Augen liegen auf der oberen Drittel-Linie${f?.side ? ' und ' + who + ' ist auf eine seitliche Drittel-Linie gerückt' : ''} – das wirkt natürlicher als alles mittig.`
          : `${cap(who)} liegt ${f?.side ? 'auf einer Drittel-Linie' : 'mittig'} und hat Luft drumherum.`;
      const tip = sub?.key && TIPS[sub.key] ? ' ' + TIPS[sub.key] : '';
      return `Passt! ${why} Jetzt auslösen.${tip}`;
    }
  }
  return '';
}
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);


const BACK = new Set(['bed', 'couch', 'dining table', 'chair', 'bench', 'toilet', 'refrigerator', 'oven', 'sink']);
// Hauptmotiv aus Erkennungen (alles in Pixeln des Suchers W×H)
export function pickSubject(objs, poses, W, H) {
  const persons = objs.filter(o => o.label === 'person' && o.score > 0.45);
  if (persons.length >= 2) {
    const big = persons.filter(p => p.w * p.h > W * H * 0.015);
    if (big.length >= 2) {
      const u = union(big);
      return { kind: 'group', label: big.length === 2 ? 'Zwei Personen' : big.length + ' Personen', box: u, head: Math.min(...big.map(b => b.y)) + u.h * 0.08 };
    }
  }
  let best = null, bs = 0;
  for (const o of objs) {
    const area = (o.w * o.h) / (W * H);
    if (area > 0.85 || area < 0.004) continue;
    const cx = (o.x + o.w / 2) / W - 0.5, cy = (o.y + o.h / 2) / H - 0.5;
    const w = o.label === 'person' ? (o.score > 0.4 && area > 0.012 ? 6 : 1.8) : BACK.has(o.label) ? 0.35 : 1;
    const s = o.score * Math.sqrt(area) * w * (1 - Math.min(0.6, Math.hypot(cx, cy)));
    if (s > bs) { bs = s; best = o; }
  }
  if (!best) return null;
  return describe(best, poses, W, H);
}

// Ein bestimmtes Objekt beschreiben (Person: Haltung aus Pose)
export function describe(best, poses, W, H) {
  const box = { x: best.x, y: best.y, w: best.w, h: best.h };
  if (best.label !== 'person') return { kind: 'obj', key: best.label, label: DE[best.label] || best.label, box };
  // Person: Haltung aus Pose
  const p = poses.find(q => q.pts[1] && inside(q.pts[1], box)) || poses[0];
  let state = 'standing', head = box.y + box.h * 0.09, eyes = null;
  if (p) {
    if (p.eyes) { eyes = p.eyes; head = p.eyes[1]; }
    const thighs = [[8, 10], [9, 11]].map(([a, b]) => p.pts[a] && p.pts[b] ? Math.abs(Math.atan2(p.pts[b][0] - p.pts[a][0], p.pts[b][1] - p.pts[a][1])) * 180 / Math.PI : null).filter(x => x != null);
    const ankles = p.pts[12] || p.pts[13];
    if (!p.pts[8] && !p.pts[9]) state = 'close';
    else if (thighs.length && Math.max(...thighs) > 50) state = 'sitting';
    else if (!ankles && box.y + box.h > H * 0.97) state = 'close';
  } else if (box.y + box.h > H * 0.97 && box.h > H * 0.6) state = 'close';
  const label = { sitting: 'Sitzende Person', standing: 'Stehende Person', close: 'Person · Nahaufnahme' }[state];
  return { kind: 'person', state, label, box, head, eyes };
}

// Objekt unter dem Finger: kleinstes Objekt, das den Punkt enthält (etwas Toleranz)
export function objectAt(objs, x, y, W, H) {
  let best = null, bs = -1;
  for (const o of objs) {
    const m = Math.max(10, Math.min(o.w, o.h) * 0.08);
    if (x < o.x - m || x > o.x + o.w + m || y < o.y - m || y > o.y + o.h + m) continue;
    const area = (o.w * o.h) / (W * H);
    const s = o.score / Math.sqrt(area + 0.01) * (o.label === 'person' ? 1.5 : 1);
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}

const inside = ([x, y], b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function union(list) {
  const x = Math.min(...list.map(b => b.x)), y = Math.min(...list.map(b => b.y));
  return { x, y, w: Math.max(...list.map(b => b.x + b.w)) - x, h: Math.max(...list.map(b => b.y + b.h)) - y };
}

// Idealer Rahmen (Seitenverhältnis ar = Breite/Höhe) im Bild W×H. Gibt Pixel-Rechteck + Flags.
export function idealFrame(sub, W, H, ar) {
  const b = sub.box;
  const cut = b.y + b.h > H * 0.97; // unten abgeschnitten
  let fill;
  if (sub.kind === 'person') fill = sub.state === 'close' || cut ? 0.78 : sub.state === 'sitting' ? 0.6 : 0.68;
  else if (sub.kind === 'group') fill = cut ? 0.8 : 0.66;
  else fill = 0.55;
  let fh = b.h / fill, fw = fh * ar;
  const needW = b.w / (sub.kind === 'obj' ? 0.62 : 0.86);
  if (fw < needW) { fw = needW; fh = fw / ar; }
  let tooBig = false;
  const maxW = Math.min(W, H * ar);
  if (fw > maxW * 1.02) tooBig = true;
  if (fw > maxW) { fw = maxW; fh = fw / ar; }

  // horizontal: auf Drittel-Linie oder Mitte
  const cx = b.x + b.w / 2;
  const rel = (cx - W / 2) / W;
  let px = 0.5;
  if (sub.kind !== 'group' && Math.abs(rel) > 0.09 && fw < maxW * 0.98) px = rel < 0 ? 1 / 3 : 2 / 3;
  let fx = cx - px * fw;

  // vertikal
  let fy;
  if (sub.kind === 'person' || sub.kind === 'group') {
    const eyeY = sub.eyes ? sub.eyes[1] : sub.head;
    fy = eyeY - fh / 3;
    if (!cut) { // Füße drin lassen
      const bottom = b.y + b.h + fh * 0.03;
      if (fy + fh < bottom) fy = bottom - fh;
      if (fy > b.y - fh * 0.04) fy = b.y - fh * 0.04;
    }
  } else {
    const cy = b.y + b.h / 2;
    fy = cy - fh * (fh < H * 0.9 ? 0.55 : 0.5);
  }
  fx = Math.max(0, Math.min(W - fw, fx));
  fy = Math.max(0, Math.min(H - fh, fy));
  return { x: fx, y: fy, w: fw, h: fh, tooBig, side: px !== 0.5 };
}

// Hinweis, wie man von der Ansicht zum Rahmen kommt
export function guidance(f, W, H, ctx, sub) {
  const scale = f.w / W;
  const dx = (f.x + f.w / 2 - W / 2) / W, dy = (f.y + f.h / 2 - H / 2) / H;
  const tol = 0.055;
  if (f.tooBig) return ctx.canWide ? { ok: false, step: 'wide', text: 'Wechsel auf .5x', act: 'wide' } : { ok: false, step: 'back', text: 'Geh einen Schritt zurück' };
  if (Math.abs(dx) > tol && Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? { ok: false, step: 'right', text: 'Schwenk nach rechts' } : { ok: false, step: 'left', text: 'Schwenk nach links' };
  if (Math.abs(dy) > tol) return dy > 0 ? { ok: false, step: 'down', text: 'Etwas tiefer zielen' } : { ok: false, step: 'up', text: 'Etwas höher zielen' };
  if (scale < 0.86) {
    if (scale < 0.62 && ctx.canZoom2) return { ok: false, step: 'zoom2', text: 'Zoom auf 2x', act: 'zoom2' };
    return { ok: false, step: 'closer', text: 'Geh näher ran' };
  }
  // von oben herab auf eine Person? (nur wenn die Neigung messbar ist)
  if (sub && (sub.kind === 'person' || sub.kind === 'group') && ctx.pitch != null && ctx.pitch > 20) return { ok: false, step: 'eye', text: 'Auf Augenhöhe gehen', pitch: ctx.pitch };
  if (ctx.tilt != null && Math.abs(ctx.tilt) > 2.5) return { ok: false, step: 'level', text: 'Handy gerade halten' };
  return { ok: true, step: 'ok', text: 'Bereit' };
}

// Eigener Rahmen: Bezug zum Motiv merken, damit er mitwandert
export function relate(frame, box) {
  return { ox: (frame.x - box.x) / box.w, oy: (frame.y - box.y) / box.h, sw: frame.w / box.w, sh: frame.h / box.h };
}
export function applyRel(rel, box, W, H) {
  const w = rel.sw * box.w, h = rel.sh * box.h;
  return { x: Math.max(-w * 0.2, Math.min(W - w * 0.8, box.x + rel.ox * box.w)), y: Math.max(-h * 0.2, Math.min(H - h * 0.8, box.y + rel.oy * box.h)), w, h };
}
export function overlap(a, b) {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return (x * y) / (b.w * b.h || 1);
}
