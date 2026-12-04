// Horloges du bandeau « En direct »
const clocks = [...document.querySelectorAll('time[data-tz]')].map((el) => [el, new Intl.DateTimeFormat('fr-FR', { timeZone: el.dataset.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })]);
const tick = () => { const now = new Date(); for (const [el, f] of clocks) el.textContent = f.format(now); };
if (clocks.length) { tick(); setInterval(tick, 1000); }

// Apparition des blocs au défilement
const blocks = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -40px' });
  blocks.forEach((b) => io.observe(b));
} else blocks.forEach((b) => b.classList.add('in'));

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

// Tri du fil complet par univers
document.querySelectorAll('.filtres').forEach((f) => f.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  f.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('.fil .news').forEach((c) => { c.hidden = b.dataset.filtre !== 'tout' && c.dataset.famille !== b.dataset.filtre; });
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
