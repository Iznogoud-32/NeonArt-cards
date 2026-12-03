# Changelog

## 0.3.4

- IPv6 retirée de la section Internet.

## 0.3.3

- Badges débit retirés ; badges IP WAN et FW ajoutés (retirés de la section Internet) ; la section Internet reste visible carte repliée.

## 0.3.2

- Infos (badges) sous l'image produit, espacement harmonisé sous le titre.

## 0.3.1
- L’état « En ligne / Hors ligne » passe en haut à droite de l’en-tête (comme les autres cartes Neon) ; le type de liaison (FTTH) devient une pastille à part.

## 0.3.0
- Nouvelle option `show_image_collapsed` : afficher ou non l'image quand la carte est repliée (désactivée par défaut).

## 0.2.0
- **Renommage** : le type de carte devient `custom:neon-router-card` (ancien `custom:hestia-…`), le fichier `dist/neon-router-card.js` ; mettre à jour la ressource et les dashboards.

## 0.1.1
- Nouvelle option `photo_bg` : fond de la photo `light` (par défaut, photo sur fond blanc) ou `dark` (PNG transparent), sélectionnable dans l'éditeur.

## 0.1.0
- Première version : carte routeur / Freebox (Delta) avec découverte automatique (intégrations Freebox + UPnP).
- Badges cliquables (historique) : état WAN, débit ↓/↑, appareils connectés, température max, uptime.
- Panneaux Internet (IP externe, IPv6, firmware, RAID), réseau local (liste des appareils), températures, ventilation, disques.
- Redémarrage et Wi-Fi avec confirmation, carte repliable, photo du routeur (envoi depuis l'éditeur), éditeur visuel.
