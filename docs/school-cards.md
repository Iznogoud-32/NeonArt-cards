# NeonArt School Cards (Pronote)

Deux cartes pour l’intégration **Pronote** (un élève = un appareil Pronote).

| Carte | Contenu |
|---|---|
| `custom:neonart-timetable-card` | Emploi du temps du jour ; une fois les cours finis, celui du prochain jour de cours. Cours en cours ou prochain cours, horaires, salles, professeurs, cours annulés, contrôles, pause déjeuner, devoirs à rendre ce jour-là. |
| `custom:neonart-grades-card` | Moyenne générale de la période, dernières notes (avec moyenne de la classe), absences, retards, punitions, messages et informations non lus ; dépliée : moyennes par matière, compétences, détail des absences et retards, messages. |

## Configuration

| Option | Défaut | Rôle |
|---|---|---|
| `device` | premier élève | Appareil Pronote de l’élève |
| `student` | prénom Pronote | Prénom affiché dans le titre |
| `day` (emploi du temps) | `auto` | `auto` (aujourd’hui puis prochain jour de cours), `today`, `next` |
| `show_homework` (emploi du temps) | `true` | Devoirs à rendre le jour affiché |
| `max_grades` (notes) | `6` | Nombre de dernières notes |

```yaml
type: custom:neonart-timetable-card
name: Emploi du temps
---
type: custom:neonart-grades-card
name: Notes & vie scolaire
max_grades: 8
```
