// Générateur du site LUMIRA. Aucune dépendance : `node build.mjs` écrit le site dans dist/.
// BASE_PATH : préfixe des liens quand le site vit dans un sous-dossier (ex. /lumira-site).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { copierMedias } from './lib/medias.mjs';
import { creerBlocs } from './lib/blocs.mjs';
import { creerSchemas } from './lib/schemas.mjs';
import { svgNeurones } from './lib/neurones.mjs';
import { schemasNeuro } from './lib/neuro-schemas.mjs';

const root = import.meta.dirname;
const out = path.join(root, 'dist');
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Espaces insécables de la typographie française : évite les « ou ? isolés en fin de ligne.
const t = (s) => esc(String(s ?? '').replace(/« /g, '« ').replace(/ ([»?!:;])/g, ' $1'));
const url = (u) => {
  const s = String(u ?? '').trim();
  if (/^https?:\/\//i.test(s)) return esc(s);
  return /^\/(?![/\\])/.test(s) ? esc(base + s) : ''; // refuse javascript:, data:, //autre-site…
};

const R = read('reglages.json');
const domaine = R.domaine.replace(/\/$/, '');
const P = Object.fromEntries(['accueil', 'actu', 'qui-je-suis', 'a-propos'].map((n) => [n, read(`pages/${n}.json`)]));
const byDate = (a, b) => String(b.date).localeCompare(String(a.date));
// Lit un dossier de contenus publiés. Le nom du fichier devient l'adresse de la page.
const dossier = (d) => fs.readdirSync(path.join(root, 'content', d))
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ ...read(`${d}/${f}`), slug: f.slice(0, -5) }))
  .filter((e) => e.publier !== false)
  .map((e) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug)) throw new Error(`Nom de fichier invalide : content/${d}/${e.slug}.json (minuscules, chiffres et tirets seulement)`);
    return e;
  });
const editions = dossier('editions')
  .sort((a, b) => String(b.debut).localeCompare(String(a.debut)));
const slugifier = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') || 'actu';
for (const e of editions) {
  const pris = new Set();
  e.actus = (e.actus || []).map((a) => {
    let sl = slugifier(a.titre_court || a.titre), k = 2;
    while (pris.has(sl)) sl = `${slugifier(a.titre)}-${k++}`;
    pris.add(sl);
    return { ...a, href: `/actu/${e.slug}/`, slug: sl, page: `/actu/${e.slug}/${sl}/`, edition: e };
  });
}
const toutes = [...editions.flatMap((e) => e.actus), ...(read('hors-edition.json').actus || [])].sort(byDate);

const articles = dossier('articles').sort(byDate);
const galerie = read('galerie.json');
const RESERVES = new Set(['actu', 'articles', 'galerie', 'qui-je-suis', 'a-propos', 'assets', 'media', '404', 'index']);
const libres = dossier('pages-libres');
for (const p of libres) if (RESERVES.has(p.slug)) throw new Error(`L'adresse /${p.slug}/ est déjà utilisée par le site : renommez cette page.`);

