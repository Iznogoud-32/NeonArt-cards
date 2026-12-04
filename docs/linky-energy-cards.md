> Cette carte fait partie de **NeonArt Cards** : elle s’installe avec le fichier unique `neonart-cards.js`, sous le nom `neonart-…` (voir le [README](../README.md)). Les instructions d’installation séparée ci-dessous ne s’appliquent plus.

# Neon Linky Energy Cards

Trois cartes Lovelace au style néon pour suivre l'électricité d'une maison équipée d'un compteur Linky (ZLinky TIC ou équivalent) :

| Carte | Rôle |
|---|---|
| `custom:neonart-linky-card` | Compteur : puissance apparente, pointe du jour, tension, courant, période HP/HC, charge vs puissance souscrite, courbe 12 h (clic → historique), index HP/HC/total |
| `custom:neonart-energy-cost-card` | Consommation & coût : aujourd'hui, hier, 7 j, 30 j (kWh + €), histogramme empilé HP/HC sur 14 jours avec lecture au survol, répartition HP/HC 30 j et prix moyen |
| `custom:neonart-power-rank-card` | Consommateurs : prises mesurées triées par puissance instantanée, kWh du jour, part « non mesurée » calculée depuis le compteur |

Les entités ZLinky (`sensor.zlinky_*`) sont utilisées par défaut ; toutes sont modifiables dans l'éditeur visuel.

## Installation
HACS → dépôt personnalisé (type *Dashboard*), ou copier `dist/neon-linky-energy-cards.js` dans `/config/www/` et l'ajouter comme ressource *module*.

Voir `examples/` pour une configuration complète.
