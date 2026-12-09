# L’enseignant notant

Application React Native pour Android et iOS. Les classes, élèves, examens et notes sont stockés dans une base SQLite locale, sans compte ni serveur. L’application est en français et fonctionne hors ligne après son installation.

## Démarrage

Installer Node.js et npm, puis exécuter :

```sh
npm install
npx expo start
```

Ouvrir l’application avec Expo Go sur Android ou iOS, ou utiliser un simulateur compatible. Pour vérifier les types et les calculs :

```sh
npm run typecheck
npm test
```

La grille enregistre une note ou un commentaire lorsque le champ perd le focus. Les notes vides sont exclues de la moyenne ; les notes sont ramenées sur 20 et pondérées par le coefficient de chaque examen. Les fichiers PDF, CSV et Excel sont accessibles depuis une classe et proposés via la feuille de partage.

## Sauvegarde et restauration

Dans **Sauvegarde et restauration**, exporter les données dans un fichier JSON versionné et l’enregistrer via la feuille de partage. Pour restaurer, choisir un fichier : son format, sa version et ses relations sont vérifiés, puis une confirmation est demandée avant le remplacement des données. Le remplacement est effectué dans une transaction SQLite : une erreur annule l’opération. Conservez une copie de sauvegarde dans un emplacement indépendant de l’appareil.

La base est créée au premier lancement ; les migrations sont versionnées avec `PRAGMA user_version`. Retirer un élève d’une classe supprime ses notes dans cette classe, mais conserve sa fiche dans la liste réutilisable.
