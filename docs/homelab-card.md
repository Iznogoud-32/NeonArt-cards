> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Homelab Card

<p align="center"><img src="images/preview.svg" alt="Neon Homelab Card" width="720"></p>

Carte Lovelace de monitoring d'un homelab **Proxmox VE** (intégration officielle `proxmoxve`), même charte néon que *Neon Switch Card*.

- **Hôte** : CPU, RAM, disque, débit réseau, uptime, dernière sauvegarde (âge, durée, en cours), température CPU optionnelle, boutons redémarrer / arrêter.
- **VM & conteneurs** (auto-découverts) : état, CPU / RAM / disque, débits ↓/↑, uptime, boutons démarrer / redémarrer / arrêter.
- **Photo du serveur** (NUC, rack…) : chemin `/local/…`, URL ou média Home Assistant, avec envoi depuis l'éditeur.
- Confirmation avant redémarrer/arrêter, carte repliable, noms personnalisés, machines masquées, tri.
- **Éditeur visuel** complet.

## Installation (HACS)
Dépôt personnalisé, catégorie *Dashboard*, puis ajoute la carte `Neon Homelab Card`.

## Configuration
| Clé | Défaut | Rôle |
|---|---|---|
| `name`, `subtitle`, `icon`, `accent` | | En-tête et couleur |
| `product_image`, `product_height` | | Photo du serveur |
| `collapsible`, `default_state` | true | Repliable par clic sur l’en-tête (`expanded` ou `collapsed` au départ) |
| `node_name` | nom du nœud | Nom affiché pour l'hôte (par exemple « Gaïa ») |
| `node` | auto | Nœud Proxmox à suivre, s'il y en a plusieurs (nom du nœud dans Proxmox) |
| `show_node_actions` | true | Boutons de l'hôte |
| `show_backup` | true | Ligne sauvegardes |
| `temp_entity`, `net_rx`, `net_tx` | | Capteurs optionnels pour l'hôte (sinon débit = somme des invités) |
| `show_guests`, `hide_stopped`, `hidden_guests`, `sort` | | Liste des machines (`vmid`, `name`, `status`) |
| `guests` | | `{vmid: {name}}` noms personnalisés |
| `stop_mode` | shutdown | `shutdown` (propre) ou `stop` (forcé) |
| `confirm_actions` | true | Confirmation avant redémarrer / arrêter |

Les débits des machines sont estimés à partir des compteurs cumulés Proxmox : ils apparaissent après la deuxième mise à jour.

## Intégrations
Fonctionne avec l’intégration officielle **proxmoxve** ; si **proxmox_sensors** (Proxmox Extended Sensors) est aussi installée, ses capteurs complètent automatiquement les valeurs manquantes (débit réseau de l’hôte, RAM/disque, charge, I/O, mises à jour).
