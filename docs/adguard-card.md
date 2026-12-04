> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon AdGuard Card

<p align="center"><img src="images/preview.svg" alt="Neon AdGuard Card" width="720"></p>

Carte Lovelace de monitoring **AdGuard Home** (charte néon, compacte, repliable, éditeur visuel).

- Anneau du taux de blocage + requêtes DNS, bloquées, temps moyen — un clic ouvre l'historique.
- Interrupteurs protection / filtrage / navigation sécurisée / recherche sûre / contrôle parental / journal.
- Désactiver la protection demande une confirmation.
- Image ou logo optionnel (envoi depuis l'éditeur), fond clair ou sombre.
- Détection automatique : aucune entité à saisir.

## Installation (HACS)
Dépôt personnalisé → type *Dashboard*, puis ajouter la ressource si besoin.

## Configuration
Voir [`examples/adguard.yaml`](../examples/adguard.yaml) ; tout se règle aussi dans l'éditeur visuel.

| Option | Défaut | Rôle |
|---|---|---|
| `name`, `icon`, `subtitle`, `accent` | — | Apparence |
| `entity` | auto | Une entité AdGuard (choix de l'instance) |
| `product_image`, `product_height`, `photo_bg` | — / 120 / dark | Logo ou photo |
| `collapsible`, `default_state`, `show_image_collapsed` | true / expanded / false | Repli, image visible quand repliée |
| `show_toggles`, `show_extra` | true | Blocs affichés |
| `confirm_actions` | true | Confirmer la désactivation |

MIT
