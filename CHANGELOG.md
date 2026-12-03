# Changelog

## 0.5.1

- Infos (badges) sous l'image produit, espacement harmonisé sous le titre.

## 0.5.0
- Nouvelle option `show_image_collapsed` : afficher ou non l'image quand la carte est repliée (désactivée par défaut).

## 0.4.0
- **Renommage** : le type de carte devient `custom:neon-switch-card` (ancien `custom:hestia-…`), le fichier `dist/neon-switch-card.js` ; mettre à jour la ressource et les dashboards.

## 0.3.2
- Nouvelle option `photo_bg` : fond de la photo `light` (par défaut, photo sur fond blanc) ou `dark` (PNG transparent), sélectionnable dans l'éditeur.

## 0.3.1
- Clic sur un badge : historique (ports connectés, débit ↓ total, débit ↑ total) ; firmware et uptime ouvrent la fiche de l’entité.

## 0.3.0

- Pastille firmware (auto-détectée) et pastille uptime (`uptime_entity` : date de démarrage, durée ou texte), actualisée chaque minute.

## 0.2.3

- Correctif : image envoyée depuis l’éditeur (chemin media-source avec « // ») affichée en zone blanche ; chemin normalisé, résolution avec cache et nouvelles tentatives.
- Éditeur : le bouton « Envoyer l’image » est placé juste sous le champ du chemin.

## 0.2.2

- Un seul champ image (`product_image` + `product_height`) au lieu de deux : le bandeau photo est supprimé. `image` / `image_height` restent acceptés comme alias.

## 0.2.1

- Éditeur : le sélecteur d’image natif n’existe plus dans HA 2026.11 (champ vide). Remplacé par un champ texte (chemin /local/…, URL ou media-source://) et un bouton « Envoyer » qui téléverse dans les médias locaux de HA. Les médias media-source:// sont résolus automatiquement (URL signée renouvelée).

## 0.2.0

- Couleurs de LED selon la vitesse : bleu 10G, violet 5G, jaune 2,5G, vert 1G, ambre ≤ 100M (+ légende). `speed_green` supprimé.
- Image produit au choix (`product_image`, `product_height`).
- Carte repliable (`collapsible`, `default_state`) : masque la liste des ports.
- Robustesse : erreurs capturées et affichées dans la carte, détection des ports mise en cache.

## 0.1.0

- Première version : photo, façade du switch, LED de port (verte à pleine vitesse, ambre sinon, clignotement selon le trafic),
  vitesse de lien, débits descendant / montant par port, cumul, historique au clic, éditeur visuel.
