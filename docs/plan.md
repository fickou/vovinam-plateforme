# Plan : plateforme Vovinam UGB

Application web fidèle à la maquette Figma « Gestion-Vovinam-Club-UGB » (23 pages, 5 rôles).

## Fonctionnalités

Vitrine publique et CMS, comptes et rôles, membres et grades, saisons et bureau, paiements (Wave déclaré puis validé, sans API), cotisations, dépenses, bilan, relances, commandes, documents, rapports et paramètres.

## Choix techniques

| Choix | Raison |
|---|---|
| React, Vite, TypeScript, Tailwind | Proche de l'application existante, simple à héberger |
| Netlify | Hébergement actuel |
| Supabase (nouveau projet) | Base PostgreSQL, authentification et stockage réunis |
| Front indépendant | Les écrans n'appellent que des interfaces de service |

## Front indépendant du backend

- `src/services/contracts/` : une interface TypeScript par domaine.
- `src/services/mock/` : données fictives en mémoire.
- `src/services/supabase/` : ajouté à la phase 3.
- `VITE_DATA_SOURCE=mock|supabase` choisit la source. Les écrans ne changent pas.
- En mode mock, un sélecteur permet de changer de rôle et d'afficher les états vide, chargement et erreur.

## Modèle de données

Profil, rôle, demande d'accès, membre, saison, poste du bureau, paiement, opération, liste de cotisation (entrées et dépenses), relance, campagne (et prix de revient à part), commande, contenu du site, photo, événement, paramètres.
Montants en FCFA entiers, identifiants `uuid`.

## Contrat d'API

Chaque liste expose `list`, `get`, `create`, `update`, `remove`. Actions particulières :

| Service | Actions |
|---|---|
| auth | `signIn`, `signOut`, `currentUser`, `requestAccess`, `setPassword` |
| users | `approveRequest`, `rejectRequest`, `invite`, `changeRole` |
| members | `setGrade` |
| payments | `declareWave`, `validate`, `invalidate` |
| reminders | `lateMembers`, `record`, `clearHistory` |
| orders | `placePublicOrder`, `setStatus` |
| reports | `balance`, `summary` |

Les erreurs ont une forme unique : `{ code, message }`.

## Droits

| Domaine | Super admin / admin | Trésorier | Coach | Membre |
|---|---|---|---|---|
| Membres, saisons, bureau | écriture | lecture | lecture | sa fiche |
| Finances, relances | écriture | écriture | lecture | ses paiements |
| Grades | écriture | aucun | écriture | son grade |
| Commandes | écriture | écriture | lecture | aucun |
| Site public | écriture | aucun | aucun | aucun |
| Rôles | écriture (seul le super admin nomme un admin) | aucun | aucun | aucun |

## Tâches ordonnées (une branche par tâche)

### Phase 1 : front avec données fictives

| Branche | Contenu | Critères d'acceptation |
|---|---|---|
| `feat/01-socle` | Projet, design system, routes, couche mock, tests automatiques | Build et tests réussis, mobile et desktop |
| `feat/02-auth` | P02, P04 | Connexion par rôle simulé, demande d'accès, erreurs |
| `feat/03-vitrine` | P01, P22 | Toutes les sections, FAQ, galerie, édition CMS |
| `feat/04-membres` | P05, P06, P08, P15, P16 | Formulaires validés, droits par rôle |
| `feat/05-finances` | P11 à P14, P20 | Doublon de mois refusé, totaux exacts, parcours Wave |
| `feat/06-activites` | P03, P09, P10, P17 | Commande publique, impression, export |
| `feat/07-pilotage` | P07, P18, P19, P21, P23 | Chiffres cohérents avec les données |

### Phase 2 : backend

| Branche | Contenu | Critères d'acceptation |
|---|---|---|
| `feat/08-base` | Schéma, droits par rôle, stockage | Tests : chaque accès interdit est refusé |
| `feat/09-fonctions` | Invitation et opérations sensibles | Contrôle de rôle et des entrées |

### Phase 3 : branchement et reprise

| Branche | Contenu | Critères d'acceptation |
|---|---|---|
| `feat/10-branchement` | Services Supabase, domaine par domaine | Aucun écran modifié |
| `feat/11-reprise` | Import des données existantes | Totaux par saison identiques |

Pour chaque branche : développeur, puis testeur, puis relecteur (deux cycles au maximum). La branche suivante part de la précédente validée.

## Questions ouvertes

1. Liste officielle des grades ?
2. Matricule : année + numéro (actuel) ou `UGB-0000` (maquette) ?