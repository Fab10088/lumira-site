// Vidéos YouTube et Vimeo : rien n'est chargé chez eux avant le clic
document.querySelectorAll('a[data-embed]').forEach((a) => a.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const f = document.createElement('iframe');
  const src = new URL(a.dataset.embed);
  src.searchParams.set('autoplay', '1');
  f.src = src;
  f.title = a.dataset.titre;
  f.allow = 'autoplay; fullscreen; picture-in-picture';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  a.replaceWith(f);
  f.focus({ preventScroll: true });
}));

// Quiz « Teste ta mémoire »
document.querySelectorAll('.quiz').forEach((quiz) => {
  let faites = 0, justes = 0;
  const total = +quiz.dataset.total;
  quiz.querySelectorAll('.q').forEach((q) => {
    const ok = +q.dataset.ok;
    q.querySelectorAll('.choix button').forEach((b) => b.addEventListener('click', () => {
      if (q.classList.contains('fait')) return;
      q.classList.add('fait');
      const bon = +b.dataset.i === ok;
      b.classList.add(bon ? 'bon' : 'faux');
      q.querySelectorAll('.choix button')[ok].classList.add('bon');
      q.querySelectorAll('.choix button').forEach((x) => { x.disabled = true; });
      const expl = q.querySelector('.expl');
      expl.textContent = (bon ? 'Bien joué ! ' : 'Pas tout à fait. ') + expl.textContent;
      expl.hidden = false;
      faites++; if (bon) justes++;
      if (faites === total) quiz.querySelector('.score').textContent = justes + ' / ' + total + (justes === total ? ' : tout est retenu, bravo !' : ' : relis les points clés, et reviens la semaine prochaine pour le rappel.');
    }));
  });
});

// Tri par discipline, ville et date (les événements passés disparaissent sans republier le site)
const dates = [...document.querySelectorAll('.date')];
const maintenant = new Date().toLocaleDateString('sv-SE');
const ville = document.querySelector('#ville');
const etat = document.querySelector('.etat');
let discipline = 'tout';
const trierDates = () => {
  let n = 0;
  for (const d of dates) {
    d.hidden = d.dataset.fin < maintenant || (discipline !== 'tout' && d.dataset.disc !== discipline) || Boolean(ville?.value && d.dataset.ville !== ville.value);
    if (!d.hidden) n++;
  }
  if (etat) etat.textContent = n ? '' : 'Aucune date pour ce choix. Essaie une autre ville ou une autre discipline.';
};
trierDates();
ville?.addEventListener('change', trierDates);
document.querySelectorAll('.filtres').forEach((f) => f.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  f.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (f.dataset.cible === '.date') { discipline = b.dataset.filtre; trierDates(); return; }
  if (f.dataset.cible) { document.querySelectorAll(f.dataset.cible).forEach((c) => { c.hidden = b.dataset.filtre !== 'tout' && c.dataset.disc !== b.dataset.filtre; }); return; }
  document.querySelectorAll('.fil .news').forEach((c) => { c.hidden = b.dataset.filtre !== 'tout' && c.dataset.famille !== b.dataset.filtre; });
}));

