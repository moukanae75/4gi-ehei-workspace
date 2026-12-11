// TP MongoDB CRUD & Aggregation — 4GI EHEI (Basé sur DS MongoDB GI 22/12/2023)
// Exécution : mongosh < tp_mongodb.js

// use ehei_tp_nosql;

// TODO 1: Insérer au moins 3 documents dans `employes` avec :
// { id, nom, prenom, anciennete, adresse: { numero, rue, code_postal, ville }, departement_id }
// db.employes.insertMany([...]);

// TODO 2: Trouver les employés dont le prénom commence par 'M' et résidant à 'Oujda' ou 'Jerada'
// db.employes.find({ ... });

// TODO 3: Mettre à jour l'adresse de "Dahmani" "Ziad" (numero: 20, ville: "Tetouan")
// ET supprimer le champ `adresse.rue` avec `$unset`
// db.employes.updateOne({ ... }, { $set: { ... }, $unset: { ... } });

// TODO 4 (Piège d'examen !): Écrire la requête correcte pour trouver les posts ayant
// strictement entre 100 et 200 likes (sans écraser la clé `likes` !)
// db.posts.find({ ... });

// TODO 5 (Aggregation Pipeline): Identifier les départements dont la moyenne d'ancienneté > 4 ans
// db.employes.aggregate([ ... ]);

// TODO 6 ($lookup): Faire la jointure entre `employes` et `departements` (departement_id = id)
// db.employes.aggregate([ ... ]);
