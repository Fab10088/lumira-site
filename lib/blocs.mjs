// Blocs de contenu des articles et des pages ajoutées depuis l'administration.
// Tout texte est échappé : aucun HTML saisi dans le CMS n'est exécuté.
export function lienVideo(lien) {
  let u;
  try { u = new URL(String(lien ?? '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const hote = u.hostname.replace(/^(www|m)\./, '');
  let id = '';
  if (hote === 'youtu.be') id = u.pathname.split('/')[1];
  else if (hote === 'youtube.com') id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if (id && /^[\w-]{11}$/.test(id)) return { nom: 'YouTube', embed: `https://www.youtube-nocookie.com/embed/${id}` };
  const v = hote === 'vimeo.com' && u.pathname.match(/^\/(\d+)(?:\/(\w+))?/);
  return v ? { nom: 'Vimeo', embed: `https://player.vimeo.com/video/${v[1]}?dnt=1${v[2] ? `&h=${v[2]}` : ''}` } : null;
}

export function creerBlocs({ t, url, img, btn, ext }) {
  const paragraphes = (s) => String(s ?? '').split(/\r?\n\s*\r?\n/).filter((p) => p.trim())
    .map((p) => `<p>${t(p.trim()).replace(/\r?\n/g, '<br>')}</p>`).join('');
  const legende = (s) => (s ? `<figcaption>${t(s)}</figcaption>` : '');
  const photo = (p) => (url(p.image) ? `<figure><div class="photo">${img(p.image, p.description || p.legende)}</div>${legende(p.legende)}</figure>` : '');

  function video({ titre, lien, fichier, legende: l }) {
    const v = lienVideo(lien);
    if (v) return `<figure><a class="video" href="${url(lien)}" data-embed="${t(v.embed)}" data-titre="${t(titre || 'Vidéo')}" ${ext}><b>${t(titre || 'Lire la vidéo')}</b><small>La lecture charge ${v.nom}</small></a>${legende(l)}</figure>`;
    if (url(fichier)) return `<figure><video controls preload="metadata" playsinline src="${url(fichier)}" aria-label="${t(titre || 'Vidéo')}"></video>${legende(l || titre)}</figure>`;
    return url(lien) ? `<p><a class="chip" href="${url(lien)}" ${ext}>${t(titre || 'Voir la vidéo')}</a></p>` : '';
  }

  const galerie = (photos) => `<div class="galerie">${(photos || []).map(photo).join('')}</div>`;
  const rendus = {
    texte: (b) => paragraphes(b.texte),
    titre: (b) => `<h2 class="h2">${t(b.titre)}</h2>`,
    citation: (b) => `<blockquote>${paragraphes(b.texte)}${b.auteur ? `<cite>${t(b.auteur)}</cite>` : ''}</blockquote>`,
    image: photo,
    galerie: (b) => galerie((b.photos || []).map((image) => ({ image }))),
    video,
    bouton: (b) => (url(b.lien) ? `<p>${btn(b.texte, b.lien, /^https?:/i.test(b.lien) ? ext : '')}</p>` : ''),
  };
  const blocs = (liste) => (liste || []).map((b) => (Object.hasOwn(rendus, b._block) ? rendus[b._block](b) : '')).join('\n');
  return { blocs, video, galerie };
}
