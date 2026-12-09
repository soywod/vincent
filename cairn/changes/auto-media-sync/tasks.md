---
cairn: tasks
change: auto-media-sync
---

- [x] Trancher la date de tri (date de dépôt R2 à défaut de `creation_time`)
- [x] Trancher le sort des fichiers non prêts pour le web (signalés)
- [ ] Créer une clé API R2 en lecture seule sur le bucket `media` et la ranger dans les secrets GitHub
- [x] Repérer les vidéos remplacées (rclone compare taille et date, pas besoin d'`etag` dans media.json)
- [x] scripts/sync-media.sh et scripts/encode-videos.sh : copie du bucket, différences seules, vidéos supprimées retirées
- [ ] Workflow de synchronisation (`workflow_dispatch`) qui lance `npm run sync`, commite, puis construit et déploie
- [x] Mettre à jour le README (procédure d'ajout de vidéo)
- [ ] Optionnel : notification R2, Queue et Worker vers `repository_dispatch`
