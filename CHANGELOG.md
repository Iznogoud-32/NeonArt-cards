# Changelog

## 0.4.1
- Correctif : avec `show_image_collapsed` activé, la carte repliée affichait aussi tout son contenu ; seule l’image reste visible.

## 0.4.0
- Nouvelle option `show_image_collapsed` : afficher ou non l'image quand la carte est repliée (désactivée par défaut).

## 0.3.0
- **Renommage** : le type de carte devient `custom:neon-slzb-card` (ancien `custom:hestia-…`), le fichier `dist/neon-slzb-card.js` ; mettre à jour la ressource et les dashboards.

## 0.2.0
- Mise en page plus compacte : en-tête avec pastille d'état, photo, rangée de boutons (cœur, puces, LED, nuit) et tuiles (températures, firmwares, connexion).
- Nouvelle option `photo_bg` (`dark` par défaut, `light` pour une photo sur fond blanc) ; hauteur de photo par défaut 120 px.

## 0.1.0
- Première version : carte pour passerelles SMLIGHT SLZB (intégration `smlight`), 1 ou 2 puces radio (Zigbee, Thread, Matter), découverte automatique.
- Badges cliquables : Internet, mode de connexion, température de chaque puce et du cœur, mises à jour disponibles (historique au clic).
- Passerelle : Ethernet/Internet, firmware cœur et canal, interface web, redémarrage, LED et mode nuit.
- Puces : type, température, firmware (+ mise à jour disponible), redémarrage avec confirmation.
- Carte repliable, photo du boîtier (envoi depuis l'éditeur), éditeur visuel.
