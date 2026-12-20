# Home du foyer

Troisième appli du foyer, à côté du budget et des repas : **tâches de la maison**, **carnet des chats** et **agenda**.
Appli web installable (PWA, Vite + React), connexion Google, données dans le même projet Firebase que les autres applis (document Firestore `home/principal`).

- **Accueil** : ce qui est à faire aujourd'hui, le prochain soin de chaque chat, les stocks qui baissent, les prochains événements, qui a fait combien de tâches ce mois-ci.
- **Tâches** : chaque tâche revient toute seule (tous les jours, chaque semaine, tous les 3 mois…), pour Flo, Laura, les deux ou tour à tour. Un appui sur le rond = fait (avec « Annuler »). Pause possible. Liste de tâches courantes en un bouton.
- **Animaux** : fiche (photo, âge, puce, véto, notes), carnet de santé (vaccins, vermifuge, antipuces, visites) avec la date du prochain soin proposée, pesées avec courbe, stocks de croquettes et de litière dont la durée s'ajuste à chaque rachat.
- **Agenda** : anniversaires (chaque année, avec l'âge), rendez-vous, vacances, papiers à renouveler, fêtes, avec un rappel réglable.
- **Notifications** : un récapitulatif chaque matin (tâche GitHub « Notifications », 8 h). Secret GitHub à ajouter : `FIREBASE_SA` (le même que dans le dépôt budget-du-foyer).

Aperçu sans connexion : ajouter `?demo` à l'adresse (données gardées dans le navigateur seulement).

## Mise en route

1. Firestore : coller la règle de `firestore-regles-a-ajouter.txt`.
2. GitHub : Settings > Pages > Source « GitHub Actions ». Chaque envoi sur `main` met le site en ligne.
3. Pour les notifications : Settings > Secrets and variables > Actions > `FIREBASE_SA`.

```
npm ci
npm run dev    # http://localhost:5173/?demo
npm test
```
