> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Router Card

<p align="center"><img src="images/preview.svg" alt="Neon Router Card" width="720"></p>

Carte Lovelace (néon, Shadow DOM) pour un routeur / box : **WAN, LAN, débits RX/TX, températures, ventilation, redémarrage**, avec photo du routeur.

Conçue pour la **Freebox** (intégrations `freebox` + `upnp`) : les entités sont découvertes automatiquement, avec surcharge possible dans l'éditeur.

## Fonctions
- Badges cliquables → historique (débit, températures, ventilation, disques) ; appareils → liste des clients
- IP externe, IPv6, firmware, uptime, alerte RAID dégradé
- Boutons redémarrer et Wi-Fi avec confirmation
- Repliable, éditeur visuel, envoi de la photo depuis l'éditeur

## Installation (HACS / Marketplace)
Dépôt personnalisé, type *Dashboard*, puis ressource `/hacsfiles/neonart-router-card/neonart-router-card.js`.

## Exemple
Voir `examples/router.yaml`.
