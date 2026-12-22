# LUMIRA

Site du média LUMIRA, indépendant de Framer : https://lumiramedia.eu (hébergé par GitHub Pages, domaine chez OVH).

## Administrer le site

Ouvrir https://app.pagescms.org et se connecter avec GitHub. Chaque enregistrement republie le site en une à deux minutes.

| Je veux… | Rubrique |
|---|---|
| Compléter une histoire ou ajouter un style (champ « Rattachée à ») | Histoires (thèmes et styles) |
| Ajouter une école ou une salle à la carte | Lieux ajoutés à la main |
| Publier le geste de la semaine | Mouvements (le plus récent passe en ouverture du site) |
| Ajouter un spectacle, un battle, un festival | Agenda (la date disparaît seule une fois passée) |
| Publier une vidéo face caméra | Vidéos face caméra (actu, histoire ou portrait ; trois brouillons prêts) |
| Publier la vidéo d'un invité | Portraits d'invités (accord écrit obligatoire, sinon le site refuse de se publier) |
| Écrire un guide métier | Business (guides) |
| Écrire un article | Articles (le menu apparaît dès le premier ; « Histoire liée » le place au bas d'une histoire) |
| Publier sur les réseaux | Ouvrir https://lumiramedia.eu/studio/ : visuel, textes et liens prêts pour chaque contenu |
| Créer une page | Pages supplémentaires |
| Changer un texte du site | Page Accueil, Business, Qui je suis, À propos, Réglages |

- `/studio/` n'est pas indexé par Google, mais il est public : il ne contient que des contenus déjà en ligne.
- `donnees/evenements.json` : dates de musique, de danse et de cirque (OpenAgenda), relevées chaque nuit par GitHub avant la publication.
- `donnees/lieux-publics.json` : lieux issus des bases de l'État. Mise à jour : `node outils/importer-lieux.mjs`, une ou deux fois par an.
- `content/en-reserve/` : contenus mis de côté (histoire de la musique, festival de cirque). Ils n'apparaissent pas sur le site.
- Silhouettes animées : elles sont décrites par des angles dans `lib/figure.mjs`. Sans silhouette, mettre une vidéo.
- Relire un contenu masqué en local : `BROUILLONS=1 node build.mjs`. Ne pas publier ce résultat.
- Articles et pages se composent de blocs : texte, intertitre, photo, plusieurs photos, vidéo, citation, bouton.
- Décocher « Visible sur le site » masque un contenu du site, mais il reste lisible dans le dépôt public.
- Vidéos longues : les mettre sur YouTube ou Vimeo et coller le lien. Fichiers : 95 Mo maximum.
- Erreur de manipulation : chaque version est conservée dans l'historique GitHub.

## Sécurité

- Site statique : ni serveur, ni base de données, ni mot de passe à pirater. L'accès passe par le compte GitHub : **y activer la double authentification**.
- Politique de sécurité (CSP) sur chaque page, textes échappés, liens dangereux refusés, types de fichiers limités.
- Les métadonnées (GPS, appareil) sont retirées des JPEG, PNG, WebP, MP4 et MOV publiés, **pas des originaux du dépôt public** : retirer la localisation avant d'envoyer une photo prise chez soi.
- Aucun traceur. YouTube et Vimeo ne se chargent qu'au clic.

## Technique

`node build.mjs` génère `dist/`, puis `python -m http.server 4173 --directory dist` pour le voir.

`content/` contenus · `media/` photos et vidéos · `assets/` style et polices · `lib/` blocs et nettoyage des médias · `.pages.yml` formulaires du CMS
