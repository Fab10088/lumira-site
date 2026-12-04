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
