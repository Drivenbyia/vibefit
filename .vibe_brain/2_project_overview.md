---
type: AUTO-SAVE & UPDATE
last_updated: 2026-12-04
---

# 🗺️ Project Overview — VibeFit

## État actuel du projet
- **Phase : 🎨 Direction artistique figée — « Los Santos Dusk » (GTA San Andreas / Cali 90s / hip-hop / ciné 80s / streetwear), persistée dans `DESIGN.md`**
- Branche active : `claude/tdee-window-analysis-c0pm6h-coherence` (empilée sur `claude/tdee-window-analysis-c0pm6h`)
- **Hébergement : GitHub Pages** (`.github/workflows/pages.yml`, `https://drivenbyia.github.io/vibefit/`) — Netlify abandonné (quota de déploiements atteint) ; `netlify.toml` conservé, inerte
- **Suite de tests : Vitest, 458 tests** — `npm test`
- **Lint : ESLint 9** — `npm run lint` (`eslint.config.js`, règles React du projet)
- **CI : GitHub Actions** (`.github/workflows/ci.yml`) — `npm ci`, `npm run lint`, `npm test`, `npm run build` sur chaque PR et chaque push sur `main`, Node 20 comme Netlify

### Session 2026-12-22 (suite) — Import Santé : rattrapage d'hier
- L'import accepte plusieurs jours (un dictionnaire par jour) ; le raccourci
  est à modifier par le développeur (boucle de 2 tours). L'ancien marche toujours.
- Durée totale de sommeil lue sans troncature (« 7:42:10 » donnait 7 h 00).

### Session 2026-12-22 — Liens entre mesures, « Maintenant », saisie en une phrase
- Aujourd'hui ouvre sur ce qu'il reste (kcal, protéines, exemple chiffré), puis
  un champ « une phrase » (tapée ou dictée, aperçu avant écriture).
- 8 croisements entre mesures testés sur 90 jours ; seul un lien testé s'affiche.
- « + » : enchaîne score, VFC, poids (taille le lundi). En-tête : bande des 7 jours.
- Aucun calcul de cible ou de TDEE modifié, aucune migration.
- À décider : prévision de poids, analyse par l'API Claude (sortirait du Local First).

### Session 2026-12-06 — Fenêtre TDEE ancrée sur la dernière saisie, cohérence 21 / 28 j
- La fenêtre de 14 j finit au dernier jour qui croise pesée et apport (≤ 3 j,
  ≥ 10 j croisés), puis repli inchangé. Un jour vide ne déplace plus le TDEE :
  série réelle au 06/12 → 08/11 → 05/12, ~2 238 (±216), au lieu de 2 279.
- Cohérence à l'allongement : si le TDEE de la fenêtre allongée sort de la
  fourchette de la plus courte, l'allongement est refusé et AUCUN TDEE n'est
  adopté : « Lecture provisoire — 21 j et 28 j ne concordent pas », deux
  valeurs affichées, cibles inchangées, prioritaire sur « Mesure incohérente ».
  Série réelle au 05/12 : 21 j ~1 787 (sous le plancher) / 28 j ~2 238 (±216).
  Recalibration non faite : à la main par le développeur.

### Session 2026-12-04 — « + » réservé aux saisies manuelles
- Le « + » ne propose plus que score de sommeil, VFC de récupération, poids,
  tour de taille (`MANUAL_METRIC_IDS`, `utils/quickEntry.js`) ; il s'ouvre sur
  le score de sommeil. Apport, protéines, pas et durée de sommeil (remplis par
  l'import Santé) restent ouvrables depuis leurs anneaux et widgets.

### Session 2026-11-30 — Fenêtre TDEE : ancrage récent, 28 j, atypique sans effet
- Fenêtre de 14 j choisie parmi celles finies depuis ≤ 3 j avec ≥ 10 j
  croisés (sinon repli sur l'ancien score) ; horizon de scan 35 j.
- Allongement 14 → 21 → 28 j dès que les données le permettent ; seules la
  coupure et le début de calibration (+ 3 j de marge) l'arrêtent, plus le
  garde-fou de plausibilité. Nouvelle cause `horizon`, plus d'arrêt muet.
- Jour atypique : repère pour l'export, n'agit plus sur le calcul.
- Série réelle au 30/11 : 06/11 → 19/11 (~2 465 ±543, vieille de 11 j) devient
  02/11 → 29/11 (~2 407 ±197, lisible). Recalibration non faite : à la main
  par le développeur.

### Session 2026-11-16 — Rapport coach : trois défauts de lecture corrigés
- Phase sans effort (`isTrainingSuspended`) : plus d'objectif de pas dans la
  ligne 🎯 (« suspendu ») ni dans « Pas montre (7 j) » du Contexte courant.
- Jours futurs de la semaine en cours retirés (lus comme des trous de saisie).
- Semaines entièrement vides regroupées sur une ligne en fin de rapport.
- Coach IA intégré (API Claude) étudié puis écarté par le développeur : clé
  API et coût à l'usage non souhaités. Le rapport reste collé dans le projet Claude.
- Ouvert : l'app affiche encore un objectif de pas pendant l'arrêt
  (`PhaseRestCard`, widgets Cibles, `ExpenditureCard`) — à trancher.

### Session 2026-11-15 (suite) — Aujourd'hui « Pile » : anneaux, widgets, saisie au « + »
- Trois maquettes (canevas Design) : A · Pile, B · Pulse, C · Cruise. Choix du
  développeur : A + la saisie « + » à réglette de B, import Santé en un appui.
- Aujourd'hui : import Santé plein en tête, anneaux apport/protéines/pas,
  widgets poids/sommeil/macros/cœur, « + » → panneau réglette ; cartes de
  saisie complètes sous « Saisie détaillée ». DESIGN.md §3 bis.
- Étendu à tous les onglets : widgets 2 × 2 en tête de Semaine, Cibles,
  Données ; « + » global (monté dans `App`). Bande d'état en carte widget,
  primitives sans bordure, champs en Anton : grammaire unique (DESIGN.md §3 bis).
- Pile Wallet des cartes d'état, graphiques animés (tendance, récupération),
  réglette de l'objectif de pas, éditeurs cyclés repliés : faits.

### Session 2026-11-14 (suite) — Audit lecture / saisie / intelligence, lots 1 à 3
Audit de l'app au rendu (Chromium 390 px, jeu de données calqué sur la série
réelle) et de l'historique des échanges. Plan en 6 lots, détaillé dans la
section **Backlog** ; lots 1 à 3 livrés dans cette PR, lots 4 à 6 à arbitrer.

- **Lot 1 — un chiffre, une écriture** : `utils/format.js` (virgule décimale,
  signe typographique, accords). En-tête Semaine : écart à la cible en
  **kcal/j** (il était en cumul hebdo, « −1 088 kcal », à côté de trois
  « −218 kcal/j »). Carte Poids : écart première → dernière pesée en encre
  neutre, « stable » sous la résolution de la balance (il était vert, « −1,0 kg
  sur la semaine », pendant que la bande refusait de conclure). Plus de
  « semaine(s) ». Dates de fenêtre en JJ/MM.
- **Lot 2 — le TDEE se lit** : `projectReadability` (trendUncertainty) et
  `signals.readableFrom` — date AU PLUS TÔT d'une tendance lisible, d'après le
  bruit de pesée mesuré et la rupture qui bloque l'allongement (série réelle :
  17/11, fenêtre de 21 j). Bande d'état en clair : « Dépense estimée entre
  1 502 et 2 410 kcal/j : fourchette trop large pour ajuster tes cibles.
  Lisible au plus tôt le 17/11… ». `targets/TdeeRange.jsx` : fourchette à 95 %
  sur une piste, estimation, base des cibles, plancher — « ta base est dans la
  fourchette ». « TDEE bas » masqué tant que la tendance est illisible.
- **Lot 3 — la saisie se voit** : `utils/dayCompleteness.js`,
  `useEntryChecklist`, `today/EntryChecklist.jsx` — quatre pastilles (Poids,
  Sommeil, Apport, Pas) sous la bande, un tap mène à la carte et au champ ;
  sur le jour courant, « Hier à compléter : … » ouvre la veille. La pesée
  d'hier n'est jamais réclamée (elle ne se rattrape pas).
- **Lots 4 et 5** (accord du développeur le 14/11) : `ui/Fold.jsx` (`<details>`
  natif), `week/WeekSection.jsx`, `targets/CycleEditors.jsx`. Carte d'apport :
  « depuis MyFitnessPal ».