const svg = (inner, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const I = {
  arrow: (s = 20) => svg('<path d="M5 12h14M12 5l7 7-7 7"/>', s, 2.2),
  insta: (s = 20) => svg('<rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.4 6.6h.01"/>', s, 2.1),
  linkedin: (s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="1.5" fill="currentColor"/><path d="M3.600 9h3.500v11.400H3.600ZM9.300 9h3.350v1.550c.5-.9 1.650-1.800 3.400-1.800 3.550 0 4.250 2.350 4.250 5.400v6.250h-3.500v-5.550c0-1.350 0-3.050-1.850-3.050s-2.150 1.450-2.150 2.950v5.650H9.300Z" class="li-in"/><circle cx="5.350" cy="5.450" r="2.050" class="li-in"/></svg>`,
  compass: () => svg('<circle cx="12" cy="12" r="10"/><path d="m16.200 7.800-2.100 6.300-6.300 2.100 2.100-6.300Z"/>', 22),
  sparkles: () => svg('<path d="m12 4 1.900 5.100L19 11l-5.100 1.900L12 18l-1.900-5.100L5 11l5.100-1.900ZM20 2v4M22 4h-4"/><circle cx="4" cy="20" r="2"/>', 22),
  globe: () => svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c5.300 5.800 5.300 14.200 0 20M12 2c-5.300 5.800-5.300 14.200 0 20"/>', 22),
};

const ext = 'target="_blank" rel="noopener"';
const btn = (txt, href, attrs = '') => `<a class="btn" href="${url(href)}" ${attrs}>${t(txt)}${I.arrow()}</a>`;
const pill = (txt, href, icon) => `<a class="pill" href="${url(href)}" ${ext}>${icon}${t(txt)}</a>`;
const SPORTS = /sport|football|tennis|formule|cyclisme|rugby|athl|ski|basket|natation|jo |olymp|boxe|golf|handball|voile|gym|calisth|escalade|surf|judo/i;
const MUSIQUES = /musique|danse|chant|concert|opéra|opera|festival|hip-hop|ballet|cirque/i;
const famille = (a) => (SPORTS.test(a.categorie) ? 'sport' : MUSIQUES.test(a.categorie) ? 'musique' : 'autre');
const FAMILLES = [['tout', 'Tout'], ['sport', 'Sport'], ['musique', 'Musique & danse'], ['autre', 'Culture & société']];
const carteMini = (a, href, m) => `<a class="mini reveal" href="${url(href)}"><div class="mini-i">${img(a.image)}</div><div class="mini-b">${m}<h3 class="h3">${t(a.titre)}</h3></div></a>`;
const dateFr = (d) => { const x = new Date(d); return Number.isNaN(+x) ? '' : x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const meta = (a) => `<p class="meta"><b>${t(a.categorie)}</b><i></i><span>${t(a.lieu)}</span></p>`;
const img = (src, alt = '', lazy = true) => (url(src) ? `<img src="${url(src)}" alt="${t(alt)}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">` : '');

const { blocs, video, galerie: grillePhotos } = creerBlocs({ t, url, img, btn, ext });
const schema = creerSchemas({ t });

const carte = (a, n) => `<article class="news reveal" data-famille="${famille(a)}"${n ? ` id="actu-${n}"` : ''}>
<div class="news-img">${img(a.image)}${n ? `<b class="num">${n}</b>` : ''}${a.chiffre?.valeur ? `<p class="chiffre"><b>${t(a.chiffre.valeur)}</b><span>${t(a.chiffre.legende)}</span></p>` : ''}</div>
<div class="news-body">${meta(a)}
<h3>${a.page ? `<a href="${url(a.page)}">${t(a.titre)}</a>` : t(a.titre)}</h3>
<p class="body">${t(a.texte)}</p>
${schema(a.schema)}
${a.cles?.filter(Boolean).length ? `<div class="cles"><p>L’essentiel en 3 points</p><ol>${a.cles.filter(Boolean).slice(0, 3).map((c) => `<li>${t(c)}</li>`).join('')}</ol></div>` : ''}
${url(a.video) ? `<a class="chip" href="${url(a.video)}" ${ext}>Voir la vidéo</a>` : ''}
${a.sources?.length ? `<div class="sources"><p>Sources</p>${a.sources.filter((s) => url(s.lien)).map((s) => `<a class="chip" href="${url(s.lien)}" ${ext}>${t(s.media)}</a>`).join('')}</div>` : ''}
</div></article>`;

const lead = (s, cls = '') => `<p class="lead ${cls}">${t(s)}</p>`;
const entete = (surtitre, titre, suite = '', cls = '') => `<section class="head ${cls}"><div class="wrap"><p class="kicker">${t(surtitre)}</p><h1 class="display">${t(titre)}</h1>${suite}</div></section>`;
const cta = (txt) => `<section class="end"><div class="wrap"><div class="cta reveal"><p class="cta-k">Suis le voyage</p><h2>${t(R.cta_titre)}</h2><p class="cta-t">${t(txt)}</p>${pill(`Suivre ${R.instagram_nom}`, R.instagram, I.insta())}</div></div></section>`;

const NAV = [['Accueil', '/'], ['L’actu', '/actu/'], ...(articles.length ? [['Articles', '/articles/']] : []),
  ...(galerie.photos?.length || galerie.videos?.length ? [['Galerie', '/galerie/']] : []),
  ...libres.filter((p) => p.menu).map((p) => [t(p.nom_menu || p.titre), `/${p.slug}/`]),
  ['Qui je suis', '/qui-je-suis/'], ['À propos', '/a-propos/']];
const JS_ACTIF = "document.documentElement.classList.add('js')";
const CSP = ["default-src 'none'", `script-src 'self' 'sha256-${crypto.createHash('sha256').update(JS_ACTIF).digest('base64')}'`, "style-src 'self'", "img-src 'self'", "font-src 'self'", "media-src 'self'", 'frame-src https://www.youtube-nocookie.com https://player.vimeo.com', "connect-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');
const pages = [];
function page(route, { titre, description, image, corps, noindex, type = 'website', jsonld, lecture }) {
  const canon = esc(domaine + route);
  const nav = NAV.map(([n, h]) => `<a href="${url(h)}"${(h === '/' ? route === '/' : route.startsWith(h)) ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  const html = `<!doctype html>
<html lang="fr"${NAV.length > 5 ? ' class="nav-longue"' : ''}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t(titre)}</title><meta name="description" content="${t(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canon}">`}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="LUMIRA"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="${t(titre)}"><meta property="og:description" content="${t(description)}"><meta property="og:url" content="${canon}"><meta property="og:image" content="${esc(domaine + (image || P.accueil.image))}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E0A14"><link rel="icon" href="${url('/assets/favicon.svg')}" type="image/svg+xml"><link rel="apple-touch-icon" href="${url('/assets/icone-180.png')}"><link rel="manifest" href="${url('/manifest.webmanifest')}"><link rel="alternate" type="application/rss+xml" title="LUMIRA" href="${url('/rss.xml')}">${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preload" href="${url('/assets/fonts/clash-600.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('/assets/style.css')}"><script>${JS_ACTIF}</script><script src="${url('/assets/site.js')}" defer></script></head>
<body>${lecture ? '<div class="lecture" aria-hidden="true"><i></i></div>' : ''}<div class="fond" aria-hidden="true"><i></i><i></i><i></i><i></i></div><a class="skip" href="#contenu">Aller au contenu</a>
<header class="top"><div class="wrap"><a class="logo" href="${url('/')}" aria-label="LUMIRA, accueil">LUMIRA<i></i></a>
<nav class="links" aria-label="Navigation principale">${nav}</nav>
<a class="cherche" href="${url('/recherche/')}" aria-label="Rechercher">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 22)}</a><a class="follow" href="${url(R.instagram)}" ${ext}>${I.insta(17)}Suivre</a>
<details class="menu"><summary aria-label="Menu">${svg('<path d="M4 8h16M4 16h16"/>', 24)}</summary><nav aria-label="Navigation mobile">${nav}</nav></details></div></header>
<main id="contenu">${corps}</main>
<footer><div class="wrap"><div class="foot"><div class="foot-a"><p class="logo big">LUMIRA<i></i></p><p class="foot-t">${t(R.pied_texte)}</p><a href="${url(R.instagram)}" ${ext}>${I.insta(26)}${t(R.instagram_nom)}</a><a href="${url(R.linkedin)}" ${ext}>${I.linkedin(26)}${t(R.linkedin_nom)}</a></div>
<nav class="foot-b" aria-label="Explorer"><p>Explorer</p>${nav}</nav><nav class="foot-b" aria-label="Informations"><p>Infos</p><a href="${url('/contact/')}">Contact</a><a href="${url('/recherche/')}">Rechercher</a><a href="${url('/rss.xml')}">Flux RSS</a><a href="${url('/mentions-legales/')}">Mentions légales</a><a href="${url('/confidentialite/')}">Confidentialité</a></nav></div>
<div class="foot-c"><span>${t(R.pied_copyright)}</span><a href="${url('/')}">lumiramedia.eu</a></div></div></footer></body></html>`;
  const file = route.endsWith('/') ? path.join(out, route, 'index.html') : path.join(out, route);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!noindex) pages.push(canon);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
copierMedias(path.join(root, 'media'), path.join(out, 'media'));
fs.writeFileSync(path.join(out, 'assets/neurones.svg'), svgNeurones());

// Accueil
// Récap vidéo de la semaine (lecteur vertical, chargé seulement au clic sur lecture)
const recap = (e, titre = 'Le récap en 30 secondes') => (url(e?.video_recap) ? `<section class="recap-s"><div class="wrap"><div class="recap reveal"><div class="recap-t"><p class="kicker">Vidéo</p><h2 class="h2">${t(titre)}</h2><p class="body">Les cinq actus de la semaine, les chiffres clés et une question pour tester ta mémoire. Musique originale LUMIRA.</p>${e.slug ? btn('Lire l’édition', `/actu/${e.slug}/`) : ''}</div><div class="tel"><video controls playsinline preload="metadata" poster="${url(e.video_affiche)}" src="${url(e.video_recap)}" aria-label="Récap vidéo : ${t(e.titre)}"></video><button type="button" class="lancer" aria-label="Lire le récap vidéo avec le son"><span>${svg('<path d="M8 5v14l11-7z" fill="currentColor"/>', 34)}</span><b>Regarder le récap</b><small>Environ 30 secondes · avec le son</small></button></div></div></div></section>` : '');
const A = P.accueil;
const VILLES = [['Paris', 'Europe/Paris'], ['Londres', 'Europe/London'], ['Berlin', 'Europe/Berlin'], ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles'], ['São Paulo', 'America/Sao_Paulo'], ['Le Cap', 'Africa/Johannesburg'], ['Dubai', 'Asia/Dubai'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']];
const villes = VILLES.map(([n, z]) => `<span class="city">${n}<time data-tz="${z}">--:--:--</time><i></i></span>`).join('');
const themes = A.themes.map((x) => `<span>${t(x)}</span><i></i>`).join('');
const defile = (x) => `<div class="track"><div>${x}</div><div aria-hidden="true">${x}</div></div>`;
page('/', {
  titre: 'LUMIRA · L’actu sport et musique qui reste', description: A.introduction, jsonld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'NewsMediaOrganization', name: 'LUMIRA', url: domaine + '/', logo: domaine + '/assets/icone-512.png', sameAs: [R.instagram, R.linkedin] }, { '@type': 'WebSite', name: 'LUMIRA', url: domaine + '/', inLanguage: 'fr' }] }, corps: `
<section class="hero"><div class="wrap"><p class="kicker">${t(A.surtitre)}</p><h1>${t(A.titre)} <em>${t(A.titre_accent)}</em></h1>${lead(A.introduction)}
<div class="row">${btn('Voir l’actu de la semaine', '/actu/')}${btn('Qui je suis', '/qui-je-suis/')}</div><div class="photo hero-img">${img(A.image, A.image_description, false)}</div></div></section>
<section class="clock" aria-label="L’heure dans le monde"><b><i></i>En direct</b><div class="scroll">${defile(villes)}</div></section>
${recap(editions.find((x) => x.video_recap), 'Le récap vidéo de la semaine')}
<section class="concept"><div class="wrap"><div class="tint center reveal"><p class="c-logo">LUMIRA ${I.arrow(34)} <em>L’actu qui reste</em></p><p class="body">${t(A.concept_texte)}</p>${btn('Découvrir l’actu', '/actu/')}</div></div></section>
<section class="methode"><div class="wrap"><p class="kicker">La méthode LUMIRA</p><h2 class="h2">Lire moins. Retenir plus.</h2><p class="body m-t">Chaque édition s’appuie sur des effets d’apprentissage bien connus en sciences cognitives, pour que l’actu de la semaine reste en tête.</p><div class="grid3">${[
  ['01', 'L’essentiel en 3 points', 'Le cerveau retient mieux de petits blocs : chaque actu se résume en trois idées et un chiffre clé.'],
  ['02', 'Voir pour comprendre', 'Texte et image ensemble se mémorisent mieux : frise de la semaine, visuels, vidéos, et bientôt des schémas 3D.'],
  ['03', 'Teste ta mémoire', 'Se poser une question fixe mieux que relire : chaque édition finit par un quiz, avec un rappel de la semaine d’avant.'],
].map(([n, h, x]) => `<div class="pilier reveal"><span class="m-n">${n}</span><h3 class="h3">${h}</h3><p class="body">${x}</p></div>`).join('')}</div></div></section>
${schemasNeuro()}
<section class="apercu"><div class="wrap"><div class="bar"><div><p class="kicker">L’actu de la semaine</p><h2 class="h2">${t(A.apercu_titre)}</h2></div>${btn('Toute l’actu', '/actu/')}</div>
<div class="grid3">${toutes.slice(0, 3).map((a) => carteMini(a, a.page || a.href || '/actu/', meta(a))).join('')}</div></div></section>
<section class="marquee" aria-label="Nos thèmes">${defile(themes)}</section>
<section class="end home"><div class="wrap"><div class="cta reveal"><p class="cta-k">Soutenez le média</p><h2>${t(A.soutien_titre)}</h2><p class="cta-t wide">${t(A.soutien_texte)}</p><div class="row mid">${pill(`Suivre ${R.instagram_nom}`, R.instagram, I.insta())}${pill('Suivre sur LinkedIn', R.linkedin, I.linkedin())}</div>
<p class="cta-i">${t(A.soutien_collaboration)}</p><div class="row mid"><a class="ghost" href="${url(R.instagram_dm)}" ${ext}>DM sur Instagram</a><a class="ghost" href="${url(R.linkedin)}" ${ext}>DM sur LinkedIn</a></div></div></div></section>`,
});

// Sommaire des éditions
const num = (i) => String(i + 1).padStart(2, '0');
page('/actu/', {
  titre: 'L’actu de la semaine · LUMIRA', description: P.actu.introduction, corps: `
${entete(P.actu.surtitre, P.actu.titre, lead(P.actu.introduction, 'muted'))}
<section class="sommaire"><div class="wrap"><p class="kicker">Le sommaire</p><h2 class="h2">Les éditions</h2><p class="body s-t">${t(P.actu.sommaire_texte)}</p>
${editions.map((e) => `<a class="cover reveal" href="${url(`/actu/${e.slug}/`)}"><div class="cover-a"><p class="cover-k">Édition de la semaine</p><h3>${t(e.titre)}</h3><p class="cover-r">${t(e.resume)}</p><span class="read">Lire l’édition</span></div><ol>${e.actus.map((a, i) => `<li><small>${[num(i), t(a.categorie), t(a.lieu_court || a.lieu)].join(' · ')}</small><b>${t(a.titre_court || a.titre)}</b></li>`).join('')}</ol></a>`).join('\n')}</div></section>
<section class="list"><div class="wrap"><p class="kicker">Le fil complet</p><h2 class="h2">Toutes les actualités</h2><div class="filtres" role="group" aria-label="Trier par univers">${FAMILLES.map(([k, n], i) => `<button type="button" data-filtre="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</div><div class="grid2 fil">${toutes.map((a) => carte(a)).join('\n')}</div></div></section>${cta(R.cta_texte)}`,
});

// Une page par édition
const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
function frise(e, liste) {
  const d0 = Date.parse(e.debut);
  if (Number.isNaN(d0)) return '';
  const jours = JOURS.map((j, i) => { const d = new Date(d0 + i * 864e5); return { j, n: d.getUTCDate(), actus: [] }; });
  liste.forEach((a, i) => { const k = Math.round((Date.parse(a.date) - d0) / 864e5); if (k >= 0 && k < 7) jours[k].actus.push([i + 1, a]); });
  return `<section class="frise-s"><div class="wrap"><div class="frise reveal"><p class="kicker">La semaine en un coup d’œil</p><ol>${jours.map((x) => `<li><span class="jour">${x.j} <b>${x.n}</b></span><div class="points">${x.actus.map(([n, a]) => `<a href="#actu-${n}" class="pt ${famille(a)}" title="${t(a.titre)}"><b>${n}</b><span>${t(a.titre_court || a.titre)}</span></a>`).join('')}</div></li>`).join('')}</ol><p class="legende"><i class="sport"></i>Sport <i class="musique"></i>Musique &#38; danse <i class="autre"></i>Culture &#38; société</p></div></div></section>`;
}
function quiz(e, precedente) {
  const prep = (q, tag) => { const ok = (q.choix || []).indexOf(q.reponse); return q.question && ok >= 0 ? { ...q, ok, tag } : null; };
  const qs = [...(e.quiz || []).map((q) => prep(q)), ...((precedente?.quiz || []).slice(0, 2).map((q) => prep(q, 'Rappel · semaine précédente')))].filter(Boolean);
  if (!qs.length) return '';
  return `<section class="quiz-s"><div class="wrap"><div class="quiz reveal" data-total="${qs.length}"><p class="kicker">Teste ta mémoire</p><h2 class="h2">${qs.length} questions pour tout retenir.</h2><p class="body">Répondre de mémoire fixe mieux une info que la relire : c’est l’effet test. Pas de note, juste ton cerveau qui travaille.</p><ol>${qs.map((q) => `<li class="q" data-ok="${q.ok}">${q.tag ? `<span class="tag">${q.tag}</span>` : ''}<p class="q-t">${t(q.question)}</p><div class="choix">${q.choix.map((c, i) => `<button type="button" data-i="${i}">${t(c)}</button>`).join('')}</div><p class="expl" hidden>${t(q.explication || '')}</p><details class="sol"><summary>Voir la réponse</summary><p><b>${t(q.reponse)}</b>. ${t(q.explication || '')}</p></details></li>`).join('')}</ol><p class="score" aria-live="polite"></p></div></div></section>`;
}
for (const [ei, e] of editions.entries()) {
  const liste = [...e.actus].sort(byDate).reverse();
  page(`/actu/${e.slug}/`, {
    titre: `${e.titre} · LUMIRA`, description: e.introduction, image: e.actus[0]?.image, corps: `
${entete('L’édition de la semaine', e.titre, lead(e.introduction, 'muted'))}${recap(e)}
${frise(e, liste)}<section class="list"><div class="wrap">${liste.length ? `<div class="grid2">${liste.map((a, i) => carte(a, i + 1)).join('\n')}</div>` : '<p class="body">Aucune actualité pour cette édition.</p>'}</div></section>${quiz(e, editions[ei + 1])}${navEditions(editions[ei + 1], editions[ei - 1])}${cta(R.cta_texte_edition)}`,
  });
}

const Q = P['qui-je-suis'];
page('/qui-je-suis/', {
  titre: 'Qui je suis · LUMIRA', description: Q.introduction, image: Q.image, corps: `
${entete(Q.surtitre, Q.titre, '', 'short')}<section class="bio"><div class="wrap"><div class="photo">${img(Q.image, Q.image_description, false)}</div><div>${lead(Q.introduction)}<p class="body">${t(Q.texte)}</p></div></div></section>
<section class="part"><div class="wrap"><div class="tint reveal"><p class="kicker">Partenariats &#38; collaborations</p><h2 class="h2">${t(Q.partenariat_titre)}</h2><p class="body">${t(Q.partenariat_texte)}</p>${btn('Écrire sur Instagram', R.instagram, ext)}</div></div></section>`,
});

const O = P['a-propos'];
page('/a-propos/', {
  titre: 'À propos · LUMIRA', description: O.introduction, image: O.image, corps: `
${entete(O.surtitre, O.titre, lead(O.introduction))}<section class="piliers"><div class="wrap">${lead(O.texte, 'muted')}<div class="grid3">${[[I.compass, 'L’essentiel', O.analyse], [I.sparkles, 'Voir pour comprendre', O.image_pilier], [I.globe, 'Retenir', O.voyage]].map(([ic, n, x]) => `<div class="pilier reveal"><span>${ic()}</span><h3 class="h3">${n}</h3><p class="body">${t(x)}</p></div>`).join('')}</div></div></section>
${schemasNeuro('Comment LUMIRA t’aide à retenir')}<section class="part"><div class="wrap"><div class="photo wide-img reveal">${img(O.image, O.image_description)}</div></div></section>${cta(R.cta_texte)}`,
});

// Articles, galerie et pages ajoutées depuis l'administration
const contenu = (x) => `<section class="libre"><div class="wrap">${url(x.image) ? `<div class="photo hero-img">${img(x.image, x.image_description, false)}</div>` : ''}<div class="prose">${blocs(x.blocs)}</div></div></section>`;
if (articles.length) {
  page('/articles/', {
    titre: 'Articles · LUMIRA', description: 'Les articles et récits de LUMIRA.', corps: `
${entete('À lire', 'Les articles.')}<section class="list"><div class="wrap"><div class="grid3">${articles.map((a) => carteMini(a, `/articles/${a.slug}/`, `<p class="meta"><b>${t(a.categorie)}</b><i></i><span>${dateFr(a.date)}</span></p>`)).join('')}</div></div></section>${cta(R.cta_texte)}`,
  });
}
for (const a of articles) {
  const infos = [a.auteur, dateFr(a.date)].filter(Boolean).map(t).join(' · ');
  page(`/articles/${a.slug}/`, { titre: `${a.titre} · LUMIRA`, description: a.introduction, image: a.image, corps: `<article>${entete(a.categorie, a.titre, `${lead(a.introduction, 'muted')}<p class="meta">${infos}</p>`)}${contenu(a)}</article>${cta(R.cta_texte)}` });
}
if (galerie.photos?.length || galerie.videos?.length) {
  page('/galerie/', {
    titre: 'Galerie · LUMIRA', description: galerie.introduction || 'Photos et vidéos de LUMIRA.', image: galerie.photos?.[0]?.image, corps: `
${entete(galerie.surtitre, galerie.titre, lead(galerie.introduction, 'muted'))}<section class="libre"><div class="wrap">${galerie.videos?.length ? `<div class="galerie">${galerie.videos.map(video).join('')}</div>` : ''}${galerie.photos?.length ? grillePhotos(galerie.photos) : ''}</div></section>${cta(R.cta_texte)}`,
  });
}
for (const p of libres) page(`/${p.slug}/`, { titre: `${p.titre} · LUMIRA`, description: p.introduction || p.titre, image: p.image, corps: `${entete(p.surtitre, p.titre, p.introduction ? lead(p.introduction, 'muted') : '')}${contenu(p)}` });

// Pages d'actu
const partage = (adresse, titre) => {
  const u = encodeURIComponent(adresse), tt = encodeURIComponent(titre);
  return `<div class="partage"><p>Partager</p><a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" ${ext}>LinkedIn</a><a href="https://wa.me/?text=${tt}%20${u}" ${ext}>WhatsApp</a><a href="https://x.com/intent/post?url=${u}&amp;text=${tt}" ${ext}>X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${u}" ${ext}>Facebook</a><button type="button" class="copier" data-lien="${esc(adresse)}">Copier le lien</button></div>`;
};
const paragraphes = (x) => String(x || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${t(p)}</p>`).join('');
for (const e of editions) {
  for (const a of e.actus) {
    const adresse = domaine + a.page;
    const autres = e.actus.filter((x) => x !== a);
    page(a.page, {
      titre: `${a.titre} · LUMIRA`, description: String(a.texte || '').slice(0, 160), image: a.image, type: 'article', lecture: true,
      jsonld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.titre, description: String(a.texte || '').slice(0, 300), image: [domaine + a.image], datePublished: a.date, dateModified: a.date, inLanguage: 'fr', mainEntityOfPage: adresse, author: { '@type': 'Person', name: R.linkedin_nom }, publisher: { '@type': 'Organization', name: 'LUMIRA', logo: { '@type': 'ImageObject', url: domaine + '/assets/icone-512.png' } }, citation: (a.sources || []).map((x) => x.lien) },
      corps: `<article class="actu-page">${entete(`${a.categorie} · ${a.lieu_court || a.lieu}`, a.titre, `<p class="meta-actu">${t(dateFr(a.date))} · <a href="${url(e.href || `/actu/${e.slug}/`)}">${t(e.titre)}</a></p>`)}
<section class="libre"><div class="wrap"><div class="photo hero-img">${img(a.image, a.titre, false)}</div>
<div class="actu-grille"><div class="prose">${paragraphes(a.texte)}${schema(a.schema)}${a.cles?.filter(Boolean).length ? `<div class="cles"><p>L’essentiel en 3 points</p><ol>${a.cles.filter(Boolean).slice(0, 3).map((c) => `<li>${t(c)}</li>`).join('')}</ol></div>` : ''}${url(a.video) ? video({ titre: 'Voir la vidéo', lien: a.video }) : ''}${a.sources?.length ? `<div class="sources"><p>Sources</p>${a.sources.filter((x) => url(x.lien)).map((x) => `<a class="chip" href="${url(x.lien)}" ${ext}>${t(x.media)}</a>`).join('')}</div>` : ''}</div>
<aside class="actu-cote">${a.chiffre?.valeur ? `<div class="gros-chiffre"><p>Le chiffre</p><b>${t(a.chiffre.valeur)}</b><span>${t(a.chiffre.legende)}</span></div>` : ''}${partage(adresse, a.titre)}<a class="btn" href="${url(`/actu/${e.slug}/`)}">Toute l’édition${I.arrow()}</a></aside></div></div></section></article>
<section class="list"><div class="wrap"><p class="kicker">Dans la même édition</p><h2 class="h2">À lire aussi</h2><div class="grid3 aussi">${autres.slice(0, 3).map((x) => carteMini(x, x.page, meta(x))).join('')}</div></div></section>${cta(R.cta_texte_edition)}`,
    });
  }
}
function navEditions(avant, apres) {
  if (!avant && !apres) return '';
  const lien = (x, sens) => (x ? `<a class="nav-ed ${sens}" href="${url(`/actu/${x.slug}/`)}"><small>${sens === 'prec' ? '← Semaine précédente' : 'Semaine suivante →'}</small><b>${t(x.titre)}</b></a>` : '<span></span>');
  return `<section class="nav-eds"><div class="wrap">${lien(avant, 'prec')}${lien(apres, 'suiv')}</div></section>`;
}

// Recherche (index lu par le navigateur, aucun service externe)
const indexRecherche = [
  ...editions.flatMap((e) => e.actus.map((a) => ({ t: a.titre, c: `${a.categorie} · ${a.lieu_court || a.lieu}`, d: dateFr(a.date), x: String(a.texte || '').slice(0, 220), u: base + a.page }))),
  ...articles.map((a) => ({ t: a.titre, c: `Article · ${a.categorie}`, d: dateFr(a.date), x: String(a.introduction || '').slice(0, 220), u: `${base}/articles/${a.slug}/` })),
];
fs.writeFileSync(path.join(out, 'recherche.json'), JSON.stringify(indexRecherche));
page('/recherche/', {
  titre: 'Rechercher · LUMIRA', description: 'Rechercher une actualité, un sport, un artiste ou un lieu dans LUMIRA.',
  corps: `${entete('Rechercher', 'Retrouver une actu.', lead('Un sport, un artiste, une ville, un événement : tapez un mot.', 'muted'))}<section class="list"><div class="wrap"><form class="recherche" role="search"><label for="q" class="sr">Rechercher</label><input id="q" type="search" placeholder="Ex. : Formule 1, danse, Strasbourg…" autocomplete="off" data-index="${url('/recherche.json')}"><span class="nb" aria-live="polite"></span></form><ol class="resultats"></ol></div></section>`,
});

// Contact
page('/contact/', {
  titre: 'Contact · LUMIRA', description: 'Écrire à LUMIRA : partenariats, collaborations, presse.',
  corps: `${entete('Contact', 'Parlons-en.', lead('Partenariat, collaboration, idée de sujet ou simple retour : la réponse arrive vite par message.', 'muted'))}<section class="list"><div class="wrap"><div class="grid3">
<a class="pilier contact reveal" href="${url(R.instagram_dm)}" ${ext}><span>${I.insta(22)}</span><h3 class="h3">Message Instagram</h3><p class="body">${t(R.instagram_nom)} : le plus rapide pour échanger.</p></a>
<a class="pilier contact reveal" href="${url(R.linkedin)}" ${ext}><span>${I.linkedin(22)}</span><h3 class="h3">LinkedIn</h3><p class="body">Pour les partenariats professionnels, écoles et entreprises.</p></a>
<a class="pilier contact reveal" href="${url('/qui-je-suis/')}"><span>${I.sparkles()}</span><h3 class="h3">Le projet</h3><p class="body">Découvrir le fondateur et la vision de LUMIRA.</p></a>
</div></div></section>${cta(R.cta_texte)}`,
});

// Pages légales
const legal = (route, titre, blocs) => page(route, { titre: `${titre} · LUMIRA`, description: titre, corps: `${entete('Informations', titre)}<section class="libre"><div class="wrap"><div class="prose legal">${blocs.map(([h, p]) => `<h2 class="h3">${h}</h2>${p.map((x) => `<p>${x}</p>`).join('')}`).join('')}</div></div></section>` });
legal('/mentions-legales/', 'Mentions légales', [
  ['Éditeur', [`LUMIRA est un média indépendant édité à titre personnel par ${t(R.linkedin_nom)}, directeur de la publication.`, `Contact : par message sur Instagram (<a href="${url(R.instagram)}" ${ext}>${t(R.instagram_nom)}</a>) ou sur <a href="${url(R.linkedin)}" ${ext}>LinkedIn</a>.`]],
  ['Hébergement', ['Site hébergé par GitHub Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.', 'Nom de domaine enregistré auprès d’OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.']],
  ['Contenus et propriété intellectuelle', ['Les textes, schémas et vidéos de LUMIRA sont protégés par le droit d’auteur. Toute reprise doit citer LUMIRA et renvoyer vers lumiramedia.eu.', 'Les photographies restent la propriété de leurs auteurs. Les sources de chaque actualité sont indiquées sous l’article et renvoient vers les médias d’origine.']],
  ['Signaler une erreur', ['Une information vous semble inexacte ? Écrivez-nous : nous corrigeons rapidement et indiquons la correction.']],
]);
legal('/confidentialite/', 'Confidentialité', [
  ['Aucun traceur', ['LUMIRA ne dépose aucun cookie, n’utilise aucun outil de mesure d’audience et ne revend aucune donnée. Les polices et les images sont hébergées sur le site lui-même.']],
  ['Vidéos YouTube et Vimeo', ['Les vidéos intégrées ne se chargent qu’au clic sur lecture. À ce moment, le service concerné peut collecter des données selon sa propre politique de confidentialité.']],
  ['Hébergement', ['Comme tout hébergeur, GitHub peut enregistrer l’adresse IP des visiteurs dans ses journaux techniques, selon sa déclaration de confidentialité.']],
  ['Vos droits', [`Si vous nous écrivez, vos messages servent uniquement à vous répondre. Conformément au RGPD, vous pouvez demander l’accès ou la suppression de ces échanges en nous écrivant sur Instagram (${t(R.instagram_nom)}).`]],
]);

// Flux RSS
const flux = editions.flatMap((e) => e.actus).sort(byDate).slice(0, 40);
fs.writeFileSync(path.join(out, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>LUMIRA</title><link>${esc(domaine)}/</link><description>${esc(R.pied_texte)}</description><language>fr</language><atom:link href="${esc(domaine)}/rss.xml" rel="self" type="application/rss+xml"/>
${flux.map((a) => `<item><title>${esc(a.titre)}</title><link>${esc(domaine + a.page)}</link><guid>${esc(domaine + a.page)}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate><category>${esc(a.categorie)}</category><description>${esc(a.texte)}</description></item>`).join('\n')}
</channel></rss>`);
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({ name: 'LUMIRA', short_name: 'LUMIRA', description: R.pied_texte, start_url: base + '/', scope: base + '/', display: 'standalone', background_color: '#0E0A14', theme_color: '#0E0A14', lang: 'fr', icons: [192, 512].map((n) => ({ src: `${base}/assets/icone-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

page('/404.html', {
  titre: 'Page introuvable · LUMIRA', description: 'Cette page n’existe pas.', noindex: true,
  corps: entete('Erreur 404', 'Cette page n’existe pas.', btn('Retour à l’accueil', '/')),
});
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${domaine}/sitemap.xml\n`);
console.log(`Site généré : ${pages.length} pages, ${toutes.length} actualités.`);
