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

// Dates et lieux les plus proches d'une ville, d'un code postal ou de soi (calcul fait sur l'appareil)
const formLieux = document.querySelector('#lieux');
if (formLieux) {
  const $ = (q) => document.querySelector(q), dit = $('.etat-l'), listeL = $('.lieux'), listeE = $('.evts'), ici = $('#ici'), champ = $('#ou'), quand = $('#quand'), plus = $('#plus'), style = $('#style'), points = $('#pts-dates'), form2 = $('#lieux-2'), dit2 = $('.etat-2');
  const simple = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').trim();
  const el = (n, texte, classe) => { const e = document.createElement(n); if (texte) e.textContent = texte; if (classe) e.className = classe; return e; };
  const pris = {}, charger = (u) => (pris[u] ||= fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete pris[u]; throw e; }));
  const tout = async () => { const [l, e] = await Promise.all([charger('/lieux.json'), listeE ? charger('/evenements.json') : { evenements: [] }]); noms = l.disciplines; return { disc: l.disciplines.map(simple), noms: l.disciplines, types: l.types, lieux: l.lieux, evts: e.evenements }; };
  let noms = [], disc = formLieux.dataset.disc || '', centre = null, nomCentre = '', montres = 20;
  const km = (la, lo) => { const r = Math.PI / 180, h = Math.sin((la - centre[0]) * r / 2) ** 2 + Math.cos(la * r) * Math.cos(centre[0] * r) * Math.sin((lo - centre[1]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const loin = (k) => (k < 1 ? 'à moins de 1 km' : `à ${Math.round(k)} km`);
  const lien = (href, texte, nom, rel = 'noopener') => { const a = el('a', texte); a.href = href; if (!href.startsWith('/')) { a.target = '_blank'; a.rel = rel; } a.setAttribute('aria-label', `${texte} : ${nom}`); return a; };
  const adresse = (a, v) => { const p = a.split(',').map((x) => x.trim()).filter((x) => x && simple(x) !== simple(v)).join(', '); return simple(p).includes(simple(v)) ? p : [p, v].filter(Boolean).join(', '); };
  const jour = (s) => new Date(s.length > 10 ? s : s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const heure = (s) => (s.length > 10 ? s.slice(11, 16).replace(':', ' h ').replace(/^0/, '').replace(/ 00$/, '') : '');
  const duStyle = (e) => (!disc || simple(noms[e[0]]) === disc) && (!style?.value || (e[12] || []).includes(+style.value));
  const lesDates = (b) => {
    const a = new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', 'T'), fin = new Date(Date.now() + quand.value * 864e5).toLocaleDateString('sv-SE') + 'T99';
    const v = b.evts.filter(duStyle).map((e) => ({ e, k: km(e[6], e[7]), d: e[8].filter((x) => (x.length > 10 ? x >= a : x >= a.slice(0, 10)) && x <= fin) })).filter((x) => x.d.length);
    let rayon = 30; while (rayon < 120 && v.filter((x) => x.k <= rayon).length < 5) rayon += 30;
    const p = v.filter((x) => x.k <= rayon).sort((x, y) => x.d[0].localeCompare(y.d[0]) || x.k - y.k);
    listeE.replaceChildren(...p.slice(0, montres).map(({ e, k, d }) => {
      const li = el('li', '', 'd-' + b.disc[e[0]]), h = el('time', jour(d[0])), g = el('div'), n = Math.max(d.length, quand.value === '120' ? e[10] : 0) - 1;
      h.dateTime = d[0]; if (heure(d[0])) h.append(el('b', heure(d[0])));
      g.append(el('h4', e[1]), el('p', [[e[2], adresse(e[3], e[5])].filter(Boolean).join(', '), loin(k), n > 0 ? `et ${n} autre${n > 1 ? 's' : ''} date${n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')));
      li.append(h, g, lien(e[9], 'Infos', e[1])); return li;
    }));
    plus.hidden = p.length <= montres;
    return [p.length, rayon];
  };
  const lesLieux = (b) => {
    const v = b.lieux.filter((l) => !disc || b.disc[l[0]] === disc).map((l) => ({ l, k: km(l[6], l[7]) })).map((x) => ({ ...x, s: Boolean(x.l[8]?.sponsor) && x.k < 30 })).sort((x, y) => y.s - x.s || x.k - y.k).slice(0, listeE ? 12 : 20);
    listeL.replaceChildren(...v.map(({ l, k, s }) => {
      const li = el('li', '', 'd-' + b.disc[l[0]]), g = el('div'), h = el('h3', l[2]), type = typeof l[1] === 'number' ? b.types[l[1]] : l[1];
      if (s) h.append(el('small', 'Sponsorisé'));
      g.append(h, el('p', [type, [l[3], `${l[4]} ${l[5]}`.trim()].filter(Boolean).join(', '), loin(k)].join(' · ')));
      if (l[8]?.texte) g.append(el('p', l[8].texte));
      const site = l[8]?.site;
      li.append(g, lien(site || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([l[2], l[3], l[4], l[5]].filter(Boolean).join(', ')), site ? 'Voir le site' : 'Itinéraire', `${l[2]}, ${l[5]}`, s ? 'noopener sponsored' : 'noopener')); return li;
    }));
    return v.length;
  };
  const montrer = async () => {
    document.querySelectorAll('.pts').forEach((p) => p.classList.toggle('cache', Boolean(disc) && p.dataset.disc !== disc));
    if (!centre && !style) return;
    const b = await tout(), mots = [];
    if (points) points.setAttribute('d', [...new Set(b.evts.filter((e) => duStyle(e) && e[6] > 41 && e[6] < 51.5 && e[7] > -5.5 && e[7] < 10).map((e) => `M${((e[7] + 5.3) * 41.2).toFixed(1)} ${((51.3 - e[6]) * 60).toFixed(1)}h0`))].join(''));
    if (!centre) { const n = b.evts.filter(duStyle).length; dit.textContent = `${n.toLocaleString('fr-FR')} date${n > 1 ? 's' : ''} en France. Écris ta ville pour voir les plus proches.`; return; }
    ici?.setAttribute('cx', (centre[1] + 5.3) * 41.2); ici?.setAttribute('cy', (51.3 - centre[0]) * 60);
    if (listeE) { const [n, r] = lesDates(b); mots.push(n ? `${n} date${n > 1 ? 's' : ''} à moins de ${r} km ${nomCentre}` : `Aucune date recensée à moins de ${r} km ${nomCentre}`); }
    if (listeL) { const n = lesLieux(b); if (dit2) dit2.textContent = `Les ${n} lieux les plus proches ${nomCentre}.`; else mots.push(listeE ? `les ${n} lieux les plus proches` : `Les ${n} lieux les plus proches ${nomCentre}`); }
    dit.textContent = mots.join(', et ') + '.';
  };
  const panne = () => { dit.textContent = 'La liste ne se charge pas. Vérifie ta connexion et réessaie.'; if (dit2) dit2.textContent = dit.textContent; };
  const lancer = () => { montres = 20; montrer().catch(panne); };
  formLieux.addEventListener('click', (e) => { const b = e.target.closest('[data-filtre]'); if (!b) return; formLieux.querySelectorAll('[data-filtre]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); disc = b.dataset.filtre; lancer(); });
  quand?.addEventListener('change', lancer);
  style?.addEventListener('change', lancer);
  form2?.addEventListener('submit', (e) => { e.preventDefault(); champ.value = $('#ou-2').value; if (champ.value.trim()) formLieux.requestSubmit(); else $('#ou-2').focus(); });
  plus?.addEventListener('click', () => { montres += 20; montrer().catch(panne); });
  formLieux.addEventListener('submit', (e) => {
    e.preventDefault(); const q = simple(champ.value); if (!q) { champ.focus(); return; }
    tout().then((b) => {
      const cp = /^\d+$/.test(q), base = [...b.lieux, ...b.evts], exact = base.filter((l) => (cp ? l[4].startsWith(q) : simple(l[5]) === q));
      const v = exact.length ? exact : base.filter((l) => (cp ? q.length === 5 && l[4].startsWith(q.slice(0, 2)) : simple(l[5]).startsWith(q)));
      if (!v.length) { dit.textContent = `Ville introuvable : « ${champ.value.trim()} ». Essaie une ville plus grande à côté.`; if (dit2) dit2.textContent = dit.textContent; listeL?.replaceChildren(); listeE?.replaceChildren(); if (plus) plus.hidden = true; centre = null; ici?.setAttribute('cx', -50); return; }
      const ref = v.filter((l) => simple(l[5]) === simple(v[0][5])), milieu = (i) => ref.map((l) => l[i]).sort((x, y) => x - y)[ref.length >> 1];
      centre = [milieu(6), milieu(7)]; nomCentre = `de ${ref[0][5]}`; if (form2) $('#ou-2').value = champ.value; lancer();
    }).catch(panne);
  });
  $('#autour').addEventListener('click', () => {
    if (!navigator.geolocation) { dit.textContent = 'Ton navigateur ne donne pas ta position. Écris une ville.'; return; }
    dit.textContent = 'Recherche de ta position…';
    navigator.geolocation.getCurrentPosition(({ coords: c }) => { centre = [c.latitude, c.longitude]; nomCentre = 'de toi'; lancer(); }, () => { dit.textContent = 'Position non disponible. Écris une ville.'; }, { timeout: 10000 });
  });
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