- Aucune donnée ni schéma modifié ; aucun fichier supprimé.

### Session 2026-11-15 (suite) — Import Santé qui se met à jour, sommeil
- Raccourci validé de bout en bout (8 valeurs). Correctif côté raccourci :
  chaque recherche Santé était branchée sur le résultat de la précédente.
- `applyHealthImport` : un import remplace ses propres valeurs (`day.imported`),
  jamais une saisie manuelle. Import possible à toute heure.
- `sleepMin` accepté en secondes, minutes ou heures (unité devinée).
- Sommeil calculé par l'app depuis les phases brutes (`sleepStages`,
  `sleepDurations`), phases « Awake » / « In Bed » écartées.

### Session 2026-11-15 — Import Santé : premier essai réel corrigé
- Premier essai sur iPhone refusé : Raccourcis copie le dictionnaire comme
  fichier JSON, `readText()` ne le voyait pas. Lecture par
  `navigator.clipboard.read()` (texte puis tout type « json »), repli sur
  `readText()` ; JSON extrait du premier « { » au dernier « } ».
- « Regrouper par Jour » renvoie une ligne par source (« 1113\n0 ») : on
  garde la plus grande valeur, sans additionner (doublons iPhone/montre).
- Erreurs plus parlantes : presse-papier vide, ou début du contenu reçu.

### Session 2026-11-14 (suite) — Import Apple Santé (raccourci iOS)
- Bouton « Importer depuis Santé » sur Aujourd'hui : lit le presse-papier
  rempli par le raccourci « VibeFit Santé » et fusionne sans écraser.
- Raccourci à monter par le développeur (nutrition MyFitnessPal via Santé,
  pas, poids, FC repos, VFC SDNN). Sommeil et VFC de récupération : saisie
  manuelle en attendant de valider leur lecture dans Raccourcis.

### Session 2026-11-14 — PR D : ruptures de fenêtre, protéines de phase, jour atypique
- L'allongement de la fenêtre TDEE s'arrête aux ruptures (coupure, début de
  calibration, jour `atypical`, plus 3 jours de marge) et quand il rendrait
  le TDEE incohérent. Verdict « Lecture provisoire ».
- Série réelle au 13/11 : 14 j (31/10 → 13/11), ~1 956 kcal ±454, plus de
  « Mesure incohérente ». Contrôle prévu vers le 05/12.
