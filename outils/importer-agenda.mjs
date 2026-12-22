// Récupère les événements publics de musique, de danse et de cirque des 4 prochains mois (OpenAgenda, Licence Ouverte).
// Lancé chaque nuit par GitHub avant la publication, ou à la main : node outils/importer-agenda.mjs
import fs from 'node:fs';
import path from 'node:path';
const sortie = path.join(import.meta.dirname, '..', 'donnees', 'evenements.json');
const API = 'https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets/evenements-publics-openagenda/records?';
const lire = async (u) => { for (let i = 0; ; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${r.status}`); return await r.json(); } catch (e) { if (i === 2) throw e; await new Promise((k) => setTimeout(k, 1500 * (i + 1))); } } };
const cherche = (titre, cles) => '(' + [...titre.map((m) => `title_fr like "${m}"`), ...cles.map((m) => `keywords_fr like "${m}"`)].join(' or ') + ')';
const THEMES = [
  ['Danse', cherche(['danse', 'ballet', 'bal', 'breaking', 'breakdance'], ['danse', 'ballet', 'breaking'])],
  ['Cirque', cherche(['cirque', 'circassien', 'acrobatie', 'street workout', 'calisthenics', 'calisthénie'], ['cirque', 'street workout'])],
  ['Musique', cherche(['concert', 'chorale', 'chant', 'opéra', 'karaoké', 'chœur', 'récital', 'rock', 'jazz', 'électro', 'techno', 'rap', 'soul', 'symphonique'], ['concert', 'chorale', 'chant', 'opéra', 'musique', 'rock', 'pop', 'jazz', 'soul', 'rnb', 'funk', 'électro', 'electro', 'techno', 'rap', 'chanson'])],
];
// Styles repérés dans le titre et les mots-clés. L'ordre sert de numéro : ajouter à la fin.
const STYLES = [['Pop, rock', /\b(pop|rock|punk|metal|métal|folk)\b/i], ['Soul, RnB, funk', /\b(soul|rnb|r&b|r'?n'?b|funk|gospel)\b/i], ['Rap', /\b(rap|hip[- ]?hop)\b/i], ['Électro', /[ée]lectro|techno|\bhouse\b|\bdj\b/i], ['Jazz, blues', /jazz|blues|swing/i], ['Classique, opéra', /classique|symphoni|op[ée]ra|baroque|philharmoni|r[ée]cital|quatuor/i], ['Chanson', /chanson|vari[ée]t[ée]/i]];
const HORS = /don du sang|randonn|sentier|exposition|conf[ée]rence/i;
const BASE = 'lastdate_end >= now() and firstdate_begin <= now(days=+120) and location_countrycode="FR"';
const champs = 'uid,canonicalurl,title_fr,keywords_fr,status,timings,registration,location_name,location_address,location_postalcode,location_city,location_coordinates';
const json = (s, d) => { try { return typeof s === 'string' ? JSON.parse(s) : s ?? d; } catch { return d; } };
const propre = (s, n = 140) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const casse = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s);
const lien = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && !AFFILIES.test(u.hostname) ? u.href : ''; } catch { return ''; } };
// Liens de commission d'autres sites : on renvoie plutôt vers la page de l'événement
const AFFILIES = /awin1|awin\.com|tradedoubler|kwanko|effiliation|tradetracker|zanox/i;
const maintenant = Date.now(), limite = maintenant + 120 * 864e5, vus = new Map();
for (const [discipline, filtre] of THEMES) {
  const u = (o) => API + new URLSearchParams({ select: champs, where: `${BASE} and ${filtre}`, order_by: 'uid', limit: 100, offset: o });
  const un = await lire(u(0)), lignes = [...un.results];
  for (let o = 100; o < un.total_count; o += 300) lignes.push(...(await Promise.all([o, o + 100, o + 200].filter((x) => x < un.total_count).map((x) => lire(u(x))))).flatMap((r) => r.results));
  for (const x of lignes) {
    const statut = json(x.status, {})?.id, c = x.location_coordinates;
    if (statut === 4 || statut === 6 || !c || !x.location_city || !x.title_fr || HORS.test(x.title_fr)) continue; // reporté ou annulé
    const dates = json(x.timings, []).filter((d) => Date.parse(d.end) > maintenant && Date.parse(d.begin) < limite).map((d) => d.begin.slice(0, 16)).sort();
    if (!dates.length) continue;
    const titre = propre(x.title_fr), ville = casse(propre(x.location_city, 60)), cle = `${titre.toLowerCase()}|${ville.toLowerCase()}`;
    const deja = vus.get(cle);
    if (deja) { if (deja.discipline === discipline) deja.dates = [...new Set([...deja.dates, ...dates])].sort(); continue; }
    const billets = json(x.registration, []).map?.((r) => (r.type === 'link' ? lien(r.value) : '')).find(Boolean);
    vus.set(cle, { discipline, titre, lieu: propre(x.location_name, 90), adresse: propre(x.location_address, 120), cp: propre(x.location_postalcode, 5), ville, la: +c.lat.toFixed(4), lo: +c.lon.toFixed(4), dates, styles: discipline === 'Musique' ? STYLES.flatMap(([, r], i) => (r.test(`${titre} ${[].concat(x.keywords_fr || []).join(' ')}`) ? [i] : [])) : [], lien: billets || lien(x.canonicalurl) });
  }
}
// Même ville, même première date et titre contenu dans l'autre : on garde celui qui a le plus de dates
const cle = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const parJour = new Map();
for (const e of vus.values()) { const k = `${cle(e.ville)}|${e.dates[0]}`; if (!parJour.has(k)) parJour.set(k, []); parJour.get(k).push(e); }
const uniques = [...parJour.values()].flatMap((g) => g.sort((a, b) => b.dates.length - a.dates.length).filter((e, i) => !g.slice(0, i).some((f) => { const [x, y] = [cle(e.titre), cle(f.titre)]; return Math.min(x.length, y.length) > 7 && (x.includes(y) || y.includes(x)); })));
const evenements = uniques.map((e) => ({ ...e, dates: e.dates.slice(0, 12), n: e.dates.length })).sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
if (evenements.length < 50) throw new Error(`Seulement ${evenements.length} événements : ancien fichier conservé.`);
fs.writeFileSync(sortie, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), styles: STYLES.map(([n]) => n), evenements }) + '\n');
console.log(STYLES.map(([n], i) => `${n} ${evenements.filter((e) => e.styles.includes(i)).length}`).join(', '));
console.log(`${evenements.length} événements :`, THEMES.map(([d]) => `${d} ${evenements.filter((e) => e.discipline === d).length}`).join(', '));
