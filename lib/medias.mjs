// Copie les médias vers le site publié : types autorisés uniquement, et sans métadonnées
// (position GPS, modèle d'appareil…) pour les JPEG, PNG, WebP, MP4 et MOV.
import fs from 'node:fs';
import path from 'node:path';

const AUTORISES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.mp4', '.webm', '.mov']);
const MAX_MO = 95; // GitHub refuse les fichiers de plus de 100 Mo

function orientationExif(seg) {
  if (seg.toString('latin1', 4, 10) !== 'Exif\0\0') return 1;
  const b = seg.subarray(10);
  const le = b.toString('latin1', 0, 2) === 'II';
  const u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o));
  const u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
  try {
    const ifd = u32(4);
    for (let i = 0; i < u16(ifd); i++) {
      const e = ifd + 2 + i * 12;
      if (u16(e) === 0x0112) return u16(e + 8);
    }
  } catch { /* EXIF illisible : on le retire simplement */ }
  return 1;
}

export function nettoyerJpeg(b) {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) throw new Error('JPEG invalide');
  const parts = [];
  let o = 2;
  let orientation = 1;
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff) throw new Error('JPEG invalide');
    const m = b[o + 1];
    if (m === 0xff) { o++; continue; }
    if (m === 0xd9) break;
    const fin = o + 2 + b.readUInt16BE(o + 2);
    const seg = b.subarray(o, fin);
    if (m === 0xe1) {
      const r = orientationExif(seg);
      if (r >= 2 && r <= 8) orientation = r;
    } else if (!((m >= 0xe3 && m <= 0xed) || m === 0xef || m === 0xfe || (m === 0xe2 && !seg.toString('latin1', 4, 15).startsWith('ICC_PROFILE')))) parts.push(seg);
    o = fin;
    if (m === 0xda) {
      const debut = o;
      while (o + 1 < b.length && !(b[o] === 0xff && b[o + 1] !== 0 && b[o + 1] !== 0xff && !(b[o + 1] >= 0xd0 && b[o + 1] <= 0xd7))) o++;
      parts.push(b.subarray(debut, o));
    }
  }
  const tete = [Buffer.from([0xff, 0xd8])];
  // On garde seulement le sens de la photo, sinon les portraits de téléphone s'affichent couchés.
  if (orientation !== 1) tete.push(Buffer.from([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]));
  return Buffer.concat([...tete, ...parts, Buffer.from([0xff, 0xd9])]);
}

export function nettoyerPng(b) {
  if (b.toString('latin1', 1, 4) !== 'PNG') throw new Error('PNG invalide');
  const parts = [b.subarray(0, 8)];
  for (let o = 8; o + 12 <= b.length;) {
    const fin = o + 12 + b.readUInt32BE(o);
    const type = b.toString('latin1', o + 4, o + 8);
    if (!['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'].includes(type)) parts.push(b.subarray(o, fin));
    o = fin;
    if (type === 'IEND') break;
  }
  return Buffer.concat(parts);
}

export function nettoyerWebp(b) {
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') throw new Error('WebP invalide');
  const parts = [Buffer.from(b.subarray(0, 12))];
  for (let o = 12; o + 8 <= b.length;) {
    const n = b.readUInt32LE(o + 4);
    const fin = o + 8 + n + (n % 2);
    const type = b.toString('latin1', o, o + 4);
    const seg = Buffer.from(b.subarray(o, fin));
    if (type === 'VP8X') seg[8] &= ~0x0c;
    if (type !== 'EXIF' && type !== 'XMP ') parts.push(seg);
    o = fin;
  }
  const r = Buffer.concat(parts);
  r.writeUInt32LE(r.length - 8, 4);
  return r;
}

// MP4/MOV : les blocs de métadonnées sont effacés sur place, la vidéo elle-même ne bouge pas.
export function nettoyerMp4(src) {
  const b = Buffer.from(src);
  const parcourir = (o, limite) => {
    while (o + 8 <= limite) {
      let n = b.readUInt32BE(o);
      let tete = 8;
      const type = b.toString('latin1', o + 4, o + 8);
      if (n === 1 && o + 16 <= limite) { n = Number(b.readBigUInt64BE(o + 8)); tete = 16; }
      if (n === 0) n = limite - o;
      if (n < tete || o + n > limite) throw new Error('MP4 invalide');
      if (type === 'moov' || type === 'trak') parcourir(o + tete, o + n);
      else if (['udta', 'meta', 'uuid'].includes(type)) {
        b.write('free', o + 4, 'latin1');
        b.fill(0, o + tete, o + n);
      }
      o += n;
    }
  };
  parcourir(0, b.length);
  return b;
}

const NETTOYER = { '.jpg': nettoyerJpeg, '.jpeg': nettoyerJpeg, '.png': nettoyerPng, '.webp': nettoyerWebp, '.mp4': nettoyerMp4, '.mov': nettoyerMp4 };

export function copierMedias(src, dest) {
  for (const f of fs.readdirSync(src, { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || f.name.startsWith('.')) continue;
    const de = path.join(f.parentPath, f.name);
    const rel = path.relative(src, de);
    const ext = path.extname(f.name).toLowerCase();
    if (!AUTORISES.has(ext)) { console.warn(`Fichier ignoré (type non autorisé) : ${rel}`); continue; }
    const brut = fs.readFileSync(de);
    if (brut.length > MAX_MO * 1048576) { console.warn(`Fichier ignoré (plus de ${MAX_MO} Mo) : ${rel}`); continue; }
    let propre = brut;
    try {
      if (NETTOYER[ext]) propre = NETTOYER[ext](brut);
    } catch (e) { console.warn(`Fichier ignoré (${e.message}) : ${rel}`); continue; }
    const vers = path.join(dest, rel);
    fs.mkdirSync(path.dirname(vers), { recursive: true });
    fs.writeFileSync(vers, propre);
  }
}
