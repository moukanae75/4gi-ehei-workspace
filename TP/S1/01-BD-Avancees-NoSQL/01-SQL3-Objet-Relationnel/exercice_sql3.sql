-- TP SQL3 (Objet-Relationnel) — 4GI EHEI (Pr. Benkoudad)
-- Référence : 4GI-ehei/S1/Base de donnée avancée et Nosql/cours/sql3-syntaxe-2007.pdf

-- TODO 1: Définir un type objet `Adresse_T` (num NUMBER(4), rue VARCHAR2(40), ville VARCHAR2(30), code_postal NUMBER(5))
-- CREATE TYPE Adresse_T AS OBJECT ( ... );

-- TODO 2: Définir un type VARRAY(3) pour les téléphones et une NESTED TABLE pour les diplômes
-- CREATE TYPE Telephones_VA AS VARRAY(3) OF VARCHAR2(15);
-- CREATE TYPE Diplomes_NT AS TABLE OF VARCHAR2(50);

-- TODO 3: Définir le type `Employe_T` (nom, adr Adresse_T, tels Telephones_VA, diplomes Diplomes_NT)
-- avec une méthode `MEMBER FUNCTION nb_diplomes RETURN NUMBER`

-- TODO 4: Créer la table objet `Employes OF Employe_T` (n'oubliez pas NESTED TABLE ... STORE AS !)

-- TODO 5: Insérer 2 employés puis afficher le nom et le nombre de téléphones via `CARDINALITY(...)`
