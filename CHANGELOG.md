# Changelog

## 0.1.1

- Infos système (charge, température, ventilateur, réseau, uptime) en badges sous l'image.

## 0.1.0
- Bouton « Arrêter le NAS » avec confirmation (option `show_shutdown`).
- Les informations système sont affichées avant les disques et restent visibles quand la carte est repliée ; disques et boutons se masquent.
- Première version : anneau d'occupation du volume (utilisé / libre / capacité, RAID), alertes (santé, espace faible, disque, ATA, reconstruction RAID…).
- Disques : état, température, erreurs ATA (clic = historique).
- Système (SNMP) : processeur, mémoire, swap, charge, température CPU, ventilateur, débits réseau, disponibilité.
- Bouton ventilateur (changement de mode). Carte repliable : volume et alertes restent visibles.
- Découverte automatique de l'intégration ReadyNAS Local ; éditeur visuel, image avec envoi, fond clair/sombre, `show_image_collapsed`.
