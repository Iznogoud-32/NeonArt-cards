> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon SLZB Card

<p align="center"><img src="images/preview.svg" alt="Neon SLZB Card" width="720"></p>

Carte Lovelace (néon, Shadow DOM) pour les passerelles **SMLIGHT SLZB** (SLZB-06/07, MR1, MR4U…) avec l'intégration `smlight` : **1 ou 2 puces radio** (Zigbee, Thread, Matter), température, firmware, redémarrage.

Les entités sont découvertes automatiquement ; choisis simplement une entité du SLZB dans l'éditeur si tu en as plusieurs.

## Fonctions
- Badges cliquables → historique des températures (cœur et chaque puce) ; badge de mise à jour disponible
- Passerelle : Ethernet / Internet, mode, firmware et canal, lien vers l'interface web
- Une section par puce : type, température, firmware, redémarrage avec confirmation
- Boutons LED et mode nuit, redémarrage du cœur
- Repliable, photo du boîtier (envoi depuis l'éditeur), éditeur visuel

## Installation
Dépôt personnalisé (HACS / Marketplace), type *Dashboard*, ressource `/hacsfiles/neonart-slzb-card/neonart-slzb-card.js`.
