# Vola+ — Gestion de Cash Points Mobile Money

## A propos du projet

Vola+ est une application mobile et web concue pour les gerants de reseaux de cash points a Madagascar. Elle permet de centraliser, securiser et automatiser la collecte des rapports journaliers de chaque point de vente (Mobile Money : Orange Money, Mvola/Telma, Airtel Money).

L'objectif est de remplacer le processus manuel actuel (deplacement des agents, saisie sur Excel) par une solution numerique en temps reel, qui reduit les erreurs et donne au gerant une vision consolidee de son activite.

## Fonctionnalites principales

L'application est divisee en deux espaces distincts, selon le role de l'utilisateur.

### 1. Espace Gerant (Administrateur)

Le gerant est le proprietaire du reseau de cash points. Il dispose d'une vue d'ensemble.

- Tableau de bord global : total encaisse sur tous les points en temps reel, nombre de rapports recus, ecarts signales. Graphique des revenus mensuels filtre par annee.
- Gestion des agents : creation des comptes (nom, email, mot de passe temporaire, affectation a un cash point). Recherche par nom ou cash point, pagination (10 par page).
- Equipe et cash points : liste des agents, statut actif/desactive, detail de l'agent selectionne, cash points du reseau.
- Validation des rapports : consultation du detail d'un rapport envoye par un agent (produits vendus, operations Mobile Money, detail des billets), validation ou signalement d'un ecart. Pagination (5 par page).
- Versements recus : historique des versements physiques effectues par les agents (table transfers). Pagination (10 par page).
- Fiches de paie : consultation et generation PDF des fiches de paie par mois. Recherche par nom ou cash point, pagination (10 par page). La paie ne compte que les rapports valides.
- Parametrage : gestion des produits (pagination 10 par page), des baremes de bonus Mobile Money (par operateur et type d'operation), et des taux de paie.

### 2. Espace Agent (Operateur de terrain)

L'agent est la personne qui tient le cash point au quotidien.

- Tableau de bord personnel : nom de l'agent, cash point, total encaisse du jour, stock restant, nombre de rapports du mois, ecart du dernier rapport. Affichage des 3 derniers rapports maximum.
- Saisie du rapport journalier : formulaire guide en 3 onglets (Produits, Mobile money, Caisse avec detail des billets). Un seul rapport par jour est autorise (blocage cote front et cote Edge Function). Le detail des billets (cash_breakdown) est envoye et stocke.
- Historique : liste paginee (5 par page) de tous les rapports transmis, avec filtres par statut.
- Versement : enregistrement des especes remises au gerant (table transfers).
- Fiche de paie : consultation de la fiche de paie calculee pour le mois en cours.

## Architecture technique

- Frontend : React Native (Expo) + TypeScript. Navigation via React Navigation (Stack et Bottom Tabs). Detection du format (mobile/desktop) via useWindowDimensions.
- Backend et base de donnees : Supabase (PostgreSQL). Toutes les donnees sont stockees dans des tables relationnelles.
- Securite (Row Level Security - RLS) : chaque table est protegee par des regles strictes. Un agent ne peut lire que ses propres donnees, tandis que le gerant a une politique d'acces global.
- Authentification : geree par Supabase Auth.
- Edge Functions (Deno) :
  - create-user : creation d'un agent par le gerant.
  - calculate-report : calcul des ventes, revenus, bonus Mobile Money et ecarts. Verifie l'unicite du rapport par jour (erreur 409 si deja envoye).
  - calculate-payroll : calcul de la fiche de paie d'un agent (ne compte que les rapports status = valide).
  - get-dashboard-stats : agregation des donnees pour le tableau de bord gerant (graphique filtre par annee).
- PDF : generation via expo-print, avec ecriture base64 dans documentDirectory via expo-file-system/legacy pour contourner les restrictions d'Expo Go sur Android.

## Stack technique

- Frontend : React Native, Expo, TypeScript
- Navigation : React Navigation (Stack et Bottom Tabs)
- Backend : Supabase (PostgreSQL, Auth, Edge Functions, RLS)
- Design : theme personnalise Vola+ (couleurs : creme #F8F7F4, navy #1A1D29, violet #6C5CE7, vert #A8E063)

## Bibliotheques a installer

En plus des dependances Expo de base, le projet utilise :

- @react-navigation/native
- @react-navigation/native-stack
- @react-navigation/bottom-tabs
- @supabase/supabase-js
- @expo/vector-icons
- react-native-safe-area-context
- react-native-screens
- expo-print (generation PDF)
- expo-sharing (partage PDF)
- expo-file-system (ecriture du PDF en base64, import legacy)
- react-native-web (pour la version PWA)

Toutes ces dependances sont deja listees dans le package.json du projet. Il suffit de faire npm install apres avoir clone le depot.

## Installation et demarrage (developpement)

### Prerequis

- Node.js (version LTS, 18 ou superieure recommandee)
- npm (inclus avec Node.js)
- L'application Expo Go sur un telephone (iOS ou Android)
- Un projet Supabase (gratuit), ou acces au projet existant
- Git installe

### Etapes pour le developpeur

#### 1. Cloner le depot et installer les dependances

```
git clone https://github.com/AnachiAndria/MyCash-Cash-Point-Management-System.git
cd MyCash-Cash-Point-Management-System
git checkout hasiniaina
npm install
```

#### 2. Configurer la base de donnees Supabase

Creez un nouveau projet sur supabase.com (ou utilisez celui de l'equipe).

Liez le projet local au projet distant :

```
npx supabase link --project-ref <votre-project-id>
```

Appliquez toutes les migrations (cree les tables, triggers, RLS, et la colonne cash_breakdown) :

```
npx supabase db push
```

#### 3. Configurer les variables d'environnement

A la racine du projet, creez un fichier .env :

```
cp .env.example .env
```

Remplissez-le avec l'URL et la cle Publishable de votre projet Supabase :

```
EXPO_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

#### 4. Creer le compte Gerant (Administrateur)

L'application ne permet pas de s'inscrire en tant que gerant. Le compte est cree par la migration bootstrap_admin.sql.

Identifiants par defaut :
- Email : admin@vola.mg
- Mot de passe : ChangeMe123!

Important : pour des raisons de securite, modifiez ces identifiants dans le fichier SQL avant de deployer l'application chez un client, ou demandez au client de changer son mot de passe des sa premiere connexion.

Procedure manuelle (depannage) : si le script n'a pas fonctionne, creez l'Admin manuellement :
1. Allez dans Authentication > Users sur Supabase et cliquez sur Add User.
2. Allez dans la table profiles et modifiez la ligne de cet utilisateur pour mettre son role a gerant.

#### 5. Deployer les Edge Functions

Toutes les Edge Functions doivent etre deployees sur Supabase :

```
npx supabase functions deploy create-user
npx supabase functions deploy calculate-report
npx supabase functions deploy calculate-payroll
npx supabase functions deploy get-dashboard-stats
```

Note : les Edge Functions utilisent la variable d'environnement SUPABASE_SECRET_KEYS. Verifiez qu'elle est bien configuree dans les secrets Supabase (Settings > Edge Functions > Secrets).

#### 6. Lancer l'application

```
npx expo start
```

Scannez le QR code avec Expo Go sur votre telephone (mobile), ou appuyez sur w pour ouvrir la version web dans le navigateur.

En cas de probleme de cache apres une mise a jour :

```
npx expo start -c
```

## Gestion de la base de donnees (migrations)

Ce projet utilise le systeme de migrations Supabase pour versionner la structure de la base de donnees.

Liste des migrations actuelles :
- 20261126000000_initial_schema.sql — Tables initiales, triggers, RLS
- 20261126000001_bootstrap_admin.sql — Creation du compte Admin
- 20261126000002_secure_trigger.sql — Force les nouveaux comptes a etre agents
- 20261126000003_secure_role_update.sql — Empeche les agents de modifier leur role
- 20261204000000_business_logic_schema.sql — Tables bonus_scales, report_lines, mobile_money_ops
- 20261207000000_fix_permissions_and_variance.sql — Colonne variance_reason et permissions
- 20261208000000_payroll_settings.sql — Table payroll_settings
- 20261212000000_fix_transfers_cashpoint.sql — Correction de la table transfers (cashpoint_id vers cashpoint_name)
- 20261215000000_report_cash_breakdown.sql — Colonne cash_breakdown (JSONB) sur reports

### Premiere installation chez le client

1. Creez un nouveau projet Supabase.
2. Liez le projet local :
   ```
   npx supabase link --project-ref <project-id-du-client>
   ```
3. Appliquez les migrations :
   ```
   npx supabase db push
   ```
   Cela execute tous les fichiers SQL dans supabase/migrations/ et cree les tables et regles de securite.

### Pour les developpeurs (mise a jour du schema)

Si vous modifiez la base de donnees :

Sans Docker (Windows sans Docker Desktop) : creez manuellement un fichier .sql dans supabase/migrations/ avec un timestamp (exemple : 20261216000000_ma_modification.sql), puis executez :
```
npx supabase db push --remote
```

Avec Docker :
```
npx supabase db pull --remote
```

Important : apres toute mise a jour de migration, les developpeurs qui recuperent le code doivent executer npx supabase db push --remote pour appliquer les changements.

## Creation du compte Administrateur (bootstrap)

Lors de la premiere installation, un compte Administrateur (Gerant) doit etre cree pour pouvoir acceder a l'application.

Le fichier de migration 20261126000001_bootstrap_admin.sql cree automatiquement ce compte lors de l'execution de npx supabase db push.

Identifiants par defaut :
- Email : admin@vola.mg
- Mot de passe : ChangeMe123!

## Tests rapides apres installation

1. Connectez-vous avec admin@vola.mg / ChangeMe123!.
2. Creez un agent depuis la page Equipe.
3. Connectez-vous avec le compte agent cree.
4. Envoyez un rapport journalier depuis l'espace agent (un seul par jour).
5. Validez le rapport depuis l'espace gerant.
6. Verifiez la fiche de paie (les rapports valides doivent etre comptes).
7. Testez la generation PDF de la fiche de paie (web et mobile).

## Points d'attention pour les developpeurs

- expo-file-system : sur mobile, la generation PDF utilise expo-file-system/legacy pour ecrire le fichier base64 dans documentDirectory (contourne les restrictions d'Expo Go sur Android). Ne pas migrer vers la nouvelle API File/Paths sans tester sur Expo Go.
- Expo Go : certaines fonctionnalites comme Sharing.shareAsync peuvent etre limitees sur Expo Go. Pour un test complet en production, utiliser un development build (npx expo run:android).
- Un rapport par jour : l'Edge Function calculate-report verifie l'unicite du rapport pour un agent_id + date. Le front (AgentReportScreen) affiche un ecran bloquant si un rapport a deja ete envoye.
- Paie = rapports valides uniquement : l'Edge Function calculate-payroll filtre sur status = valide. Les rapports en attente ou en ecart ne sont pas comptes.
- Graphique annuel : l'Edge Function get-dashboard-stats renvoie revenue_chart avec un champ annee. Le front filtre par annee pour eviter les melanges 2026/2027.
- Responsive : chaque ecran utilise useWindowDimensions et des styles conditionnels isMobile. Le rendu desktop doit rester intact apres toute modification.

## Commandes utiles

| Commande | Description |
| --- | --- |
| npx expo start | Lancer l'application (Expo Go) |
| npx expo start -c | Lancer avec cache vide |
| npx expo start --web | Lancer uniquement la version web |
| npx supabase db push --remote | Appliquer les migrations Supabase |
| npx supabase functions deploy <nom> | Deployer une Edge Function |
| npx expo export -p web | Build PWA |
| npx workbox-cli generateSW workbox-config.js | Generer le service worker PWA |
| npx serve dist | Servir la PWA en local |

