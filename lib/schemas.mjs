// Schémas animés (SVG + CSS, sans script : compatibles avec la politique de sécurité du site).
// « vitesse » : quelle distance parcourt-on en un temps donné, à une vitesse donnée ?
const nombre = (x) => String(Math.round(x * 10) / 10).replace('.', ',');

export function distanceTexte(kmh, s) {
  const m = (kmh / 3.6) * s;
  if (m < 1) return `${Math.round(m * 100)} cm`;
  if (m < 1000) return `${nombre(m < 10 ? m : Math.round(m))} m`;
  return `${nombre(m / 1000)} km`;
}

export function dureeTexte(s) {
  for (const d of [10, 100, 1000]) if (Math.abs(s * d - 1) < 1e-9) return `1/${d} s`;
  return `${nombre(s)} s`;
}

export function creerSchemas({ t }) {
  function vitesse(sc) {
    const kmh = Number(sc.vitesse);
    const s = Number(sc.temps);
    if (!(kmh > 0) || !(s > 0)) return '';
    const dist = distanceTexte(kmh, s);
    const duree = dureeTexte(s);
    return `<figure class="schema reveal">
<p class="schema-k">Schéma animé</p>
<h4>${t(sc.titre || `${duree}, c’est combien ?`)}</h4>
<svg viewBox="0 0 640 240" role="img" aria-label="${t(`À ${kmh} km/h, en ${duree}, on parcourt ${dist}.`)}">
<defs><pattern id="damier" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#17130F"/><rect x="4" y="4" width="4" height="4" fill="#17130F"/></pattern></defs>
<rect x="20" y="40" width="600" height="110" rx="18" class="piste"/>
<line x1="30" y1="95" x2="610" y2="95" class="couloir"/>
<line x1="50" y1="46" x2="50" y2="144" class="depart"/>
<rect x="566" y="46" width="8" height="98" fill="url(#damier)"/>
<text x="50" y="30" class="lbl" text-anchor="middle">Départ</text>
<text x="570" y="30" class="lbl" text-anchor="middle">Arrivée</text>
<g class="coureur a"><circle cx="50" cy="68" r="19"/><text x="50" y="74" text-anchor="middle">A</text></g>
<g class="coureur b"><circle cx="50" cy="122" r="19"/><text x="50" y="128" text-anchor="middle">B</text></g>
<g class="ecart"><path d="M518 160v10h52v-10" class="accolade"/><text x="544" y="208" text-anchor="middle" class="val">${t(dist)}</text></g>
</svg>
<figcaption><b>${t(duree)} à ${t(nombre(kmh))} km/h = ${t(dist)}</b>${sc.legende ? `<span>${t(sc.legende)}</span>` : ''}<small>B franchit la ligne ${t(duree)} après A. L’écart est agrandi pour être visible.</small></figcaption>
</figure>`;
  }
  const types = { vitesse };
  return (sc) => (sc && Object.hasOwn(types, sc.type || 'vitesse') ? types[sc.type || 'vitesse'](sc) : '');
}
