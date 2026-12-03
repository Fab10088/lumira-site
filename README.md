# LUMIRA

Site du média LUMIRA, indépendant de Framer : https://lumiramedia.eu (hébergé par GitHub Pages, domaine chez OVH).

## Administrer le site

Ouvrir https://app.pagescms.org et se connecter avec GitHub. Chaque enregistrement republie le site en une à deux minutes.

| Je veux… | Rubrique |
|---|---|
| Publier les actus de la semaine | Éditions de la semaine |
| Écrire un article long | Articles (le menu « Articles » apparaît dès le premier) |
| Ajouter des photos ou des vidéos | Galerie photos et vidéos (même principe) |
| Créer une page | Pages supplémentaires, en cochant « Afficher dans le menu » si besoin |
| Changer un texte du site | Page Accueil, Actu, Qui je suis, À propos, Réglages |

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
