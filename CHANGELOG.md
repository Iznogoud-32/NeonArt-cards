# Changelog

## 0.4.0
- **Renommage** : le type de carte devient `custom:neon-room-card` (ancien `custom:hestia-…`), le fichier `dist/neon-room-card.js` ; mettre à jour la ressource et les dashboards.

## 0.3.3

- Correctif : image envoyée depuis l’éditeur (chemin media-source avec « // ») affichée en zone blanche ; chemin normalisé, résolution avec cache et nouvelles tentatives.

## 0.3.2

- Éditeur : le sélecteur d’image natif n’existe plus dans HA 2026.11 (champ vide). Remplacé par un champ texte (chemin /local/…, URL ou media-source://) et un bouton « Envoyer » qui téléverse dans les médias locaux de HA.

## 0.3.1

- `quick_style: bar` : boutons repliés en barre pleine largeur, icônes seules, largeurs égales.

## 0.3.0

- Carte repliée : options `quick_lights` et `quick_covers` pour garder des boutons simples (bascule) pour les lumières et les volets.

## 0.2.1

- Correctif : un clic sur un badge ou une tuile d'air n'ouvre/ferme plus la carte.

## 0.2.0

- Niveau de pile des ouvrants et capteurs d'alarme (auto-détection, `battery`, `battery_low`), badge « pile faible ».
- Clic sur les badges température / humidité / air : graphique historique (6 h, 24 h, 7 j).

## 0.1.0

- Première version : photo (N&B quand l'éclairage est éteint), température, humidité,
  qualité de l'air (PM2.5, PM10, COV, CO₂, HCHO), éclairage avec luminosité et couleur,
  volets (ouvrir / stop / fermer / position), ouvrants, capteurs et panneau d'alarme.
- Éditeur visuel complet (`ha-form`), avec listes réordonnables et migration des clés
  `controls` / `window_sensors` de OneLine Room Card.
