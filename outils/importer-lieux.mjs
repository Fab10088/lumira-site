// Met à jour donnees/lieux-publics.json à partir des bases ouvertes de l'État (Licence Ouverte 2.0).
// À lancer à la main, une ou deux fois par an : node outils/importer-lieux.mjs
import fs from 'node:fs';
import path from 'node:path';
const sortie = path.join(import.meta.dirname, '..', 'donnees', 'lieux-publics.json');
const lire = async (u) => { for (let i = 0; ; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${r.status} ${u.slice(0, 90)}`); return await r.json(); } catch (e) { if (i === 2) throw e; await new Promise((k) => setTimeout(k, 1500 * (i + 1))); } } };
const parLots = async (n, f, k = 3) => { const out = []; for (let i = 0; i < n; i += k) out.push(...(await Promise.all(Array.from({ length: Math.min(k, n - i) }, (_, j) => f(i + j)))).flat()); return out; };
const nom = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s\-'’(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Du|Des|La|Le|Les|Et|À|Au|Aux|En)(?= )/g, (m) => m.toLowerCase()); return s; };
const SPORT = 'https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es/records?';
const sport = async (where) => { const u = (o) => SPORT + new URLSearchParams({ select: 'inst_numero,inst_nom,inst_adresse,inst_cp,new_name,equip_coordonnees', where, order_by: 'equip_numero', limit: 100, offset: o }); const un = await lire(u(0)); return [...un.results, ...await parLots(Math.ceil(un.total_count / 100) - 1, async (i) => (await lire(u((i + 1) * 100))).results)]; };
const CULTURE = 'https://tabular-api.data.gouv.fr/api/resources/dced78ee-0823-4b61-86e6-57717308d4e4/data/?';
const culture = async (valeur, champ = 'Type équipement ou lieu__exact') => { const u = (p) => CULTURE + new URLSearchParams({ [champ]: valeur, page_size: 50, page: p }); const un = await lire(u(1)); return [...un.data, ...await parLots(Math.ceil(un.meta.total / 50) - 1, async (i) => (await lire(u(i + 2))).data)]; };

const danse = await sport('equip_type_name="Salle de danse" and (inst_nom like "danse" or inst_nom like "ballet" or inst_nom like "choregraphique")');
const rue = await sport('equip_type_name="Aire de fitness/street workout" and equip_acc_libre="true"');
const conserv = await culture('Conservatoire'), operas = await culture('Opéra');
const LABEL = 'Label et appellation__contains';
const scenes = await culture('usiques actuelles', LABEL), ccn = await culture('horégraphique', LABEL), poles = await culture('irque', LABEL);
const cirques = [...await sport('inst_nom like "cirque" or equip_nom like "cirque"')].filter((x) => /[ée]cole de cirque|salle de cirque|arts du cirque|chapiteau|latitude cirque/i.test(x.inst_nom + ' ' + x.equip_nom));
const hiver = (await culture("Cirque d'Hiver", 'Nom__contains')).filter((x) => x.Domaine !== 'Patrimoine');
const vus = new Set(), lieux = [];
const ajouter = (d, type, n, adresse, cp, ville, la, lo) => { if (!la || !lo || !ville || !n) return; const k = `${d}|${n.toLowerCase()}|${ville.replace(/ \d+e?r? Arrondissement$/i, '')}|${String(adresse).toLowerCase()}`; if (vus.has(k)) return; vus.add(k); lieux.push([d, type, nom(n), nom(String(adresse || '').replace(/\(.*$/, '')), String(cp || ''), nom(ville).replace(/ \d+e?r? Arrondissement$/i, ''), +Number(la).toFixed(4), +Number(lo).toFixed(4)]); };
for (const x of conserv) ajouter(0, 0, x.Nom, x.Adresse, x['Code Postal'], x.libelle_geographique, x.Latitude, x.Longitude);
for (const x of operas) ajouter(0, 1, x.Nom, x.Adresse, x['Code Postal'], x.libelle_geographique, x.Latitude, x.Longitude);
const scolaire = /primaire|maternelle|[ée]l[ée]mentaire|coll[èe]ge|lyc[ée]e|groupe scolaire/i; // salles fermées au public
for (const [liste, d, type] of [[scenes, 0, 4], [ccn, 1, 5], [[...poles, ...hiver], 2, 6]]) for (const x of liste) ajouter(d, type, String(x.Nom).replace(/_x000D_/g, ' '), x.Adresse, x['Code Postal'], x.libelle_geographique, x.Latitude, x.Longitude);
for (const x of cirques) ajouter(2, 6, x.inst_nom, x.inst_adresse, x.inst_cp, x.new_name, x.equip_coordonnees?.lat, x.equip_coordonnees?.lon);
for (const x of danse) if (!scolaire.test(x.inst_nom)) ajouter(1, 2, x.inst_nom, x.inst_adresse, x.inst_cp, x.new_name, x.equip_coordonnees?.lat, x.equip_coordonnees?.lon);
for (const x of rue) ajouter(2, 3, x.inst_nom, x.inst_adresse, x.inst_cp, x.new_name, x.equip_coordonnees?.lat, x.equip_coordonnees?.lon);
// Fond de carte : un point par carré d'environ 15 km où se trouve au moins une commune
const pas = 0.135, cases = new Set();
for (const c of await lire('https://geo.api.gouv.fr/communes?fields=centre&format=json')) { const [lo, la] = c.centre?.coordinates || []; if (la > 41 && la < 51.5 && lo > -5.5 && lo < 10) cases.add(`${Math.round(la / pas)},${Math.round(lo / (pas * 1.45))}`); }
const fond = [...cases].map((s) => { const [a, b] = s.split(',').map(Number); return [+(a * pas).toFixed(3), +(b * pas * 1.45).toFixed(3)]; });
fs.writeFileSync(sortie, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), disciplines: ['Musique', 'Danse', 'Cirque'], types: ['Conservatoire', 'Opéra', 'École ou salle de danse', 'Aire de fitness ou street workout', 'Scène de concert', 'Centre chorégraphique', 'Lieu de cirque'], fond, lieux }) + '\n');
console.log(`${lieux.length} lieux :`, [0, 1, 2].map((d) => lieux.filter((l) => l[0] === d).length).join(' / ') , `| fond ${fond.length} points`);