// Carte interactive : dates et lieux de la zone affichée. Tout le calcul se fait sur l'appareil.
const blocCarte = document.querySelector('.mapx');
if (blocCarte) {
  const $ = (q) => blocCarte.querySelector(q), $$ = (q) => blocCarte.querySelectorAll(q);
  const zone = $('.mapx-c'), liste = $('.mapx-l'), dit = $('.etat-l'), champ = $('[name=ou]'), quand = $('[name=quand]'), style = $('[name=style]'), plus = $('.mapx-p'), grand = $('.mapx-g button');
  const simple = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').trim();
  const el = (n, texte, classe) => { const e = document.createElement(n); if (texte) e.textContent = texte; if (classe) e.className = classe; return e; };
  const lien = (href, texte, nom, rel = 'noopener') => { const a = el('a', texte); a.href = href; if (!href.startsWith('/')) { a.target = '_blank'; a.rel = rel; } a.setAttribute('aria-label', `${texte} : ${nom}`); return a; };
  const adresse = (a, v) => { const p = a.split(',').map((x) => x.trim()).filter((x) => x && simple(x) !== simple(v)).join(', '); return simple(p).includes(simple(v)) ? p : [p, v].filter(Boolean).join(', '); };
  const jour = (s) => new Date(s.length > 10 ? s : s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const heure = (s) => (s.length > 10 ? s.slice(11, 16).replace(':', ' h ').replace(/^0/, '').replace(/ 00$/, '') : '');
  const pluriel = (n, mot) => `${n.toLocaleString('fr-FR')} ${mot}${n > 1 ? 's' : ''}`;
  const lire = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const script = (src) => new Promise((ok, ko) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
  let disc = blocCarte.dataset.disc, couche = blocCarte.dataset.couche, b, carte, groupe, moi, choix = [], montres = 20, pret;
  const itineraire = (l) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([l[2], l[3], l[4], l[5]].filter(Boolean).join(', '));
  const typeDe = (l) => (typeof l[1] === 'number' ? b.types[l[1]] : l[1]);

  // Fiche ouverte au clic sur un point
  const fiche = (xs) => {
    const d = el('div', '', 'fiche-c');
    if (couche === 'lieux') xs.slice(0, 5).forEach(({ x }) => { d.append(el('b', x[2]), el('p', `${typeDe(x)}, ${adresse(x[3], x[5])}`), lien(x[8]?.site || itineraire(x), x[8]?.site ? 'Voir le site' : 'Itinéraire', x[2])); });
    else { d.append(el('p', xs[0].x[2] || xs[0].x[5])); xs.slice(0, 5).forEach(({ x, d: ds }) => { d.append(el('b', x[1]), el('p', [jour(ds[0]), heure(ds[0])].filter(Boolean).join(', ')), lien(x[9], 'Infos', x[1])); }); }
    if (xs.length > 5) d.append(el('p', `Et ${xs.length - 5} de plus dans la liste.`));
    return d;
  };
  const placer = () => {
    const a = new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', 'T'), fin = new Date(Date.now() + quand.value * 864e5).toLocaleDateString('sv-SE') + 'T99';
    const garde = (x) => !disc || b.disc[x[0]] === disc;
    choix = couche === 'lieux' ? b.lieux.filter(garde).map((x) => ({ x }))
      : b.evts.filter((x) => garde(x) && (!style?.value || (x[12] || []).includes(+style.value))).map((x) => ({ x, d: x[8].filter((y) => (y.length > 10 ? y >= a : y >= a.slice(0, 10)) && y <= fin) })).filter((e) => e.d.length).sort((e, f) => e.d[0].localeCompare(f.d[0]));
    const points = new Map();
    for (const e of choix) { const k = `${e.x[6].toFixed(4)},${e.x[7].toFixed(4)}`; if (!points.has(k)) points.set(k, []); points.get(k).push(e); }
    groupe.clearLayers();
    groupe.addLayers([...points.values()].map((xs) => {
      const m = L.marker([xs[0].x[6], xs[0].x[7]], { n: xs.length, alt: xs[0].x[2] || xs[0].x[1], icon: L.divIcon({ className: `epingle ${couche === 'lieux' ? 'carree ' : ''}d-${b.disc[xs[0].x[0]]}`, iconSize: [22, 22] }) });
      m.bindPopup(() => fiche(xs), { maxWidth: 270, maxHeight: 260 }); xs.forEach((e) => { e.m = m; }); return m;
    }));
    montres = 20; lister();
  };
  const lister = () => {
    const vue = carte.getBounds(), c = carte.getCenter();
    let v = choix.filter(({ x }) => vue.contains([x[6], x[7]]));
    if (couche === 'lieux') v = v.map((e) => ({ ...e, s: Boolean(e.x[8]?.sponsor), k: c.distanceTo([e.x[6], e.x[7]]) })).sort((e, f) => f.s - e.s || e.k - f.k);
    liste.replaceChildren(...v.slice(0, montres).map((e) => {
      const { x, d, m } = e, li = el('li', '', 'd-' + b.disc[x[0]]), g = el('div'), h = el('h4'), nom = couche === 'lieux' ? x[2] : x[1], t = el('button', nom);
      t.type = 'button'; t.title = 'Voir sur la carte'; t.addEventListener('click', () => { if (innerWidth < 960) zone.scrollIntoView({ block: 'center' }); groupe.zoomToShowLayer(m, () => m.openPopup()); });
      h.append(t);
      if (couche === 'lieux') {
        if (e.s) h.append(el('small', 'Sponsorisé'));
        g.append(h, el('p', [typeDe(x), [x[3], `${x[4]} ${x[5]}`.trim()].filter(Boolean).join(', ')].join(' · ')));
        if (x[8]?.texte) g.append(el('p', x[8].texte));
        li.classList.add('sans-h'); li.append(g, lien(x[8]?.site || itineraire(x), x[8]?.site ? 'Voir le site' : 'Itinéraire', nom, e.s ? 'noopener sponsored' : 'noopener'));
      } else {
        const q = el('time', jour(d[0])), n = Math.max(d.length, quand.value === '120' ? x[10] : 0) - 1;
        q.dateTime = d[0]; if (heure(d[0])) q.append(el('b', heure(d[0])));
        g.append(h, el('p', [[x[2], adresse(x[3], x[5])].filter(Boolean).join(', '), n > 0 ? `et ${pluriel(n, 'autre')} date${n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')));
        li.append(q, g, lien(x[9], 'Infos', nom));
      }
      return li;
    }));
    plus.hidden = v.length <= montres;
    dit.textContent = v.length ? `${pluriel(v.length, couche === 'lieux' ? 'lieu' : 'date').replace('lieus', 'lieux')} dans la zone affichée.` : 'Rien dans cette zone. Dézoome ou change de filtre.';
  };
  // Cadre la carte assez large pour montrer au moins cinq résultats
  const aller = (la, lo) => {
    const p = L.latLng(la, lo), r = [12, 25, 50, 100].find((km) => choix.filter(({ x }) => p.distanceTo([x[6], x[7]]) < km * 1000).length >= 5) || 100;
    moi.setLatLng(p).addTo(carte); montres = 20; carte.fitBounds(p.toBounds(r * 2000), { animate: false });
  };
  const demarrer = () => (pret ||= (async () => {
    const css = el('link'); css.rel = 'stylesheet'; css.href = '/assets/carte/leaflet.css'; document.head.prepend(css);
    const [l, e] = await Promise.all([lire('/lieux.json'), lire('/evenements.json'), script('/assets/carte/leaflet.js').then(() => script('/assets/carte/grappes.js'))]);
    b = { disc: l.disciplines.map(simple), types: l.types, lieux: l.lieux, evts: e.evenements };
    zone.replaceChildren();
    carte = L.map(zone, { zoomControl: false, scrollWheelZoom: blocCarte.dataset.pleine === '1', minZoom: 3, maxZoom: 18 }).fitBounds([[42.3, -4.8], [51.1, 8.2]]);
    L.control.zoom({ zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(carte);
    carte.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
    L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 18, attribution: '© <a href="https://geoservices.ign.fr/">IGN</a>' }).addTo(carte);
    groupe = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 46, iconCreateFunction: (c) => { const n = c.getAllChildMarkers().reduce((s, m) => s + m.options.n, 0), t = n < 10 ? 34 : n < 100 ? 42 : 52; return L.divIcon({ html: `<span>${n}</span>`, className: 'grappe', iconSize: [t, t] }); } }).addTo(carte);
    moi = L.marker([0, 0], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'moi', iconSize: [18, 18] }) });
    carte.on('moveend', () => lister()); carte.on('click', () => carte.scrollWheelZoom.enable());
    zone.addEventListener('mouseleave', () => { if (blocCarte.dataset.pleine !== '1' && !blocCarte.classList.contains('plein')) carte.scrollWheelZoom.disable(); });
    placer();
  })().catch((e) => { pret = null; dit.textContent = 'La carte ne se charge pas. Vérifie ta connexion et réessaie.'; throw e; }));
  const refaire = () => demarrer().then(placer).catch(() => {});
  new IntersectionObserver((v, o) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); demarrer().catch(() => {}); } }, { rootMargin: '500px' }).observe(blocCarte);
  if (location.hash === '#carte') demarrer().catch(() => {});
  blocCarte.addEventListener('click', (e) => {
    const f = e.target.closest('[data-filtre],[data-voir]'); if (!f) return;
    f.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
    if ('voir' in f.dataset) { couche = f.dataset.voir; $$('.pour-dates').forEach((x) => { x.hidden = couche === 'lieux'; }); } else { disc = f.dataset.filtre; if (style && disc && disc !== 'musique') style.value = ''; }
    refaire();
  });
  // Boutons « Pratiquer » et « Y aller » des histoires : ils ouvrent la carte sur la bonne couche
  document.querySelectorAll('[data-carte]').forEach((x) => x.addEventListener('click', () => { if (couche !== x.dataset.carte) $(`[data-voir=${x.dataset.carte}]`).click(); }));
  quand.addEventListener('change', refaire); style?.addEventListener('change', refaire);
  plus.addEventListener('click', () => { montres += 20; lister(); });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault(); const q = simple(champ.value); if (!q) { champ.focus(); return; }
    demarrer().then(() => {
      const cp = /^\d+$/.test(q), base = [...b.lieux, ...b.evts], exact = base.filter((l) => (cp ? l[4].startsWith(q) : simple(l[5]) === q));
      const v = exact.length ? exact : base.filter((l) => (cp ? q.length === 5 && l[4].startsWith(q.slice(0, 2)) : simple(l[5]).startsWith(q)));
      if (!v.length) { dit.textContent = `Ville introuvable : « ${champ.value.trim()} ». Essaie une ville plus grande à côté.`; return; }
      const ref = v.filter((l) => simple(l[5]) === simple(v[0][5])), milieu = (i) => ref.map((l) => l[i]).sort((x, y) => x - y)[ref.length >> 1];
      aller(milieu(6), milieu(7));
    }).catch(() => {});
  });
  $('[data-autour]').addEventListener('click', () => {
    if (!navigator.geolocation) { dit.textContent = 'Ton navigateur ne donne pas ta position. Écris une ville.'; return; }
    dit.textContent = 'Recherche de ta position…';
    navigator.geolocation.getCurrentPosition(({ coords: c }) => demarrer().then(() => aller(c.latitude, c.longitude)).catch(() => {}), () => { dit.textContent = 'Position non disponible. Écris une ville.'; }, { timeout: 10000 });
  });
  const agrandir = (oui) => { blocCarte.classList.toggle('plein', oui); document.documentElement.classList.toggle('fige', oui); grand.textContent = oui ? 'Réduire' : 'Agrandir'; grand.setAttribute('aria-pressed', String(oui)); if (carte) { carte.invalidateSize(); if (oui) carte.scrollWheelZoom.enable(); } };
  grand.addEventListener('click', () => agrandir(!blocCarte.classList.contains('plein')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && blocCarte.classList.contains('plein')) agrandir(false); });
}

// Silhouettes : étape par étape, ou en continu
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.scene').forEach((sc) => {
  const s = sc.querySelector('.animee');
  if (!s) return;
  const boutons = sc.querySelectorAll('.pas button');
  const marquer = (b) => boutons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const aller = (i) => { s.pauseAnimations(); s.setCurrentTime(i * +s.dataset.pose + 0.05); };
  boutons.forEach((b) => b.addEventListener('click', () => { marquer(b); if (b.dataset.pose) aller(+b.dataset.pose); else s.unpauseAnimations(); }));
  if (calme) { aller(0); marquer(sc.querySelector('.pas [data-pose="0"]')); }
});

// Histoire : le moment en cours est marqué dans la liste
const reperes = [...document.querySelectorAll('.recit-n a')];
if (reperes.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) reperes.forEach((a) => (a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }), { rootMargin: '-25% 0px -65%' });
  document.querySelectorAll('.moments>li').forEach((m) => io.observe(m));
}

// Studio : visuel 1080 × 1350 dessiné dans le navigateur, copie et partage
function dessiner(d) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), W = 1080;
  g.fillStyle = '#E6E9ED'; g.fillRect(0, 0, W, 1350);
  g.fillStyle = '#12151F'; g.textBaseline = 'alphabetic';
  let taille = d.poses.length ? 118 : 132, lignes;
  const couper = () => { g.font = '600 ' + taille + 'px "Clash Display"'; const r = ['']; for (const m of d.titre.split(' ')) { const e = (r.at(-1) + ' ' + m).trim(); if (g.measureText(e).width > 920 && r.at(-1)) r.push(m); else r[r.length - 1] = e; } return r; };
  do { lignes = couper(); taille -= 6; } while (taille > 48 && (lignes.length > (d.poses.length ? 2 : 5) || lignes.some((l) => g.measureText(l).width > 920)));
  taille += 6;
  let y = 110 + taille;
  for (const l of lignes) { g.fillText(l, 80, y); y += taille * 1.04; }
  g.font = '500 40px "Clash Display"';
  const lg = Math.min(920, g.measureText(d.sous || '').width);
  if (d.sous) { g.fillStyle = d.couleur; g.fillRect(80, y - 40, lg + 40, 66); g.fillStyle = d.couleur === '#2F6BFF' ? '#fff' : '#12151F'; g.fillText(d.sous, 100, y + 7, 900); }
  if (d.poses.length) {
    const k = 2.35, ox = 540 - 100 * k, oy = 1150 - 222 * k;
    const X = (p) => ox + p[0] * k, Y = (p) => oy + p[1] * k;
    const corps = (s, coul, alpha) => {
      g.globalAlpha = 1;
      const o = document.createElement('canvas'); o.width = W; o.height = 1350; const h = o.getContext('2d');
      h.strokeStyle = h.fillStyle = coul; h.lineCap = h.lineJoin = 'round';
      for (const m of ['bg', 'jg', 'torse', 'jd', 'bd']) { h.lineWidth = (m === 'torse' ? 20 : 13) * k; h.beginPath(); s[m].forEach((p, i) => (i ? h.lineTo(X(p), Y(p)) : h.moveTo(X(p), Y(p)))); h.stroke(); }
      h.beginPath(); h.arc(X(s.tete[0]), Y(s.tete[0]), 13 * k, 0, 7); h.fill();
      g.globalAlpha = alpha; g.drawImage(o, 0, 0); g.globalAlpha = 1;
    };
    d.poses.forEach((s) => corps(s, d.couleur, 0.4));
    corps(d.poses.at(d.mur ? -1 : 1), '#12151F', 1);
    g.fillStyle = '#12151F'; g.fillRect(80, 1150, 920, 4);
    if (d.mur) g.fillRect(ox + d.mur * k, 560, 4, 590);
  } else { g.fillStyle = d.couleur; g.save(); g.translate(800, 1030); g.rotate(-0.5); g.fillRect(-170, -28, 340, 56); g.rotate(1.57); g.fillRect(-170, -28, 340, 56); g.restore(); }
  g.fillStyle = '#12151F'; g.font = '600 46px "Clash Display"'; g.fillText('LUMIRA', 80, 1265);
  g.font = '500 34px "Clash Display"'; g.textAlign = 'right'; g.fillText('lumiramedia.eu', 1000, 1265);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
document.querySelectorAll('[data-visuel]').forEach((z) => {
  const d = JSON.parse(z.dataset.visuel), partager = z.querySelector('[data-partager]');
  const image = async () => { await Promise.all([document.fonts.load('600 40px "Clash Display"'), document.fonts.load('500 40px "Clash Display"')]); return new File([await dessiner(d)], 'lumira-' + d.nom + '.png', { type: 'image/png' }); };
  z.querySelector('[data-png]').addEventListener('click', async () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(await image()); a.download = 'lumira-' + d.nom + '.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  if (!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })) return;
  partager.hidden = false;
  // Le fichier est préparé au premier appui : le partage doit suivre un geste de l'utilisateur
  let pret;
  partager.addEventListener('click', async () => {
    if (!pret) {
      partager.textContent = 'Préparation…';
      try { pret = z.dataset.video ? new File([await (await fetch(z.dataset.video)).blob()], 'lumira-' + d.nom + '.mp4', { type: 'video/mp4' }) : await image(); } catch { partager.textContent = 'Échec, réessaie'; return; }
      partager.textContent = 'Prêt : partager';
      if (z.dataset.video) return;
    }
    try { await navigator.share({ files: [pret] }); } catch (e) { if (e.name !== 'AbortError') partager.textContent = 'Appuie encore pour partager'; }
  });
});
document.querySelectorAll('[data-copie]').forEach((b) => b.addEventListener('click', async () => {
  const z = b.closest('div').parentNode.querySelector('textarea');
  try { await navigator.clipboard.writeText(z.value); b.textContent = 'Copié'; } catch { z.select(); b.textContent = 'Sélectionné : copie-le'; }
  setTimeout(() => { b.textContent = 'Copier'; }, 2500);
}));

// Copier le lien d'une actu
document.querySelectorAll('.copier').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.lien); b.textContent = 'Lien copié ✓'; } catch { b.textContent = b.dataset.lien; }
}));

// Barre de lecture
const barre = document.querySelector('.lecture i');
if (barre) {
  const maj = () => { const h = document.documentElement; barre.style.transform = 'scaleX(' + Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + ')'; };
  addEventListener('scroll', maj, { passive: true }); maj();
}

// Recherche
const champ = document.querySelector('#q');
if (champ) {
  const liste = document.querySelector('.resultats'), nb = document.querySelector('.recherche .nb');
  const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let index = [];
  fetch(champ.dataset.index).then((r) => r.json()).then((d) => { index = d.map((x) => ({ ...x, n: norm(x.t + ' ' + x.c + ' ' + x.x) })); chercher(); });
  const chercher = () => {
    const mots = norm(champ.value.trim()).split(/\s+/).filter(Boolean);
    liste.textContent = '';
    if (!mots.length) { nb.textContent = ''; return; }
    const res = index.filter((x) => mots.every((m) => x.n.includes(m))).slice(0, 30);
    nb.textContent = res.length ? res.length + ' résultat' + (res.length > 1 ? 's' : '') : 'Aucun résultat';
    for (const x of res) {
      const li = document.createElement('li'), a = document.createElement('a'), c = document.createElement('small'), h = document.createElement('b'), p = document.createElement('span');
      a.href = x.u; c.textContent = x.c + (x.d ? ' · ' + x.d : ''); h.textContent = x.t; p.textContent = x.x + '…';
      a.append(c, h, p); li.append(a); liste.append(li);
    }
  };
  champ.addEventListener('input', chercher);
  champ.form.addEventListener('submit', (e) => e.preventDefault());
  const q = new URLSearchParams(location.search).get('q'); if (q) champ.value = q;
  champ.focus();
}

// Récap vidéo : gros bouton de lecture, puis commandes classiques
document.querySelectorAll('.tel').forEach((tel) => {
  const v = tel.querySelector('video'), b = tel.querySelector('.lancer');
  if (!v || !b) return;
  v.controls = false;
  b.addEventListener('click', () => { b.hidden = true; v.controls = true; v.muted = false; v.play(); });
  v.addEventListener('ended', () => { b.hidden = false; v.controls = false; b.querySelector('b').textContent = 'Revoir le récap'; });
});

// Arrivée sur une ancre (« Pratiquer », « Y aller ») : on y va d'un coup, le défilement doux ne sert qu'ensuite
addEventListener('load', () => {
  const cible = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (cible && scrollY < 10) cible.scrollIntoView();
  requestAnimationFrame(() => document.documentElement.classList.add('doux'));
});
