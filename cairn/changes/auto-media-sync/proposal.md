---
cairn: change
id: auto-media-sync
status: abandoned
created: 2026-11-19
---

# Synchroniser automatiquement les vidéos du bucket

## Why

Abandoned on 2026-12-09: the videos moved to Bunny Stream, which lists, encodes and serves them, and the hourly deployment picks up uploads (cairn/changes/bunny-stream).

Aujourd'hui, ajouter une vidéo demande trois gestes : lancer `npm run encode` sur les sources, déposer la vidéo complète dans le bucket R2 `media`, puis commiter et pousser. Le but est que Vincent n'ait qu'à déposer (ou supprimer) une vidéo dans le bucket, et que le site se mette à jour seul.

Première étape livrée le 2026-12-08 : scripts/sync-media.sh fait cette synchronisation en local (`npm run sync`, voir cairn/spec/media.md), puis on commite et on pousse. Ce document garde la version automatique (GitHub Action), pas nécessaire pour l'instant.

## What

Le bucket devient la seule source des vidéos. Une GitHub Action, dans le même workflow que le déploiement :

1. Liste le bucket par l'API S3 de R2, avec une clé en lecture seule rangée dans les secrets GitHub.
2. Compare avec src/data/media.json, enrichi de l'`etag` et de la taille de chaque objet pour repérer une vidéo remplacée sous le même nom.
3. Télécharge seulement les vidéos nouvelles ou modifiées et lance scripts/encode-videos.sh (ffmpeg fourni par le flake, via une action d'installation de Nix, pour encoder comme en local ; sa présence sur les runners n'est pas vérifiée).
4. Retire les entrées et les dossiers public/media/<slug>/ des vidéos supprimées du bucket.
5. Commite miniatures, aperçus et media.json, puis construit et déploie dans le même workflow : un push fait avec le `GITHUB_TOKEN` ne déclenche pas les autres workflows, donc .github/workflows/pages.yml ne prendrait pas le relais.

### Déclencheur

Trois niveaux, seul le déclencheur change, le job reste le même :

- `workflow_dispatch` : bouton « Run workflow », immédiat mais manuel.
- `schedule` (cron, par exemple toutes les heures) : jusqu'à une heure d'attente, parfois plus car GitHub retarde les crons. Une liste par heure fait environ 720 opérations de classe A par mois, loin du palier gratuit R2. Les Actions sont gratuites sur un dépôt public.
- Notification d'événement R2 vers une file Cloudflare Queues, consommée par un petit Worker qui appelle `repository_dispatch` sur GitHub (token GitHub stocké dans le Worker). Délai d'une à deux minutes. Vérifier avant que les Queues sont disponibles sur l'offre Cloudflare du compte.

Recommandation : `workflow_dispatch` dans .github/workflows/pages.yml, l'étape de synchronisation appelant `npm run sync`. Cron ou événements R2 seulement si le bouton devient une gêne.

## Décisions à prendre avant de commencer

- Date de tri : réglé par scripts/sync-media.sh, la copie locale prend la date de dépôt dans R2 comme date de modification, utilisée quand le fichier n'a pas de `creation_time`.
- Fichiers non prêts pour le web : réglé, scripts/encode-videos.sh les signale (`SOURCES_ARE_REMOTE=1`) sans toucher au bucket.
- Corrections sans renommer le fichier (titre, ordre, masquer une vidéo) : un petit fichier de surcharges dans le dépôt, le jour où le besoin apparaît.
- Commits du bot sur `master` : faire `git pull` avant de travailler en local, pour éviter les conflits sur media.json.
