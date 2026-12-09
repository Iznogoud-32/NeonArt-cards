> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon NAS Card

<p align="center"><img src="images/preview.svg" alt="Neon NAS Card" width="720"></p>

Carte Lovelace de monitoring d'un **NAS Netgear ReadyNAS** (charte néon, compacte, repliable, éditeur visuel).

- Anneau d'occupation du volume, espace utilisé / libre / capacité et niveau RAID.
- Alertes visibles même repliée : santé, espace faible, volume en lecture seule, disque, erreurs ATA, reconstruction RAID, firmware.
- Disques : état, température, erreurs ATA.
- Système via **SNMP** : processeur, mémoire, swap, charge, débits réseau ; plus température CPU, ventilateur, disponibilité.
- Historique au clic, bouton de changement de mode ventilateur, bouton d'arrêt avec confirmation.
- Repliée : volume, alertes et système restent visibles.
- Détection automatique : aucune entité à saisir.

## Compatibilité (NeonArt 1.1)

- **ReadyNAS** (`readynaslocal`), **Synology DSM** (`synology_dsm`) et **QNAP** (`qnap`) : volumes, disques, processeur, mémoire, réseau et arrêt sont reconnus automatiquement.
- **Tout autre NAS** : choisis l’appareil (`device`) ; la carte devine les rôles d’après les entités (pourcentages processeur / mémoire / volume, température, ventilateur, débits, bouton d’arrêt, capteurs de problème).
- Chaque rôle peut être imposé : `cpu_entity`, `memory_entity`, `temperature_entity`, `fan_entity`, `rx_entity`, `tx_entity`, `uptime_entity`, `shutdown_entity`.
- `snmp_prefix` reste disponible pour des capteurs SNMP (charge, mémoire, swap, réseau).

## Prérequis
- Intégration **ReadyNAS Local** (plateforme `readynaslocal`).
- Facultatif : l'intégration **SNMP** pour le NAS, avec des capteurs nommés `sensor.<nom>_charge_1_min`, `_cpu_inactif`, `_memoire_totale`, `_memoire_libre`, `_memoire_tampons`, `_memoire_cache`, `_swap_total`, `_swap_libre`, `_reseau_recu`, `_reseau_emis`. Le préfixe est détecté seul ou fixé par `snmp_prefix`.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*.

## Configuration
Voir [`examples/nas.yaml`](../examples/nas.yaml) ; tout se règle aussi dans l'éditeur visuel.

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `entity` | auto | Une entité du NAS (si plusieurs) |
| `snmp_prefix` | auto | Préfixe des capteurs SNMP |
| `product_image`, `product_height`, `photo_bg` | — / 120 / dark | Photo |
| `collapsible`, `default_state`, `show_image_collapsed` | true / expanded / false | Repli |
| `show_disks`, `show_system`, `show_actions`, `show_shutdown` | true | Blocs affichés (ventilateur, arrêt) |

MIT
