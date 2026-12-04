// Trois schémas animés qui montrent ce qui se passe dans le cerveau quand on apprend.
// Schémas explicatifs : formes qualitatives, sans pourcentage inventé.
const oubli = `<svg viewBox="0 0 360 230" role="img" aria-label="Courbe de l’oubli : sans révision la mémoire chute vite ; avec un quiz puis un rappel la semaine suivante, elle baisse beaucoup plus lentement.">
<line x1="40" y1="20" x2="40" y2="190" class="ax"/><line x1="40" y1="190" x2="345" y2="190" class="ax"/>
<text x="14" y="30" class="tx" transform="rotate(-90 14 30)" text-anchor="end">Souvenir</text>
<text x="345" y="212" class="tx" text-anchor="end">Temps</text>
<path d="M40 30 C70 120 110 160 340 176" class="c-sans" pathLength="100"/>
<path d="M40 30 C55 70 70 88 90 96 L90 34 C115 70 140 86 180 92 L180 34 C220 56 270 66 340 72" class="c-avec" pathLength="100"/>
<g class="rep"><circle cx="90" cy="34" r="7"/><text x="90" y="16" class="tx" text-anchor="middle">Quiz</text></g>
<g class="rep r2"><circle cx="180" cy="34" r="7"/><text x="180" y="16" class="tx" text-anchor="middle">Rappel S+1</text></g>
<text x="236" y="152" class="tx gris" text-anchor="middle">sans révision</text>
<text x="300" y="52" class="tx rose" text-anchor="middle">avec rappels</text>
</svg>`;

const codage = `<svg viewBox="0 0 360 230" role="img" aria-label="Double codage : un mot et une image empruntent deux chemins différents et se rejoignent dans le même souvenir, plus solide.">
<g class="src"><rect x="16" y="40" width="96" height="44" rx="14"/><text x="64" y="68" text-anchor="middle" class="tx b">Mot</text></g>
<g class="src"><rect x="16" y="146" width="96" height="44" rx="14"/><text x="64" y="174" text-anchor="middle" class="tx b">Image</text></g>
<path d="M112 62 C180 62 190 115 252 115" class="voie" id="v1"/>
<path d="M112 168 C180 168 190 115 252 115" class="voie v2"/>
<path d="M112 62 C180 62 190 115 252 115" class="flux" pathLength="100"/>
<path d="M112 168 C180 168 190 115 252 115" class="flux f2" pathLength="100"/>
<circle cx="290" cy="115" r="36" class="mem"/><circle cx="290" cy="115" r="36" class="onde"/>
<text x="290" y="111" text-anchor="middle" class="tx b">Souvenir</text><text x="290" y="128" text-anchor="middle" class="tx">renforcé</text>
</svg>`;

const synapse = `<svg viewBox="0 0 360 230" role="img" aria-label="À chaque répétition, la connexion entre deux neurones devient plus forte et le signal passe plus facilement.">
<g class="neur"><circle cx="70" cy="112" r="30"/><path d="M40 112 L14 92 M40 112 L12 122 M52 88 L38 62 M52 136 L40 162"/></g>
<g class="neur"><circle cx="290" cy="112" r="30"/><path d="M320 112 L346 92 M320 112 L348 128 M308 88 L322 62 M308 136 L320 164"/></g>
<line x1="100" y1="112" x2="260" y2="112" class="axe"/>
<line x1="100" y1="112" x2="260" y2="112" class="liaison" />
<line x1="100" y1="112" x2="260" y2="112" class="influx" pathLength="100"/>
<g class="etapes"><text x="180" y="176" text-anchor="middle" class="tx e1">1re fois : signal faible</text><text x="180" y="176" text-anchor="middle" class="tx e2">2e fois : ça se renforce</text><text x="180" y="176" text-anchor="middle" class="tx e3">3e fois : connexion solide</text></g>
<text x="180" y="90" text-anchor="middle" class="tx rose">Répéter</text>
</svg>`;

export function schemasNeuro(titre = 'Ce qui se passe dans ton cerveau') {
  const carte = (svg, h, p) => `<figure class="neuro reveal">${svg}<figcaption><b>${h}</b><span>${p}</span></figcaption></figure>`;
  return `<section class="neuro-s"><div class="wrap"><p class="kicker">Neurosciences</p><h2 class="h2">${titre}</h2><p class="body m-t">Trois mécanismes bien étudiés en sciences cognitives, à la base de chaque édition. Schémas explicatifs, pour comprendre le principe.</p><div class="grid3">
${carte(oubli, 'La courbe de l’oubli', 'Sans révision, on oublie vite. Un quiz juste après, puis un rappel la semaine suivante, ralentissent nettement l’oubli.')}
${carte(codage, 'Le double codage', 'Un mot et une image passent par deux chemins différents dans le cerveau. Réunis, ils forment un souvenir plus solide.')}
${carte(synapse, 'Une connexion qui se renforce', 'Chaque fois qu’on se rappelle une information, la connexion entre neurones se renforce et le souvenir revient plus facilement.')}
</div></div></section>`;
}
