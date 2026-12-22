---
type: RÉFÉRENCE — lire avant toute proposition architecturale
---

# ⚖️ Business Decisions — VibeFit

> Ce fichier documente toutes les décisions techniques et produit significatives, avec leur contexte et leur justification. Toute proposition architecturale doit être confrontée à ce document avant validation.

---

## Template de décision
```
### [DATE] — [Titre court]
- **Décision** : …
- **Contexte** : …
- **Alternatives considérées** : …
- **Raison du choix** : …
- **Impact** : …
- **Réversibilité** : Facile / Moyenne / Difficile
```

---

## Décisions enregistrées

### 2026-12-22 — Import Santé sur deux jours, durée de sommeil jamais tronquée
- **Décision** : (1) le presse-papier peut contenir plusieurs dictionnaires, un par jour (aujourd'hui et hier) ; chacun est rangé à sa `date`. Sans date, un dictionnaire ne vaut pour aujourd'hui que s'il est seul. (2) `sleepMin` est lu dans toutes ses formes (« 7:42:10 », « 7 h 42 min », secondes) ; une forme inconnue est ignorée.
- **Contexte** : lecture du raccourci du développeur (« Vibe fit du soir »). Il ne lit que la journée en cours : un soir oublié était perdu. « 7:42:10 » s'enregistrait 7 h 00 quand les phases étaient inexploitables.
- **Alternatives considérées** : (a) « 2 derniers jours » groupés par jour dans une seule valeur — écarté : plusieurs lignes signifient déjà plusieurs sources (iPhone, montre), et un jour vide décalerait les autres ; (b) second raccourci pour hier — écarté, deux gestes.
- **Raison du choix** : une boucle de deux tours dans le raccourci, aucune ambiguïté de date. Règle d'écriture inchangée : l'import ne remplace que ses propres valeurs.
- **Impact** : `parseHealthImports`, `applyHealthImports`, `parseSleepTotal`. L'ancien raccourci marche toujours. Aucun champ, aucune migration.
- **Réversibilité** : Facile.

### 2026-12-22 — Croiser les mesures, dire ce qu'il reste, saisir en une phrase
- **Décision** : (1) `utils/patterns.js` croise les mesures deux à deux sur 90 jours (8 croisements fixés d'avance) et n'affiche qu'un lien testé. (2) Carte « Maintenant » en tête d'Aujourd'hui (`utils/dayPlan.js`) : reste du jour et phrase d'action. (3) Saisie en une phrase, tapée ou dictée (`utils/textEntry.js`), avec aperçu avant écriture. (4) Le « + » enchaîne les mesures manuelles vides. (5) En-tête : bande des 7 jours avec complétude ; les flèches changent de semaine.
- **Contexte** : demande du développeur — une app « vraiment intelligente avec toutes les données disponibles », interface, saisie et affichage repensés. Chaque diagnostic lisait une seule mesure ; l'écran ouvrait sur l'état du TDEE ; le panneau se fermait à chaque mesure ; la Semaine répétait calendrier et moyennes.
- **Alternatives considérées** : (a) appel à l'API Claude pour analyser ou comprendre la phrase — écarté : contraire au Local First (données de santé), exige une clé et un réseau ; à décider par le développeur ; (b) corrélations brutes sans correction — écarté, mesuré : du bruit pur affichait un lien dans 19 à 29 % des cas ; (c) prévision de poids — reportée tant que le TDEE est discordant ; (d) croiser FC repos / VFC — exclu, aucun verdict de récupération pendant l'arrêt médical (décision du 2026-10-24).
- **Raison du choix** : rangs, tendance retirée, nombre de jours corrigé de l'autocorrélation, Holm, écart minimal utile. « Lien net » = p corrigée < 0,05 ; « piste » = p brute < 0,01, montrée seulement dans la Semaine. Simulation (600 tirages) : 4 à 8 % de faux liens sur du bruit ; un effet fort retrouvé 50 % du temps à 42 jours, 92 % à 88 jours.
- **Impact** : aucune cible, aucun calcul de TDEE ni diagnostic modifié ; aucun champ de données, aucune migration. « Maintenant » n'invite jamais à compenser un dépassement, à dépasser l'apport pour les protéines, ni à marcher plus. Bande d'état déplacée sous la saisie. Semaine : moyennes dans « Détail de la semaine », calendrier affiché seulement pendant une calibration. « Jour atypique » dans « Saisie détaillée » (et par la phrase : « resto », « jeûne », « écart »). Aucun fichier supprimé.
- **Réversibilité** : Facile — modules purs additifs, ordre des cartes dans `TodayView` et `WeekView`.

### 2026-12-06 — Cohérence à l'allongement de la fenêtre TDEE : pas de TDEE quand deux fenêtres se contredisent
- **Décision** : remplace le point (2) de la décision du 2026-11-30. L'allongement 14 → 21 → 28 j reste tenté dès que les données le permettent, mais il est refusé si le TDEE de la fenêtre allongée sort de la fourchette (±, intervalle à 95 %) de la fenêtre plus courte. Dans ce cas : **aucun TDEE adopté** (`adaptiveTDEE` et `tdeeCheck` à null), statut « Lecture provisoire — 21 j et 28 j ne concordent pas », les deux valeurs affichées avec leur fourchette (`signals.tdeeDiscordance`), cibles inchangées, pas de recalibration. Ce statut prime sur « Mesure incohérente » ; le statut de plausibilité de chaque valeur reste affiché à côté d'elle. Plancher de plausibilité inchangé. Les autres garde-fous (rupture, horizon, plausibilité) restent, avant celui-ci.
- **Contexte** : rapport du 06/12. Série réelle au 05/12 : 14 j ~1 486 (±643), 21 j ~1 787 (1 463 – 2 111), 28 j ~2 238 (±216), publié. Le 28 j sortait de la fourchette du 21 j : les 7 jours ajoutés (08 → 14/11, palier à 78–79 kg) faisaient passer la pente de 0 à −0,38 kg/sem et le TDEE de +451 kcal pour un apport identique. Theil-Sen n'amortit pas un départ haut étalé sur plusieurs jours (+1 kg sur 3 jours ⇒ +210 kcal).
- **Alternatives considérées** : (a) publier la fenêtre courte en « lecture provisoire » — au 29/11 elle aurait publié 2 773 (±264), lisible, donc recalibrable, plus haut que le 2 407 du 28 j : pas plus juste ; au 05/12, son 1 787 est sous le plancher (1 862) et aurait affiché « Mesure incohérente » ; (b) garder « allonger même si lisible » (décision du 2026-11-30) — publie un chiffre que la fenêtre récente contredit ; (c) baisser le plancher de plausibilité — refusé.
- **Raison du choix** : arbitré par le développeur, règle validée uniquement avec « aucun TDEE adopté ». Deux lectures qui se contredisent ne sont pas une mesure ; la précision affichée du 28 j ne vaut que si la fenêtre récente la confirme.
- **Impact** : série réelle au 30/11 : fenêtre 09/11 → 29/11 (21 j), 2 407 du 28 j refusé (hors 2 509 – 3 037), plus de TDEE publié. Au 05/12 : 15/11 → 05/12, 21 j ~1 787 (sous le plancher) contre 28 j ~2 238 (±216), plus de TDEE publié. Nouveaux : cause `discordant`, `DIAGNOSIS.DISCORDANT_MEASURE`, `STATUS_KIND.TREND_DISCORDANT`, composant `TdeeDiscordance`. Entre 14 et 21 j, la règle ne bloque presque jamais (fourchette de 14 j vers ±600).
- **Réversibilité** : Facile — une condition (`isDiscordant`) dans la boucle d'allongement d'`extractSignals` ; les consommateurs ne réagissent qu'à `tdeeDiscordance`.

### 2026-12-06 — Fenêtre TDEE ancrée sur la dernière saisie croisée
- **Décision** : la fenêtre de 14 j retenue finit au dernier jour qui croise pesée et apport, s'il date de 3 jours au plus (`RECENT_MAX_AGE_DAYS`) et que la fenêtre réunit 10 jours croisés. Sinon, repli inchangé : fenêtres finies depuis 3 jours au plus, puis meilleur score de l'horizon. Remplace, dans le point (1) de la décision du 2026-11-30, « la meilleure parmi celles finies depuis 3 jours au plus ».
- **Contexte** : rapport du 06/12. Série réelle au 05/12 : fenêtre 08/11 → 05/12, ~2 238 kcal (±216). Le 06/12, sans aucune nouvelle saisie : 09/11 → 06/12, ~2 279 kcal (±227). À score égal (le 22/11 sans pesée sortait, le 06/12 vide entrait), la fenêtre la plus récente l'emportait : un jour vide déplaçait le TDEE.
- **Alternatives considérées** : (a) garder la tolérance de 3 jours et départager les égalités par l'ancienneté — corrige le cas, mais garde une fenêtre qui peut finir sur un jour vide ; (b) ancrer sur le dernier jour avec une pesée OU un apport — un jour à une seule donnée ne nourrit pas le recouvrement.
- **Raison du choix** : arbitré par le développeur. Le chiffre publié ne doit bouger qu'avec une donnée nouvelle.
- **Impact** : le 06/12 et les jours suivants sans saisie, la fenêtre reste 08/11 → 05/12 (~2 238 ±216). `windowAgeDays` compte désormais les jours depuis la dernière saisie croisée. Aucun changement au 30/11 (fenêtre 02/11 → 29/11).
- **Réversibilité** : Facile — trois lignes dans `findBestWindow`.

### 2026-11-30 — Fenêtre TDEE ancrée sur le présent, allongée à 28 j, jour atypique sans effet sur le calcul
- **Décision** : (1) La fenêtre de 14 j retenue est la meilleure parmi celles finies depuis 3 jours au plus (`RECENT_MAX_AGE_DAYS`) et réunissant 10 jours croisés ; sinon, repli sur le meilleur score de tout l'horizon. (2) L'allongement 14 → 21 → 28 j a lieu dès que les données le permettent, même si la tendance est déjà lisible. (3) Un jour `atypical` n'est plus une rupture : son apport et ses pesées comptent, il ne bloque plus l'allongement. Ruptures conservées : coupure de suivi et début de calibration, avec la marge de 3 jours. (4) Horizon de scan porté de 30 à 35 j ; un allongement qui sortirait de l'horizon est signalé (`extensionBlocked.reason = 'horizon'`). Garde-fou de plausibilité inchangé.
- **Contexte** : rapport du 30/11. Fenêtre 06/11 → 19/11 « vieille de 11 j », ~2 465 kcal (±543), jamais allongée, malgré 100 % de complétude sur la fenêtre. Causes : pas de pesée les 20, 22 et 26/11 (+ 30/11 non saisi) ⇒ 10 jours croisés sur les 14 derniers, battus par l'ancienne fenêtre (14 − 11 × 0,25) ; puis l'allongement de cette fenêtre sortait de l'horizon de 30 j et s'arrêtait sans raison affichée. Une fois la fenêtre récente retenue, le repas social du 14/11 aurait bloqué l'allongement : avec un repas tous les 5-6 jours, aucun allongement n'était jamais possible.
- **Alternatives considérées** : (A) exclure les pesées du jour atypique + 3 jours, 14 jours propres sur 28-35 j : sur la série réelle, 8 à 23 pesées restantes, jamais lisible (±307 à ±343), et la pente s'aplatit à tort (−0,28 kg/sem contre −0,55) ; (A') masquer seulement J+1 à J+3 : mêmes résultats à ±10 kcal près ; (B-a) 28 j mais arrêt à la première fenêtre lisible : 21 j, ~2 631 (±268), moins stable ; 35 j : remonte sur le remplissage du glycogène d'après le jeûne du 24/10 (2 148).
- **Raison du choix** : arbitré par le développeur (« B b »). Sur la série réelle, les pesées qui suivent les repas sociaux ne montrent aucun pic à la résolution de la balance (77,5 / 77,5 / 76 kg), Theil-Sen absorbe un point isolé, et 28 j donnent l'intervalle le plus serré. Les apports atypiques restent dans la moyenne : les retirer sous-estimerait le TDEE.
- **Impact** : série réelle au 30/11 → fenêtre 02/11 → 29/11 (28 j, 25 j croisés), **~2 407 kcal (±197)**, −0,5 kg/sem, apport moyen 1 857, tendance lisible. Revient sur la part « jour atypique = rupture » de la décision du 2026-11-14 ; le champ `atypical` reste (export coach). Texte de la carte « Jour atypique » réécrit. Libellé `EXTENSION_CAUSES.atypical` conservé, plus produit par le calcul.
- **Réversibilité** : Facile — `RECENT_MAX_AGE_DAYS`, `HISTORY_SCAN_DAYS`, une condition dans la boucle d'allongement d'`extractSignals`.

### 2026-11-15 — Direction « Pile » sur tous les onglets, saisie rapide globale
- **Décision** : chaque onglet ouvre sur une grille 2 × 2 de widgets (Semaine, Cibles, Données), détail inchangé en dessous. Le « + » et le panneau de saisie montent dans `App` (`useAppQuickEntry`) et écrivent sur le jour affiché depuis n'importe quel onglet. Toutes les `Card` entrent avec `.vf-rise`.
- **Contexte** : demande du développeur — « l'intégrer à tous les écrans, pas juste l'accueil ».
- **Alternatives considérées** : remplacer les cartes-tableaux (Bilan, Moyennes) par les widgets — écarté pour l'instant, elles portent l'action du dimanche et le détail par macro ; proposé au développeur. Dans Données, `StatusCard` et `ProtectionCard` ne sont plus montées (même information dans les widgets), fichiers conservés.
- **Raison du choix** : même grammaire visuelle partout ; aucun calcul nouveau, les widgets lisent les hooks existants (`useWeekStats`, `computeSingleTarget`, `backupStatus`).
- **Impact** : `TodayView` reçoit `onQuickEntry` ; plus de `useQuickEntry` local. Aucune donnée ni migration.
- **Réversibilité** : Facile.

### 2026-11-15 — Aujourd'hui en anneaux et widgets, saisie rapide au « + », import Santé en un appui
- **Décision** : direction « Pile » (DESIGN.md §3 bis). Anneaux apport / protéines / pas, widgets poids / sommeil / macros / cœur, bouton « + » qui ouvre un panneau à réglette (apport, protéines, pas, poids, sommeil), import Santé en un appui en tête d'écran et dans le panneau. Les cartes de saisie existantes passent sous un repli « Saisie détaillée ».
- **Contexte** : le développeur aime les analyses, les couleurs et la typo, mais la saisie « fait tableau Excel à remplir ». Trois maquettes proposées le 15/11 ; choix : A (widgets) + saisie de B.
- **Alternatives considérées** : B · Pulse (cadrans façon Whoop) et C · Cruise (HUD et missions), écartées par le développeur ; retirer les cartes de saisie, écarté (protocole anti-suppression, et score/VFC/notes n'ont pas de réglette).
- **Raison du choix** : lecture en un coup d'œil, saisie au pouce sans clavier. Les valeurs sont écrites en chaîne comme `NumberInput` : modèle de jour, export et tests inchangés. Le poids se règle autour de la dernière pesée (± 8 kg) au pas de `scaleResolutionKg`.
- **Impact** : `utils/quickEntry.js` (pur, testé), `useQuickEntry`, `useTodayDashboard`, composants `ActivityRings`, `TodayWidgets`, `MiniBar`, `QuickEntryFab`, `QuickEntrySheet`, `HealthImportButton`, `YesterdayGap`, `ui/WidgetTile`. `jumpTo` ouvre le repli avant de défiler. `HealthImportCard` n'est plus monté (fichier conservé). Aucun champ de données, aucune migration.
- **Réversibilité** : Facile — remettre l'ancien ordre dans `TodayView`.

### 2026-11-14 — Sections repliables : le détail et les réglages rares se replient, rien n'est retiré
- **Décision** : `ui/Fold.jsx` (`<details>` natif). Semaine : pesées, tour de taille, apport total et rappel hebdo sous « Détail de la semaine », replié. Cibles : profil et balance sous « Réglages de mesure » ; pendant une phase, éditeurs TRAIN / OFF / WE sous « Cibles cyclées ».
- **Contexte** : Semaine et Cibles faisaient 3,8 écrans à 390 px. Le rappel hebdo redit le bilan et les moyennes ; les éditeurs cyclés sont sans effet pendant l'arrêt. Accord du développeur le 14/11.
- **Alternatives considérées** : supprimer le rappel hebdo et la carte Bilan net — écarté, le texte rédigé et la liste des pesées restent utiles à la demande ; onglets internes — écarté, un niveau de navigation de plus.
- **Raison du choix** : ce qui se lit chaque jour reste visible, ce qui se consulte une fois par semaine est à un tap. « Réglages de mesure » s'ouvre seul tant que le profil est incomplet (sinon la recalibration bloquée n'aurait pas d'explication visible).
- **Impact** : Semaine 2,9 écrans, Cibles 2,3. Aucun composant supprimé. L'ouverture initiale est figée au montage.
- **Réversibilité** : Facile — retirer l'enveloppe `Fold`.

### 2026-11-14 — Conventions de lecture : une unité par mesure, pas de verdict sur deux pesées, incertitude dite en fourchette
- **Décision** : (1) L'écart à la cible s'affiche en **kcal par jour comparable** sur tous les écrans (en-tête Semaine compris) ; plus de cumul hebdomadaire. (2) L'écart première → dernière pesée de la semaine est une information **neutre** (encre, jamais vert/corail), « stable » sous `scaleResolutionKg`. (3) Une incertitude se dit en **fourchette** (« entre 1 502 et 2 410 kcal/j ») dans les textes courts et se montre sur une piste (`TdeeRange`) avec la base des cibles ; le « ± à 95 % » reste dans le détail. (4) `signals.readableFrom` annonce la date **au plus tôt** d'une tendance lisible ; lecture seule, aucune décision ne s'y appuie. (5) Liste de saisie sur Aujourd'hui (`EntryChecklist`) : quatre mesures, rattrapage d'hier sans la pesée. (6) Formats français dans `utils/format.js`.
- **Contexte** : audit au rendu du 14/11. Sur un même écran : « −53 kcal/j » (Bilan, semaine précédente), « −1 088 kcal » (en-tête, cumul), « −218 kcal/j » (tendance, rappel). Carte Poids : « −1.0 kg sur la semaine » en vert, sous une bande d'état qui dit « lecture provisoire ». Carte TDEE : quatre formulations de la même incertitude, dates ISO. Saisie : pesée et sommeil (matin) à 2,5 écrans sous l'apport, rien n'indique ce qui manque.
- **Alternatives considérées** : (a) réordonner les cartes d'Aujourd'hui selon l'heure — écarté, un écran qui change de forme entre deux ouvertures se réapprend à chaque fois ; les pastilles donnent l'accès sans déplacer les cartes. (b) Colorer la baisse de poids selon le preset — écarté, deux pesées brutes restent du bruit quelle que soit la couleur. (c) Annoncer une date ferme de lisibilité — écarté, elle dépend de pesées à venir ; « au plus tôt », comme la calibration. (d) Réclamer la pesée d'hier — écarté, elle ne se rattrape pas, la réclamer invite à l'inventer.
- **Raison du choix** : l'app refuse déjà de conclure sans mesure solide (Theil-Sen, intervalle, plausibilité) ; l'affichage doit tenir la même ligne. Un même nombre écrit de deux façons se lit comme deux sources.
- **Impact** : `slopeWithError` renvoie aussi `sigma` (additif). `extractSignals` expose `readableFrom`. Texte de la bande (`TREND_UNREADABLE`) réécrit ; la cause du blocage (rupture) reste dans la carte TDEE. « TDEE bas » n'est affiché que sur une tendance lisible (la règle de recalibration ne change pas). Aucun champ de données, aucune migration.
- **Réversibilité** : Facile — composants et fonctions pures additifs.
### 2026-11-14 — Import Apple Santé par presse-papier (raccourci iOS)
- **Décision** : un raccourci iOS « VibeFit Santé » lit Santé (MyFitnessPal y écrit les repas, l'Apple Watch le reste) et copie un dictionnaire JSON plat `{ date, kcal, protein, carbs, fat, steps, weight, sleepMin, rhr, hrvSdnn, hrv }` dans le presse-papier. Sur Aujourd'hui, un bouton « Importer depuis Santé » le lit (`navigator.clipboard.readText`) et le fusionne avec `mergeDays` : seuls les champs vides sont remplis.
- **Contexte** : la saisie quotidienne (Santé puis MyFitnessPal, valeur par valeur) est le premier coût du suivi. Le développeur utilise l'app installée sur l'écran d'accueil.
- **Alternatives considérées** : (1) lien `?import=` ouvert par le raccourci, écarté : il s'ouvre dans Safari, dont le stockage est séparé de celui de l'app de l'écran d'accueil ; (2) fichier JSON puis « Fusionner », gardé en secours mais trop de manipulations au quotidien ; (3) application tierce d'export Santé, écartée : dépendance payante et données hors appareil.
- **Raison du choix** : un appui côté app, zéro serveur (Local First), et aucune saisie manuelle n'est écrasée. Les valeurs hors bornes sont ignorées plutôt qu'importées.
- **Impact** : `utils/healthImport.js`, `hooks/useHealthImport.js`, `HealthImportCard` (jour courant). `TodayView` reçoit `setData`. La VFC de récupération (RMSSD) n'est pas dans la liste de Raccourcis vue le 14/11 : seule la SDNN (`hrvSdnn`) est importée, la clé `hrv` reste prête.
- **Réversibilité** : Facile — additif.

### 2026-11-14 — Allongement de la fenêtre TDEE borné par les ruptures, protéines de phase à 130 g, jour atypique
- **Décision** : (1) L'allongement de la fenêtre (14 → 21 → 28 j) est refusé si la partie ajoutée, plus les `TDEE_RUPTURE_MARGIN_DAYS` (3) jours qui la précèdent, contient une rupture : coupure, jour d'avant calibration ou jour marqué `atypical`. Il est aussi refusé quand la fenêtre allongée donne un TDEE incohérent alors que la courte ne l'était pas. Refus ⇒ la fenêtre courte reste, avec son intervalle large : verdict « Lecture provisoire », `signals.extensionBlocked = { reason, date }`. (2) Cible unique de phase : protéines `REST_PROTEIN_G` = 130 g (≈ 1,7 g/kg à 78 kg) quel que soit le preset, à la place de ≥ 160. (3) Nouveau champ de jour `atypical` (jeûne, resto, écart), carte « Jour atypique » sur Aujourd'hui, publié dans l'export.
- **Contexte** : rapport du 14/11. Fenêtre de 14 j (31/10 → 13/11) : poids plat, ~1 956 kcal, ±454 kcal ⇒ illisible ⇒ allongée à 21 j. Elle a alors avalé le jeûne du 24/10 et le remplissage du glycogène qui a suivi : +0,49 kg/sem, TDEE brut 1 375, « Mesure incohérente ». C'est la résolution de la balance (PR B) qui avait déclenché l'allongement. Protéines : 93 g/j sur 7 j contre un plancher de 160 g jamais atteint, sans musculation possible (myocardite).
- **Alternatives considérées** : (a) pour le TDEE : retirer les jours atypiques du calcul, écarté parce que leur apport est réel et qu'un resto fréquent sortirait du bilan ; détecter les ruptures dans les notes, écarté pour la même raison que le chantier (texte libre illisible par le calcul) ; filet de plausibilité seul, gardé mais insuffisant pour expliquer le refus. (b) Pour les protéines : plancher en g/kg du poids lissé, écarté pour l'instant parce qu'une cible passée dépendrait du poids d'aujourd'hui ; champ réglable par phase dans les données, reporté (une seule phase sans cyclage existe).
- **Raison du choix** : la fenêtre courte était juste et l'allongement l'a dégradée. Arbitré par le développeur avec le coach : 1 950 kcal reste une lecture provisoire, contrôle vers le 05/12. Base TDEE et preset sont choisis à la main par le développeur (cible visée ~1 650 kcal), aucune cible n'est imposée par le code. Protéines : baisse limitée à la durée de l'arrêt, retour aux cibles cyclées ≥ 160 g à la clôture de la phase.
- **Impact** : `extractSignals` expose `extensionBlocked`. Verdict de la bande d'état : « Lecture provisoire ». `recalibrationBlock` le dit aussi. Les jours de phase passés se relisent à 130 g, puisque c'est une règle de lecture de la phase. `emptyDay()` gagne `atypical: false`.
- **Réversibilité** : Facile — constantes `TDEE_RUPTURE_MARGIN_DAYS` et `REST_PROTEIN_G`. Le champ `atypical` est additif.

### 2026-11-07 — Pente de Theil-Sen, moindres carrés en contrôle
- **Décision** : la tendance de poids du TDEE est la pente de Theil-Sen sur les pesées mesurées (sans interpolation). L'OLS sur poids interpolés reste calculée (`control`) et affichée dans « Détail du calcul », sans entrer dans aucune décision.
- **Contexte** : une fenêtre ouverte sur un jour atypique (jeûne) tirait la pente OLS.
- **Alternatives considérées** : (1) Huber / IRLS — paramètre de seuil à régler ; (2) Theil-Sen sur poids interpolés — paires fictives parfaitement alignées qui biaisent la médiane ; (3) supprimer l'OLS — perd le point de comparaison demandé.
- **Raison du choix** : sans paramètre, robuste jusqu'à ~29 % de points aberrants, efficacité ~91 % sous bruit gaussien (l'erreur standard OLS reste une bonne approximation).
- **Impact** : sur la série réelle, 963 → 1 154 kcal, toujours incohérent : Theil-Sen corrige un point isolé, pas une hausse étalée sur une semaine.
- **Réversibilité** : Facile — une ligne dans `estimate`.

### 2026-11-07 — Résolution de balance et incertitude de la tendance
- **Décision** : nouveau réglage racine `scaleResolutionKg` (0,1 / 0,5 / 1 kg, défaut 0,5). Intervalle à 95 % sur le TDEE = t(n−2) × erreur standard de la pente × 7700, variance = résidus/(n−2) + résolution²/12, sur les seules pesées mesurées. Au-delà de ±300 kcal : « Tendance pas encore lisible », fenêtre allongée (21 puis 28 j), pas de recalibration. « Confiance » scindée en Complétude et Précision.
- **Contexte** : balance à aiguille, pesées au kg rond ; une régression sur 14 jours ne distingue pas ±100 kcal. Des lectures identiques (78, 78, 78) donnent des résidus nuls : sans le terme de quantification, l'intervalle serait faussement étroit.
- **Alternatives considérées** : (1) résolution par pesée — réécrirait le modèle des jours, refusé (aucune donnée modifiée) ; (2) 1,96 fixe — sous-estime de ~10 % à 14 points ; (3) compter les poids interpolés — gonfle n à tort.
- **Raison du choix** : un réglage unique suffit (une balance), additif, sans migration de données.
- **Impact** : avec un bruit jour à jour normal (~0,3 kg), 14 jours dépassent presque toujours ±300 ; 21 jours sont en pratique le minimum lisible.
- **Réversibilité** : Facile — constantes `TREND_MAX_CI95_KCAL`, `TREND_WINDOW_SIZES`.

### 2026-11-07 — Garde-fou de plausibilité du TDEE mesuré (Mifflin-St Jeor)
- **Décision** : un TDEE calculé < 1,1 × métabolisme de base (Mifflin-St Jeor, profil + poids lissé courant) ou > 4000 kcal n'est pas publié : statut « Mesure incohérente — vérifie pesées et saisie », pas de recalibration, cibles sur la dernière base valide. Le statut prime sur la confiance. Profil incomplet ⇒ TDEE « non vérifié », recalibration bloquée. Entre 1,1 et 1,25 × : valide mais « TDEE bas — à confirmer sur la prochaine fenêtre », sans proposition de recalibration à lui seul. Nouveau champ racine `profile { sex, birthYear, heightCm }`.
- **Contexte** : 963 kcal à confiance 100 % après la calibration ; la confiance ne mesure que la complétude de saisie.
- **Alternatives considérées** : (1) plancher fixe (ex. 1500) — ignore le gabarit ; (2) bloquer tout TDEE sans profil — casse le comportement sans profil et 300 tests ; (3) âge saisi — vieillit en silence, d'où l'année de naissance.
- **Raison du choix** : un TDEE sous le métabolisme de base ×1,1 n'est pas une mesure ; le publier, c'est risquer d'y recalibrer. 1,2 (proposé d'abord) donnait 2045 pour ce profil et aurait rejeté une maintenance plausible de ~2000 : arbitré à 1,1 par le développeur, avec la zone basse pour ne pas recalibrer sur une valeur limite.
- **Impact** : `adaptiveTDEE` peut être nul avec des données complètes ; `measuredTDEE` et `tdeeCheck` expliquent pourquoi. Pour 35 ans / 175 cm / 78 kg : plancher 1874, zone basse < 2130.
- **Réversibilité** : Facile — constantes `TDEE_MIN_BMR_FACTOR` / `TDEE_LOW_BMR_FACTOR` / `TDEE_MAX_PLAUSIBLE_KCAL`.

### 2026-11-07 — Hébergement GitHub Pages (remplace Netlify)
- **Décision** : publication par GitHub Actions sur GitHub Pages (`pages.yml`), sous `/vibefit/` ; `base` Vite piloté par `VITE_BASE` (défaut `/`). `netlify.toml` conservé, inerte.
- **Contexte** : quota de déploiements Netlify atteint, dernière version non publiée.
- **Alternatives considérées** : Vercel, Cloudflare Pages — nouveau compte, nouveau quota.
- **Raison du choix** : gratuit, sans quota de builds pratique, dans le dépôt.
- **Impact** : nouvelle origine ⇒ `localStorage` vide : exporter depuis Netlify, « Restaurer » sur github.io. L'app installée sur l'écran d'accueil est à réinstaller.
- **Réversibilité** : Facile.

### 2026-10-24 — Linter ESLint, en dépendance de développement uniquement
- **Décision** : ESLint 9 (config plate `eslint.config.js`) avec `@eslint/js`, `eslint-plugin-react`, `eslint-plugin-react-hooks` et `globals`, en `devDependencies`. Script `npm run lint`, exécuté par la CI avant les tests. Règles : recommandées JS et React, `rules-of-hooks` et `exhaustive-deps` en **erreur** (react-rules §4), composants classe interdits via `no-restricted-syntax` (react-rules §1), `prop-types` désactivé (pas de PropTypes ni TS, props déstructurées — §5), `no-unescaped-entities` limité à `>` et `}` (l'apostrophe française s'affiche correctement en JSX).
- **Contexte** : `CLAUDE.md` autorise `npm run lint` / `npx eslint`, mais aucun linter n'existait. Les règles React du projet n'étaient vérifiées qu'à la relecture.
- **Alternatives considérées** : (a) Biome — un seul binaire, mais pas d'équivalent mûr à `react-hooks/exhaustive-deps`, la règle la plus utile ici ; (b) `exhaustive-deps` en avertissement — une règle « obligatoire » (§4) qui ne bloque rien n'est pas tenue ; (c) échapper les 11 apostrophes (`&apos;`) — bruit dans le texte français pour un risque nul.
- **Raison du choix** : la Bible interdit les librairies superflues côté produit ; un outil de développement n'entre pas dans le bundle (vérifié : build inchangé). Il transforme des règles écrites en règles vérifiées.
- **Impact** : état initial 12 erreurs — 11 apostrophes (règle ajustée), 1 dépendance volontaire (`useDataProtection` : `dateKey` = signal de réveil de la PWA, exception commentée). Aucun changement de comportement.
- **Réversibilité** : Facile — retirer la config, le script et l'étape CI.

### 2026-10-24 — Historique des cibles : réglages figés jusqu'à une date, le présent reste aux réglages courants
- **Décision** : Nouveau champ racine `targetHistory` = `[{ until, presetId, baseTDEE, targets }]`. Chaque entrée fige les réglages valables jusqu'à `until` inclus ; tout ce qui suit la dernière entrée relève des réglages courants (`targets`, `presetId`, `baseTDEE`), qui restent l'unique source de vérité pour aujourd'hui. Tout changement de cibles (preset, édition, TDEE de maintenance, reset des cibles, recalibration) fige les réglages sortants jusqu'à HIER (`recordSettingsChange`). Un jour passé se résout contre les réglages de sa date (`targetResolver`), cible unique de phase recalculée depuis le preset et la base DE L'ENTRÉE.
- **Contexte** : écart à la cible, rappel, tendance calorique et cible de l'en-tête jugeaient le passé contre les réglages du jour — une semaine d'août contre la cible 2050 d'octobre. La première recalibration possible (06/11) aurait réécrit tout l'historique d'un coup.
- **Alternatives considérées** : (a) journal `{ from, … }` des nouveaux réglages — exige que la dernière entrée reste égale aux réglages courants, invariant qu'une restauration casse en silence ; (b) cibles écrites sur chaque jour — réécrit des saisies pour une règle de lecture, et 65 jours de coupure à remplir ; (c) figer aussi à la restauration — un appareil neuf figerait ses réglages par défaut sur tout le passé restauré.
- **Raison du choix** : avec `until`, l'historique ne décrit que le passé ; aucune incohérence possible entre la dernière entrée et le présent. Liste vide ⇒ chaque jour jugé contre les réglages courants, exactement le comportement antérieur.
- **Impact** :
  - Restaurer : un fichier qui porte `targetHistory` le remplace, un fichier qui ne le porte pas (toute sauvegarde antérieure) le laisse intact et se restaure sans erreur. Fusion : non touché. Restaurer ne fige rien (transfert d'état, pas changement de réglage).
  - Plusieurs changements le même jour ne figent que le premier état ; les réglages finaux valent pour la journée entière.
  - `computeWeeklyHistory` (diagnostics) n'est pas modifié : aucun de ses champs ne dépend des cibles (adhérence = jours saisis).
  - App : `dayTargets` (jour affiché) pour l'en-tête et Aujourd'hui ; Semaine résout chaque jour, plancher et cible unique pris au dernier jour écoulé de la semaine.
  - Amorçage du développeur : **Sèche légère, base 2000** (TRAIN 2000 / OFF 1600, protéines 160), déclarée par le développeur, en deux entrées — `until 2026-07-28` avec un WE sans cible (`kcal: null`, la règle « WE dérivé » date du 29/07 : ces week-ends ne sont jugés contre rien), puis `until 2026-10-23` avec WE 1840 — fournie hors dépôt et appliquée par « Restaurer ». La sauvegarde brute du 24/10 contenait Maintenance aux cibles par défaut : voir l'entrée suivante.
  - **Changement de preset confirmé** (`presetSwitchMessage`) : un tap sur une carte de preset remplaçait les cibles sans confirmation ni trace. Maintenance à base 2000 = exactement `DEFAULT_TARGETS`, l'état trouvé dans la sauvegarde. Le message nomme les deux presets et les nouvelles cibles (cible unique pendant une phase). Retaper le preset actif reste immédiat.
- **Réversibilité** : Facile — liste vide ⇒ comportement antérieur ; champ additif.

### 2026-10-24 — Protection des données : stockage persistant demandé, date du dernier export, rappel à 7 jours
- **Décision** : (1) `navigator.storage.persist()` est demandé au lancement (`useStoragePersistence`, monté dans `App`) et sa réponse est affichée dans Données. (2) Nouveau champ racine `lastBackupAt` (ISO) dans `vibefit_v1`, écrit par l'export JSON — et seulement par lui, pas par l'export Markdown, qui ne se restaure pas. (3) Au-delà de 7 jours sans export (ou jamais, dès qu'un jour est saisi), carte de rappel sur Aujourd'hui, jour courant seulement, avec export en un tap.
- **Contexte** : 63 jours de données n'existent que dans le stockage local de l'iPhone. Rien ne demandait au navigateur de ne pas purger, rien ne datait la dernière sauvegarde, et la seule consigne (« exporter chaque dimanche ») vivait dans une carte de l'onglet Données.
- **Alternatives considérées** : (a) clé de stockage séparée pour la date — écartée, `vibefit_v1` reste l'unique source de vérité (décision 2026-05-04) ; (b) sauvegarde automatique hors appareil — écartée, contraire au Local First et au principe « aucune donnée ne quitte l'appareil sans action explicite » ; (c) rappel dans l'onglet Données seulement — écarté pour la même raison que la bande d'état (2026-07-30) : un avertissement qu'il faut aller chercher ne prévient personne ; (d) `alert` pour le rappel — écarté, une sauvegarde en retard est un manque (`warn`).
- **Raison du choix** : l'export reste la seule vraie protection, et il reste manuel. L'app se contente de demander au navigateur ce qu'il peut garantir et de rendre visible l'âge de la dernière copie.
- **Impact** :
  - L'âge se compte en jours CALENDAIRES locaux depuis `todayKey` (`backupStatus`, pur) : un export à 23 h vaut « hier » le lendemain matin.
  - Restaurer un fichier fait avancer `lastBackupAt` jusqu'à son `exportedAt`, sans jamais reculer (`latestInstant`). La Fusion ne le touche pas.
  - Limite assumée : la date est celle de l'export LANCÉ. Un téléchargement annulé dans la feuille de partage iOS n'est pas détectable.
  - `useBackupExport` est l'unique chemin d'export JSON (Aujourd'hui et Données).
- **Réversibilité** : Facile — champ additif (`null` par défaut via `migrateData`), carte et hook retirables sans migration.

### 2026-10-24 — Références par montre, calories montre hors calcul
- **Décision** : (1) Une référence (NEAT, sommeil) n'admet que les mesures de la montre portée AUJOURD'HUI, hors jours partiels ; pas iPhone seul jamais admis. (2) VFC/FC repos en affichage seul pendant l'arrêt médical, puis 4 semaines de la montre courante avant tout seuil. (3) Calories de la montre : saisies et affichées « à titre d'info », sorties du solde ; l'en-tête Semaine publie l'écart apport − cible.
- **Contexte** : Garmin → Apple Watch le 19/10. Garmin RMSSD nocturne, Apple RMSSD + SDNN : algorithmes différents. iPhone seul ≈ 49 % des pas Garmin mesurés le même jour.
- **Alternatives considérées** : (1) facteur de conversion Garmin ↔ Apple — invérifiable, invente des données ; (2) garder le solde apport − dépense — repose sur une dépense que l'app déclare non fiable.
- **Raison du choix** : sans séparation, le passage de 15 000 pas Garmin à 9 000 pas Apple déclenche « Activité en baisse » (vérifié). Une mesure ne se compare qu'à elle-même.
- **Impact** : les références repartent de zéro au changement de montre. Ajout de `hrvSdnn` au sommeil.
- **Réversibilité** : Facile — sans `devices`, aucun filtrage (comportement antérieur).

### 2026-10-24 — Calibration du TDEE : 14 jours croisés cumulés, valeur de départ 2050
- **Décision** : Après une reprise, le TDEE mesuré n'est publié qu'une fois 14 jours croisés poids × apport réunis depuis le début de calibration (cumulés sur tout l'historique, coupures exclues). D'ici là : « Calibration en cours n/14 » à la place du diagnostic, cible servie sur le TDEE de départ. Aucune donnée antérieure au début de calibration n'entre dans le TDEE.
- **Contexte** : dernier TDEE fiable ~2330, mesuré avec entraînement et chantiers. Valeur de départ validée : 2050 (−90 à −110 kcal/j de séances, −130 à −210 de chantiers).
- **Alternatives considérées** : (1) seuil ordinaire de 10 jours croisés dans une fenêtre de 14 — trop tôt pour un changement de mode de vie ; (2) 14 jours croisés CONSÉCUTIFS — une pesée oubliée relancerait tout le compteur.
- **Raison du choix** : un TDEE affiché est un TDEE sur lequel on recalibre ; il ne doit apparaître qu'une fois crédible. Le compte cumulé est monotone et ne punit pas un oubli.
- **Impact** : la recalibration reste opt-in (bouton) une fois la calibration terminée.
- **Réversibilité** : Facile — `calibration: null`.

### 2026-10-24 — Phase sans cyclage : type de jour `rest` et cible unique dérivée
- **Décision** : Pendant une phase `medical_stop`, tous les jours sont de type `rest` (priorité absolue dans `dayType`). Leur cible est `computeSingleTarget` : milieu (TRAIN+OFF)/2 des formules BRUTES du preset, plancher 1600 appliqué directement, protéines du preset (≥ 160). Dérivée à la volée par `resolveTargets`, jamais stockée.
- **Contexte** : arrêt médical, tout effort interdit. Le calendrier lun/mer/ven servait encore des cibles TRAIN sans entraînement.
- **Alternatives considérées** : (1) moyenne de la semaine-type (3 TRAIN + 2 OFF)/5 — asymétrique, Maintenance à TDEE + 40 ; (2) milieu des cibles cyclées stockées — porte la correction de plancher du cyclage (Sèche forte à 2050 : 1800 au lieu de 1650) ; (3) écrire `workout: 'none'` / `typeOverride` sur les jours — réécrit des données pour une règle de lecture ; (4) preset verrouillé — refusé par le développeur.
- **Raison du choix** : Maintenance = TDEE exactement, chaque preset garde son écart nominal (0 / −200 / −400 / +300). Une règle de lecture se défait à la clôture sans migration.
- **Impact** : sélecteur TRAIN/OFF/WE remplacé par un badge non interactif, carte Séance et bouton chantier masqués pendant la phase. Les cibles TRAIN/OFF restent éditables et reprennent à la clôture.
- **Réversibilité** : Facile — clôture manuelle (`endedAt`).

### 2026-10-24 — Protocole daté au niveau racine : coupures, phases, montres
- **Décision** : Schéma v2 additif sous la même clé `vibefit_v1`. Trois listes racine (`periods`, `phases`, `devices`) au lieu de marqueurs jour par jour. Une coupure porte un **périmètre** (`scope: 'nutrition'`) ; une phase a une fin **prévue** qui ne la ferme pas (seule `endedAt`, clôture manuelle, le fait) ; la source d'une mesure est écrite sur le jour quand elle diffère de la montre (iPhone seul), sinon **déduite** de la chronologie sans réécrire le jour.
- **Contexte** : reprise après 2 mois sans saisie, arrêt médical daté, changement de montre Garmin → Apple Watch. Les VFC Garmin (RMSSD nocturne) et Apple ne se comparent pas ; rien dans le state ne permettait de les distinguer.
- **Alternatives considérées** : (1) marquer chaque jour du trou — 65 jours vides qui passeraient pour des jours saisis ; (2) nouvelle clé de stockage — casse la restauration des anciens exports ; (3) backfill de la source sur tous les jours historiques — réécrit des saisies pour une information déductible.
- **Raison du choix** : la migration ne peut ni perdre ni altérer une saisie (jours repris par référence, test sur copie réelle). Le périmètre de coupure permet d'exclure la nutrition sans perdre les nuits Apple Watch du 19 au 23/10. La fin prévue non bloquante empêche une date de rendez-vous de rouvrir les séances seule.
- **Impact** : les listes sont restaurées par « Restaurer » ; la « Fusion » ne les touche pas (cohérent avec la décision du 2026-08-03 : un fichier de données ne change pas le protocole).
- **Réversibilité** : Facile — listes vides ⇒ comportement v1.

### 2026-08-03 — Le sommeil devient un diagnostic, placé avant le plateau
- **Décision** : Créer `utils/sleepDiagnosis.js` (module pur, sur le modèle de `neatDrift.js`) publiant deux statuts distincts — **DETTE** (durée moyenne < 6 h 30, seuil absolu) et **TENSION** (VFC < 85 % de sa ligne de base ou FC repos > baseline + 5 bpm, seuils relatifs). Non soumis à la porte d'adhérence. Dans `summarizeStatus`, **TENSION est arbitrée AVANT le plateau confirmé**.
- **Contexte** : `SleepCard` structure 4 champs depuis fin juillet. Vérification par grep : ils n'apparaissaient que dans `aggregateSleep` (affichage) et `formatSleep` (export). Aucun des quatre diagnostics du produit ne les lisait. Le développeur saisissait donc score, durée, VFC et FC repos chaque matin sans qu'aucune conclusion n'en soit jamais tirée.
- **Alternatives considérées** : (a) ne rien faire — écarté, c'est une corvée de saisie sans contrepartie ; (b) un seul statut « sommeil dégradé » mêlant durée et récupération — écarté, les deux n'appellent pas la même réponse (une dette se corrige en se couchant plus tôt, une tension en allégeant la charge) ; (c) des seuils absolus partout — écarté pour la VFC ; (d) des seuils relatifs partout — écarté pour la durée.
- **Raison du choix** : Le mélange de seuils absolus et relatifs est **volontaire et asymétrique**. Une VFC ne se compare qu'à elle-même — 38 ms n'est « bas » que si l'habitude est 49 — d'où le relatif. Une durée de sommeil, à l'inverse, ne se juge PAS contre une habitude : s'habituer à dormir 6 h ne fait pas disparaître le coût de dormir 6 h, d'où l'absolu. Sur l'ordre d'arbitrage : placer TENSION avant PLATEAU applique exactement le raisonnement déjà retenu pour la rétention d'eau (2026-07-30) — un plateau annoncé sur un organisme mal récupéré appelle une coupe calorique, qui est la mauvaise réponse. **L'ordre encode une règle de sécurité, pas une hiérarchie de gravité.**
- **Impact** :
  - `computeWeeklyHistory` expose désormais `sleep` (via `aggregateSleep`) et `heavyWorkDays` par semaine — additif, aucun appelant existant modifié.
  - Exemption de la porte d'adhérence héritée de `neatDrift`, avec un argument plus fort : un mauvais sommeil dégrade le contrôle alimentaire, donc les semaines où la saisie s'effondre sont les moins bien placées pour rester muettes sur leur cause probable.
  - Exige ≥ 2 semaines de ligne de base avant de parler de tension : une seule semaine de recul ne distingue pas une chute d'une valeur habituelle.
  - `STATUS_KIND` gagne `SLEEP_STRAIN` / `SLEEP_DEBT`, avec icônes `HeartPulse` / `Moon`. Titre le plus long, « RÉCUPÉRATION DÉGRADÉE », fait 21 caractères — exactement la longueur de « PAS ENCORE DE VERDICT » déjà mesurée à 177 px pour 282 px de passage libre (DESIGN.md §3), donc dans le budget sans nouvelle mesure.
  - `SleepDiagnosisCard` ajoutée à `WeekView` : la bande promet que le détail s'y trouve, ce contrat serait rompu sinon.
  - 18 tests ajoutés.
- **Réversibilité** : Facile. Module pur + hook + une carte ; retirer les deux blocs de `summarizeStatus` suffit à revenir en arrière.

### 2026-08-03 — Le jour de chantier devient une donnée structurée, séparée de la séance
- **Décision** : Ajouter `heavyWork: false` au modèle de jour, avec une bascule dans `ExpenditureCard`. Le comptage sur la fenêtre TDEE (`signals.heavyWorkDays`) est publié dans l'en-tête du rapport. **Ne corrige aucun calcul.**
- **Contexte** : Les week-ends de rénovation (3000+ kcal) sont irréguliers et sans date de fin. Une fenêtre TDEE de 14 jours contient 4 jours de week-end : selon qu'ils aient été chantier ou repos, la dépense mesurée se décale de plusieurs centaines de kcal. L'information n'existait qu'en texte libre dans les notes.
- **Alternatives considérées** : (a) laisser dans les notes — écarté, exactement l'argument qui avait fait structurer le sommeil : en texte libre, l'information n'est exploitable qu'à la lecture ; (b) réutiliser `workout` avec une valeur `chantier` — **écarté, et c'est le point important** ; (c) corriger automatiquement le TDEE sur les jours de chantier — écarté.
- **Raison du choix** : (b) est piégeux parce qu'il paraît économe. Mais `workout` **pilote `dayType`** : une séance loggée bascule le jour en TRAIN, donc change sa cible calorique. Un samedi de travaux serait alors servi à la cible d'un jour d'entraînement programmé. Un test dédié verrouille cette séparation. (c) supposerait un coût calorique connu du chantier, qu'on n'a pas — et fabriquerait une correction invérifiable dans le seul chiffre qui sert d'arbitre. Le marquage reste donc une **mesure de représentativité** : deux fenêtres de même qualité formelle ne décrivent pas la même vie, et c'est au lecteur d'en tenir compte, pas à l'algorithme de le masquer.
- **Impact** :
  - Couleur du pill prise à la rampe **catégorielle** (`umber`) et non aux couleurs d'état : un chantier qualifie la nature d'une journée, il n'est ni un manque (`warn`) ni un dépassement (`alert`). Aucune couleur nouvelle introduite, donc aucun contraste à revérifier.
  - `heavyWork` suffit à rendre un jour non vide dans le rapport : un samedi de chantier sans pesée reste une information.
  - Champ additif — les jours antérieurs le reçoivent par le spread d'`emptyDay()`.
- **Réversibilité** : Facile pour l'UI et l'export. Le champ lui-même reste dans les données déjà saisies, mais son absence est sans effet (`!!day.heavyWork`).

### 2026-08-03 — Deux chemins d'import : restaurer (remplace) et fusionner (complète)
- **Décision** : Ajouter `backupUtils.mergeDays`, une fusion **champ à champ non destructive**, exposée comme un second bouton distinct de la restauration. En cas de désaccord entre une valeur importée et une valeur saisie, **la saisie gagne**.
- **Contexte** : `useBackupManager` fusionnait via `{ ...prev.days, ...parsed.days }`, soit un remplacement au niveau du JOUR. Correct pour restaurer une sauvegarde sur un appareil neuf ; destructeur dès qu'un import devient récurrent et partiel — un fichier ne portant que dépense, pas et sommeil effacerait les macros déjà saisies à la main, sans le moindre signal.
- **Alternatives considérées** : (a) rendre l'unique import non destructif — écarté, ça casse la restauration de sauvegarde, dont le sens est justement d'écraser ; (b) demander à l'utilisateur quoi faire champ par champ — écarté, insoutenable ; (c) laisser l'import écraser et prévenir dans le texte — écarté, un avertissement ne rattrape pas une perte de données.
- **Raison du choix** : Les deux usages sont réellement distincts et méritent deux chemins ; les confondre force l'un des deux à être faux. Sur l'arbitrage saisie > import : c'est le seul choix sûr, parce que **l'utilisateur peut corriger une valeur qu'il voit, jamais en retrouver une qu'il n'a pas vu disparaître**.
- **Impact** :
  - `fillBlanks` est récursif : les groupes imbriqués (`intake`, `expenditure`, `sleep`) se complètent champ à champ, pas en bloc.
  - Un jour absent est créé sur la forme d'`emptyDay()`, jamais recopié tel quel — un objet partiel priverait les vues des clés qu'elles déstructurent.
  - La fusion est **sans `window.confirm`** : rien n'est écrasé, il n'y a rien à confirmer. Elle ne restaure pas non plus les réglages (cibles, preset, TDEE) — un fichier de données n'a pas à changer le protocole en cours.
  - Le résumé est calculé **avant** `setData` : un updater React doit rester pur, et React peut le rejouer.
  - `BackupCard` dépassait les 80 lignes avec un troisième bouton → `BackupButton.jsx` extrait (react-rules §3).
  - 8 tests ajoutés.
- **Réversibilité** : Facile. Fonction pure additive ; le chemin de restauration existant n'a pas été touché.

### 2026-08-03 — L'export publie le protocole en vigueur
- **Décision** : Ajouter une ligne `🎯 Preset / Cibles TRAIN-OFF-WE / plancher protéines / objectif de pas` sous la ligne de diagnostic, plus le nombre de jours de chantier de la fenêtre à côté de la période.
- **Contexte** : Le rapport publiait des mesures sans dire à quoi elles étaient censées obéir. Un lecteur extérieur — ou un coach — devait deviner le preset, ou se fier à des chiffres mémorisés hors de l'app.
- **Alternatives considérées** : Demander à l'utilisateur de préciser son réglage à côté du rapport. Écarté : c'est confier à une saisie humaine faillible la donnée la plus structurante du document, et elle périme à chaque recalibration.
- **Raison du choix** : Cas concret qui tranche — le preset **Sèche forte impose 170 g de protéines et non 160**. Un lecteur travaillant de mémoire applique le mauvais plancher sans jamais s'en apercevoir. Les cibles sont **lues** depuis `data.targets` et jamais recalculées : la source de vérité reste le state, sans quoi le rapport pourrait annoncer un réglage que l'app ne sert pas.
- **Impact** :
  - Dégradation propre sur un state incomplet (`TRAIN —`) plutôt qu'un export cassé.
  - **Régression corrigée au passage** : le prédicat de non-vacuité de la semaine ignorait le sommeil et la dépense en kcal, alors que celui du jour les comptait. Une semaine où seules les nuits étaient renseignées s'annonçait « Aucune donnée saisie pour cette semaine » tout en listant ses relevés. Prédicat `hasAnyData` unique, partagé par les deux appels.
  - 12 tests ajoutés.
- **Réversibilité** : Facile.

### 2026-07-30 — Refus d'une page d'accueil : bande d'état dans `TodayView`
- **Décision** : Ne PAS créer d'écran d'accueil ni de cinquième onglet. Le jour à renseigner reste l'écran d'atterrissage. Les diagnostics existants (`plateauProtocol`, `neatDrift`, `adaptiveTDEE`) sont remontés en une **bande d'état** en haut de `TodayView`, affichée sur le jour courant uniquement, qui publie **un verdict et une ligne de mesure**, et renvoie vers `WeekView` d'un tap.
- **Contexte** : Le développeur trouvait pratique de tomber directement sur la saisie, mais voulait « une page d'accueil montrant les tendances ou mon état de forme actuel » — en demandant explicitement qu'on lui dise si l'idée était mauvaise.
- **Alternatives considérées** : (A) une vraie page d'accueil / 5e onglet devenant l'écran d'atterrissage ; (B) ne rien changer ; (C) la bande d'état — retenue.
- **Raison du choix** : (A) coûte un tap sur **100 % des ouvertures** pour servir une information consultée une fois par semaine, dans une app dont `TodayView` est le seul écran où l'on *produit* de la donnée ; et elle serait un **troisième** rendu des mêmes chiffres, après `WeekView` qui contient déjà `DiagnosisCard`, `NeatCard`, `KcalTrendCard`, `WeightCard`, `AveragesCard` — trois endroits à garder cohérents. (B) laisse intact le vrai défaut, qui n'est pas l'absence d'une page : l'intelligence du produit est **muette**. `diagnose()` et `diagnoseNeat()` ne vivent que dans un onglet qu'il faut penser à ouvrir, alors que le cas terrain fondateur de R3 est précisément celui qu'on n'ouvre pas (pas effondrés de 62 % pendant deux mois sans signal). Un diagnostic qui attend qu'on vienne le chercher n'est pas un diagnostic.
- **Impact** :
  - Nouveau module pur `utils/vibeStatus.js` : `summarizeStatus()` **ne recalcule rien**, il arbitre entre deux diagnostics déjà produits et réécrit leur `detail` en version courte. Ordre de priorité documenté dans le fichier ; le point non évident est que la **rétention d'eau passe avant les avertissements** — son rôle étant de bloquer une coupe calorique injustifiée, la taire au profit d'un signal plus alarmant produirait exactement la décision qu'elle interdit.
  - `hooks/useVibeStatus.js` rejoue `usePlateauDiagnosis` et `useNeatDrift` avec la **même** résolution de cibles que `useWeekStats` (`targets ?? DEFAULT_TARGETS`). C'est la condition pour que la bande et l'onglet Semaine ne puissent jamais annoncer deux diagnostics différents — la duplication redoutée en (A) est écartée par construction, pas par vigilance.
  - Règle de non-duplication tenue : la bande affiche la **conclusion**, plus le couple tendance/TDEE ; jamais un chiffre que `WeekView` montre déjà en grand.
  - Deux silences volontaires : masquée en feuilletant le journal sur un jour passé (`isToday`, ajouté à `useDayMetrics` — elle parle de MAINTENANT), et masquée entièrement sur installation neuve (`summarizeStatus` retourne `null` sans le moindre chiffre) plutôt que d'occuper l'écran avec un statut vide au-dessus de la saisie.
  - `extractSignals` est désormais évalué 3× par rendu de `TodayView`. Balayage de 30 jours en mémoire, déjà payé 2× par `WeekView` : mutualiser exigerait de réécrire les deux hooks existants pour un gain non mesurable.
  - 10 tests ajoutés (106 au total).
- **Réversibilité** : Facile. La bande est un composant + un hook + un util, branchés en une ligne dans `TodayView` ; aucun diagnostic existant n'a été modifié.

### 2026-07-30 — Tracé de tendance : la signature « valeur contre cible » étendue au temps
- **Décision** : Doter la bande d'état d'un **tracé** (`ui/Sparkline.jsx`) opposant le poids lissé 30 jours à la **trajectoire prévue par le preset**. Premier graphique de série temporelle du projet.
- **Contexte** : Demande explicite de vérifier la cohérence de la bande avec la DA, quitte à créer des graphiques inexistants jusqu'ici. L'audit a donné raison à la demande : la bande livrée au tour précédent était un rectangle à bordure colorée avec trois lignes de texte — l'élément le **moins** VibeFit de l'app. La signature du projet (piste/anneau lumineux + marqueur de cible, DESIGN.md §4) en était totalement absente, et la tendance de poids s'affichait en **texte** dans une application où chaque valeur est un tracé qui glowe.
- **Alternatives considérées** : (a) une simple sparkline du poids, sans cible — écartée : elle aurait apporté la forme sans le mécanisme, or c'est le couple *réel contre cible* qui est la signature, pas la courbe ; (b) habiller la bande de glow/sticker sans rien ajouter d'informatif — écarté, c'est du vernis ; (c) ne rien changer.
- **Raison du choix** : `presetWeeklyRate()` existait déjà et fournit le rythme que l'objectif en cours prédit. Le poids était donc la seule métrique du produit qui échappait au mécanisme « valeur contre cible », faute d'une cible exprimée — et elle existait, juste inexploitée. Le marqueur de cible devient une ligne de guide, et **l'écart entre les deux courbes est littéralement la perte de poids qui manque**. Le guide vient de la même source que le libellé de `PresetPickerCard` : il ne peut pas annoncer un rythme différent de l'écran Cibles.
- **Impact** :
  - `extractSignals` expose `weightSeries` (additif). `x` reste l'index réel dans l'horizon de scan : un trou de pesée s'affiche comme un segment plus long, il ne comprime pas le temps.
  - **Plancher d'amplitude `minSpan`** — le paramètre le plus important du composant, et une correction trouvée au rendu seulement. Une échelle qui s'ajuste toujours au contenu ment : un guide « maintenance » écarté de 0,12 kg occupait 40 % de la hauteur et se lisait comme une divergence grave. Sans axe chiffré, rien ne disait au lecteur si l'écart valait 0,1 kg ou 5 kg.
  - **Correction de couleur trouvée par calcul, invisible à l'œil** : en tonalité neutre la courbe devait être `muted`, à ΔE 7.5 du guide `tick` en vision **normale** (seuil dur 15). Deux gris indiscernables, qu'aucun encodage secondaire ne rachète. Passée à `ink` (ΔE 36). La paire `alert`/`tick` reste à ΔE 6.0 en protanopie, tolérable uniquement parce que le guide est tireté.
  - Le tireté est ici légitime alors qu'il est un anti-pattern sur une grille : la ligne *est* une projection.
  - Le point d'arrivée n'est pas un `<circle>` mais un sous-tracé de longueur nulle à bout rond — le viewBox étant étiré en x, un cercle deviendrait une ellipse.
  - La ligne de mesure **cède** la tendance au tracé : la répéter en texte à 3 cm de la courbe serait exactement la duplication refusée à une page d'accueil.
  - Pas de survol/infobulle, contrairement au défaut d'un graphique HTML : la bande est une cible tactile unique vers `WeekView`, où `WeightCard` liste déjà les mêmes pesées en tableau.
  - 5 tests ajoutés (111 au total).
- **Réversibilité** : Facile. `Sparkline` est une primitive `ui/` autonome et paramétrée (`minSpan`, `guide` optionnel) ; la retirer de la bande est une suppression de bloc JSX.

### 2026-05-04 — Pas de state manager externe
- **Décision** : Utiliser uniquement `useState`, `useReducer` et le Context API natif de React.
- **Contexte** : Application de taille modeste (tracker personnel), surcharge cognitive d'une librairie externe non justifiée à ce stade.
- **Alternatives considérées** : Zustand, Jotai, Redux Toolkit.
- **Raison du choix** : Minimalisme de la stack, zéro dépendance supplémentaire, facilité de maintenance solo.
- **Impact** : Toute logique d'état complexe doit être gérée via des custom hooks.
- **Réversibilité** : Moyenne (migration vers Zustand possible sans refactoring total).

### 2026-05-04 — Vite comme build tool
- **Décision** : Conserver Vite 5 comme bundler principal.
- **Contexte** : Déjà en place à l'initialisation du projet.
- **Alternatives considérées** : Create React App (déprécié), Parcel.
- **Raison du choix** : DX supérieur (HMR ultra-rapide), taille de bundle optimisée, support ESM natif.
- **Impact** : Configuration dans `vite.config.js`.
- **Réversibilité** : Difficile.

### 2026-05-04 — Déploiement Netlify
- **Décision** : Déployer sur Netlify via `netlify.toml`.
- **Contexte** : Fichier `netlify.toml` présent dès le commit initial.
- **Alternatives considérées** : Vercel, GitHub Pages.
- **Raison du choix** : Configuration déjà en place, tier gratuit suffisant.
- **Impact** : Le build command est `vite build`, output dir `dist`.
- **Réversibilité** : Facile.

### 2026-05-04 — Architecture Local First (0 DB cloud)
- **Décision** : L'application est totalement autonome. Aucune donnée ne quitte l'appareil sans action explicite de l'utilisateur (bouton export).
- **Contexte** : Tracker personnel, données de santé sensibles, volonté de simplicité maximale.
- **Alternatives considérées** : Firebase Firestore, Supabase, PocketBase.
- **Raison du choix** : Zéro RGPD, zéro backend, zéro coût d'infra, zéro latence réseau. `localStorage` + export/import JSON suffisent pour un usage solo.
- **Impact** : `useVibefitStorage` est le seul point de persistance. La clé `vibefit_v1` dans localStorage est l'unique source de vérité.
- **Réversibilité** : Moyenne (migration possible vers une DB si multi-device requis un jour).

### 2026-05-04 — Architecture modulaire (refactoring du monolithe)
- **Décision** : Découper `App.jsx` (1478 lignes) en modules cohérents selon Clean Architecture.
- **Contexte** : Le monolithe devenait difficile à maintenir et à étendre.
- **Alternatives considérées** : Garder le monolithe, utiliser un générateur de structure.
- **Raison du choix** : Séparation stricte constantes / utils / hooks / UI / layout / vues, conforme aux react-rules du projet.
- **Impact** : Structure `src/constants/`, `src/utils/`, `src/hooks/`, `src/models/`, `src/components/ui/`, `src/components/layout/`, `src/components/views/`.
- **Réversibilité** : Facile (imports directs, pas de magie).

### 2026-05-04 — Feature Freeze V1.0 & entrée en phase RUN
- **Décision** : Gel immédiat et total de toutes les nouvelles fonctionnalités. VibeFit V1.0 est déclaré **Golden Master**. Le produit entre en cycle de test terrain intensif (RUN) pour une durée minimale de 4 semaines, jusqu'au 2026-06-01.
- **Contexte** : Le scope V1.0 est complet — tracker quotidien, WeekView analytique, poids, backup JSON, PWA offline-first, gestion des objectifs. Aucun bug bloquant connu. Le produit est prêt pour une évaluation en conditions réelles.
- **Alternatives considérées** : Continuer à itérer (historique graphique multi-semaines, notifications), lancer une bêta ouverte.
- **Raison du choix** : Toute fonctionnalité ajoutée avant test terrain est du gaspillage potentiel. La priorité est de valider les hypothèses d'usage réel avant d'investir davantage.
- **Impact** :
  - Aucune PR de feature ne sera mergée avant la fin du cycle RUN.
  - Les bugs critiques (perte de données, crash) restent éligibles à un patch d'urgence.
  - Le backlog post-RUN est documenté dans `2_project_overview.md`.
- **Réversibilité** : Facile (décision de process, non technique — peut être levée à tout moment par décision explicite).

### 2026-07-30 — Direction artistique « Millimétré » & DESIGN.md
- **Décision** : Figer une direction visuelle propre à VibeFit, registre *instrument de mesure*, et la persister dans `DESIGN.md` à la racine — document **prescriptif**, relu avant toute tâche UI. Palette gris froid + vert instrument, typographie Archivo / IBM Plex Sans / IBM Plex Mono auto-hébergée, signature « règle graduée ».
- **Contexte** : Le système visuel V1 violait deux interdits explicites du développeur — fond crème `#F6F2EC` + accent orange `#FF5A1F` (le pairing crème/terracotta refusé), et `Inter Tight` comme police de corps (Inter est banni). Il n'existait aucun document de direction : la charte se redonnait à chaque session.
- **Alternatives considérées** : (A) « Millimétré » clair et froid, signature = règle graduée ; (B) « Console » sombre, signature = trace OLS brute sur nuage de points ; (C) « Fiche clinique » typographique, signature = chiffre géant + marginalia. Également considéré : ne produire que `DESIGN.md` sans toucher au code, et un re-skin complet des 4 vues.
- **Raison du choix** : (A) tient WCAG AA le plus facilement, reste clair-first pour un usage diurne, et sa signature est la plus ancrée dans le sujet (mesurer un corps dans le temps) donc la moins générique. (B) était la plus distinctive mais aussi la plus proche du cliché « dashboard terminal ». (C) est fragile sur des écrans très denses.
- **Impact** :
  - `PALETTE` reste la source de vérité unique. Les clés `accent` / `accentDark` sont **supprimées** : leur sémantique était ambiguë (à la fois emphase décorative et « hors cible »). Leurs 37 sites d'appel ont été routés explicitement vers `deep` / `warn` / `alert` / `slate` / `ink`.
  - Nouvelle règle de couleur, à tenir : `deep` = dans la cible, `warn` = **manque**, `alert` = **hors bornes**. Un manque ordinaire n'est pas une alerte — diluer `alert` lui retire sa valeur de signal.
  - `tick` est séparé de `line` (WCAG 1.4.11 : les graduations portent l'information, ≥ 3:1 requis).
  - Polices auto-hébergées dans `public/fonts` : les 2 règles `runtimeCaching` Google Fonts de `vite.config.js` et le `<link>` CDN d'`index.html` sont retirés, devenus morts.
  - Zéro `box-shadow` dans le projet ; rayons ramenés à 0 / 2 / 3.
  - Cibles tactiles portées à ≥ 44 px partout (`NumberInput`, `Pill`, chrome du header).
- **Réversibilité** : Moyenne. Changer de palette ou de typo reste peu coûteux (tokens centralisés, 3 classes typographiques). Revenir sur la signature « règle graduée » demanderait de réécrire `Bar.jsx` et `BalanceRing.jsx`.

### 2026-07-30 — Rejet de « Millimétré », nouvelle direction « Signal » (dark, glow, référence Whoop)
- **Décision** : Abandonner la direction « Millimétré » (entrée ci-dessus, livrée le même jour) et la remplacer intégralement par « Signal » — dark-first presque noir, couleurs d'état saturées avec **glow** (halo coloré), anneaux et pistes à bouts ronds. Registre explicitement calqué sur Whoop. `DESIGN.md` réécrit en totalité, pas complété : ce n'est pas une variante de la direction précédente.
- **Contexte** : Au premier rendu de « Millimétré », le développeur l'a jugée « triste et froide », sans rapport avec une application moderne, et a cité Whoop comme référence explicite. C'est le développeur lui-même qui avait guidé la direction précédente (choix « Instrument de mesure » / palette froide) — le retour n'était donc pas une question mal comprise mais un jugement sur le résultat une fois vu en vrai, ce que la palette de propositions textuelles en amont n'avait pas permis de tester.
- **Alternatives considérées** : Ajuster « Millimétré » en surface (juste assombrir la palette en gardant la règle graduée) plutôt que changer de signature. Écarté : la règle graduée (bouts droits, ticks fins, aucun remplissage plein) est intrinsèquement le contraire du langage visuel Whoop (arcs épais à bouts ronds, glow). Un compromis aurait produit un entre-deux sans identité claire plutôt que la direction demandée.
- **Raison du choix** : Whoop est une référence nommée et non ambiguë (contrairement à un round de « 2-3 directions contrastées » sans référence) — le travail devient de traduire fidèlement cette référence dans le vocabulaire de VibeFit (macros/calories *contre une cible*, ce que Whoop ne fait pas) plutôt que d'en inventer une nouvelle.
- **Impact** :
  - `PALETTE` renommée en profondeur : `paper`→`bg`, `highlight` supprimé (routé vers `warnSoft`/`alertSoft` selon contexte), couleurs d'état resaturées pour glow (green `#2FEA7A` / amber `#FFB020` / red `#FF4D5E`), rampe catégorielle passée à blue/purple.
  - Nouveau helper `glow(hex, size)` dans `config.js` — halo `box-shadow` teinté par l'état, utilisé sur pills actives, pistes non nulles, onglet actif.
  - Rayons inversés : l'ancienne règle « 0/2/3 uniquement » est remplacée par 12–20px + `999` (rond complet) sur pistes/chips. Bouts de tracé passés de `butt` à `round`.
  - `BalanceRing` et `Bar` réécrits : l'ancienne « règle graduée » (graduations physiques, encoche gravée) devient une piste/anneau plein qui glowe, avec un marqueur de cible plus discret — la seule pièce conservée de l'ancienne signature, car propre à VibeFit (Whoop n'a pas de cible fixe).
  - `PALETTE.ink`/`PALETTE.inkSoft` inversent de rôle par rapport à avant (ink devient le texte quasi-blanc, inkSoft le texte sur remplissage saturé) — tous les sites `color: PALETTE.surface` utilisés comme "texte clair sur fond sombre" dans l'ancienne palette ont dû être réaudités un par un, pas remplacés en masse, car `surface` a changé de luminance (clair → sombre) entre les deux directions.
  - Contraste AA revérifié intégralement sur la nouvelle palette (paires bg/surface/états + texte sur remplissage saturé) ; cibles tactiles ≥44px reconfirmées après le passage aux nouveaux rayons.
- **Réversibilité** : Moyenne, comme la décision précédente. Le coût dominant n'est pas le remplacement de valeurs (tokens centralisés) mais l'audit ligne à ligne des usages sémantiquement ambigus (`PALETTE.surface` comme couleur de texte) qu'un renommage global aurait cassés silencieusement.

### 2026-07-30 — Troisième direction « Los Santos Dusk » (San Andreas / Cali 90s / hip-hop / ciné 80s / streetwear)
- **Décision** : Remplacer « Signal » (Whoop, dark neutre) par « Los Santos Dusk » — palette détournée des couleurs de gang de GTA San Andreas (vert Grove Street = dans la cible, gold Vagos = manque, néon coucher-de-soleil = hors bornes), fond presque noir mais CHAUD (violet de crépuscule, pas neutre), header en dégradé coucher de soleil avec skyline/palmiers en silhouette, nouvelle fonte hero (Anton, poster condensé) pour le wordmark et les gros chiffres, ombre dure « sticker » en complément du glow. `DESIGN.md` réécrit en totalité pour la 3e fois de la journée.
- **Contexte** : Contrairement aux deux tours précédents, ce n'est pas un rejet du rendu précédent — c'est le développeur qui a explicitement demandé d'aller plus loin, en donnant sa propre référence personnelle plutôt qu'une catégorie de produit : « GTA San Andreas, la Californie des années 90 », l'architecture, le hip-hop, les couleurs du cinéma 80s, le streetwear actuel, formulé comme un test délibéré de la capacité à pousser une direction artistique.
- **Alternatives considérées** : Traiter la demande comme un ajustement de palette sur « Signal » (juste recolorer en orange/violet en gardant l'anneau neutre). Écarté : la demande porte explicitement sur une identité culturelle entière (architecture, typographie de rue, motifs), pas une teinte — un simple recolorage aurait manqué l'essentiel de ce qui était demandé et le sens du test posé par le développeur.
- **Raison du choix** : Les couleurs de gang du jeu (vert Grove Street, gold/purple Vagos/Ballas) mappent directement et sans forcer sur la sémantique déjà en place (bon/manque/hors-bornes), ce qui a permis de traduire la référence sans sacrifier l'utilisabilité déjà obtenue au tour précédent — le point de friction identifié au tour « Signal » (protéger le mécanisme fonctionnel d'un changement d'habillage esthétique) s'est reproduit à l'identique et a été résolu de la même manière : renommer les valeurs des tokens, jamais leur rôle.
- **Impact** :
  - `PALETTE` : mêmes noms de tokens qu'à « Signal » (aucun renommage cette fois — leçon retenue du tour précédent), seules les valeurs hex changent. Élimine le risque d'audit ligne-à-ligne qui avait coûté cher au tour précédent.
  - Nouveau token décoratif `SUNSET` (dégradé) — explicitement documenté comme réservé aux surfaces non-textuelles après vérification que le texte échoue l'AA sur le milieu/bas du dégradé (2.29:1).
  - Nouvelle fonte auto-hébergée : Anton (1 graisse, 2 sous-ensembles, ~50 Ko), nouveau rôle typographique `.vf-hero` réservé aux gros chiffres/wordmark — ne remplace pas Archivo, s'ajoute.
  - Nouveau helper `sticker(hex, offset)` dans `config.js` — ombre dure décalée, combiné au `glow()` existant sur les pills actives de `DayTypeSwitcher`.
  - `Header.jsx` : composant `Skyline` (silhouette immeubles + palmiers en SVG inline) ajouté, fond passé au dégradé `SUNSET`.
  - PWA (favicon, apple-touch-icon, `pwa-icon.svg`) : nouveau motif disque-soleil en dégradé + palmier, remplace l'ancien anneau vert.
  - Ballas purple éclairci de la teinte de gang réelle (`#9354D9`, 4.04:1) vers `#B27CE8` (6.22:1) pour passer l'AA en texte — la fidélité à la référence s'arrête là où elle casserait l'accessibilité.
- **Réversibilité** : Facile pour la couleur (tokens identiques, hex à remplacer) ; moyenne pour les motifs (`Skyline`, grain, sticker) qui sont des ajouts de composants/CSS, pas de simples valeurs.

### 2026-07-30 — Refonte typographique de « Los Santos Dusk » : 5 rôles, sortie d'IBM Plex, blackletter
- **Décision** : Porter le système typographique de 4 à 5 rôles et **retirer IBM Plex Sans/Mono**. Nouveau rôle `.vf-gothic` en blackletter (UnifrakturCook), `.vf-display` passé d'Archivo variable @900 à **Archivo Black** (famille distincte, plus large), corps passé à **Barlow**, données à **Azeret Mono**. Ajout d'un utilitaire `.vf-chrome` (dégradé argent clippé sur le texte) pour le wordmark.
- **Contexte** : Le développeur a validé la direction visuelle mais jugé que la typographie ne portait pas encore l'ADN hip-hop LA. Constat à l'audit qui lui donne raison de façon très concrète : `.vf-body` et `.vf-mono` étaient encore **IBM Plex**, un reliquat de la première direction (« instrument de labo ») ayant survécu à deux re-directions complètes. Autrement dit la police corporate d'IBM composait encore 80 % du texte réellement lu dans une app d'univers californien — Anton ne couvrait que les gros chiffres.
- **Alternatives considérées** : (a) N'ajouter qu'une fonte d'accent et garder IBM Plex en corps — écarté, c'est précisément le vernis dénoncé. (b) Utiliser une police graffiti/tag — **refusé explicitement** : illisible en français accentué, et l'effet « déguisement » nuit à la crédibilité de la direction plutôt qu'il ne la sert. (c) Garder Archivo variable pour le display — écarté, trop étroit pour l'effet flocage-de-maillot recherché ; Archivo Black est une famille distincte et sensiblement plus large.
- **Raison du choix** : Le blackletter est l'ADN typographique le plus identifiable de Los Angeles (*The Chronic*, Cypress Hill, plaques de clubs lowrider, tatouage chicano) — c'est le manque le plus criant. Barlow apporte un grotesque de signalétique à faible contraste, plus chaud que Plex. Le découpage en 5 rôles garde chaque fonte dans un emploi où elle est lisible : c'est ce qui permet d'utiliser du blackletter sans casser l'app.
- **Impact** :
  - Poids : 13 fichiers woff2 / 276 Ko (contre 11 / 268 Ko) — +8 Ko seulement pour 5 familles au lieu de 4, en supprimant Plex (6 fichiers) et Archivo variable (2), et en n'embarquant que 400/600/700 pour Barlow (le font-matching CSS redescend sur 400 pour un `font-weight: 500`).
  - **Nouvelle règle à tenir** : ne jamais écrire de `fontWeight` inline sur un élément `.vf-hero` ou `.vf-display`. Anton et Archivo Black n'ont qu'une graisse réelle (400) et un style inline gagne sur la classe — un `fontWeight: 900` résiduel produit un faux gras synthétique baveux. Les 11 sites convertis ont eu leur `fontWeight` retiré explicitement.
  - **Régression trouvée au rendu, pas au build** : Archivo Black étant nettement plus large, la légende centrale de `BalanceRing` (« SOUS LA CIBLE », pire cas à 13 caractères) passait à 101 px pour 92 px de passage libre et mordait sur l'arc. Mesurée au `getBBox()` en navigateur puis redimensionnée (`fontSize: 9`, `letterSpacing: 0.05em` → 82.9 px). Aucun test ni build ne pouvait détecter ça.
  - `.vf-chrome` porte un risque de disparition : `color: transparent` sans `background-clip: text` supporté rendrait le wordmark invisible. Encadré par un `@supports`, avec couleur pleine en défaut (13.43:1 sur le header).
  - Blackletter volontairement limité à 3 emplacements (wordmark, nom de preset, date de semaine) — casse mixte obligatoire, ≥16px. Pire cas testé : « Diet Break (Vacances) », 21 caractères, tient sur une ligne.
- **Réversibilité** : Facile. Les 5 rôles sont des classes CSS dans un seul fichier (`FontStyles.jsx`) et les `@font-face` dans un autre (`fonts.css`) : changer une famille = changer une ligne. La seule contrainte à ne pas oublier en cas de substitution est la vérification de largeur sur les libellés contraints (cf. `BalanceRing`).

---

### 2026-11-15 — L'import Santé met à jour ses propres valeurs, jamais une saisie manuelle
- **Décision** : chaque valeur écrite par l'import est mémorisée dans `day.imported` (« intake.kcal » → « 767 »). Un nouvel import du même jour remplace un champ vide ou un champ encore égal à sa valeur importée ; un champ différent (saisi ou corrigé à la main) est conservé et compté dans le message. Durée de sommeil (`sleepMin`) : unité devinée (> 1080 = secondes, ≤ 24 = heures). Mieux : le raccourci envoie les phases brutes (`sleepStages` + `sleepDurations`, alignées ligne à ligne) et l'app additionne en écartant « Awake » et « In Bed » — les filtres « Valeur » de Raccourcis comparent un libellé français (« Éveillé ») à une valeur anglaise (« Awake ») et n'écartent rien (nuit du 15/11 : 7 h 58 brut, 7 h 42 réel).
- **Contexte** : premier test réel à 16 h — l'ancien remplissage des seuls champs vides a figé les repas à 767 kcal ; l'import de 23 h 55 ne pouvait plus les compléter. Le développeur a validé (« ok pour les 2 ») cet import qui se met à jour, ainsi que l'ajout du sommeil au raccourci.
- **Alternatives considérées** : (1) écraser toujours, écarté : une correction manuelle serait perdue ; (2) rester sur « champs vides seulement », écarté : impose d'importer une seule fois, en fin de journée ; (3) marquer chaque saisie manuelle, écarté : toucherait tous les champs de saisie, alors que mémoriser la valeur importée suffit.
- **Réversibilité** : facile. `day.imported` est une clé de plus, ignorée par les calculs et l'export ; revenir à `mergeDays` est un changement d'une ligne dans `useHealthImport`.
