# Portfolio de Vincent Douin

Site statique (Astro) de Vincent Douin, monteur vidéo et motion designer : https://soywod.github.io/vincent/

## Développement

```sh
nix develop --command npm install
nix develop --command npm run dev    # serveur local
nix develop --command npm run build  # site dans dist/
nix develop --command npm test
```

Les vidéos viennent de Bunny Stream : sans `BUNNY_STREAM_API_KEY` (clé en lecture seule, dans .env), le site se construit sans vidéos.

## Vidéos

Tout se gère dans la bibliothèque Bunny Stream (id 836794) : ajouter, renommer, supprimer. Le site se met à jour dans l'heure, ou tout de suite avec « Run workflow » dans l'onglet Actions de GitHub. La bibliothèque doit garder « Enable MP4 Fallback » activé.

## Déploiement

.github/workflows/pages.yml publie sur GitHub Pages à chaque push sur `master` et toutes les heures. Il lit la clé dans le secret `BUNNY_STREAM_API_KEY`.

## Contenu

Textes, coordonnées et mentions légales : src/content.ts. Les valeurs entre [crochets] attendent le contenu réel, le build les liste. Le portrait est décliné dans public/portrait-*.{avif,jpg}.
