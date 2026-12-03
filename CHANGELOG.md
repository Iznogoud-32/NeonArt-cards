# Changelog

## 0.6.2

- Noms des capteurs raccourcis (préfixe commun retiré) ; carte repliée : le bloc hôte reste visible, seules les machines virtuelles/conteneurs se masquent.

## 0.6.1

- Uptime/charge/I/O retirés du bloc hôte ; capteurs (puissance/énergie/tension) en badges.

## 0.6.0

- Badges sous l'image ; CPU/RAM retirés ; ajout réseau ↑/↓, mises à jour et sauvegarde en badges (retirés du bloc hôte).

## 0.5.1
- L’état « En ligne / Hors ligne » passe en haut à droite de l’en-tête (comme les autres cartes Neon) ; les pastilles CPU, RAM et uptime restent sous le titre.

## 0.5.0
- Nouvelle option `sensors` : liste de capteurs supplémentaires (température, énergie, puissance, tension…) affichés en tuiles dans le bloc hôte ; icône et couleur selon la classe d'appareil, clic = historique.

## 0.4.0
- Nouvelle option `show_image_collapsed` : afficher ou non l'image quand la carte est repliée (désactivée par défaut).

## 0.3.0
- **Renommage** : le type de carte devient `custom:neon-homelab-card` (ancien `custom:hestia-…`), le fichier `dist/neon-homelab-card.js` ; mettre à jour la ressource et les dashboards.

## 0.2.1
- Nouvelle option `photo_bg` : fond de la photo `light` (par défaut, photo sur fond blanc) ou `dark` (PNG transparent), sélectionnable dans l'éditeur.

## 0.2.0
- Utilise aussi l’intégration proxmox_sensors si présente : débits réels de l’hôte, RAM/disque des machines masquées, charge, I/O, mises à jour.
- Section stockages (option show_storages) ; disque des VM sans agent indiqué comme non mesuré.

## 0.1.3
- Débits réseau affichés immédiatement (amorcés depuis l’historique récent des compteurs).

## 0.1.2
- Clic sur un badge (CPU, RAM) ou sur une jauge CPU/RAM d’une machine : historique ; état et uptime ouvrent la fiche de l’entité.

## 0.1.1
- Carte repliable par défaut (clic sur l’en-tête, masque tout le corps ; état mémorisé).

## 0.1.0
- Première version : hôte Proxmox (CPU, RAM, disque, réseau, uptime, sauvegardes), VM/CT avec démarrer / redémarrer / arrêter (confirmation), photo du serveur, éditeur visuel complet.
