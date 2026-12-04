// Fond « cerveau » : un réseau de neurones dessiné dans une silhouette de cerveau (vue de profil),
// avec quelques signaux qui circulent lentement. Généré à chaque construction, toujours identique.
function hasard(graine) {
  let s = graine >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

// Silhouette : grand cerveau, cervelet et tronc cérébral (repère 1000 × 800)
function dedans(x, y) {
  const ell = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const cerveau = ell(500, 360, 400, 280) && y < 560 - 0.25 * Math.max(0, x - 560);
  const cervelet = ell(700, 560, 150, 92);
  const tronc = x > 590 && x < 660 && y > 540 && y < 740;
  return cerveau || cervelet || tronc;
}

export function svgNeurones() {
  const r = hasard(2026);
  const pts = [];
  for (let i = 0; i < 6000 && pts.length < 120; i++) {
    const x = 90 + r() * 820, y = 70 + r() * 680;
    if (dedans(x, y) && pts.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > 52 ** 2)) pts.push([x, y]);
  }
  const liens = new Set();
  pts.forEach(([x, y], i) => {
    pts.map(([a, b], j) => [j, (a - x) ** 2 + (b - y) ** 2]).filter(([j, d]) => j !== i && d < 125 ** 2)
      .sort((a, b) => a[1] - b[1]).slice(0, 3).forEach(([j]) => liens.add(i < j ? `${i}-${j}` : `${j}-${i}`));
  });
  const L = [...liens].map((k) => k.split('-').map(Number));
  const f = (n) => Math.round(n);
  const ligne = ([i, j], c, extra = '') => `<line x1="${f(pts[i][0])}" y1="${f(pts[i][1])}" x2="${f(pts[j][0])}" y2="${f(pts[j][1])}" class="${c}"${extra}/>`;
  const signaux = L.filter((_, k) => k % 7 === 0).map((l, k) => ligne(l, `s d${k % 8}`, ' pathLength="100"'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800">
<style>
.e{stroke:#B98CFF;stroke-opacity:.24;stroke-width:1.3}
.n{fill:#FF5C8F;opacity:.5;animation:p 7s ease-in-out infinite}
.n.v{fill:#9D7BFF}
.s{stroke:#FFC2D6;stroke-width:2.6;stroke-linecap:round;stroke-dasharray:7 100;stroke-dashoffset:107;opacity:.75;animation:sig 6s linear infinite}
.d1{animation-delay:-.8s}.d2{animation-delay:-1.6s}.d3{animation-delay:-2.4s}.d4{animation-delay:-3.2s}.d5{animation-delay:-4s}.d6{animation-delay:-4.8s}.d7{animation-delay:-5.6s}
.c{fill:none;stroke:#C9A6FF;stroke-opacity:.16;stroke-width:2;stroke-dasharray:3 9}
@keyframes p{50%{opacity:1}}
@keyframes sig{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.n,.s{animation:none}.s{opacity:0}}
</style>
<ellipse cx="500" cy="360" rx="410" ry="290" class="c"/><ellipse cx="700" cy="565" rx="160" ry="100" class="c"/>
${L.map((l) => ligne(l, 'e')).join('')}
${signaux.join('')}
${pts.map(([x, y], i) => `<circle cx="${f(x)}" cy="${f(y)}" r="${i % 5 ? 3.2 : 5}" class="n${i % 3 ? '' : ' v'} d${i % 8}"/>`).join('')}
</svg>`;
}
