// Silhouettes animées de LUMIRA : dessinées à partir d'angles, sans vidéo ni droit d'image.
// Angles en degrés : 0 = vers le bas, 90 = vers la droite, 180 = vers le haut.
const L = { torse: 60, tete: 25, bras: 30, avant: 31, cuisse: 46, tibia: 48 };
const SOL = 214;

export const FIGURES = {
  plie: { nom: 'Plié (danse classique)', poses: [
    { torse: 180, bg: [-22, 14], bd: [22, -14], jg: [-7, -3], jd: [7, 3] },
    { torse: 180, bg: [-62, -78], bd: [62, 78], jg: [-34, 28], jd: [34, -28] },
    { torse: 180, bg: [-74, -88], bd: [74, 88], jg: [-50, 43], jd: [50, -43] },
    { torse: 180, bg: [-40, -30], bd: [40, 30], jg: [-7, -3], jd: [7, 3] },
  ] },
  toprock: { nom: 'Pas indien (breaking)', poses: [
    { torse: 180, bg: [-32, 118], bd: [32, -118], jg: [-16, -6], jd: [16, 6] },
    { x: 108, torse: 174, bg: [-84, -112], bd: [84, 112], jg: [38, 14], jd: [4, -26] },
    { torse: 180, bg: [-32, 118], bd: [32, -118], jg: [-16, -6], jd: [16, 6] },
    { x: 92, torse: 186, bg: [-84, -112], bd: [84, 112], jg: [-4, 26], jd: [-38, -14] },
  ] },
  souffle: { nom: 'Souffle (chant)', poses: [
    { torse: 180, bg: [-42, 62], bd: [42, -62], jg: [-13, -5], jd: [13, 5] },
    { torse: 180, bg: [-62, 44], bd: [62, -44], jg: [-13, -5], jd: [13, 5] },
    { torse: 178, bg: [-42, 62], bd: [66, 104], jg: [-13, -5], jd: [13, 5] },
    { torse: 180, bg: [-24, -8], bd: [24, 8], jg: [-13, -5], jd: [13, 5] },
  ] },
  rythme: { nom: 'Rythme (frapper, marcher)', poses: [
    { torse: 180, bg: [-22, -60], bd: [22, 60], jg: [-8, -4], jd: [48, -14] },
    { torse: 180, bg: [-38, 128], bd: [38, -128], jg: [-48, 14], jd: [8, 4] },
    { torse: 180, bg: [-70, -128], bd: [70, 128], jg: [-14, -5], jd: [14, 5] },
    { torse: 180, bg: [-38, 128], bd: [38, -128], jg: [-8, -4], jd: [48, -14] },
  ] },
  hollow: { nom: 'Gainage creux (calisthénie)', poses: [
    { x: 112, torse: 269, bg: [84, 88], bd: [80, 86], jg: [142, 32], jd: [136, 26] },
    { x: 112, torse: 253, bg: [84, 94], bd: [78, 88], jg: [158, 92], jd: [152, 86] },
    { x: 112, torse: 253, bg: [84, 94], bd: [78, 88], jg: [108, 106], jd: [152, 86] },
    { x: 112, torse: 254, bg: [246, 246], bd: [240, 240], jg: [106, 104], jd: [102, 100] },
  ] },
  atr: { nom: 'Équilibre face au mur', mur: 206, poses: [
    { ancre: 58, torse: 247, bg: [0, 0], bd: [5, 5], jg: [67, 67], jd: [63, 63] },
    { ancre: 78, torse: 330, bg: [-4, -4], bd: [2, 2], jg: [122, 122], jd: [112, 128] },
    { ancre: 120, torse: 340, bg: [-2, -2], bd: [3, 3], jg: [150, 150], jd: [146, 146] },
    { ancre: 170, torse: 353, bg: [0, 0], bd: [3, 3], jg: [172, 172], jd: [169, 169] },
  ] },
};

