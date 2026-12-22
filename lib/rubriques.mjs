// Rubriques de LUMIRA : mouvements, agenda, portraits, business, et le studio de partage.
import fs from 'node:fs';
import path from 'node:path';
import { FIGURES, poses, figureFixe, figureAnimee } from './figure.mjs';

export function creerRubriques(c) {
  const { t, esc, url, ext, btn, img, page, entete, lead, cta, blocs, video, dateFr, dossier, domaine, R, P, out, slugifier, partage, paragraphes, articles, svg, quiz } = c;
  const parDate = (a, b) => String(b.date).localeCompare(String(a.date));
  const mouvements = dossier('mouvements').sort(parDate).map((m) => ({ ...m, page: `/mouvements/${m.slug}/` }));
  const portraits = dossier('portraits').sort(parDate).map((p) => ({ ...p, page: `/portraits/${p.slug}/` }));
  // Vidéos de Fabio face caméra. Sans fichier ni lien, la page n'est pas publiée.
  const FORMATS = [['L’actu', 'Une nouvelle de la scène, et ce qu’elle change.'], ['L’histoire', 'Une date, un lieu, un geste qui naît.'], ['Le portrait', 'Une voix, une danse ou une figure, racontée comme une personne.']];
  const aVideo = (v) => url(v.video_fichier) || url(v.video_lien);
  const videos = dossier('videos').sort(parDate).filter((v) => { if (aVideo(v) || process.env.BROUILLONS) return true; console.warn(`Vidéo « ${v.titre} » masquée : ajoutez le fichier ou le lien.`); return false; }).map((v) => ({ ...v, page: `/videos/${v.slug}/` }));
  const histoires = dossier('histoires').sort((a, b) => (a.ordre || 9) - (b.ordre || 9)).map((h) => ({ ...h, page: `/histoire/${h.slug}/` }));
  const lire = (h) => `${Math.max(1, Math.round((h.chapitres || []).reduce((n, x) => n + `${x.titre} ${x.texte} ${x.retenir}`.split(/\s+/).length, 0) / 200))} min`;
  const business = dossier('business').sort(parDate).map((b) => ({ ...b, page: `/business/${b.slug}/` }));
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const jour = (d) => String(d || '').slice(0, 10);
  const agenda = dossier('agenda').map((e) => ({ ...e, debut: jour(e.debut), fin: jour(e.fin || e.debut), page: `/agenda/${e.slug}/` })).sort((a, b) => a.debut.localeCompare(b.debut));
  const aVenir = agenda.filter((e) => e.fin >= aujourdhui);

  for (const p of portraits) if (p.accord !== true) throw new Error(`Portrait « ${p.nom} » : cochez « J'ai son accord écrit » avant de le rendre visible.`);
  for (const m of mouvements) if (m.figure && !FIGURES[m.figure]) throw new Error(`Mouvement « ${m.titre} » : silhouette inconnue (${m.figure}).`);
  for (const e of agenda) if (!/^\d{4}-\d\d-\d\d$/.test(e.debut) || e.fin < e.debut) throw new Error(`Agenda « ${e.titre} » : dates à vérifier.`);

  const cls = (d) => `d-${slugifier(d || 'autre')}`;
  const scotch = (d, suite = '') => `<span class="scotch ${cls(d)}">${t(d)}</span>${suite ? `<span class="apres">${t(suite)}</span>` : ''}`;
  const etiquette = (d, suite) => `<p class="etiquette">${scotch(d, suite)}</p>`;
  const J = (d, o) => new Date(d).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' });
  const periode = (e) => (e.debut === e.fin ? J(e.debut, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `Du ${J(e.debut, { day: 'numeric', month: 'long' })} au ${J(e.fin, { day: 'numeric', month: 'long', year: 'numeric' })}`);

  // La scène : silhouette animée, ou vidéo si elle existe
  function scene(m, commandes = true) {
    if (url(m.video_fichier) || url(m.video_lien)) return `<div class="scene ${cls(m.discipline)} avec-video">${video({ titre: m.titre, lien: m.video_lien, fichier: m.video_fichier })}</div>`;
    if (!m.figure) return '';
    const n = poses(m.figure).length;
    return `<div class="scene ${cls(m.discipline)}">${figureAnimee(m.figure, t(m.titre))}${commandes ? `<div class="pas" role="group" aria-label="Voir le mouvement étape par étape"><button type="button" data-lire aria-pressed="true">En continu</button>${Array.from({ length: n }, (_, i) => `<button type="button" data-pose="${i}" aria-pressed="false" aria-label="Étape ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}</div>`;
  }
  const chrono = (m) => (m.figure ? `<div class="chrono">${poses(m.figure).map((_, i) => figureFixe(m.figure, i)).join('')}</div>` : img(m.video_affiche));
  const carteMouvement = (m) => `<a class="mvt ${cls(m.discipline)}" href="${url(m.page)}" data-disc="${slugifier(m.discipline)}">${chrono(m)}<div>${etiquette(m.discipline, m.style)}<h3>${t(m.titre)}</h3><p>${t(m.accroche)}</p></div></a>`;

  const ligneAgenda = (e) => `<li class="date ${cls(e.discipline)}" data-disc="${slugifier(e.discipline)}" data-ville="${slugifier(e.ville)}" data-fin="${e.fin}" data-lat="${Number(e.latitude) || ''}" data-lon="${Number(e.longitude) || ''}">
<time datetime="${e.debut}"><b>${J(e.debut, { day: 'numeric' })}</b><span>${J(e.debut, { month: 'short' })}</span></time>
<div class="date-t">${etiquette(e.discipline, e.ville)}<h3><a href="${url(e.page)}">${t(e.titre)}</a></h3><p class="ou">${t(e.lieu)} · ${t(periode(e))}<span class="km"></span></p><p>${t(e.description)}</p></div>
<div class="date-a">${url(e.lien_billets) ? `<a class="btn" href="${url(e.lien_billets)}" ${e.partenaire ? 'target="_blank" rel="noopener sponsored"' : ext}>Voir les billets</a>` : ''}${e.partenaire ? '<small>Lien partenaire</small>' : `<small>${t(e.lien_nom)}</small>`}</div></li>`;
  const filtre = (liste, cible) => { const d = [...new Set(liste.map((x) => x.discipline))]; return d.length > 1 ? `<div class="filtres" role="group" aria-label="Trier par discipline" data-cible="${cible}"><button type="button" data-filtre="tout" aria-pressed="true">Tout</button>${d.map((x) => `<button type="button" data-filtre="${slugifier(x)}" aria-pressed="false">${t(x)}</button>`).join('')}</div>` : ''; };
  const carteTexte = (a, k = a.categorie) => `<a class="papier" href="${url(a.page)}">${url(a.image) ? `<div class="papier-i">${img(a.image, a.image_description)}</div>` : ''}<p class="etiquette"><span class="apres">${t(k)}</span></p><h3>${t(a.titre)}</h3><p>${t(a.introduction)}</p></a>`;
  const cartePortrait = (p) => `<a class="portrait-c ${cls(p.discipline)}" href="${url(p.page)}"><div>${img(p.video_affiche || p.image, p.nom)}</div>${etiquette(p.discipline, p.ville)}<h3>${t(p.nom)}</h3><p>${t(p.geste)}</p></a>`;
  const LIRE = svg('<path d="M7 4v16l13-8z" fill="currentColor"/>', 26);
  const carteVideo = (v) => `<a class="video-c ${cls(v.discipline)}" href="${url(v.page)}" data-disc="${slugifier(v.discipline)}">${url(v.video_affiche) ? `<div class="video-i">${img(v.video_affiche)}${LIRE}</div>` : `<div class="video-i sans"><b>${t(v.titre)}</b>${LIRE}</div>`}${etiquette(v.discipline, v.format)}<h3>${t(v.titre)}</h3><p>${t(v.accroche)}</p></a>`;
  const branche = (h) => { const n = h.chapitres.length, filles = histoires.filter((x) => x.parent === h.slug);
    return `<div class="branche ${cls(h.discipline)}"><a class="br-g" href="${url(h.page)}"><h3>${t(h.titre)}</h3><p>${t(h.accroche)}</p><ol>${h.chapitres.filter((_, i) => i === 0 || i === n - 1 || i % 3 === 0).map((x) => `<li><b>${t(x.annee)}</b><span>${t(x.titre)}</span></li>`).join('')}</ol><span class="suite">Lire en ${lire(h)}</span></a>${filles.length ? `<ul class="br-f">${filles.map((x) => `<li><a href="${url(x.page)}"><b>${t(x.titre)}</b><span>${t(x.accroche)}</span></a></li>`).join('')}</ul>` : ''}</div>`; };
  const branches = () => `<div class="branches">${histoires.filter((h) => !h.parent).map(branche).join('')}</div>`;
  const lesArticles = articles.map((a) => ({ ...a, page: `/articles/${a.slug}/` }));
  const titreS = (h, lien, txt) => `<div class="titre-s"><h2>${t(h)}</h2>${lien ? `<a class="suite" href="${url(lien)}">${t(txt)}</a>` : ''}</div>`;
  const appelPortrait = `<div class="appel"><h2>Tu chantes, tu danses, tu tiens sur les mains ?</h2><p>Montre-nous un geste devant ta caméra. On le publie avec ton nom, tes dates et tes liens, uniquement avec ton accord écrit.</p>${btn('Proposer mon geste', R.instagram_dm, ext)}</div>`;

  // Accueil
  function accueil() {
    const A = P.accueil;
    const une = (A.une || []).map((x) => { const h = histoires.find((y) => y.slug === x); if (!h || !vivre(h)) throw new Error(`Accueil : « ${x} » doit être une histoire visible avec un lien à écouter ou à regarder.`); return h; });
    page('/', {
      titre: 'LUMIRA · Musique, danse, cirque', description: A.introduction,
      jsonld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'Organization', name: 'LUMIRA', url: domaine + '/', logo: domaine + '/assets/icone-512.png', sameAs: [R.instagram, R.linkedin] }, { '@type': 'WebSite', name: 'LUMIRA', url: domaine + '/', inLanguage: 'fr' }] },
      corps: `<section class="choisir"><div class="wrap"><h1>${t(A.titre)}</h1><p class="lead"><b>${t(A.titre_accent)}</b> ${t(A.introduction)}</p>
<div class="decouvre">${une.map((h) => { const v = vivre(h); return `<div class="${cls(h.discipline)}">${v.geste?.figure ? scene(v.geste, false) : ''}<h2><a href="${url(h.page)}">${t(h.nom_court)}</a></h2><ul><li><a href="${url(h.page)}"><b>L’histoire</b><span>${lire(h)} de lecture</span></a></li>${v.lignes}</ul></div>`; }).join('')}</div>
<div class="autres"><h2>Les autres styles</h2><dl>${THEMES.map((x) => `<div><dt><a href="${url(x.page)}">${t(x.d)}</a></dt><dd>${x.histoires.filter((h) => h.parent && !une.includes(h)).map((h) => `<a href="${url(h.page)}">${t(h.nom_court || sujet(h))}</a>`).join('')}</dd></div>`).join('')}</dl></div></div></section>
<section class="comprends"><div class="wrap">${titreS('Près de chez toi', '/carte/', 'Ouvrir la grande carte')}${carteVive({})}</div></section>
${videos.length ? `<section><div class="wrap">${titreS('Raconté face caméra', '/videos/', 'Toutes les vidéos')}<div class="videos">${videos.slice(0, 4).map(carteVideo).join('')}</div></div></section>` : ''}
${lesArticles.length ? `<section><div class="wrap">${titreS('À lire', '/articles/', 'Tous les articles')}<div class="papiers">${lesArticles.slice(0, 3).map((a) => carteTexte(a, a.discipline || a.categorie)).join('')}</div></div></section>` : ''}`,
    });
  }

  function pagesMouvements() {
    page('/mouvements/', { titre: 'Mouvements à apprendre · LUMIRA', description: 'Des gestes de musique, de danse et de cirque à essayer chez toi, avec leur histoire.', corps: `${entete('', 'Les mouvements.', lead('Choisis un geste. Tu en sauras l’essentiel en une minute, et tu pourras l’essayer tout de suite.', 'muted'))}<section><div class="wrap">${filtre(mouvements, '.mvt')}<div class="mvts">${mouvements.map(carteMouvement).join('')}</div></div></section>${cta(R.cta_texte)}` });
    for (const m of mouvements) {
      const dates = aVenir.filter((e) => e.discipline === m.discipline).slice(0, 3);
      const racontees = videos.filter((v) => v.mouvement === m.slug);
      const vus = portraits.filter((p) => p.mouvement === m.slug);
      const autres = mouvements.filter((x) => x !== m).slice(0, 3);
      page(m.page, {
        titre: `${m.titre} : l’apprendre et le comprendre · LUMIRA`, description: m.accroche, image: m.video_affiche, type: 'article', lecture: true,
        jsonld: { '@context': 'https://schema.org', '@type': 'HowTo', name: m.titre, description: m.accroche, inLanguage: 'fr', step: (m.etapes || []).map((e, i) => ({ '@type': 'HowToStep', position: i + 1, name: e.titre, text: e.texte })) },
        corps: `<article class="${cls(m.discipline)}"><section class="ouverture fiche"><div class="wrap"><div class="ouv-t">${etiquette(m.discipline, m.style)}<h1>${t(m.titre)}</h1>${lead(m.accroche)}<dl class="infos"><div><dt>Niveau</dt><dd>${t(m.niveau)}</dd></div><div><dt>Durée</dt><dd>${t(m.duree)}</dd></div><div><dt>Origine</dt><dd>${t(m.origine)}</dd></div></dl></div><div class="ouv-s">${scene(m)}</div></div></section>
<nav class="sauts" aria-label="Dans cette page"><div class="wrap"><a href="#comprends">Comprends</a><a href="#essaie">Essaie</a>${dates.length ? '<a href="#voir">Va le voir</a>' : ''}${m.metier ? '<a href="#vivre">Vis-en</a>' : ''}</div></nav>
<section id="comprends" class="comprends"><div class="wrap"><h2>Comprends</h2><div class="deux"><div class="prose">${paragraphes(m.comprendre)}${m.sources?.length ? `<p class="src">Sources : ${m.sources.filter((s) => url(s.lien)).map((s) => `<a href="${url(s.lien)}" ${ext}>${t(s.media)}</a>`).join(', ')}</p>` : ''}</div>${m.reperes?.length ? `<ol class="frise-m">${m.reperes.map((r) => `<li><b>${t(r.annee)}</b><span>${t(r.texte)}</span></li>`).join('')}</ol>` : ''}</div></div></section>
<section id="essaie"><div class="wrap"><h2>Essaie</h2><ol class="etapes">${(m.etapes || []).map((e, i) => `<li>${m.figure ? figureFixe(m.figure, i) : ''}<h3>${t(e.titre)}</h3><p>${t(e.texte)}</p></li>`).join('')}</ol>
<div class="reperes-3">${m.erreur ? `<div><h3>L’erreur fréquente</h3><p>${t(m.erreur)}</p></div>` : ''}${m.conseil ? `<div><h3>${m.conseil_auteur ? `Le conseil de ${t(m.conseil_auteur)}` : 'L’astuce'}</h3><p>${t(m.conseil)}</p></div>` : ''}${m.securite ? `<div><h3>Avant de commencer</h3><p>${t(m.securite)}</p></div>` : ''}</div></div></section>
${racontees.length ? `<section><div class="wrap"><h2>Raconté en vidéo</h2><div class="videos">${racontees.map(carteVideo).join('')}</div></div></section>` : ''}
${vus.length ? `<section><div class="wrap"><h2>Ils te le montrent</h2><div class="portraits">${vus.map(cartePortrait).join('')}</div></div></section>` : ''}
${dates.length ? `<section id="voir" class="nuit"><div class="wrap">${titreS('Va le voir', '/agenda/', 'Tout l’agenda')}<ol class="dates">${dates.map(ligneAgenda).join('')}</ol></div></section>` : ''}
${m.metier ? `<section id="vivre"><div class="wrap"><div class="vivre"><h2>Vis-en</h2><p>${t(m.metier)}</p>${url(m.metier_lien) ? btn('Lire le guide', m.metier_lien) : ''}</div></div></section>` : ''}
<section><div class="wrap">${partage(domaine + m.page, m.titre)}${titreS('Un autre geste', '/mouvements/', 'Tous les mouvements')}<div class="mvts">${autres.map(carteMouvement).join('')}</div></div></section></article>`,
      });
    }
  }

  const ics = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  function pagesAgenda() {
    page('/agenda/', { titre: 'Agenda musique, danse et cirque · LUMIRA', description: 'Spectacles, concerts, battles et festivals de musique, de danse et de cirque, avec le lieu et la billetterie officielle.', corps: `${entete('', 'Va le voir en vrai.', lead(`${compte()} concerts, spectacles, battles et festivals en France pour les quatre prochains mois.`, 'muted'))}<section><div class="wrap">${carteVive({})}</div></section><section class="nuit"><div class="wrap"><h2>Notre sélection</h2><ol class="dates">${aVenir.map(ligneAgenda).join('')}</ol></div></section><section><div class="wrap">${credits}</div></section><section><div class="wrap"><div class="appel"><h2>Tu organises un spectacle ou un battle ?</h2><p>Envoie-nous la date, le lieu et le lien de billetterie.</p>${btn('Proposer une date', R.instagram_dm, ext)}</div></div></section>` });
    for (const e of agenda) {
      const lies = mouvements.filter((m) => m.discipline === e.discipline).slice(0, 3);
      const lendemain = new Date(Date.parse(e.fin) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
      fs.mkdirSync(path.join(out, 'agenda'), { recursive: true });
      fs.writeFileSync(path.join(out, 'agenda', `${e.slug}.ics`), ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LUMIRA//Agenda//FR', 'BEGIN:VEVENT', `UID:${e.slug}@lumiramedia.eu`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${e.debut.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${lendemain}`, `SUMMARY:${ics(e.titre)}`, `LOCATION:${ics(`${e.lieu}, ${e.adresse}`)}`, `DESCRIPTION:${ics([e.horaires, e.lien_billets].filter(Boolean).join(' - '))}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
      page(e.page, {
        titre: `${e.titre}, ${e.ville} · LUMIRA`, description: e.description, image: e.image,
        jsonld: { '@context': 'https://schema.org', '@type': 'Event', name: e.titre, startDate: e.debut, endDate: e.fin, description: e.description, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: e.lieu, address: e.adresse }, url: domaine + e.page },
        corps: `<article class="${cls(e.discipline)}">${entete('', e.titre, `${etiquette(e.discipline, e.ville)}${e.fin < aujourdhui ? '<p class="note">Cet événement est passé.</p>' : ''}`)}<section><div class="wrap deux"><div><dl class="infos grandes"><div><dt>Quand</dt><dd>${t(periode(e))}${e.horaires ? `<br>${t(e.horaires)}` : ''}</dd></div><div><dt>Où</dt><dd>${t(e.lieu)}<br>${t(e.adresse)}</dd></div>${e.tarif ? `<div><dt>Tarif</dt><dd>${t(e.tarif)}</dd></div>` : ''}</dl></div><div class="prose"><p>${t(e.description)}</p><div class="actions">${url(e.lien_billets) ? btn('Voir les billets', e.lien_billets, e.partenaire ? 'target="_blank" rel="noopener sponsored"' : ext) : ''}<a class="btn-2" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${e.lieu}, ${e.adresse}`)}" ${ext}>Itinéraire</a><a class="btn-2" href="${url(`/agenda/${e.slug}.ics`)}" download>Ajouter au calendrier</a></div>${e.partenaire ? '<p class="note">Lien partenaire : LUMIRA peut toucher une commission.</p>' : ''}${e.verifie_le ? `<p class="note">Informations vérifiées le ${dateFr(e.verifie_le)}.</p>` : ''}</div></div></section>
${lies.length ? `<section><div class="wrap">${titreS('Avant d’y aller, essaie', '/mouvements/', 'Tous les mouvements')}<div class="mvts">${lies.map(carteMouvement).join('')}</div></div></section>` : ''}<section><div class="wrap">${partage(domaine + e.page, `${e.titre}, ${e.ville}`)}</div></section></article>`,
      });
    }
  }

  // Modèle « une histoire, puis les liens » : actif dès qu'une histoire a au moins un lien à écouter ou à regarder
  const CP = Object.fromEntries([['Musique', ['Écouter', 'de concerts', 'Les conservatoires et les scènes près de chez toi']], ['Danse', ['Regarder', 'de danse', 'Les écoles et salles de danse près de chez toi']], ['Cirque', ['Regarder', 'de cirque', 'Les lieux pour t’entraîner près de chez toi']]]);
  function vivre(h) {
    const liens = (h.ecouter || []).filter((x) => url(x.lien));
    if (!liens.length) return null;
    const [verbe, dates, ecoles] = CP[h.discipline], style = (EV.styles || []).indexOf(h.style_carte);
    if (h.style_carte && style < 0) throw new Error(`Histoire « ${h.titre} » : style de carte inconnu (${h.style_carte}).`);
    const gestes = [...new Set(h.chapitres.map((x) => x.mouvement))].map((x) => mouvements.find((m) => m.slug === x)).filter(Boolean);
    const i = PUB.disciplines.indexOf(h.discipline), siens = EVENTS.filter((e) => e[0] === i && (style < 0 || (e[12] || []).includes(style)));
    const mots = (h.mots_agenda || []).map(slugifier), a = (e) => e[8].map((x) => String(x).slice(0, 10)).find((x) => x >= aujourdhui);
    const reperes = mots.length ? siens.filter((e) => a(e) && mots.some((x) => `-${slugifier(e[1])}-`.includes(`-${x}-`))).sort((e, f) => a(e).localeCompare(a(f))).slice(0, 5) : [];
    const combien = `${siens.length.toLocaleString('fr-FR')} dates ${style < 0 ? dates : h.nom_court.toLowerCase()} en France`;
    const lienExt = (x) => (x.startsWith('/') ? '' : ext);
    const pas = [[url(liens[0].lien), verbe, `${t(liens[0].nom)}, sur ${t(liens[0].media.split(',')[0])}`, ext], ['#pratiquer', 'Pratiquer', gestes[0] ? `${t(gestes[0].titre)}, puis les lieux près de chez toi` : t(ecoles), ''], ['#carte', 'Y aller', combien, 'data-carte="dates"']];
    const porte = ([lien, nom, sous, attr], base = '') => `<li><a href="${lien.startsWith('#') ? base + lien : lien}" ${attr}><b>${nom}</b><span>${sous}</span></a></li>`;
    return {
      geste: gestes[0], lignes: pas.map((x) => porte(x, url(h.page))).join(''),
      portes: `<nav class="portes" aria-label="Vis-le"><ol>${pas.map((x) => porte(x)).join('')}</ol></nav>`,
      suite: `<section id="vivre" class="comprends"><div class="wrap"><h2>Maintenant, vis-le</h2>
<h3 class="t-bloc">${verbe}</h3><ul class="ecoute">${liens.map((x) => `<li><a href="${url(x.lien)}" ${ext}><b>${t(x.nom)}</b><span>${t(x.texte)}</span><small>${t(x.media)}</small></a></li>`).join('')}</ul>
<h3 class="t-bloc" id="pratiquer">Pratiquer</h3><div class="pratique">${gestes.length ? carteMouvement(gestes[0]) : ''}<div><p class="lead">${gestes.length ? 'Essaie ce geste chez toi, gratuitement. Puis trouve où continuer.' : 'Trouve où commencer.'}</p><a class="btn" href="#carte" data-carte="lieux">${t(ecoles)}</a></div></div>
<h3 class="t-bloc">Y aller</h3>${reperes.length ? `<ol class="evts">${reperes.map((e) => `<li><time datetime="${a(e)}">${J(a(e), { weekday: 'short', day: 'numeric', month: 'short' })}</time><div><h4>${t(e[1])}</h4><p>${t([e[2], e[5]].filter((x, k, l) => x && l.indexOf(x) === k).join(', '))}</p></div><a href="${url(e[9])}" ${lienExt(e[9])} aria-label="Infos : ${t(e[1])}">Infos</a></li>`).join('')}</ol><p class="note large">Et toutes les dates ${dates} sur la carte.</p>` : ''}${carteVive({ d: h.discipline, style })}</div></section>`,
    };
  }

  function pagesHistoires() {
    if (!histoires.length) return;
    page('/histoire/', { titre: 'Histoire de la musique, de la danse et du cirque · LUMIRA', description: 'L’histoire de la musique, de la danse et du cirque, racontée en quelques moments clés, avec les sources.', corps: `${entete('', 'D’où viennent nos gestes ?', lead('Trois grandes histoires, puis celles des styles. Chacune finit par un quiz.', 'muted'))}<section><div class="wrap">${branches()}</div></section>${lesArticles.length ? `<section><div class="wrap">${titreS('Pour aller plus loin', '/articles/', 'Tous les articles')}<div class="papiers">${lesArticles.slice(0, 6).map((a) => carteTexte(a, a.discipline || a.categorie)).join('')}</div></div></section>` : ''}` });
    for (const h of histoires) {
      const suite = lesArticles.filter((a) => a.histoire === h.slug);
      const autres = histoires.filter((x) => x !== h && (x.discipline === h.discipline || !x.parent)).sort((a, b) => (b.discipline === h.discipline) - (a.discipline === h.discipline));
      const V = vivre(h), film = videos.find((v) => v.histoire === h.slug);
      page(h.page, {
        titre: `${h.titre} en ${h.chapitres.length} moments · LUMIRA`, description: h.accroche, image: h.image, type: 'article', lecture: true,
        jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: h.titre, description: h.accroche, inLanguage: 'fr', author: { '@type': 'Person', name: R.linkedin_nom }, publisher: { '@type': 'Organization', name: 'LUMIRA' }, mainEntityOfPage: domaine + h.page },
        corps: `<article class="${cls(h.discipline)}">${entete('', h.titre, `${lead(h.accroche, 'muted')}<p class="note">${h.chapitres.length} moments, ${lire(h)} de lecture${V ? '' : ', puis un quiz'}</p>${film ? `<a class="geste" href="${url(film.page)}">${LIRE}<span><b>Regarde la vidéo</b>${t(film.titre)}</span></a>` : ''}`)}${V ? `<section class="portes-s"><div class="wrap">${V.portes}</div></section>` : ''}
<section class="recit"><div class="wrap"><nav class="recit-n" aria-label="Les moments"><ol>${h.chapitres.map((x, i) => `<li><a href="#m${i + 1}">${t(x.annee)}</a></li>`).join('')}</ol></nav><ol class="moments">${h.chapitres.map((x, i) => { const m = mouvements.find((y) => y.slug === x.mouvement); return `<li id="m${i + 1}"><p class="quand">${t(x.annee)}</p><h2>${t(x.titre)}</h2><div class="prose">${paragraphes(x.texte)}</div>${x.retenir ? `<p class="retenir"><b>À retenir</b> ${t(x.retenir)}</p>` : ''}${m ? `<a class="geste" href="${url(m.page)}">${m.figure ? figureFixe(m.figure, 1) : ''}<span><b>Essaie le geste</b>${t(m.titre)}, ${t(m.duree)}</span></a>` : ''}${x.sources?.length ? `<p class="src">Sources : ${x.sources.filter((y) => url(y.lien)).map((y) => `<a href="${url(y.lien)}" ${ext}>${t(y.media)}</a>`).join(', ')}</p>` : ''}</li>`; }).join('')}</ol></div></section>
${V ? V.suite : ''}${quiz(h)}${h.note ? `<section><div class="wrap"><p class="note large">${t(h.note)}</p></div></section>` : ''}
${suite.length ? `<section><div class="wrap">${titreS('Les articles liés', '/articles/', 'Tous les articles')}<div class="papiers">${suite.map((a) => carteTexte(a)).join('')}</div></div></section>` : ''}
<section><div class="wrap">${partage(domaine + h.page, h.titre)}${titreS('Continuer', '/histoire/', 'Toutes les histoires')}<div class="papiers">${autres.map((x) => `<a class="papier" href="${url(x.page)}"><h3>${t(x.titre)}</h3><p>${t(x.accroche)}</p></a>`).join('')}</div></div></section></article>`,
      });
    }
  }

  function pagesVideos() {
    page('/videos/', { titre: 'Vidéos musique, danse et cirque · LUMIRA', description: 'L’actu, l’histoire et le portrait de la musique, de la danse et du cirque, en vidéo.', corps: `${entete('', 'Une minute, face caméra.', lead('Fabio raconte la musique, la danse et le cirque. Trois formats, toujours courts.', 'muted'))}<section><div class="wrap"><dl class="formats">${FORMATS.map(([n, x]) => `<div><dt>${n}</dt><dd>${x}</dd></div>`).join('')}</dl></div></section><section><div class="wrap">${videos.length ? `${filtre(videos, '.video-c')}<div class="videos">${videos.map(carteVideo).join('')}</div>` : `<p class="vide">Les premières vidéos arrivent. En attendant, suis <a class="suite" href="${url(R.instagram)}" ${ext}>${t(R.instagram_nom)}</a>.</p>`}</div></section>${portraits.length ? `<section><div class="wrap">${titreS('Ils montrent leur geste')}<div class="portraits">${portraits.map(cartePortrait).join('')}</div></div></section>` : ''}<section><div class="wrap">${appelPortrait}</div></section>` });
    for (const v of videos) {
      const m = mouvements.find((x) => x.slug === v.mouvement);
      page(v.page, {
        titre: `${v.titre} · LUMIRA`, description: v.accroche, image: v.video_affiche, type: 'article',
        jsonld: url(v.video_affiche) && aVideo(v) ? { '@context': 'https://schema.org', '@type': 'VideoObject', name: v.titre, description: v.accroche, uploadDate: v.date, thumbnailUrl: domaine + v.video_affiche, ...(v.video_fichier ? { contentUrl: domaine + v.video_fichier } : { url: v.video_lien }) } : undefined,
        corps: `<article class="${cls(v.discipline)}"><section class="ouverture fiche"><div class="wrap"><div class="ouv-t">${etiquette(v.discipline, v.format)}<h1>${t(v.titre)}</h1>${lead(v.accroche)}${m ? btn('Essayer le geste', m.page) : ''}</div><div class="ouv-s vertical">${url(v.video_fichier) ? `<video controls playsinline preload="metadata"${url(v.video_affiche) ? ` poster="${url(v.video_affiche)}"` : ''} src="${url(v.video_fichier)}" aria-label="${t(v.titre)}"></video>` : url(v.video_lien) ? video({ titre: v.titre, lien: v.video_lien }) : `<div class="video-i sans"><b>Vidéo à tourner</b></div>`}</div></div></section>
${v.texte ? `<section class="comprends"><div class="wrap"><h2>À lire aussi</h2><div class="prose">${paragraphes(v.texte)}${v.sources?.length ? `<p class="src">Sources : ${v.sources.filter((x) => url(x.lien)).map((x) => `<a href="${url(x.lien)}" ${ext}>${t(x.media)}</a>`).join(', ')}</p>` : ''}</div></div></section>` : ''}
${m ? `<section><div class="wrap">${titreS('À ton tour')}<div class="mvts">${carteMouvement(m)}</div></div></section>` : ''}<section><div class="wrap">${partage(domaine + v.page, v.titre)}</div></section></article>`,
      });
    }
  }

  function pagesPortraits() {
    for (const p of portraits) {
      const m = mouvements.find((x) => x.slug === p.mouvement);
      page(p.page, {
        titre: `${p.nom} · LUMIRA`, description: `${p.nom}, ${p.role}, montre un geste : ${p.geste}.`, image: p.video_affiche || p.image, type: 'article',
        corps: `<article class="${cls(p.discipline)}"><section class="ouverture fiche"><div class="wrap"><div class="ouv-t">${etiquette(p.discipline, p.ville)}<h1>${t(p.nom)}</h1>${lead(p.role)}${p.phrase ? `<blockquote><p>${t(p.phrase)}</p></blockquote>` : ''}${p.liens?.length ? `<div class="actions">${p.liens.filter((l) => url(l.lien)).map((l) => `<a class="btn-2" href="${url(l.lien)}" ${ext}>${t(l.nom)}</a>`).join('')}</div>` : ''}</div><div class="ouv-s vertical">${url(p.video_fichier) ? `<video controls playsinline preload="metadata" poster="${url(p.video_affiche || p.image)}" src="${url(p.video_fichier)}" aria-label="Portrait vidéo de ${t(p.nom)}"></video>` : url(p.video_lien) ? video({ titre: p.nom, lien: p.video_lien }) : img(p.image, p.nom, false)}</div></div></section>
<section><div class="wrap"><div class="prose entretien">${(p.questions || []).map((q) => `<h2>${t(q.question)}</h2>${paragraphes(q.reponse)}`).join('')}</div></div></section>${m ? `<section><div class="wrap">${titreS('Son geste, à ton tour')}<div class="mvts">${carteMouvement(m)}</div></div></section>` : ''}<section><div class="wrap">${partage(domaine + p.page, p.nom)}</div></section></article>`,
      });
    }
  }

  // Carte des lieux : données publiques (donnees/lieux-publics.json) + fiches ajoutées à la main (content/lieux)
  const root = path.join(import.meta.dirname, '..');
  const PUB = JSON.parse(fs.readFileSync(path.join(root, 'donnees/lieux-publics.json'), 'utf8'));
  const fiches = dossier('lieux').filter((l) => PUB.disciplines.includes(l.discipline) && Number(l.latitude) && Number(l.longitude));
  const LIEUX = [...fiches.map((l) => [PUB.disciplines.indexOf(l.discipline), l.type || 'Lieu', l.titre, l.adresse || '', l.code_postal || '', l.ville, Number(l.latitude), Number(l.longitude), { texte: l.description || '', site: url(l.site) || '', sponsor: Boolean(l.partenaire) }]), ...PUB.lieux];
  const FOND = PUB.fond.map(([la, lo]) => `M${((lo + 5.3) * 41.2).toFixed(1)} ${((51.3 - la) * 60).toFixed(1)}h0`).join('');
  const X = (lo) => ((lo + 5.3) * 41.2).toFixed(1), Y = (la) => ((51.3 - la) * 60).toFixed(1);
  const enFrance = (l) => l[6] > 41 && l[6] < 51.5 && l[7] > -5.5 && l[7] < 10;
  const carte = (petite) => `<svg class="carte" viewBox="0 0 632 606" role="img" aria-label="Carte de France des lieux de musique, de danse et de cirque"><path class="fond" d="${FOND}"/>${PUB.disciplines.map((d, i) => `<path class="pts ${cls(d)}" data-disc="${slugifier(d)}" d="${LIEUX.filter((l) => l[0] === i && enFrance(l)).map((l) => `M${X(l[7])} ${Y(l[6])}h0`).join('')}"/>`).join('')}${petite ? '' : '<circle id="ici" r="15" cx="-50" cy="-50"/>'}</svg>`;
  const nLieux = LIEUX.length.toLocaleString('fr-FR');

  const EV = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'donnees/evenements.json'), 'utf8')); } catch { return { maj: '', evenements: [] }; } })();
  const EVENTS = [...aVenir.map((e) => [PUB.disciplines.indexOf(e.discipline), e.titre, e.lieu, e.adresse || '', '', e.ville, Number(e.latitude), Number(e.longitude), [e.debut > aujourdhui ? e.debut : aujourdhui], url(e.page), 0, 1, (EV.styles || []).includes(e.style) ? [EV.styles.indexOf(e.style)] : []]),
    ...EV.evenements.filter((e) => PUB.disciplines.includes(e.discipline) && url(e.lien) && !aVenir.some((x) => slugifier(x.ville) === slugifier(e.ville) && slugifier(x.titre) === slugifier(e.titre))).map((e) => [PUB.disciplines.indexOf(e.discipline), e.titre, e.lieu, e.adresse, e.cp, e.ville, e.la, e.lo, e.dates, url(e.lien), e.n, 0, e.styles || []])];
  const compte = (d) => EVENTS.filter((e) => !d || PUB.disciplines[e[0]] === d).length.toLocaleString('fr-FR');
  const compteL = (d) => LIEUX.filter((l) => !d || PUB.disciplines[l[0]] === d).length.toLocaleString('fr-FR');
  // Carte interactive (assets/site.js) : une par page
  const carteVive = ({ d = '', couche = 'dates', pleine = false, style = -1 }) => `<div class="mapx" id="carte" data-disc="${d ? slugifier(d) : ''}" data-couche="${couche}"${pleine ? ' data-pleine="1"' : ''}><form class="outils" role="search">${d ? '' : `<div class="filtres-c" role="group" aria-label="Choisir un thème"><button type="button" data-filtre="" aria-pressed="true">Tout</button>${PUB.disciplines.map((x) => `<button type="button" class="${cls(x)}" data-filtre="${slugifier(x)}" aria-pressed="false">${t(x)}</button>`).join('')}</div>`}<div class="filtres-c" role="group" aria-label="Que montrer"><button type="button" data-voir="dates" aria-pressed="${couche === 'dates'}">Les dates</button><button type="button" data-voir="lieux" aria-pressed="${couche === 'lieux'}">Où pratiquer</button></div><label>Ville ou code postal <input name="ou" type="search" autocomplete="off" placeholder="Ex. : Lyon ou 59000"></label><button type="submit" class="btn">Chercher</button><button type="button" class="btn-2" data-autour>Autour de moi</button><label class="pour-dates"${couche === 'lieux' ? ' hidden' : ''}>Quand <select name="quand"><option value="120">Dans les 4 mois</option><option value="7">Cette semaine</option><option value="31">Ce mois-ci</option></select></label>${!d || d === 'Musique' ? `<label class="pour-dates"${couche === 'lieux' ? ' hidden' : ''}>Style de musique <select name="style"><option value="">Tous</option>${(EV.styles || []).map((n, i) => `<option value="${i}"${i === style ? ' selected' : ''}>${t(n)}</option>`).join('')}</select></label>` : ''}</form>
<p class="etat-l" aria-live="polite">${compte(d)} dates et ${compteL(d)} lieux en France.</p><div class="mapx-g"><div class="mapx-c" role="region" aria-label="Carte interactive"><p>La carte arrive…</p></div><button type="button" class="mapx-a" aria-pressed="false">Agrandir</button><div class="mapx-d"><ol class="mapx-l evts"></ol><button type="button" class="btn-2 mapx-p" hidden>Voir plus</button></div></div></div>`;
  const credits = `<p class="note large">Dates : <a href="https://openagenda.com/" ${ext}>OpenAgenda</a>${EV.maj ? `, relevées le ${dateFr(EV.maj)}` : ''}. Fond de carte : <a href="https://geoservices.ign.fr/" ${ext}>IGN</a>. Lieux : <a href="https://equipements.sports.gouv.fr/" ${ext}>ministère des Sports</a> et <a href="https://www.data.gouv.fr/datasets/base-des-lieux-et-equipements-culturels-basilic" ${ext}>ministère de la Culture</a>, relevés le ${dateFr(PUB.maj)}. Licence Ouverte. Vérifie toujours l’horaire avant de te déplacer. Ta position reste sur ton appareil.</p>`;

  // Une page par thème : apprends-le (histoires, vidéo, articles), vis-le (gestes, puis carte des dates et des lieux)
  const THEMES = [['Musique', 'La musique'], ['Danse', 'La danse'], ['Cirque', 'Le cirque']].map(([d, nom]) => ({ d, nom, page: `/${slugifier(d)}/`, histoires: histoires.filter((h) => h.discipline === d).sort((a, b) => Boolean(a.parent) - Boolean(b.parent)), gestes: mouvements.filter((m) => m.discipline === d), vids: videos.filter((v) => v.discipline === d), arts: lesArticles.filter((a) => a.discipline === d) }));
  const sujet = (h) => h.titre.replace(/^L’histoire (du |de la |de l’)/, '').replace(/^./, (x) => x.toUpperCase());
  function pagesThemes() {
    fs.writeFileSync(path.join(root, 'dist/evenements.json'), JSON.stringify({ disciplines: PUB.disciplines, evenements: EVENTS }));
    for (const x of THEMES) {
      const v = x.vids[0], grande = x.histoires[0];
      page(x.page, { titre: `${x.nom} : apprends-la, vis-la · LUMIRA`.replace(/-la/g, x.nom.startsWith('Le ') ? '-le' : '-la'), description: `${x.nom} : son histoire en quelques minutes, les dates près de chez toi et des gestes gratuits pour commencer.`,
        corps: `<div class="${cls(x.d)}">${entete('', `${x.nom}.`, lead(grande?.accroche || '', 'muted'))}
<nav class="sauts" aria-label="Dans cette page"><div class="wrap"><a href="#apprends">Apprends-le</a><a href="#vis">Vis-le</a><a href="#carte">La carte</a></div></nav>
<section id="apprends" class="comprends"><div class="wrap"><h2>Apprends-le</h2><div class="${v ? 'vis' : ''}">${v ? carteVideo(v) : ''}<div><div class="papiers">${x.histoires.map((h) => carteTexte({ ...h, introduction: h.accroche }, `Histoire, ${lire(h)}`)).join('')}${x.arts.slice(0, 6).map((a) => carteTexte(a, 'Article')).join('')}</div></div></div></div></section>
<section id="vis" class="comprends"><div class="wrap"><h2>Vis-le</h2><h3 class="t-bloc">Les gestes, gratuits</h3><div class="mvts">${x.gestes.map(carteMouvement).join('')}</div>
<h3 class="t-bloc">Près de chez toi</h3>${carteVive({ d: x.d })}</div></section>
<section><div class="wrap"><div class="appel"><h2>Tu enseignes, tu organises ?</h2><p>Ton cours, ton école ou ta date n’y est pas : envoie-la, l’ajout est gratuit.</p>${btn('Proposer', '/contact/')}</div>${credits}</div></section></div>` });
    }
  }

  function pagesLieux() {
    fs.writeFileSync(path.join(root, 'dist/lieux.json'), JSON.stringify({ disciplines: PUB.disciplines, types: PUB.types, lieux: LIEUX }));
    page('/lieux/', { titre: 'Où jouer, danser et s’entraîner en France · LUMIRA', description: `${nLieux} lieux en France : conservatoires, scènes, écoles de danse, cirques et aires de street workout en accès libre.`, corps: `${entete('', 'Trouve où pratiquer.', lead(`${nLieux} lieux en France : conservatoires et scènes de concert, écoles de danse, cirques, aires de street workout.`, 'muted'))}
<section><div class="wrap">${carteVive({ couche: 'lieux' })}</div></section>
<section><div class="wrap"><div class="appel"><h2>Ton école ou ta salle n’y est pas ?</h2><p>Envoie-nous son nom, son adresse et son site. L’ajout est gratuit.</p>${btn('Proposer un lieu', '/contact/')}</div>${credits}</div></section>` });
  }

  function pageCarte() {
    page('/carte/', { titre: 'La carte : musique, danse et cirque en France · LUMIRA', description: `${compte()} dates et ${nLieux} lieux de musique, de danse et de cirque sur une carte de France interactive.`, corps: `<section class="page-carte"><div class="wrap"><h1>La carte.</h1>${carteVive({ pleine: true })}${credits}</div></section>` });
  }

  function pagesBusiness() {
    const B = P.business;
    page('/business/', { titre: 'Business : cours, lieux, spectacles et métiers · LUMIRA', description: B.introduction, corps: `${entete('', B.titre, lead(B.introduction, 'muted'))}<section><div class="wrap biz"><a class="biz-c" href="${url('/lieux/')}">${carte(true)}<span><b>Cours et lieux</b>${nLieux} adresses pour jouer, danser et t’entraîner</span></a><div><h2><a href="${url('/agenda/')}">Spectacles et événements</a></h2>${aVenir.length ? `<ul class="biz-d">${aVenir.slice(0, 4).map((e) => `<li class="${cls(e.discipline)}"><a href="${url(e.page)}"><b>${t(e.titre)}</b><span>${t(e.ville)}, ${t(periode(e))}</span></a></li>`).join('')}</ul>` : ''}${btn('Voir toutes les dates', '/agenda/')}</div></div></section><section><div class="wrap"><h2>En vivre</h2><div class="papiers">${business.map((a) => carteTexte(a)).join('')}</div></div></section><section class="nuit"><div class="wrap offres"><div><h2>${t(B.offres_titre)}</h2><p>${t(B.offres_texte)}</p>${btn('En parler', '/contact/')}</div><dl>${(B.offres || []).map((o) => `<div><dt>${t(o.titre)}</dt><dd>${t(o.texte)}</dd></div>`).join('')}</dl></div></section>` });
    for (const a of business) page(a.page, { titre: `${a.titre} · LUMIRA`, description: a.introduction, image: a.image, type: 'article', lecture: true, corps: `<article>${entete('', a.titre, `${lead(a.introduction, 'muted')}<p class="note">${[a.auteur, dateFr(a.date)].filter(Boolean).map(t).join(', ')}</p>`)}${c.contenu(a)}<section><div class="wrap">${partage(domaine + a.page, a.titre)}</div></section></article>` });
  }

  // Studio : textes prêts pour chaque réseau. Uniquement des contenus déjà publics, page non indexée.
  function studio() {
    const COULEUR = { danse: '#FF4F8B', musique: '#12C486', cirque: '#2F6BFF' };
    const mots = (...x) => x.filter(Boolean).map((m) => '#' + m.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')).join(' ');
    const fiches = [
      ...histoires.map((x) => ({ x, type: 'Histoire', titre: x.titre, accroche: x.accroche, points: x.chapitres.slice(0, 5).map((y) => `${y.annee} : ${y.titre}`), tags: mots('Histoire', x.discipline), poses: [], sous: `${x.chapitres.length} moments` })),
      ...mouvements.map((x) => ({ x, type: 'Mouvement', titre: x.titre, accroche: x.accroche, points: (x.etapes || []).map((e, i) => `${i + 1}. ${e.titre}`), tags: mots(x.discipline, x.style, x.titre), poses: poses(x.figure), sous: x.origine, video: x.video_fichier })),
      ...videos.map((x) => ({ x, type: 'Vidéo', titre: x.titre, accroche: x.accroche, points: [], tags: mots(x.discipline, x.format), poses: [], sous: x.format, video: x.video_fichier })),
      ...portraits.map((x) => ({ x, type: 'Portrait', titre: x.nom, accroche: `${x.nom}, ${x.role}, nous montre un geste : ${x.geste}.`, points: x.phrase ? [`« ${x.phrase} »`] : [], tags: mots(x.discipline, x.ville), poses: [], sous: x.geste, video: x.video_fichier })),
      ...aVenir.map((x) => ({ x, type: 'Agenda', titre: x.titre, accroche: x.description, points: [periode(x), `${x.lieu}, ${x.ville}`], tags: mots(x.discipline, x.ville), poses: [], sous: `${periode(x)}, ${x.ville}` })),
      ...[...business, ...articles.map((a) => ({ ...a, page: `/articles/${a.slug}/` }))].map((x) => ({ x, type: 'Article', titre: x.titre, accroche: x.introduction, points: [], tags: mots(x.categorie), poses: [], sous: x.categorie })),
    ];
    const texte = (f) => {
      const lien = domaine + f.x.page, corps = [f.titre, f.accroche, f.points.join('\n')].filter(Boolean).join('\n\n'), l = f.x.legendes || {};
      const x = `${f.titre}. ${f.accroche}`, max = 250; // un lien compte 23 caractères sur X
      return [
        ['Instagram', l.instagram || `${corps}\n\nLa suite : lien en bio.\n\n${f.tags} #LUMIRA`, 'https://www.instagram.com/'],
        ['TikTok', l.tiktok || `${f.titre}. ${f.accroche} ${f.tags} #LUMIRA`, 'https://www.tiktok.com/upload'],
        ['LinkedIn', l.linkedin || `${corps}\n\n${lien}\n\n${f.tags}`, `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(lien)}`],
        ['Facebook', l.facebook || `${corps}\n\n${lien}`, `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(lien)}`],
        ['X', l.x || `${x.length > max ? x.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : x}\n${lien}`, 'https://x.com/compose/post'],
      ];
    };
    page('/studio/', { titre: 'Studio de partage · LUMIRA', description: 'Textes et visuels prêts pour les réseaux.', noindex: true, corps: `${entete('', 'Studio.', lead('Choisis un contenu, récupère le visuel, copie le texte, ouvre le réseau. Sur téléphone, « Partager » envoie le visuel ou la vidéo directement à l’application.', 'muted'))}<section><div class="wrap studio">${fiches.map((f, i) => `<details${i ? '' : ' open'}><summary><small>${f.type}</small> ${t(f.titre)}</summary><div class="st-visuel" data-visuel="${esc(JSON.stringify({ titre: f.titre, sous: f.sous, poses: f.poses, mur: FIGURES[f.x.figure]?.mur, couleur: COULEUR[slugifier(f.x.discipline || '')] || '#FF4F8B', nom: f.x.slug }))}"${url(f.video) ? ` data-video="${url(f.video)}"` : ''}><button type="button" class="btn" data-png>Télécharger le visuel</button><button type="button" class="btn-2" data-partager hidden>Partager</button>${url(f.video) ? `<a class="btn-2" href="${url(f.video)}" download>Télécharger la vidéo</a>` : ''}</div><div class="st-textes">${texte(f).map(([n, x, l]) => `<div><h3>${n}</h3><textarea readonly rows="7" aria-label="Texte pour ${n}">${esc(x)}</textarea><div class="actions"><button type="button" class="btn-2" data-copie>Copier</button><a class="btn-2" href="${esc(l)}" ${ext}>Ouvrir ${n}</a></div></div>`).join('')}</div></details>`).join('')}</div></section>` });
  }

  const recherche = [
    ...histoires.flatMap((h) => h.chapitres.map((x, i) => ({ t: x.titre, c: `${h.titre} · ${x.annee}`, d: '', x: String(x.texte).slice(0, 220), u: `${h.page}#m${i + 1}` }))),
    ...mouvements.map((m) => ({ t: m.titre, c: `Mouvement · ${m.discipline}`, d: '', x: m.accroche, u: m.page })),
    ...aVenir.map((e) => ({ t: e.titre, c: `Agenda · ${e.ville}`, d: periode(e), x: String(e.description).slice(0, 220), u: e.page })),
    ...videos.map((v) => ({ t: v.titre, c: `Vidéo · ${v.format}`, d: dateFr(v.date), x: v.accroche, u: v.page })),
    ...portraits.map((p) => ({ t: p.nom, c: `Portrait · ${p.discipline}`, d: '', x: p.geste, u: p.page })),
    ...business.map((b) => ({ t: b.titre, c: `Business · ${b.categorie}`, d: dateFr(b.date), x: String(b.introduction).slice(0, 220), u: b.page })),
  ];
  const flux = [
    ...mouvements.map((m) => ({ titre: m.titre, page: m.page, date: m.date, categorie: m.discipline, texte: m.accroche })),
    ...videos.map((v) => ({ titre: v.titre, page: v.page, date: v.date, categorie: v.discipline, texte: v.accroche })),
    ...portraits.map((p) => ({ titre: p.nom, page: p.page, date: p.date, categorie: p.discipline, texte: p.geste })),
    ...business.map((b) => ({ titre: b.titre, page: b.page, date: b.date, categorie: 'Business', texte: b.introduction })),
  ];
  return { mouvements, recherche, flux, carteTexte, ecrire() { accueil(); pagesThemes(); pagesHistoires(); pagesMouvements(); pagesAgenda(); pagesLieux(); pageCarte(); pagesVideos(); pagesPortraits(); pagesBusiness(); studio(); } };
}