- Cible unique de phase : protéines 130 g (`REST_PROTEIN_G`).
- Carte « Jour atypique » (Aujourd'hui), publiée dans l'export.
- À faire par le développeur dans l'app : base TDEE 1 950, preset au choix
  (Sèche légère ⇒ 1 750, Sèche forte ⇒ 1 600 avec le plancher ; cible visée
  ~1 650).

### Session 2026-11-07 — PR C : régression robuste Theil-Sen
- Pente retenue : Theil-Sen (médiane des pentes entre paires) sur les pesées
  mesurées seules. Ancienne OLS sur poids interpolés gardée en contrôle
  (`signals.control`), visible dans « Détail du calcul » (Cibles, replié).
- Incertitude : résidus autour de la droite de Theil-Sen (ordonnée =
  médiane de y − pente·x), même formule qu'en PR B.
- Série réelle : Theil-Sen +0,70 kg/sem → 1 154 kcal ; OLS +0,87 → 963.
  Toujours « Mesure incohérente » : la hausse s'étale sur 6 jours, ce n'est
  pas un point isolé. Exclure 24-25/10 (PR D) donnerait encore 1 253 (TS) /
  887 (OLS) : seule une fenêtre plus longue tranchera.

### Session 2026-11-07 — PR B : résolution de balance, incertitude de la tendance
- Réglage racine `scaleResolutionKg` (0,1 / 0,5 / 1, défaut 0,5), carte
  « Résolution de la balance » dans Cibles ; la saisie du poids suit ce pas.
- Erreur standard de la pente (pesées mesurées seules), variance =
  résidus/(n−2) + résolution²/12, convertie en ±kcal à 95 % (t de Student).
- Intervalle > ±300 kcal ⇒ « Tendance pas encore lisible », fenêtre allongée
  à 21 puis 28 j (même fin, hors coupure et après calibration), pas de
  recalibration. TDEE affiché « ~X kcal (±Y) » partout.
- « Confiance » séparée en Complétude (jours croisés) et Précision
  (±kcal : bonne ≤ 150, moyenne ≤ 300, insuffisante au-delà).
- Série réelle : ±491 kcal (0,5 kg), non allongeable (calibration au 24/10).

### Session 2026-11-07 — PR A : garde-fou de plausibilité du TDEE, GitHub Pages
- Premier TDEE après calibration : 963 kcal à « confiance 100 % », juste
  arithmétiquement, faux physiologiquement (balance au kg rond, fenêtre
  ouverte sur un jour de jeûne). Plan en 4 PR : A garde-fou, B résolution de
  balance et incertitude, C Theil-Sen, D jours atypiques (à proposer).
- **PR A** : profil racine `profile { sex, birthYear, heightCm }` (additif,
  migré vide, restauré s'il est dans le fichier), carte « Profil » dans
  Cibles. Mifflin-St Jeor au poids lissé courant. TDEE < 1,1 × BMR ou
  > 4000 ⇒ `tdeeCheck.status = 'implausible'`, `adaptiveTDEE = null`,
  calcul brut gardé dans `measuredTDEE` (explication seule). Statut
  « Mesure incohérente — vérifie pesées et saisie » dans Cibles, bande
  d'état, bilan, export, contexte coach ; il remplace la confiance. Profil
  incomplet ⇒ TDEE « non vérifié », recalibration bloquée.
- Règles de recalibration extraites en fonction pure
  (`utils/recalibration.js`), testable sans React.
- Seuil arbitré : plancher dur 1,1 × BMR (1874 pour 35 ans / 175 cm /
  78 kg). Entre 1,1 et 1,25 × (< 2130) : valide, « TDEE bas — à confirmer
  sur la prochaine fenêtre », pas de recalibration proposée à lui seul.
- **Hébergement** : `VITE_BASE` dans `vite.config.js`, manifeste PWA en
  chemins relatifs, workflow Pages. Données `localStorage` liées à l'origine :
  exporter depuis Netlify, « Restaurer » sur github.io.

### Session 2026-10-24 (nuit) — PR lundi et coupure
- Bilan : le LUNDI, sans tour de taille saisi, le rappel passe AVANT la
  calibration ; les autres jours, il reste juste après.
- Contexte courant : dernière coupure = période non suivie la plus récente.
  Toute mesure datée d'avant son début est marquée « avant coupure » ; sans
  mesure depuis la reprise, « — (dernière : 90,5 cm le 17/08, avant
  coupure) » — pour tous les champs mesurés (taille, poids, pas, protéines,
  sommeil, VFC et FC repos, ces deux-là avec la montre nommée). Une moyenne
  7 j qui inclut un jour d'avant la coupure le signale.

### Session 2026-10-24 (nuit) — PR bilan : tour de taille (n°12)
- `weeklyCheckIn` : action « Mesure ton tour de taille à jeun » quand aucune
  taille n'est saisie dans la semaine calendaire en cours (lundi →
  aujourd'hui, hors coupure), placée juste après la calibration — donc
  invisible tant que la calibration est active (jusqu'au 06/11 au plus tôt).
- Accord « 1 j comparable ».

### Session 2026-10-24 (nuit) — PR export : bloc « Contexte courant »
- `utils/coachContext.js` (pur) : bloc Markdown en tête du rapport, avant
  les semaines — date, phase (dates), preset (+ base), TDEE adaptatif ou
  calibration (fenêtre, confiance / n/14, date au plus tôt), cible (unique
  pendant la phase), poids lissé + tendance, 3 dernières tailles, pas montre
  7 j vs objectif, protéines 7 j vs plancher, sommeil 7 j, VFC RMSSD et FC
  repos 7 j (sans verdict). « — » pour toute donnée absente.
- Calculs réutilisés (`extractSignals`, `computeRecovery`, moyennes
  existantes) ; aucune écriture.

### Session 2026-10-24 (soir) — PR bilan du dimanche (n°3bis)
- `utils/weeklyCheckIn.js` (pur) : lignes Poids (vs semaine préc.), Écart à
  la cible, Protéines (jours ≥ plancher), Pas montre, Calibration ou TDEE
  mesuré ; puis UNE action (calibration › recalibration proposée ›
  protéines › écart › pas › rien). Jamais « rien à corriger » pendant la
  calibration.
- `useWeeklyCheckIn` : dimanche = semaine en cours, sinon la dernière
  complète — sauf si elle est entièrement non suivie (alors « en cours ») ;
  lit `useAdaptiveTargets` sans écrire.
- `CheckInCard` en tête de la Semaine. Recalibration proposée, jamais
  appliquée (décision opt-in du 2026-07-29).

### Session 2026-10-24 (soir) — PR référence de récupération (n°4bis)
- `utils/recoveryBaseline.js` : RMSSD et FC repos des nuits de la montre
  portée aujourd'hui (jours partiels exclus, bornes de plausibilité),
  28 nuits affichées, référence sur 60 jours, plage habituelle (moyenne ±
  écart-type) à partir de 28 nuits ; moyenne des 7 derniers jours avec le
  nombre réel de nuits.
- `RecoveryCard` (Semaine, sous les diagnostics) : progression « en
  construction n/28 », deux courbes nuit par nuit avec la plage en fond,
  encre neutre, « Arrêt médical : mesures affichées, aucun verdict ».
- `WeekLine` : option `band`, points réduits pour les séries > 14.

### Session 2026-10-24 (soir) — PR lisibilité de la Semaine (n°9, n°10)
- **n°9** — Tendance calorique : repère de cible (100 %) sur chaque barre ;
  la position porte le sens, la couleur renforce (vert/or indiscernables en
  protanopie). Légende « Cible du jour ».
- **n°10** — `WeekView.jsx` 81 → 67 lignes : `week/WeekReminder.jsx`
  (rendu statique identique à l'octet près, 8 états).
- Tendance 12 semaines (retours du développeur sur iPhone) : zone non suivie
  d'un seul bloc (`shadedRuns`, plus de coutures) ; mesure absente nommée
  (« taille — · écart — »).

### Session 2026-10-24 (soir) — PR n°6 : tendance sur 12 semaines (lecture seule)
- `utils/longTrend.js` : `computeLongTrend` — par semaine, poids moyen, tour
  de taille moyen, écart apport − cible par jour comparable (cible de chaque
  jour à SA date via l'historique), semaine entièrement non suivie. Aucune
  écriture, aucun champ nouveau.
- `LongTrendCard` (Semaine, sous la carte Poids) : trois petits graphiques à
  un seul axe chacun (`ui/WeekLine`, `week/GapBars`), colonnes de semaines
  communes, tap = lecture de la semaine, légende, tableau des valeurs.
- `WeekView.jsx` à 81 lignes (+2) — une ligne au-delà du seuil indicatif.

### Session 2026-10-24 (soir) — PR n°8 : découpage Header / StatusBand
- `Header.jsx` 116 → 54 lignes : `layout/Skyline.jsx` (silhouette + palmiers),
  `layout/DateNav.jsx` (navigation jour par jour).
- `StatusBand.jsx` 155 → 67 lignes : `today/StatusTrend.jsx` (légende +
  tracé), `today/statusBandTheme.js` (tonalités et icônes).
- Aucun changement de comportement : rendu statique de 206 variantes
  identique à l'octet près avant/après.

### Session 2026-10-24 (soir) — PR linter
- ESLint 9 en devDependency, `eslint.config.js`, script `lint`, étape CI.
  12 erreurs initiales traitées sans changement de comportement (décision
  dans `4_business_decisions.md`).
- Ordre du soir validé : linter → n°8 (découpage Header/StatusBand, sans
  changement de comportement) → n°6 (graphique 8–12 semaines, lecture
  seule). Règle : aucune modification du modèle de données ni du stockage.

### Session 2026-10-24 (suite) — PR n°4 : historique des cibles
- Champ racine `targetHistory` (`models/protocol.js` : `sanitizeTargetHistory`,
  migration, restauration — absent du fichier ⇒ historique intact).
- `utils/targetHistory.js` : `settingsAt`, `targetResolver` (date → cibles
  résolues, cible unique recalculée par entrée), `recordSettingsChange`
  (fige les réglages sortants jusqu'à hier).
- `mathUtils.dayTarget(targets, key, day, phases)` : `targets` objet ou
  résolveur. `calculateWeeklyBalance` passe par lui.
- `useResolvedTargets` (App) : `targets` courants + `dayTargets` du jour
  affiché (en-tête, Aujourd'hui). `useWeekStats` résout chaque jour
  (`targetsOn`, aussi pour `KcalTrendCard`).
- Écritures : `useTargetsManager` (preset, édition, maintenance, reset) et
  recalibration passent par `recordSettingsChange`.
- Changement de preset confirmé (`presetSwitchMessage`, `useTargetsManager`) :
  cause probable de la perte du preset Sèche légère avant le 24/10.
- Amorçage validé par le développeur, fichier hors dépôt (`{ days: {},
  targetHistory }`) à passer par « Restaurer » APRÈS déploiement de la PR :
  Sèche légère base 2000 SANS cible WE jusqu'au 28/07 (la règle « WE dérivé »
  date du 29/07), puis WE 1840 jusqu'au 23/10 ; réglages courants dès le 24/10.

### Session 2026-10-24 (suite) — PR n°2 : visibilité de la calibration
- `calibrationState` (adaptiveTDEE) parcourt chaque jour du début de
  calibration à aujourd'hui et expose `incompleteDays` (jours PASSÉS sans
  pesée et/ou apport — aujourd'hui jamais, la journée n'est pas finie),
  `todayStatus` et `earliestCompletion` (date la plus proche de 14/14 si
  chaque jour à venir est complet). Compte `crossedDays` inchangé.
- `calibrationDayStatus` / `CALIBRATION_DAY` (counted, no_weight, no_intake,
  empty) et `calibrationProgress(data)` pour le calendrier.
- `utils/calibrationCopy.js` : textes partagés — diagnostic Semaine (« 14/14
  au plus tôt le 06/11. À compléter : 25/10 (pesée)… »), bande d'état
  (version courte, 2 jours au plus), carte TDEE des Cibles (date).
- Calendrier Semaine : marque sous chaque jour pendant la calibration (coche
  = compté, balance = pesée manquante, couverts = apport manquant ; forme =
  sens, `warn` pour un manque), légende, `aria-label` par jour. Disparaît
  une fois le seuil atteint.

### Session 2026-10-24 (suite) — PR n°1 : protection des données
- `navigator.storage.persist()` demandé au lancement (`useStoragePersistence`),
  réponse affichée dans la carte **PROTECTION** de Données (protégé / non
  garanti).
- Champ racine `lastBackupAt` écrit par l'export JSON (`useBackupExport`,
  chemin unique), avancé par la restauration jusqu'à `exportedAt` du fichier,
  jamais reculé. `migrateData` l'initialise à `null`.
- `BackupReminderCard` sur Aujourd'hui (jour courant) au-delà de 7 jours sans
  export ou si jamais exporté, en `warn`, avec « Exporter maintenant ».
- `useDataProtection` regroupe les trois dans `App` (80 → 82 lignes).

### Session 2026-10-24 (suite) — Backlog priorisé, PR n°3 : CI
- Backlog d'améliorations priorisé (impact pour le suivi / effort) validé par
  le développeur, inscrit dans la section **Backlog** ci-dessous. Une PR par
  amélioration, feu vert du développeur entre chaque.
- **n°3 — CI (cette PR)** : workflow GitHub Actions tests + build. Aucune
  dépendance ajoutée, aucun code applicatif modifié.

### Session 2026-10-24 — Reprise après 2 mois : arrêt médical, coupure, Apple Watch
Contexte : aucune saisie du 20/08 au 23/10/2026, arrêt médical (tout effort
interdit, marche autorisée) depuis le 29/08 jusqu'à l'épreuve d'effort du
01/03/2027, Garmin remplacée par une Apple Watch le 19/10. Plan en 7 étapes
validé étape par étape.

- **Étape 0 — faite** : sauvegarde horodatée de `vibefit_v1` (56 jours) et de
  l'export Apple Santé, inventaire des mesures du trou (hors dépôt : données
  personnelles). Constats : la synchro Garmin → Santé s'arrête le 28/09, Garmin
  n'écrit aucune VFC dans Santé, l'Apple Watch écrit SDNN **et** RMSSD.
- **Étape 1 — faite** : schéma v2 additif (`models/protocol.js`) — `periods`
  (coupures à périmètre), `phases` (fin prévue ≠ clôture), `devices`
  (chronologie des montres), source de mesure explicite ou déduite. Restauration
  qui garde ces listes, export horodaté à la minute, phase/coupure/montre et
  sources publiées dans le rapport. **Aucun calcul n'est encore branché.**
- **Étape 2 — faite** : la coupure (périmètre nutrition) est branchée.
  `extractSignals` neutralise les jours coupés, traite chaque segment
  séparément (rejet des aberrants, interpolation, lissage) et n'accepte que des
  fenêtres de 14 jours sans jour coupé — plus de fenêtre tronquée. Tracé et
  poids courant limités au dernier segment. `computeWeeklyHistory` vide les
  champs nutritionnels des jours coupés (pas et sommeil intacts) et expose
  `excludedDays` ; `diagnose()` ne juge que les semaines postérieures à la
  dernière semaine coupée.
- **Arbitrages validés pour la suite** : cible unique = (TRAIN+OFF)/2 puis
  plancher 1600 (Maintenance = TDEE) · pas iPhone du 29/09 au 18/10 étiquetés
  sous-estimés, période exclue de tout · VFC : RMSSD nocturne en principal,
  SDNN en complément, nouvelle référence Apple · séances Santé (vélo 12/10, 2
  marches) gardées à titre d'info seulement · ECG ignoré · jours partiels
  (20/08, 21/08, 05/09, 28/09, 19/10) exclus de toute référence.
- **Étape 3 — faite** : phase « Arrêt médical ». `dayType(key, day, phases)`
  renvoie `rest` pendant une phase sans cyclage — avant la bascule manuelle et
  la séance, rien ne rouvre TRAIN. `computeSingleTarget` = milieu
  (TRAIN+OFF)/2 des formules brutes, plancher 1600 direct ; `resolveTargets`
  l'ajoute sous `rest` (dérivée, jamais stockée) et devient la source unique
  des cibles servies (App → Header/Today/Week). UI : badge de phase à la place
  du sélecteur TRAIN/OFF/WE, carte « Séances suspendues » à la place de la
  carte Séance, bouton chantier masqué, carte de phase dans Cibles avec
  clôture manuelle proposée à partir de la fin prévue. Taux des presets et
  guide de tendance calculés sur la cible unique. Export : « Cible unique ».
  **Solde de la semaine** limité aux jours hors coupure (demande du
  2026-10-24), dénominateur « x / y jours saisis · hors période non suivie ».
- **Étape 4 — faite** : calibration du TDEE. Champ racine `calibration`
  `{ start, seedTDEE, requiredDays: 14 }` (sanitize, migration, restauration).
  `extractSignals` n'utilise aucune donnée antérieure à `start` et ne publie
  aucun TDEE tant que 14 jours croisés poids × apport (cumulés, coupures
  exclues) ne sont pas réunis — `signals.calibration`. Statut
  `DIAGNOSIS.CALIBRATING` (remplace tout verdict nutritionnel), bande d'état
  « Calibration en cours n/14 », carte TDEE et export idem. Données : fichier
  de protocole v2 (TDEE 2050, cibles Maintenance 2050, calibration au 24/10).
  Phase : clôture disponible à tout moment (confirmée, rappelle la fin
  prévue), fin prévue éditable dans Cibles (refusée avant le début).
- **Étape 5 — faite** : `diagnose({ trainingSuspended })` renvoie
  `PLATEAU_SUSPENDED` à la place de PLATEAU_CONFIRMED / PROGRESSING pendant la
  phase ; portes de données/adhérence, rétention d'eau et calibration restent
  actives et prioritaires. Bande d'état : ligne neutre « Plateau non évalué ».
  Rappel hebdo de phase (`phaseReminderCopy`) : cible unique, apport moyen des
  jours saisis et écart — plus de Garmin, de solde ni de jours TRAIN. R2/R4/R5
  marquées non applicables dans la spec (`5_v2_expert_system_specs.md` § 7).
- **Étape 6 — faite** : sources et références montre. `isReferenceMeasure` :
  seules les mesures de la montre portée aujourd'hui, hors jours partiels
  (périodes `partial`, scope `recovery`), entrent dans les moyennes de pas et
  de sommeil de l'historique (NEAT, sommeil) — les semaines Garmin ne
  nourrissent aucune référence Apple, l'iPhone seul jamais. Sommeil : verdict
  VFC/FC repos désactivé pendant la phase, puis 4 semaines de la montre
  courante exigées ; dette de sommeil conservée. Saisie aux intitulés
  d'Apple Santé (2026-10-31) : « VFC de récupération » (`hrv`, principal),
  « Variabilité de la fréquence cardiaque » (`hrvSdnn`, complément),
  « Fréquence cardiaque au repos », « Score de sommeil », « Temps de sommeil » ;
  bouton « Pas iPhone seul » avec source affichée. Calories montre : retirées
  de la saisie et de l'affichage (2026-10-31, demande du développeur) ; les
  valeurs déjà saisies restent dans les données et l'export —
  l'en-tête Semaine publie l'ÉCART À LA CIBLE (`targetGap`). Rappel hebdo de
  phase : protéines vs plancher (alerte écrite) et pas MONTRE vs 8000 avant
  les calories (demande du 2026-10-24). Protocole v3 : 5 jours partiels.
- **Étape 7 — faite (code)** : saisie Apple option A — guide repliable des
  5 valeurs (`AppleEntryGuide`, jours Apple Watch seulement), champ optionnel
  `infoActivities` (séances Santé à titre d'info : carte en lecture seule,
  ligne d'export, lu par aucun calcul). Fichiers d'import hors dépôt, à passer
  par « Fusionner » après validation de la liste : mesures Apple 19–24/10 et
  activités du 12/10. Test de fusion par l'UI sur copie : 6 jours ajoutés,
  aucun jour existant modifié.
- **Nettoyage — fait** : `weeklyReminderCopy` réécrite (objectif par preset,
  constat sur l'écart à la cible, plus de Garmin ni de calories montre) et
  rebranchée hors phase ; `WeekView.jsx` 88 → 77 lignes (`WeekDiagnostics`).
  Procédure finale rejouée sur la sauvegarde brute : migration → Restaurer v3
  → Fusionner Apple → Fusionner 12/10, zéro jour d'origine modifié.
- **Améliorations futures (non traitées)** :
  - ~~**Historiser les cibles**~~ → traité par la PR n°4 (`targetHistory`).
  - ~~`Header.jsx` (116 l.) et `StatusBand.jsx` (155 l.) dépassent la règle des
    80 lignes~~ → découpés (PR n°8).
  - Option B (Raccourci iOS → JSON → Fusionner) pour la saisie Apple.

### Session 2026-08-03 — Le sommeil devient un diagnostic, le chantier une donnée
Quatre chantiers, tous issus d'un même constat : plusieurs données étaient
**saisies puis jamais confrontées à quoi que ce soit**.

- **Diagnostic de sommeil** (`utils/sleepDiagnosis.js`, `hooks/useSleepDiagnosis.js`,
  `week/SleepDiagnosisCard.jsx`). Les 4 champs sommeil n'entraient dans aucun
  diagnostic : ni `extractSignals`, ni `diagnose()`, ni `diagnoseNeat()`, ni
  `summarizeStatus()` ne les regardaient. Deux signaux distincts : **dette**
  (durée moyenne < 6 h 30, seuil absolu) et **tension** (VFC/FC repos dégradées
  contre la ligne de base personnelle). Non soumis à la porte d'adhérence, pour
  la même raison que le NEAT.
- **Jour de chantier** (`models/day.js` → `heavyWork`). Effort lourd hors séance,
  structuré plutôt que laissé aux notes. Volontairement séparé de `workout` : un
  chantier ne doit PAS basculer le type du jour. Compté dans la fenêtre TDEE
  (`signals.heavyWorkDays`) et publié dans l'en-tête du rapport.
- **Export enrichi** : nouvelle ligne « 🎯 Preset / Cibles / Objectif pas ». Le
  rapport publiait des mesures sans dire à quoi elles obéissaient.
- **Import non destructif** (`backupUtils.mergeDays`) : second chemin d'import
  qui ne remplit que les champs vides. L'unique chemin existant fusionnait au
  niveau du JOUR — un apport partiel effaçait en silence les macros déjà saisies.
- **Régression corrigée au passage** : le test « semaine vide » de l'export
  ignorait le sommeil ; une semaine où seules les nuits étaient renseignées
  s'annonçait « aucune donnée saisie ». Prédicat `hasAnyData` désormais unique
  et partagé avec la ligne du jour.
- Vérifié : 149/149 tests, `vite build` OK, et **contrôle au rendu** (Chromium
  390 px) — bande d'état en tension, carte Semaine, pill chantier à 44 px, trois
  boutons de backup, zéro erreur console, zéro débordement horizontal.

### Session 2026-08-01 — Fix PWA figée sur la date de la veille au réveil
Signalé avec captures d'écran : téléphone samedi 6h33, la PWA affichait encore
vendredi. Ce n'était **pas** un bug de fuseau horaire (`toKey()` avait déjà été
audité deux fois et est correct en date locale) — la cause était que
`App.jsx` calculait `dateKey` une seule fois via `useState(() => toKey(new
Date()))`, exécuté au montage seulement. Une PWA installée n'est pas rechargée
à chaque réouverture (l'OS suspend le JS en arrière-plan), donc `dateKey`
restait figé sur la dernière date réellement montée.

- Nouveau hook `hooks/useCurrentDateKey.js` : recalcule la date au réveil
  (`visibilitychange`/`focus`), mais **seulement** si l'app affichait encore
  l'ancien "aujourd'hui" — une navigation manuelle vers un jour passé dans
  `WeekView` n'est jamais écrasée.
- `App.jsx` : `useState` brut remplacé par ce hook, import direct de `toKey`
  retiré (n'était plus utilisé ailleurs dans le fichier).
- Vérifié : 111/111 tests (inchangés — le chemin dépend d'événements DOM que
  jsdom ne simule pas de façon représentative), build OK (20 précaches).

### Session 2026-07-30 (suite 5) — Cohérence DA de la bande : le tracé de tendance
Demande de vérifier que la bande est vraiment cohérente avec la DA, quitte à
créer des graphiques inexistants. L'audit a donné raison : la bande livrée au
tour d'avant était **l'élément le moins VibeFit de l'app** — un rectangle à
bordure colorée, sans la signature (piste lumineuse + marqueur de cible), et
qui affichait la tendance de poids en **texte** dans une app où chaque valeur
est un tracé qui glowe.

- **`ui/Sparkline.jsx`** — premier graphique de série temporelle du projet. Ce
  n'est pas une courbe décorative : c'est le mécanisme « valeur contre cible »
  appliqué au poids, la seule métrique qui y échappait. Le guide = la
  trajectoire que le preset prédit (`presetWeeklyRate`, même source que
  `PresetPickerCard`). **L'écart entre les deux courbes est la perte de poids
  qui manque.**
- **`minSpan`, le plancher d'amplitude** — trouvé au rendu, pas aux tests. Une
  échelle qui s'ajuste toujours au contenu ment : un guide « maintenance »
  écarté de 0,12 kg occupait 40 % de la hauteur et se lisait comme une
  divergence grave.
- **Une correction de couleur invisible à l'œil, trouvée par calcul** : en
  tonalité neutre, courbe `muted` contre guide `tick` = ΔE 7.5 en vision
  **normale** (seuil dur 15). Deux gris indiscernables. Passée à `ink` (ΔE 36).
- Détails techniques qui se paient sinon au rendu : point d'arrivée en
  sous-tracé de longueur nulle (un `<circle>` deviendrait une ellipse dans un
  viewBox étiré), tireté légitime ici car le guide *est* une projection, un
  seul axe (même mesure), un seul libellé direct.
- La ligne de mesure **cède** la tendance au tracé — la répéter en texte à 3 cm
  de la courbe serait la duplication refusée à une page d'accueil.
- Vérifié : 111/111 tests, build OK, Playwright sur build de prod — 3 scénarios
  (dérive NEAT, sèche qui progresse, plateau sous sèche = guide en pente contre
  courbe plate) × 2 viewports, zéro erreur console.

### Session 2026-07-30 (suite 4) — Bande d'état : l'app se met à parler
Demande d'une page d'accueil « tendances / état de forme », avec invitation
explicite à dire si l'idée était mauvaise. **Refusée, et remplacée** : le jour
à renseigner reste l'écran d'atterrissage. Détail dans
`4_business_decisions.md`, récit dans `3_dev_journal.md`.

- **Pourquoi pas une home** : `TodayView` est le seul écran où l'on *produit*
  de la donnée — une home coûte un tap sur 100 % des ouvertures pour une info
  vue une fois par semaine ; et `WeekView` contient déjà tout, une home serait
  un **troisième** rendu des mêmes chiffres.
- **Le vrai manque** : `plateauProtocol` / `neatDrift` / `adaptiveTDEE` ne
  vivaient que dans un onglet qu'il faut penser à ouvrir. Or le cas terrain
  fondateur de R3 est celui qu'on n'ouvre pas (pas effondrés de 62 % pendant
  deux mois, sans signal). Un diagnostic qui attend qu'on vienne le chercher
  n'est pas un diagnostic.
- **Livré** : `StatusBand` en haut de `TodayView` — un verdict, une phrase, une
  ligne `−0,48 kg/sem · TDEE 2 690 kcal · conf. 100 %`, un tap vers `WeekView`.
- **Non-duplication par construction** : `useVibeStatus` **rejoue** les hooks
  de `WeekView` avec la même résolution de cibles (`targets ?? DEFAULT_TARGETS`)
  au lieu de recalculer — les deux écrans ne *peuvent pas* diverger. Coût
  assumé : `extractSignals` évalué 3× par rendu (30 jours en mémoire).
- **Deux silences volontaires** : masquée sur un jour passé (elle parle de
  MAINTENANT) et sur installation neuve (aucun chiffre ⇒ `null`).
- **Régression attrapée au rendu, encore une largeur** : la ligne de mesure
  passait sur 2 lignes. Mesurée au `Range` (un `<div>` bloc fait toujours la
  largeur du conteneur — c'est le *texte* qu'il faut mesurer), corrigée de
  316 px à 283 px. Vérifiée à 360 px aussi, le format où la version 11 px
  cassait sans que ça se voie à 390.
- Vérifié : 106/106 tests, build OK (20 précaches, inchangé), Playwright sur
  build de prod — 2 scénarios × 2 viewports, zéro erreur console.

### Session 2026-07-30 (suite 3) — Refonte typographique : 5 rôles, sortie d'IBM Plex
Le développeur a validé la DA mais demandé d'aller beaucoup plus loin sur les
polices pour ressentir l'ADN hip-hop LA. L'audit lui a donné raison de façon
concrète : `.vf-body` et `.vf-mono` étaient **encore IBM Plex**, reliquat de la
1re direction ayant survécu à deux re-directions — la police corporate d'IBM
composait 80 % du texte réellement lu. Détail dans `4_business_decisions.md`,
récit dans `3_dev_journal.md`.

- **5 rôles** au lieu de 4 : `.vf-gothic` **UnifrakturCook** (blackletter — ADN
  LA : *The Chronic*, plaques lowrider, tatouage chicano) · `.vf-hero`
  **Anton** (gros chiffres) · `.vf-display` **Archivo Black** (capitales
  tracées, flocage de maillot) · `.vf-body` **Barlow** (grotesque de
  signalétique) · `.vf-mono` **Azeret Mono**. IBM Plex Sans/Mono et Archivo
  variable supprimées.
- **Poids** : 13 woff2 / 276 Ko pour 5 familles, contre 11 / 268 Ko pour 4 —
  +8 Ko seulement (Plex et Archivo variable sortis, Barlow limité à 400/600/700).
- **`.vf-chrome`** : dégradé argent clippé sur le texte pour le « Vibe » du
  wordmark (plaque de club lowrider). Encadré par un `@supports` — sans ça,
  `color: transparent` sur un navigateur sans `background-clip: text` rendrait
  le wordmark invisible.
- **Deux règles dures nouvelles**, avec garde-fous grep : (1) jamais de
  `fontWeight` inline sur `.vf-hero`/`.vf-display` — Anton et Archivo Black
  n'ont qu'une graisse réelle, un style inline gagne sur la classe et produit
  un faux gras baveux ; (2) blackletter en casse mixte uniquement, ≥16px, 3
  emplacements autorisés — en capitales c'est illisible.
- **Régression attrapée au rendu seulement** : Archivo Black étant plus large,
  « SOUS LA CIBLE » dans `BalanceRing` passait à 101 px pour 92 px de passage
  libre et mordait sur l'arc. Mesurée au `getBBox()`, redimensionnée à 82.9 px.
  Ni les tests ni le build ne pouvaient la voir.
- Refus explicite : **pas de police graffiti/tag** — illisible en français
  accentué et effet « déguisement » qui décrédibilise la direction.
- Vérifié : 96/96 tests, build OK (20 précaches), les 5 familles confirmées
  chargées, pire cas blackletter mesuré, zéro erreur console, ≥44px OK.

### Session 2026-07-30 (suite 2) — Troisième direction : « Los Santos Dusk »
Le développeur a demandé d'aller plus loin sur l'app comme test de direction
artistique, avec sa propre référence : GTA San Andreas / Californie 90s /
hip-hop / ciné 80s / streetwear. `DESIGN.md` réécrit une 3e fois. Détail dans
`4_business_decisions.md`, récit dans `3_dev_journal.md`.

- **Palette** : couleurs de gang du jeu détournées en couleurs d'état — vert
  Grove Street `#3FC94F` (dans la cible), gold Vagos `#FFB627` (manque), néon
  coucher-de-soleil `#FF3D68` (hors bornes), purple Ballas `#B27CE8` (lipides,
  éclairci depuis la teinte réelle du jeu pour passer l'AA en texte). Fond
  presque noir mais **chaud** (`#150F1A`, violet de crépuscule), pas neutre.
- **Leçon appliquée du tour précédent** : tous les noms de tokens `PALETTE`
  restent identiques à la direction « Signal » — seules les valeurs hex
  changent. Aucun audit ligne-à-ligne nécessaire cette fois (contrairement au
  tour d'avant où `paper`→`bg` et l'inversion de luminance `ink`/`surface`
  avaient forcé un audit de 9 sites).
- **Nouveau** : `Header.jsx` gagne un fond dégradé (`SUNSET`, nouveau token
  décoratif) + un composant `Skyline` (silhouette immeubles/palmiers en SVG) ;
  nouvelle fonte auto-hébergée Anton (poster condensé) et rôle typo `.vf-hero`
  pour le wordmark et les gros chiffres ; helper `sticker(hex, offset)` (ombre
  dure décalée, patch sérigraphié) combiné au `glow()` existant sur les pills
  actives ; grain VHS très discret (`body::after`, opacité 0.035).
- Un mot du brief (« pornographie ») ne correspondait à rien dans le reste de
  la demande ni dans le produit — exclu explicitement dans `DESIGN.md` §0.
- Vérifié : 96/96 tests, build OK (17 précaches, +2 pour Anton), Anton
  confirmée chargée, cibles tactiles ≥44px reconfirmées, zéro erreur console
  sur les 3 écrans, contraste AA revérifié y compris sur le dégradé
  décoratif (texte confiné à sa bande sombre du haut, seul endroit qui passe).

### Session 2026-07-30 (suite) — Rejet de « Millimétré », re-direction « Signal »
Premier rendu de « Millimétré » jugé « triste et froide » par le développeur,
référence donnée : Whoop. `DESIGN.md` **réécrit en totalité** (pas complété) —
c'est un vocabulaire visuel opposé, pas une variante de couleurs. Détail dans
`4_business_decisions.md`, récit dans `3_dev_journal.md`.

- **Palette** : presque noire (`bg #0A0B0D`, `surface #16181B`) + états saturés
  qui **glowent** — `deep` vert `#2FEA7A` (dans la cible), `warn` amber
  `#FFB020` (manque), `alert` rouge `#FF4D5E` (hors bornes), rampe catégorielle
  blue/purple. Nouveau helper `glow(hex, size)` dans `config.js`.
- **`PALETTE.ink`/`PALETTE.surface` inversent de luminance** par rapport à
  l'ancienne palette (ink : quasi-noir → quasi-blanc). Les 9 sites qui
  utilisaient `color: PALETTE.surface` comme raccourci « texte clair sur fond
  sombre » ont été réaudités un par un (pas de sed global) et routés vers le
  nouveau token `inkSoft` — un remplacement mécanique les aurait rendus
  illisibles sans qu'aucun test ne le révèle.
- **Signature** : la « règle graduée » (bouts droits, encoche gravée) devient
  une **piste/anneau lumineux** à bouts ronds (`strokeLinecap: round`,
  `borderRadius: 999`) qui glowe dans sa couleur d'état. `BalanceRing.jsx`
  utilise un filtre SVG (`feGaussianBlur`) plutôt qu'un simple `box-shadow`
  pour un glow net sur le tracé épais. Le **marqueur de cible** est la seule
  pièce conservée de l'ancienne signature — propre à VibeFit (macros/calories
  *contre* une cible), absent des cadrans Whoop (score continu sans cible).
- **Layout** : rayons inversés — 0/2/3 (angles vifs) → 12–20px + 999 (rond
  complet). Cartes remontées à 20px, contrôles à 12px.
- Vérifié : 96/96 tests, build OK, contraste AA recalculé sur toute la
  palette (dont les paires texte-sur-remplissage-saturé — piège identifié :
  `ink` sur `alert` échoue à 2.94:1, d'où `inkSoft`), cibles tactiles ≥44px
  reconfirmées, zéro erreur console (Playwright, 3 écrans).

### Session 2026-07-30 — Re-direction visuelle « Millimétré » (superseded le jour même)
`DESIGN.md` à la racine est devenu la **mémoire de direction artistique** du
repo — ce principe survit au changement de direction ci-dessus, le contenu non.

- **Deux interdits levés** : le fond crème `#F6F2EC` + accent orange `#FF5A1F`
  (pairing crème/terracotta refusé) et `Inter Tight` en police de corps.
- `accent`/`accentDark` **supprimés** de `PALETTE`, leurs 37 sites routés
  sémantiquement plutôt que remplacés en masse — ce réflexe (router site par
  site plutôt que sed global dès qu'un token change de sens) a resservi
  immédiatement à la session suivante.
- Polices auto-hébergées (`public/fonts`, 8 woff2, 216 Ko, précachées par
  Workbox) : ce choix n'a pas été remis en cause par le rejet de la palette et
  reste en place tel quel.

### Session 2026-07-29 — Audit des calculs, 3 lots
Commits : `10a7b68` (math TDEE), `7cb82e7` (cohérence cibles), `9f9b252` (protocole plateau)

1. **Math TDEE** — bug principal : le déséquilibre journalier était divisé par 14 alors que l'écart de demi-moyennes couvre 7 jours ⇒ erreur systématique de **291 kcal/j** (TDEE réel 2550 → calculé 2259). Remplacé par une régression OLS sur poids interpolés. Rejet des aberrations, plus de propagation à plat, recouvrement poids × apport exigé, pénalité de récence.
2. **Cohérence des cibles** — le TDEE adaptatif n'alimentait aucune cible (seul l'export le lisait). Branchement **opt-in** via `RecalibrateCard`. `DEFAULT_TARGETS` dérivé. Écart de cyclage préservé sous le plancher. Plancher protéines garanti. La séance loggée pilote le type de jour. Apport et cible comparés sur la même base.
3. **Protocole anti-rationalisation** — `plateauProtocol.js`, diagnostic pur croisant TDEE / poids / adhérence. Porte d'adhérence prioritaire, garde-fou rétention d'eau. Aucune action automatisée.

4. **Libellés des presets** — les `sub` figés de `config.js` annonçaient des taux faux d'un facteur ~2 : ils ignoraient le week-end, qui n'a aucune cible et dilue le déficit sur 2 jours sur 7. « Sèche forte : perte ~500 g/sem » délivrait en réalité **234 g/sem**. Remplacés par `presetRateLabel()`, calculé depuis les cibles effectives et la composition de semaine dérivée du calendrier.

5. **R3 NEAT_DRIFT dégelée** — `neatDrift.js` : détection de l'effondrement de l'activité, déclenchée par un cas terrain où les pas ont chuté de 62 % (−698 kcal/j de dépense) sans que l'app ne signale quoi que ce soit pendant deux mois.

6. **Cible week-end dérivée** — cause racine du trou dont les lots 4 et 5 ne corrigeaient que les symptômes. Le WE reçoit la moyenne pondérée des jours de semaine au lieu de `kcal: null`, et reste effaçable à la main. **Moteur gelé ensuite** : la contrainte est la donnée (0 semaine exploitable pour le backtesting §9), plus le code.

7. **Saisie structurée du sommeil** — score / durée / HRV sortis du texte libre des notes. Capture uniquement : aucune règle, aucun seuil. Rétrocompatible sans migration.

Vérifié sur build de production (Playwright) : TDEE mesuré **2551** sur vérité terrain 2550, recalibration 2000 → 2551 (TRAIN 2751 / OFF 2351), diagnostics discriminants, taux de presets exacts, zéro erreur console.

## Structure des fichiers (src/)

```
src/
  styles/
    fonts.css          — @font-face des 13 woff2 auto-hébergés (UnifrakturCook, Anton,
                         Archivo Black, Barlow, Azeret Mono) — voir DESIGN.md §2
  constants/
    config.js          — PALETTE (direction « Los Santos Dusk » — voir DESIGN.md), PRESETS,
                         STORAGE_KEY, seuils (KCAL_FLOOR, PROTEIN_FLOOR, MIN_BASE_TDEE,
                         MIN_CYCLE_GAP) et bornes de plausibilité du signal
  utils/
    dateUtils.js       — toKey (date LOCALE), dayTypeFromKey, fmtFr, shortFr, addDays, startOfWeek
    mathUtils.js       — num, calculateWeeklyBalance, calculateWeightStats, computeWeeklyHistory,
                         aggregateSleep
    backupUtils.js     — exportBackup, importBackup
    exportUtils.js     — getHistoricalWeeks(data, n) : export Markdown 8 semaines (AI Bridge V2 + header)
    adaptiveTDEE.js    — extractSignals(data) (dont weightSeries, série lissée pour le TRACÉ seul)
                         + olsSlope() : TDEE par régression OLS, Sliding Window
                         (scan 30j, fenêtre 14j pénalisée par la récence), rejet des aberrations,
                         recouvrement poids × apport, lissage 7j pour l'affichage seul
    plateauProtocol.js — diagnose() : croisement TDEE / poids / adhérence. DIAGNOSTIC PUR, sans action
    neatDrift.js       — diagnoseNeat() : R3 NEAT_DRIFT, chute brutale + dérive installée des pas.
                         Indépendant de la porte d'adhérence (les pas survivent au décrochage du suivi)
    presetUtils.js     — computePresetTargets, clampTargetField, macroConflictKcal, deriveBaseTDEE,
                         DEFAULT_TARGETS (dérivé de DEFAULT_TDEE — ici pour éviter un cycle d'import)
    reminderUtils.js   — weeklyReminderCopy(presetId, …) : texte rappel hebdo par type d'objectif
    format.js          — formats français partagés (fmtInt, fmtDec, fmtSigned, fmtDayMonth, plural)
    dayCompleteness.js — dayChecklist(day), yesterdayGap(data, todayKey) : complétude de la saisie, PUR
    vibeStatus.js      — summarizeStatus() : ARBITRE PUR de la bande d'état. Ne calcule aucun
                         diagnostic, choisit lequel publier et le raccourcit. Rétention d'eau
                         prioritaire sur les avertissements (elle bloque une coupe injustifiée).
                         Prépare aussi le tracé : poids lissé + guide dérivé de presetWeeklyRate
    __tests__/         — adaptiveTDEE, presetUtils, mathUtils, plateauProtocol, neatDrift, sleep,
                         vibeStatus (106 tests)
  models/
    day.js             — emptyDay (dont sleep: score/durationMin/hrv/rhr), dayType
                         (typeOverride > séance loggée > calendrier)
  hooks/
    useVibefitStorage.js  — source de vérité localStorage (clé vibefit_v1) + baseTDEE persisté
    useCurrentDateKey.js  — dateKey qui se resynchronise au réveil de la PWA (visibilitychange/
                            focus), sans écraser une navigation manuelle vers un jour passé
    useWeekStats.js       — dérivation hebdo (days, weekly, séries, macros, plancher protéines en jours)
    useDayMetrics.js      — métriques du jour (cibles, totaux, alertes, isToday)
    useVibeStatus.js      — verdict de la bande d'état. REJOUE usePlateauDiagnosis/useNeatDrift
                            avec la même résolution de cibles que useWeekStats : les deux écrans
                            ne peuvent pas diverger
    useTargetsManager.js  — logique presets/TDEE/updateField/reset
    useAdaptiveTargets.js — TDEE mesuré + recalibration OPT-IN des cibles
    usePlateauDiagnosis.js— croisement TDEE / poids / adhérence pour WeekView
    useNeatDrift.js       — surveillance de l'effondrement du NEAT pour WeekView
    useBackupManager.js   — export/import/reset des données
    useDataProtection.js  — stockage persistant (useStoragePersistence), âge de la dernière
                            sauvegarde (backupStatus), export daté (useBackupExport)
    useTransientValue.js  — feedback éphémère avec cleanup ; useClipboardCopy.js — copie + feedback
  components/
    ui/                — Card, StatCard, NumberInput (local state + onBlur différé), Pill,
                         Sparkline (TRACÉ DE TENDANCE — la signature étendue au temps : poids réel
                         contre trajectoire prévue par le preset, plancher d'amplitude minSpan),
                         Label, SectionLabel, FontStyles (affectation des 5 rôles typo + .vf-chrome),
                         Bar (PISTE LUMINEUSE — signature, remplissage rond + glow + marqueur de cible)
    layout/            — Header (+ DateNav, Skyline), DayTypeSwitcher, PhaseBadge, BottomNav
    views/             — chaque vue = orchestrateur pur ≤ 50 lignes + sous-composants ≤ 80 lignes
      TodayView.jsx    + today/   (StatusBand = le verdict des diagnostics remonté au-dessus de
                                   la saisie, jour courant uniquement, tap → WeekView ; BalanceCard, BalanceRing = la piste refermée en anneau lumineux, EnergyStat, MacrosCard, IntakeCard, ExpenditureCard, WorkoutCard, BodyCards, NotesCard)
      WeekView.jsx     + week/    (WeekSummary, WeekCalendar, DiagnosisCard, NeatCard, NetBalanceCard, DayBar, KcalTrendCard, MacroBar, ProteinBadge, AveragesCard, KcalAverageRow, WaistCard, WeightCard, ReminderCard, ExportButton)
      TargetsView.jsx  + targets/ (PresetPickerCard, RecalibrateCard, StepsCard, TargetEditor, FooterCards)
      DataView.jsx     + data/    (BackupCard, DataInfoCards)
  App.jsx              — Orchestrateur pur (69 lignes)
```

## Fonctionnalités V1.0 — Scope gelé
- [x] Tracker quotidien (entraînement + nutrition + pas)
- [x] Bilan hebdomadaire avec analytique (WeekView — solde, tendance, moyennes macros)
- [x] Suivi du poids corporel (pesée quotidienne, stats hebdo, delta)
- [x] Import/export backup JSON local (100% offline)
- [x] PWA offline-first (installable, cache Workbox)
- [x] Gestion des objectifs caloriques (PRESETS : maintenance, sèche, bulk)

## Fonctionnalités V2 livrées

### Phase A (2026-06-01)
- [x] **AI Bridge V1 — Export Markdown presse-papiers** (`WeekView` → bouton "Partager au Coach", `exportUtils.js`)
- [x] **TDEE Adaptatif** — module `adaptiveTDEE.js` : lissage poids 7j, interpolation null-safe, tendance 14j, confidence 0–100%
- [x] **Sliding Window TDEE** — algorithme `findBestWindow()` : scan 30j, sous-fenêtres 14j, Data Quality Score (poids∩calories), arbitrage plus-récente en cas d'égalité, dégradation gracieuse < 14j, exposition `windowStart`/`windowEnd`
- [x] **AI Bridge V2 Header** — première ligne du Markdown : TDEE | tendance | confiance | apport moyen | période retenue
- [x] **Badge Protéines** — pill discret dans WeekView si moyenne hebdo < 160 g (seuil fixe)

### Phase B (2026-06-02)
- [x] **Moteur d'Objectifs Dynamiques** — `presetUtils.js` : `baseTDEE` source de vérité, formules TDEE-based pour chaque preset (Maintenance ±200, Sèche légère, Sèche forte, Bulk, Diet Break), migration silencieuse depuis l'ancien schéma
- [x] **Fix preset sync** — éditer TRAIN/OFF en Maintenance recalcule `baseTDEE` sans décrocher le preset ; switcher de preset recompute depuis la vraie maintenance personnelle
- [x] **Fix UX saisie** — `NumberInput` : état local interne, mode différé `onBlur` pour les kcal (fini les recalculs à chaque frappe), plancher 1600 kcal au blur, garde vide (pas de crash)

### Phase C (gelée — backtesting requis)
- [x] **R3 NEAT_DRIFT** — dégelée et implémentée (diagnostic seul) : chute brutale + dérive installée des pas
- [ ] R2 PERTE_RAPIDE, R4 PLATEAU_STRICT, R5 WEEKEND_FAILURE, R6 CORTISOL_SPIKE

## Backlog
> Priorisé le 2026-10-24 (impact pour le suivi / effort). Une PR par
> amélioration, feu vert du développeur entre chaque. Ordre d'exécution
> validé : n°3 → n°1 → n°2 → n°4. **n°2 et n°4 mergés avant le 06/11/2026**
> (premier TDEE mesuré possible, première recalibration). Le reste attend.

**Plan « lecture / saisie / intelligence » (audit du 14/11)**
- [x] **Lot 1 — Un chiffre, une écriture** (S) : formats français partagés,
  écart à la cible en kcal/j partout, poids hebdo sans faux verdict.
- [x] **Lot 2 — Le TDEE se lit** (M) : fourchette visuelle, texte en clair,
  date au plus tôt d'une tendance lisible.
- [x] **Lot 3 — La saisie se voit** (M) : liste de saisie du jour, rattrapage
  d'hier.
- [x] **Lot 4 — Semaine allégée** (M) : intertitres « Cette semaine » /
  « Tendances » ; pesées, tour de taille, apport total et rappel hebdo sous
  « Détail de la semaine » (replié, rien de retiré). 3,8 → 2,9 écrans. Le
  bilan précise « · écoulée » quand il parle de la semaine précédente.
- [x] **Lot 5 — Cibles allégées** (S) : profil et balance sous « Réglages de
  mesure » (ouvert tant que le profil est incomplet) ; pendant une phase, les
  éditeurs TRAIN / OFF / WE sous « Cibles cyclées ». 3,8 → 2,3 écrans.
- [~] **Lot 6 — Saisie sans recopie** = n°5 : bouton « Importer depuis
  Santé » livré côté app (PR #35), raccourci iOS à monter. La liste de saisie
  montre alors ce que l'import n'a pas rempli (sommeil, VFC de récupération).

**Engagé, dans l'ordre**
- [x] **n°3 — CI GitHub** (S) : tests + build sur chaque PR. *Mergée — PR #17.*
- [x] **n°1 — Protection des données** (S) : *mergée — PR #18.* `navigator.storage.persist()`,
  date du dernier export affichée, rappel au-delà de 7 jours. L'export reste
  manuel (Local First, décision 2026-05-04).
- [x] **n°2 — Visibilité de la calibration** (S) — *avant le 06/11* — *mergée — PR #19* : marquer
  les jours qui comptent (poids × apport) et signaler pesée ou apport
  manquant. Aujourd'hui `WeekCalendar` marque « saisi » un jour à kcal, pas ou
  séance, sans pesée.
- [x] **n°4 — Historique des cibles** (M) — *avant le 06/11* — *mergée — PR #20, amorçage restauré sur l'iPhone* : journaliser
  `{ date, presetId, baseTDEE, targets }` à chaque changement et résoudre la
  cible d'un jour à sa date. Schéma additif ⇒ entrée dans
  `4_business_decisions.md`.

**En attente**
- [x] **Linter** (S) : *mergée — PR #21*. PR séparée. `CLAUDE.md` cite `npm run lint`, absent de
  `package.json`. Ajoute une devDependency ⇒ décision à documenter.
- [~] **n°5 — Raccourci iOS → presse-papier → Importer** (option B) : côté
  app livré le 14/11 (bouton « Importer depuis Santé »). Reste : sommeil et
  VFC de récupération dans le raccourci.
- [x] **n°6 — Historique graphique multi-semaines** (M) : *mergée — PR #23*.
  Poids, tour de taille, écart à la cible sur 12 semaines, lecture seule.
- [x] **n°9 — Tendance calorique lisible sans la couleur** (S) : *mergée — PR #24*.
- [x] **n°10 — Découpage de `WeekView.jsx`** (S) : *mergée — PR #24*.

**Engagés ensuite (choix du développeur, 24/10 soir), lecture seule**
- [x] **n°4bis — Référence de récupération Apple Watch** : *mergée — PR #25*. VFC (RMSSD) et FC
  repos nuit par nuit contre ta propre référence (montre courante, jours
  partiels exclus), « référence en construction n/28 », affichage seul
  pendant l'arrêt (décision du 2026-10-24).
- [x] **n°3bis — Bilan du dimanche** : *mergée — PR #26*.
- [x] **n°11 — Export : contexte courant pour le coach** : *mergée — PR #27*.
- [x] **n°12 — Bilan : tour de taille du lundi** : *mergée — PR #28* ; le lundi,
  avant la calibration (PR lundi et coupure).
- [ ] **n°13 — Contexte courant : mesures « avant coupure »** : *en cours —
  `claude/lundi-et-coupure`*. la semaine écoulée en une carte —
  TDEE mesuré et recalibration proposée avec sa raison, verdicts, une
  seule action. Rien n'est stocké.
- [ ] **n°7 — Sortie de phase** (S) : rappel J−7 avant l'épreuve d'effort du
  01/03/2027, puis clôture → recalibration → 4 semaines de référence VFC. En
  février.
- [x] **n°8 — Dette** (S) : *mergée — PR #22*.
  `Header.jsx` (116 l.) et `StatusBand.jsx` (155 l.) au-delà des 80 lignes.

**Écarté** : R2/R4/R5 (gelées, sans objet pendant l'arrêt — spec § 7) ·
facteur Garmin ↔ Apple (décision 2026-10-24) · page d'accueil (décision
2026-07-30).

## Spécifications V2 — AI Bridge (Export LLM)
> Statut : **LIVRÉ — commit `d01d7c2` (2026-05-11)**

### Objectif
Permettre à l'utilisateur de partager un résumé structuré de ses 8 dernières semaines (Markdown) directement dans le presse-papiers, pour consultation par un coach ou un LLM externe.

### UI/UX — Bouton "Partager au Coach"
- **Position** : En bas de `WeekView`, sous la section Notes.
- **Design** : Bouton secondaire/ghost, minimaliste — respecte la charte graphique V1 (pas de nouvelle couleur, pas de nouvelle icône imposée).
- **Interaction** : Copie directe du Markdown généré dans le presse-papiers via `navigator.clipboard.writeText()` — zéro redirection, zéro appel réseau.
- **Feedback** : Toast ou changement d'état du bouton ("Copié !") pendant ~2 secondes.

### Data Layer — Extraction historique
- **Scope** : 8 semaines glissantes (56 jours).
- **Fonction utilitaire** : `getHistoricalWeeks(n)` dans `src/utils/` — filtre les clés `vibefit_v1` du `localStorage` sur les `n` dernières semaines.
- **Aucune modification de schéma** : la structure localStorage existante (clé `vibefit_v1`) est suffisante, sans migration requise.
- **Gestion des trous** : les semaines sans saisie apparaissent explicitement dans le Markdown généré (mention `"Aucune donnée saisie pour cette semaine"`) — pas d'omission silencieuse.
- **Nouveaux utilisateurs** : `getHistoricalWeeks(n)` retourne uniquement les semaines disponibles — pas d'erreur, pas de semaines fictives.

### Robustesse & Performance
- **Data Layer V1 jugée suffisante** : remonter 56 jours de logs en client-side pur ne génère pas de latence mesurable — aucune optimisation préalable requise.
- **Contrainte de bundle** : la fonction d'export est un utilitaire léger, chargé en `lazy` ou importé à la demande — elle ne doit pas alourdir le bundle initial ni la charge mémoire au démarrage.
- **Offline-first garanti** : la génération du Markdown est 100% locale, aucune dépendance réseau.

## Dépendances actives
| Package | Version | Usage |
|---------|---------|-------|
| react | ^18.3.1 | UI framework |
| react-dom | ^18.3.1 | DOM rendering |
| lucide-react | ^0.453.0 | Icônes |
| vite | ^5.4.10 | Build tool |
| eslint (+ @eslint/js, eslint-plugin-react, eslint-plugin-react-hooks, globals) | ^9.39 | Lint — dev uniquement |

## Points de vigilance actuels
- ~~`node_modules` absent en remote~~ → **levé** : `npm install` + `vite build` fonctionnent désormais en session (vérifié 2026-06-11).
- `baseTDEE` persiste en localStorage : toute modification du schéma de formules (deltas) nécessite une migration explicite ou un reset.
- Reliquat non-bloquant restant : `NumberInput` ignore les props `step`/`inputMode` passées pour le poids. (~~pill "Aucune"~~ → corrigé via `workout: 'none'` ; ~~timers sans cleanup~~ et ~~WeekView 575 lignes~~ → corrigés par le refactoring 2026-06-11.)