const va = ([x, y], a, l) => [x + Math.sin(a * Math.PI / 180) * l, y + Math.cos(a * Math.PI / 180) * l];
function squelette(p) {
  const h = [0, 0], cou = va(h, p.torse, L.torse), tete = va(cou, p.torse, L.tete);
  const membre = (o, [a, b], l1, l2) => { const m = va(o, a, l1); return [o, m, va(m, b, l2)]; };
  const s = { torse: [h, cou], tete: [tete], bg: membre(cou, p.bg, L.bras, L.avant), bd: membre(cou, p.bd, L.bras, L.avant), jg: membre(h, p.jg, L.cuisse, L.tibia), jd: membre(h, p.jd, L.cuisse, L.tibia) };
  const bas = Math.max(...Object.values(s).flat().map((q) => q[1]));
  const dx = p.ancre != null ? p.ancre - s.bg[2][0] : (p.x ?? 100), dy = SOL - bas;
  for (const k in s) s[k] = s[k].map(([x, y]) => [+(x + dx).toFixed(1), +(y + dy).toFixed(1)]);
  return s;
}
// Plus court chemin entre deux angles, sauf si les poses sont déjà proches.
const mel = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => mel(v, b[i], k)) : a + (((b - a + 540) % 360) - 180) * k);
const entre = (p, q, k) => {
  const r = { torse: mel(p.torse, q.torse, k) };
  for (const m of ['bg', 'bd', 'jg', 'jd']) r[m] = mel(p[m], q[m], k);
  if (p.ancre != null) r.ancre = p.ancre + (q.ancre - p.ancre) * k; else r.x = (p.x ?? 100) + ((q.x ?? 100) - (p.x ?? 100)) * k;
  return r;
};
const pts = (l) => l.map((q) => q.join(',')).join(' ');
const ORDRE = ['bg', 'jg', 'torse', 'jd', 'bd'];
const corps = (s, cls) => `<g class="${cls}">${ORDRE.map((m) => `<polyline class="m-${m}" points="${pts(s[m])}"/>`).join('')}<circle cx="${s.tete[0][0]}" cy="${s.tete[0][1]}" r="13"/></g>`;
const decor = (f) => `<path class="plancher" d="M-34 ${SOL + 8}H234"/>${f.mur ? `<path class="plancher" d="M${f.mur} -22V${SOL + 8}"/>` : ''}`;
const VUE = '-34 -24 268 252';
const DUREE = 1.3, PAS = 8, PART = 0.42; // secondes par pose, images intermédiaires, part du temps en mouvement

export const poses = (cle) => FIGURES[cle]?.poses.map(squelette) || [];

export function figureFixe(cle, i) {
  const f = FIGURES[cle];
  return f?.poses[i] ? `<svg class="fig" viewBox="${VUE}" aria-hidden="true">${decor(f)}${corps(squelette(f.poses[i]), 'corps')}</svg>` : '';
}

export function figureAnimee(cle, titre) {
  const f = FIGURES[cle];
  if (!f) return '';
  const n = f.poses.length, images = [], temps = [];
  for (let i = 0; i <= n; i++) {
    const p = f.poses[i % n];
    images.push(squelette(p)); temps.push(i / n);
    if (i === n) break;
    images.push(squelette(p)); temps.push((i + 1 - PART) / n);
    for (let k = 1; k < PAS; k++) {
      const u = k / PAS;
      images.push(squelette(entre(p, f.poses[(i + 1) % n], u * u * (3 - 2 * u))));
      temps.push((i + 1 - PART + PART * u) / n);
    }
  }
  const kt = temps.map((x) => +x.toFixed(4)).join(';');
  const anim = (attr, v) => `<animate attributeName="${attr}" dur="${(n * DUREE).toFixed(2)}s" repeatCount="indefinite" calcMode="linear" keyTimes="${kt}" values="${v.join(';')}"/>`;
  const s0 = images[0];
  return `<svg class="fig animee" viewBox="${VUE}" role="img" aria-label="Animation : ${titre}" data-pose="${DUREE}">${decor(f)}<g class="traces">${f.poses.map((p) => corps(squelette(p), 'trace')).join('')}</g><g class="corps">${ORDRE.map((m) => `<polyline class="m-${m}" points="${pts(s0[m])}">${anim('points', images.map((s) => pts(s[m])))}</polyline>`).join('')}<circle cx="${s0.tete[0][0]}" cy="${s0.tete[0][1]}" r="13">${anim('cx', images.map((s) => s.tete[0][0]))}${anim('cy', images.map((s) => s.tete[0][1]))}</circle></g></svg>`;
}
