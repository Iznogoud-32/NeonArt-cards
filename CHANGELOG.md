# Changelog

## 1.3.0 — 2026-12-29
- Pièce : option `climate` (thermostat, radiateur fil pilote Heatzy…) avec une section « Chauffage » : température, humidité, consignes confort/éco, boutons Confort, Éco, Hors-gel, Boost, Programme et Arrêt (selon les modes que l'appareil propose). La température et l'humidité du thermostat s'affichent sur la photo à défaut de capteurs dédiés ; l'état du chauffage s'ajoute au sous-titre. Option `quick_climate` : bouton chauffage sur la carte repliée.

## 1.2.0 — 2026-12-13
- Nouvelles cartes Pronote : `neonart-timetable-card` (emploi du temps du jour ou du prochain jour de cours, cours en cours, annulations, contrôles, devoirs) et `neonart-grades-card` (moyenne, dernières notes, absences, retards, punitions, messages ; moyennes par matière et compétences en dépliant).

## 1.1.1 — 2026-12-13
- Pièce : un volet ouvert s’affiche en bleu (et non plus en ambre, couleur des lumières allumées) ; en mouvement, il reste cyan.

## 1.1.0 — 2026-12-09
Cartes génériques : plus aucune entité propre à une installation dans le code.
- Valeurs par défaut : météo, climatisation, accueil et alarme prennent la première entité du domaine ; Atmo France la première zone trouvée ; le journal de sécurité les alarmes, sonnettes, détecteurs de mouvement / présence et ouvertures. Linky, piscine, air intérieur et notifications se configurent dans l’éditeur. Aucun lien de navigation par défaut.
- NAS : ReadyNAS, Synology DSM, QNAP ou tout appareil ; rôles imposables (processeur, mémoire, température, ventilateur, débits, uptime, arrêt).
- Routeur : Freebox, Fritz!Box, Asus, UniFi, Netgear, Keenetic, MikroTik, TP-Link, Huawei LTE, ou tout appareil.
- Switch : ports trouvés sur l’appareil choisi (port N, eth N, lan N…), en plus du préfixe Netgear Plus.
- Wi-Fi maillé : bornes au choix (`nodes`) en plus des TP-Link Deco.
- Lave-vaisselle et lave-linge : appareil au choix, rôles génériques (état, temps restant, programme, phase, porte…).
- SLZB : les puces sont numérotées 1, 2… dans l’ordre, même quand Home Assistant suffixe les identifiants (deuxième passerelle, modèle à une seule puce).
- Éditeurs : choix d’un appareil (`device`) ; sections repliables sans nom prises en charge.

## 1.0.3 — 2026-12-09
- Risques : plus d’entités Nest Protect écrites en dur. Sans `items`, la carte reprend tous les capteurs de fumée, CO, chaleur, gaz et fuite d’eau ; pile et date de remplacement se choisissent dans l’éditeur.
- Indisponibles : l’intégration Nest Legacy (`nest_legacy`) est surveillée par défaut.

## 1.0.2 — 2026-12-04
- Consommateurs : carte repliée compacte (une ligne par appareil, sans barre ni kWh du jour), limitée aux `top` premiers.
- Indisponibles : la liste dépliée détaille, sous chaque appareil, les entités indisponibles (clic = fiche de l’entité ; clic sur l’appareil = page de l’appareil). Pastilles renommées « Appareils suivis » et « Entités en panne ».
- Homelab : nouvelle option `node_name` (« Nom affiché de l’hôte ») pour renommer le nœud Proxmox à l’écran. L’option `node` reste le choix du nœud à suivre ; son libellé dans l’éditeur le précise désormais.

## 1.0.1 — 2026-12-04
- Switch : les LED des ports clignotent de nouveau (valeurs par défaut perdues lors du passage à la base commune : clignotement, disposition sur deux rangées, unité des débits, hauteur de l’image).
- Homelab : valeurs par défaut rétablies (liste des machines, boutons de l’hôte, confirmation avant action) et mémorisation du repli corrigée.
- Test : chaque carte doit déclarer ses valeurs par défaut.

## 1.0.0 — 2026-12-04
- Regroupement des 22 dépôts `neon-*-card` sous le nom **NeonArt** en un seul dépôt et un seul fichier `neonart-cards.js` (36 cartes et `neonart-clock`).
- Base commune : toutes les cartes héritent de `NeonAppBase` et tous les éditeurs de `NeonAppEditor` (`src/core/app-base.js`) : en-tête, image, repli, gestion des erreurs, formulaire et envoi d’image identiques partout.
- Toutes les cartes sont repliables et **repliées par défaut** (`default_state: expanded` pour les garder dépliées), sauf celles de l’accueil (hero, famille, résumé, notifications). Le choix fait au clic reste mémorisé dans le navigateur.
- Socle commun : les fonctions et styles identiques d’une carte à l’autre ne sont plus chargés qu’une fois (~530 Ko).
- Retrait des éléments simples sans éditeur (`header`, `tile`, `gauge`, `graph`, `bar`, `row`, `service`, `stat`, `stat-chart`, `split`).
- Chaque groupe de cartes s'exécute dans sa propre portée : une erreur dans l'un n'empêche pas les autres de se charger.
- Les historiques des anciens dépôts sont conservés dans l'historique Git.
- `neonart-clock` : éditeur visuel (titre, sous-titre, étiquette, couleur, horloge, cadre, échelle, police).
