# Portfolio de Vincent Douin

Site vitrine de Vincent Douin, monteur vidéo et motion designer : une page d'accueil (portrait, nom, phrase d'accroche, vidéos, contact) et une page de mentions légales.

Astro, TypeScript, CSS natif (pas de framework CSS ni de framework d'interface). Les pages sont générées en HTML statique ; le seul JavaScript envoyé au navigateur fait environ 2 ko et gère les aperçus vidéo, le lecteur et l'apparition au scroll. Le contenu reste lisible sans JavaScript, par les moteurs de recherche et par les robots IA.

## Démarrer

Tout passe par le flake Nix, qui fournit Node et coupe la télémétrie d'Astro :

```sh
nix develop --command npm install
nix develop --command npm run dev      # serveur de développement
nix develop --command npm run check    # vérification des types
nix develop --command npm run build    # check + site statique dans dist/
nix develop --command npm test         # tests de src/bunny.ts et de dist/
nix develop --command npm run preview  # sert dist/ en local
```

`nix build` produit le site dans result/, hors ligne, à partir de package-lock.json, mais sans les vidéos (section suivante).

Pour un build de production, donner l'adresse publique du site, sans quoi les liens canoniques et le sitemap ne sont pas écrits. Si elle contient un chemin (`https://soywod.github.io/vincent`), tous les liens du site le prennent en préfixe :

```sh
SITE_URL=https://exemple.fr nix develop --command npm run build
```

## Vidéos (Bunny Stream)

Les vidéos sont hébergées, encodées et diffusées par la bibliothèque Bunny Stream de Vincent (id 836794, zone vz-80112ad7-908.b-cdn.net) : miniature, aperçu et vidéo complète viennent tous de Bunny, rien n'est dans le dépôt. À chaque build, src/works.ts liste la bibliothèque par l'API.

- Ajouter, retirer ou renommer : le faire dans la bibliothèque Bunny, rien d'autre. Le titre affiché est celui de Bunny, sans l'extension que l'envoi peut laisser (`Trailer podcast.mp4` donne « Trailer podcast »). Le site se met à jour au déploiement suivant : au plus une heure, ou tout de suite avec « Run workflow » dans l'onglet Actions de GitHub.
- Ordre : de la plus récemment envoyée à la plus ancienne. Les vidéos verticales (plus hautes que larges) vont dans « Format 9:16 », un carrousel qui défile tout seul quand elles débordent de la largeur ; les autres vont dans la grille « Format 16:9 ».
- Une vidéo n'apparaît qu'une fois l'encodage fini, et seulement si elle a ses fichiers MP4 : le site lit le plus petit à partir de 360p en aperçu et le plus grand jusqu'à 1080p pour les visiteurs sans JavaScript. Avec JavaScript, la vidéo complète s'ouvre dans le lecteur de Bunny, qui adapte la qualité au débit. Le build signale celles qu'il laisse de côté.

Réglages de la bibliothèque dont le site dépend :

- Encoding > « Enable MP4 Fallback » activé. Il ne vaut que pour les vidéos envoyées après : les autres sont à réencoder (ou à renvoyer).
- Security : ne pas activer « Block Direct URL File Access » ni l'authentification par jeton, qui bloqueraient miniatures et vidéos. Si une liste de domaines autorisés est remplie, y mettre `soywod.github.io` (puis le domaine du site).

La clé API en lecture seule de la bibliothèque est lue dans `BUNNY_STREAM_API_KEY` : en local dans .env (ignoré par Git), sur GitHub dans le secret du même nom (Settings > Secrets and variables > Actions). Sans elle, le build local passe et le site n'a pas de vidéos ; le déploiement, lui, refuse de tourner.

## Mise en ligne (GitHub Pages)

À chaque push sur `master`, toutes les heures (pour prendre les nouvelles vidéos) et à la demande, .github/workflows/pages.yml construit le site, lance les tests et le publie sur https://soywod.github.io/vincent/. Il suffit que GitHub Pages soit réglé sur « GitHub Actions » (Settings > Pages > Source) et que le secret `BUNNY_STREAM_API_KEY` existe. GitHub suspend les tâches planifiées d'un dépôt public resté 60 jours sans activité : les réactiver alors dans l'onglet Actions.

## Contenu

Textes, coordonnées et mentions légales sont dans src/content.ts. Les valeurs entre [crochets] sont des emplacements en attente du contenu réel : le build affiche la liste de celles qui restent.

Le portrait du hero est recadré en 4:5 et décliné dans public/ en AVIF et JPEG, en 320, 480, 640 et 960 px de large (`portrait` dans src/content.ts). Pour changer de photo, depuis l'original (le décalage `+0+120` place le cadre, à ajuster) :

```sh
nix shell --inputs-from . nixpkgs#imagemagick --command sh -c '
  magick photo.jpg -auto-orient -crop 4299x5374+0+120 +repage -colorspace sRGB -strip master.png
  for w in 320 480 640 960; do
    magick master.png -resize ${w}x -strip -quality 55 public/portrait-$w.avif
    magick master.png -resize ${w}x -strip -sampling-factor 4:2:0 -interlace JPEG -quality 80 public/portrait-$w.jpg
  done'
```

`-strip` retire les métadonnées de l'appareil (EXIF, position).

## Organisation

- astro.config.ts : configuration, sitemap, rapport des emplacements restants.
- src/pages/ : une page par fichier (accueil, mentions légales, robots.txt, llms.txt).
- src/layouts/Base.astro : gabarit commun (balises `<head>`, polices, pied de page).
- src/components/ : un composant `.astro` et sa feuille de style par bloc de page.
- src/scripts/ : le JavaScript du navigateur (reveal.ts, carousel.ts, previews.ts, player.ts).
- src/styles/ : couleurs, polices, styles communs, apparition au scroll, grille de fond.
- src/content.ts : identité, accroche, coordonnées, mentions légales.
- src/bunny.ts : lecture de la bibliothèque Bunny Stream, choix des fichiers, tri par date.
- src/works.ts : bibliothèque et clé, séparation réels et paysages.
- src/seo.ts : JSON-LD, llms.txt, robots.txt.
- scripts/bunny.test.mjs : contrôles de src/bunny.ts, sans réseau.
- scripts/dist.test.mjs : contrôles sur le site construit.

## Comportement des aperçus

- Souris : l'aperçu muet se lance au survol (ou au focus clavier) et s'arrête à la sortie.
- Écran tactile : la vidéo qui passe au milieu de l'écran joue, une seule à la fois.
- Carrousel des réels : il défile tout seul quand les réels débordent de la largeur, et s'arrête au survol, au focus et pendant la lecture. Sur écran tactile, ses aperçus ne se lancent pas tout seuls.
- Un clic ou un appui ouvre la vidéo complète, avec le son, dans le lecteur de Bunny Stream, dans une fenêtre. Sans JavaScript, le lien mène au fichier MP4.
- `prefers-reduced-motion` : aucun aperçu automatique, aucune animation.
- Aucune vidéo n'est téléchargée avant la première interaction.
