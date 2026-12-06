import {
  KCAL_PER_KG,
  WEIGHT_MIN_KG,
  WEIGHT_MAX_KG,
  INTAKE_MIN_KCAL,
  INTAKE_MAX_KCAL,
  MAX_DAILY_WEIGHT_JUMP_KG,
} from '../constants/config.js';
import { toKey, addDays } from './dateUtils.js';
import { isExcluded, sanitizeProtocol } from '../models/protocol.js';
import { checkTDEE, TDEE_CHECK } from './plausibility.js';
import { slopeWithError, tdeeCi95, isReadable, sanitizeScaleResolution, projectReadability } from './trendUncertainty.js';
import { TREND_WINDOW_SIZES, TDEE_RUPTURE_MARGIN_DAYS } from '../constants/config.js';

const SMOOTHING_WINDOW = 7;
// Horizon de scan : la fenêtre la plus longue (28 j), plus la marge de rupture
// (3 j) qui la précède, plus quelques jours de jeu si la fin de fenêtre n'est
// pas aujourd'hui. À 30 j, une fenêtre finie 11 jours plus tôt ne pouvait plus
// s'allonger et la boucle s'arrêtait sans le dire (rapport du 30/11).
const HISTORY_SCAN_DAYS = 35;
const WINDOW_SIZE = 14;        // taille cible de la sous-fenêtre TDEE
const MIN_OVERLAP_DAYS = 10;   // jours poids ET apport requis sur la fenêtre
// 4 jours d'ancienneté coûtent 1 point de qualité : à densité comparable,
// une fenêtre récente l'emporte sur une fenêtre dense mais périmée.
const RECENCY_PENALTY_PER_DAY = 0.25;
// Ancienneté maximale d'une fenêtre « récente » (voir findBestWindow).
const RECENT_MAX_AGE_DAYS = 3;

const round2 = (v) => parseFloat(v.toFixed(2));

/**
 * Pente des moindres carrés (régression linéaire ordinaire).
 * @param {{x: number, y: number}[]} points — x = index du jour, y = valeur
 * @returns {number|null} pente en unité/jour, ou null si indéterminable
 */
export function olsSlope(points) {
  const n = points.length;
  if (n < 2) return null;

  const meanX = points.reduce((a, p) => a + p.x, 0) / n;
  const meanY = points.reduce((a, p) => a + p.y, 0) / n;

  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += (p.x - meanX) ** 2;
  }

  return den === 0 ? null : num / den;
}

const median = (sorted) => {
  const n = sorted.length;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
};

/**
 * Pente de Theil-Sen : médiane des pentes entre toutes les paires de points
 * d'abscisses distinctes. Insensible à un point de début ou de fin atypique
 * (jusqu'à ~29 % de points aberrants), là où les moindres carrés le suivent.
 * @param {{x: number, y: number}[]} points — x = index réel du jour
 * @returns {number|null} pente en unité/jour, ou null sans paire exploitable
 */
export function theilSenSlope(points) {
  const slopes = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[j].x - points[i].x;
      if (dx !== 0) slopes.push((points[j].y - points[i].y) / dx);
    }
  }
  if (slopes.length === 0) return null;
  return median(slopes.sort((a, b) => a - b));
}

/**
 * Écarte les poids aberrants : un point est rejeté s'il est en désaccord avec
 * TOUS ses voisins connus (écart > MAX_DAILY_WEIGHT_JUMP_KG × jours écoulés).
 *
 * Le test bilatéral est volontaire — un vrai changement de palier reste cohérent
 * avec son successeur et survit, alors qu'un pic isolé (erreur de saisie) est
 * en désaccord des deux côtés. Un test unilatéral rejetterait en cascade toute
 * la série suivant une première valeur erronée.
 */
function rejectWeightOutliers(entries) {
  const known = entries
    .map((e, i) => ({ i, w: e.weight }))
    .filter((p) => p.w !== null);

  const disagrees = (a, b) =>
    Math.abs(a.w - b.w) > MAX_DAILY_WEIGHT_JUMP_KG * Math.abs(a.i - b.i);

  const flagged = new Set();
  for (let k = 0; k < known.length; k++) {
    const cur = known[k];
    const sides = [];
    if (known[k - 1]) sides.push(disagrees(cur, known[k - 1]));
    if (known[k + 1]) sides.push(disagrees(cur, known[k + 1]));
    if (sides.length > 0 && sides.every(Boolean)) flagged.add(cur.i);
  }

  return entries.map((e, i) => (flagged.has(i) ? { ...e, weight: null } : e));
}

/**
 * Interpolation linéaire des poids manquants — UNIQUEMENT entre deux valeurs
 * connues. Les têtes et queues sans mesure restent `null`.
 *
 * Aucune propagation de la dernière valeur connue : remplir à plat amortirait
 * la tendance (arrêter de se peser 5 jours tirerait la pente vers zéro, donc
 * le TDEE vers l'apport moyen). Mieux vaut moins de points qu'un signal biaisé.
 */
function interpolateWeights(entries) {
  const result = entries.map((e) => ({ ...e, interpolated: false }));
  const known = [];
  for (let i = 0; i < result.length; i++) {
    if (result[i].weight !== null) known.push(i);
  }

  for (let k = 0; k < known.length - 1; k++) {
    const a = known[k];
    const b = known[k + 1];
    if (b - a <= 1) continue;

    const span = b - a;
    for (let j = a + 1; j < b; j++) {
      result[j].weight =
        result[a].weight + ((result[b].weight - result[a].weight) * (j - a)) / span;
      result[j].interpolated = true;
    }
  }

  return result;
}

/**
 * Moyenne mobile sur SMOOTHING_WINDOW jours (fenêtre centrée ±3j).
 * Opère sur la série déjà interpolée — les null résiduels sont ignorés.
 */
function movingAverage7(entries) {
  const half = Math.floor(SMOOTHING_WINDOW / 2);
  return entries.map((e, i) => {
    const slice = entries.slice(Math.max(0, i - half), Math.min(entries.length, i + half + 1));
    const known = slice.filter((s) => s.weight !== null);
    const smoothed =
      known.length > 0 ? known.reduce((sum, s) => sum + s.weight, 0) / known.length : null;
    return { ...e, smoothed };
  });
}

/**
 * Applique `fn` à chaque SEGMENT continu de jours non exclus, séparément.
 *
 * Une coupure (période non suivie) n'est pas un trou de saisie ordinaire :
 * l'interpolation, le rejet des aberrants et le lissage ne doivent jamais la
 * traverser. Relier une pesée d'août à une pesée d'octobre fabriquerait deux
 * mois de poids que personne n'a mesurés — exactement les données inventées
 * que la coupure doit empêcher. Les jours exclus sont rendus tels quels.
 *
 * Sans coupure, il n'y a qu'un segment : `fn` reçoit la série entière et le
 * résultat est strictement celui d'avant.
 */
function bySegment(entries, fn) {
  const out = new Array(entries.length);
  let start = 0;
  const flush = (end) => {
    if (end > start) fn(entries.slice(start, end)).forEach((e, i) => { out[start + i] = e; });
  };
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].excluded) {
      flush(i);
      out[i] = entries[i];
      start = i + 1;
    }
  }
  flush(entries.length);
  return out;
}

/**
 * Data Quality Score d'une sous-fenêtre : nombre de jours où l'utilisateur
 * a saisi SIMULTANÉMENT un poids ET un apport calorique.
 *
 * Le recouvrement est la bonne métrique : l'équation de bilan énergétique
 * croise les deux signaux, un jour où un seul est présent ne l'alimente pas.
 */
function windowQualityScore(window) {
  return window.filter((e) => e.weight !== null && e.intake !== null).length;
}

/**
 * Moteur de fenêtre glissante : retourne les indices de la sous-fenêtre de
 * WINDOW_SIZE jours retenue.
 *
 * Score = recouvrement − pénalité d'âge ; la plus récente en cas d'égalité.
 *
 * Ancrage sur le présent (décision du 2026-11-30) : seules concourent d'abord
 * les fenêtres finies depuis RECENT_MAX_AGE_DAYS jours au plus et qui
 * réunissent MIN_OVERLAP_DAYS jours croisés. Ce sont l'allongement (21, 28 j)
 * et ses jours supplémentaires qui compensent les trous, pas un recul dans le
 * temps. Sans cette borne, la pénalité d'âge (0,25 par jour) pesait moins
 * qu'un jour manquant : 3 pesées oubliées sur les 14 derniers jours
 * suffisaient à servir une fenêtre vieille de 11 jours. La tolérance de
 * quelques jours garde la fenêtre finie hier quand aujourd'hui n'est pas
 * encore saisi.
 *
 * Ancrage sur la dernière saisie (décision du 2026-12-06) : la fenêtre finit
 * au dernier jour qui croise pesée et apport, s'il date de RECENT_MAX_AGE_DAYS
 * jours au plus. Sans cet ancrage, à égalité de score la fenêtre la plus
 * récente l'emportait : un jour vide (aujourd'hui pas encore saisi) faisait
 * glisser la fenêtre et changeait le TDEE sans aucune nouvelle donnée
 * (2 238 → 2 279 kcal entre le 05/12 et le 06/12 sur la série réelle).
 *
 * Fenêtre ancrée insuffisamment saisie : repli sur les fenêtres finies depuis
 * RECENT_MAX_AGE_DAYS jours au plus, puis sur le meilleur score de tout
 * l'horizon, dont l'ancienneté est exposée par `windowAgeDays`.
 * Dégradation gracieuse si l'historique total est inférieur à WINDOW_SIZE.
 */
function findBestWindow(entries) {
  const n = entries.length;

  if (n <= WINDOW_SIZE) {
    return { startIdx: 0, endIdx: n - 1, size: n };
  }

  // Une fenêtre qui contient un jour exclu chevauche une coupure : sa pente
  // relierait deux périodes que rien ne relie. Elle n'est pas candidate.
  const isCandidate = (start) => !entries.slice(start, start + WINDOW_SIZE).some((e) => e.excluded);

  // Meilleur score parmi les candidates qui passent `accept`. `>=` : la plus
  // récente l'emporte en cas d'égalité.
  const pick = (accept) => {
    let best = null;
    for (let start = 0; start <= n - WINDOW_SIZE; start++) {
      if (!isCandidate(start)) continue;
      const age = n - WINDOW_SIZE - start;
      const overlap = windowQualityScore(entries.slice(start, start + WINDOW_SIZE));
      if (!accept(age, overlap)) continue;
      const score = overlap - age * RECENCY_PENALTY_PER_DAY;
      if (best === null || score >= best.score) best = { start, score };
    }
    return best;
  };

  const lastCrossed = entries.map((e) => e.weight !== null && e.intake !== null).lastIndexOf(true);
  const anchorAge = lastCrossed >= 0 ? n - 1 - lastCrossed : null;
  const recentEnough = (overlap) => overlap >= MIN_OVERLAP_DAYS;
  const chosen = (anchorAge !== null && anchorAge <= RECENT_MAX_AGE_DAYS
    ? pick((age, overlap) => age === anchorAge && recentEnough(overlap))
    : null)
    ?? pick((age, overlap) => age <= RECENT_MAX_AGE_DAYS && recentEnough(overlap))
    ?? pick(() => true);

  // Aucune fenêtre complète hors coupure (reprise de moins de 14 jours) :
  // pas de fenêtre du tout, plutôt qu'une fenêtre tronquée qui publierait un
  // TDEE sur 3 jours.
  if (!chosen) return null;

  return { startIdx: chosen.start, endIdx: chosen.start + WINDOW_SIZE - 1, size: WINDOW_SIZE };
}

/** Poids et apport valides (bornes de plausibilité) d'un jour, ou null. */
function crossedValues(day) {
  const w = day?.weight != null ? parseFloat(day.weight) : NaN;
  const kc = day?.intake?.kcal != null ? parseFloat(day.intake.kcal) : NaN;
  return {
    weight: !isNaN(w) && w >= WEIGHT_MIN_KG && w <= WEIGHT_MAX_KG ? w : null,
    intake: !isNaN(kc) && kc >= INTAKE_MIN_KCAL && kc <= INTAKE_MAX_KCAL ? kc : null,
  };
}

/** Statut d'un jour au regard de la calibration. */
export const CALIBRATION_DAY = {
  COUNTED: 'counted',       // poids ET apport : le jour compte
  NO_WEIGHT: 'no_weight',   // apport saisi, pesée manquante
  NO_INTAKE: 'no_intake',   // pesée saisie, apport manquant
  EMPTY: 'empty',           // ni l'un ni l'autre
};

/**
 * Statut d'un jour pour la calibration, ou null s'il n'y participe pas
 * (avant son début, dans le futur, ou neutralisé par une coupure).
 */
export function calibrationDayStatus(key, day, periods, calibration, today) {
  if (!calibration || key < calibration.start || key > today) return null;
  if (isExcluded(key, periods, 'nutrition')) return null;
  const { weight, intake } = crossedValues(day);
  if (weight !== null && intake !== null) return CALIBRATION_DAY.COUNTED;
  if (weight === null && intake === null) return CALIBRATION_DAY.EMPTY;
  return weight === null ? CALIBRATION_DAY.NO_WEIGHT : CALIBRATION_DAY.NO_INTAKE;
}

/**
 * État de la calibration : jours croisés poids × apport depuis son début,
 * sur TOUT l'historique (pas seulement l'horizon de 30 jours), coupures exclues.
 * Le compte est monotone : une fois atteint, le seuil reste atteint.
 *
 * Expose aussi ce qui MANQUE, pour que le compte se pilote au lieu de se
 * subir : les jours passés incomplets (à rattraper) et la date la plus proche
 * à laquelle le seuil peut être atteint si chaque jour à venir est complet.
 * Aujourd'hui n'est jamais « incomplet » : la journée n'est pas finie.
 */
function calibrationState(days, periods, calibration, today) {
  if (!calibration) return null;
  let crossedDays = 0;
  const incompleteDays = [];
  let todayStatus = null;
  for (let key = calibration.start; key <= today; key = addDays(key, 1)) {
    const status = calibrationDayStatus(key, days[key], periods, calibration, today);
    if (status === null) continue;
    if (status === CALIBRATION_DAY.COUNTED) crossedDays += 1;
    if (key === today) todayStatus = status;
    else if (status !== CALIBRATION_DAY.COUNTED) incompleteDays.push({ key, status });
  }
  const remaining = calibration.requiredDays - crossedDays;
  const active = remaining > 0;
  // Si aujourd'hui compte déjà, le prochain jour possible est demain.
  const todayCounted = todayStatus === CALIBRATION_DAY.COUNTED;
  return {
    start: calibration.start,
    seedTDEE: calibration.seedTDEE,
    requiredDays: calibration.requiredDays,
    crossedDays,
    active,
    incompleteDays,
    todayStatus,
    earliestCompletion: active ? addDays(today, todayCounted ? remaining : remaining - 1) : null,
  };
}

/**
 * État de la calibration au jour réel, sans le reste des signaux — pour le
 * calendrier de la Semaine. Même calcul que `extractSignals().calibration`.
 */
export function calibrationProgress(data, today = toKey(new Date())) {
  const { calibration } = sanitizeProtocol(data ?? {});
  return calibrationState(data?.days ?? {}, data?.periods ?? [], calibration, today);
}

/**
 * Extrait les signaux physiologiques clés sur la fenêtre optimale (≤30 jours).
 *
 * @param {{days: Object}} data — state applicatif (injecté, pas de lecture localStorage)
 *
 * Retourne :
 *   smoothedWeight      — poids lissé 7j (kg, 2 décimales) ou null
 *   adaptiveTDEE        — TDEE sur la fenêtre optimale (kcal/j) ou null si données < seuil
 *                         ou si la mesure est physiologiquement incohérente
 *   measuredTDEE        — calcul brut, publié même hors plage (explication seule)
 *   tdeeCheck           — plausibilité : { status, bmr, minKcal, lowKcal, maxKcal } ou null
 *   weightTrendPerWeek  — pente de poids lissée (kg/semaine) ou null
 *   avgIntake           — apport moyen journalier sur la fenêtre (kcal) ou null
 *   confidence          — complétude : recouvrement poids × apport, 0–100 %
 *   tdeeCi95            — ±kcal à 95 % sur le TDEE (pente + quantification)
 *   control             — calcul de contrôle moindres carrés { slopeKgPerWeek, tdee } (debug)
 *   trendReadable       — intervalle ≤ ±300 kcal (sinon : pas de recalibration)
 *   readableFrom        — si illisible : { date, windowSize } au plus tôt, ou null
 *   windowSize          — 14, 21 ou 28 j (allongée tant que la tendance est illisible)
 *   extensionBlocked    — allongement refusé (rupture ou TDEE incohérent) ou null
 *   hasEnoughData       — true si recouvrement ≥ MIN_OVERLAP_DAYS sur la fenêtre
 *   overlapDays         — jours avec poids ET apport sur la fenêtre
 *   interpolatedCount   — poids reconstruits par interpolation sur la fenêtre
 *   windowStart/End     — dates ISO de la fenêtre retenue
 *   windowAgeDays       — ancienneté de windowEnd par rapport à aujourd'hui
 *                         (null si aucune fenêtre complète hors coupure)
 *   excludedDays        — jours de l'horizon neutralisés par une coupure
 */
export function extractSignals(data) {
  const days = data?.days ?? {};
  const periods = data?.periods ?? [];
  const { calibration: calib } = sanitizeProtocol(data ?? {});

  // Historique brut sur HISTORY_SCAN_DAYS jours (J-29 → J0).
  // toKey/addDays produisent une date locale, alignée sur les clés de saisie.
  const today = toKey(new Date());
  const calibration = calibrationState(days, periods, calib, today);
  const rawEntries = [];
  for (let i = HISTORY_SCAN_DAYS - 1; i >= 0; i--) {
    const key = addDays(today, -i);
    const day = days[key] ?? null;

    const { weight, intake } = crossedValues(day);
    // Jour de coupure nutritionnelle : neutralisé AVANT tout calcul, même si
    // une valeur y a été saisie — elle n'entre ni dans le TDEE, ni dans la
    // confiance, ni dans la tendance. Même traitement pour les jours
    // antérieurs au début d'une calibration : le TDEE repart de zéro, il ne
    // doit pas mélanger l'avant (entraînement, chantiers) et l'après.
    const excluded = isExcluded(key, periods, 'nutrition')
      || (calibration !== null && key < calibration.start);

    rawEntries.push({
      date: key,
      weight: excluded ? null : weight,
      intake: excluded ? null : intake,
      heavyWork: !excluded && !!day?.heavyWork,
      atypical: !excluded && !!day?.atypical,
      excluded,
    });
  }

  const entries = bySegment(rawEntries, rejectWeightOutliers);

  // Sélection de la fenêtre optimale par Data Quality Score. `null` ⇒ aucune
  // fenêtre complète hors coupure : tout le reste se dégrade en « pas de TDEE ».
  const best = findBestWindow(entries);
  const { startIdx, endIdx } = best ?? { startIdx: 0, endIdx: -1 };

  // Lissage sur l'historique complet pour une baseline plus robuste
  const interpolated = bySegment(entries, interpolateWeights);
  const smoothedEntries = bySegment(interpolated, movingAverage7);

  // Poids lissé courant = moyenne des 7 derniers jours smoothed
  // Limité au segment courant : le poids « actuel » ne mélange pas l'avant et
  // l'après d'une coupure. Les jours exclus n'ont pas de `smoothed` (undefined).
  const lastCut = entries.map((e) => e.excluded).lastIndexOf(true);
  const recent7 = smoothedEntries
    .slice(Math.max(lastCut + 1, smoothedEntries.length - 7))
    .filter((e) => e.smoothed != null);
  const smoothedWeight =
    recent7.length > 0
      ? round2(recent7.reduce((s, e) => s + e.smoothed, 0) / recent7.length)
      : null;

  const resolutionKg = sanitizeScaleResolution(data?.scaleResolutionKg);

  // Estimation sur une fenêtre [start, end] : pente, apport, incertitude.
  //
  // Tendance retenue : Theil-Sen sur les pesées MESURÉES, jamais lissées ni
  // interpolées (un poids interpolé fabriquerait des paires parfaitement
  // alignées et tirerait la médiane vers lui). Un début ou une fin de fenêtre
  // atypique (jeûne, gros restaurant) ne pèse plus qu'une paire parmi d'autres.
  //
  // Contrôle : l'ancienne pente des moindres carrés sur les poids INTERPOLÉS,
  // conservée et exposée (`control`) pour comparaison en debug. Elle n'entre
  // dans aucune décision.
  //
  // L'index x est l'index réel dans la fenêtre — filtrer avant de l'affecter
  // décalerait la pente en présence de trous.
  //
  // Incertitude : résidus autour de la droite de Theil-Sen, bruit de
  // quantification de la balance inclus, convertie en ±kcal à 95 %.
  const estimate = (start, end) => {
    const win = entries.slice(start, end + 1);
    const size = win.length;
    const overlap = windowQualityScore(win);
    const tdeeWindow = interpolated.slice(start, end + 1);
    const measured = win.map((e, i) => ({ x: i, y: e.weight })).filter((p) => p.y !== null);
    const slope = theilSenSlope(measured);
    const olsControl = olsSlope(tdeeWindow.map((e, i) => ({ x: i, y: e.weight })).filter((p) => p.y !== null));
    const fit = slopeWithError(measured, resolutionKg, slope);
    const intakeDays = win.filter((e) => e.intake !== null);
    return {
      start, end, size, win, overlap, slope, olsControl,
      ci95: tdeeCi95(fit),
      sigma: fit?.sigma ?? null,
      // 10 jours croisés sur 14, au prorata sur 21 ou 28.
      hasEnough: size > 0 && overlap >= Math.min(Math.ceil((MIN_OVERLAP_DAYS * size) / WINDOW_SIZE), size),
      interpolatedCount: tdeeWindow.filter((e) => e.interpolated).length,
      avgIntake: intakeDays.length > 0
        ? Math.round(intakeDays.reduce((s, e) => s + e.intake, 0) / intakeDays.length)
        : null,
    };
  };

  // Fenêtre retenue : 14 jours, puis le début remonte à 21 et 28 jours, même
  // fin, tant que les données le permettent — que la tendance soit déjà
  // lisible ou non (décision du 2026-11-30) : 28 jours donnent la lecture la
  // plus stable. S'arrête à la première fenêtre insuffisamment saisie ; la
  // plus longue acceptée reste.
  //
  // Garde-fous (décisions du 2026-11-14 et du 2026-11-30) :
  //   - RUPTURE : la partie AJOUTÉE, plus les TDEE_RUPTURE_MARGIN_DAYS jours
  //     qui la précèdent, ne contient ni coupure ni jour d'avant calibration.
  //     Une fenêtre posée juste après une reprise mesure le remplissage du
  //     glycogène, pas le bilan (jeûne du 24/10 : 1 375 kcal).
  //     Un jour ATYPIQUE n'est plus une rupture : avec un repas social tous
  //     les 5-6 jours, aucun allongement n'était jamais possible, et sur la
  //     série réelle les pesées qui suivent ces repas ne montrent aucun pic à
  //     la résolution de la balance. Son apport et ses pesées comptent.
  //   - HORIZON : une fenêtre ancienne dont l'allongement sortirait du scan
  //     est signalée, plus jamais arrêtée en silence.
  //   - PLAUSIBILITÉ : une fenêtre allongée dont le TDEE est incohérent est
  //     refusée quand la plus courte ne l'était pas.
  //   - COHÉRENCE (décision du 2026-12-06) : une fenêtre allongée dont le
  //     TDEE sort de la fourchette (±) de la plus courte est refusée. Les deux
  //     lectures se contredisent : AUCUN TDEE n'est adopté (`tdeeDiscordance`),
  //     « Lecture provisoire », cibles inchangées. Série réelle au 05/12 :
  //     21 j ~1 787 (1 463 – 2 111) contre 28 j ~2 238 (±216).
  // Refusé ⇒ la fenêtre plus courte reste, avec son intervalle : « lecture
  // provisoire » si elle est illisible, jamais « mesure incohérente » par la
  // faute de l'allongement.
  const tdeeOf = (e) => (e.avgIntake === null || e.slope === null
    ? null : Math.round(e.avgIntake - e.slope * KCAL_PER_KG));
  const isImplausible = (e) => {
    const tdee = tdeeOf(e);
    if (tdee === null) return false;
    return checkTDEE(tdee, data?.profile, smoothedWeight, today)?.status === TDEE_CHECK.IMPLAUSIBLE;
  };
  // Lecture d'une fenêtre, pour afficher les deux valeurs d'une discordance.
  const readingOf = (e) => {
    const tdee = tdeeOf(e);
    return {
      windowSize: e.size,
      windowStart: e.win[0]?.date ?? null,
      windowEnd: e.win[e.win.length - 1]?.date ?? null,
      tdee,
      ci95: e.ci95,
      checkStatus: checkTDEE(tdee, data?.profile, smoothedWeight, today)?.status ?? null,
    };
  };
  const isDiscordant = (shorter, longer) => {
    const a = tdeeOf(shorter);
    const b = tdeeOf(longer);
    return a !== null && b !== null && shorter.ci95 != null && Math.abs(b - a) > shorter.ci95;
  };
  let est = best ? estimate(startIdx, endIdx) : null;
  let extensionBlocked = null;
  let tdeeDiscordance = null;
  if (est) {
    for (const len of TREND_WINDOW_SIZES.filter((l) => l > est.size)) {
      const s0 = endIdx - len + 1;
      if (s0 - TDEE_RUPTURE_MARGIN_DAYS < 0) {
        extensionBlocked = { reason: 'horizon', date: null };
        break;
      }
      const added = entries.slice(s0 - TDEE_RUPTURE_MARGIN_DAYS, est.start);
      const rupture = added.findLast((e) => e.excluded);
      if (rupture) {
        extensionBlocked = { reason: 'cut', date: rupture.date };
        break;
      }
      const longer = estimate(s0, endIdx);
      if (!longer.hasEnough) break;
      if (isImplausible(longer) && !isImplausible(est)) {
        extensionBlocked = { reason: 'implausible', date: longer.win[0]?.date ?? null };
        break;
      }
      if (isDiscordant(est, longer)) {
        extensionBlocked = { reason: 'discordant', date: longer.win[0]?.date ?? null };
        tdeeDiscordance = { short: readingOf(est), long: readingOf(longer) };
        break;
      }
      est = longer;
    }
  }

  const chosen = est?.win ?? [];
  const size = est?.size ?? 0;
  const windowStart = chosen[0]?.date ?? null;
  const windowEnd = chosen[chosen.length - 1]?.date ?? null;
  const windowAgeDays = best ? entries.length - 1 - endIdx : null;

  // Complétude = recouvrement poids × apport sur la fenêtre (ex-« confiance »)
  const overlapDays = est?.overlap ?? 0;
  // Jours d'effort lourd hors séance contenus dans la fenêtre retenue. Ne
  // corrige RIEN au calcul — c'est une mesure de représentativité.
  const heavyWorkDays = chosen.filter((e) => e.heavyWork).length;
  const confidence = size > 0 ? Math.round((overlapDays / size) * 100) : 0;
  const hasEnoughData = !!est?.hasEnough;

  const slopeKgPerDay = est?.slope ?? null;
  const weightTrendPerWeek = slopeKgPerDay !== null ? round2(slopeKgPerDay * 7) : null;
  const interpolatedCount = est?.interpolatedCount ?? 0;
  const avgIntake = est?.avgIntake ?? null;

  // TDEE adaptatif : apport moyen − déséquilibre énergétique journalier.
  // La pente OLS est déjà en kg/JOUR — aucune division par la taille de fenêtre.
  //
  // Calibration en cours : AUCUNE valeur publiée, même si une fenêtre à 10
  // jours croisés existe déjà. Un TDEE affiché trop tôt serait lu, et une
  // valeur lue est une valeur sur laquelle on recalibre.
  let measuredTDEE = null;
  if (!calibration?.active && hasEnoughData && slopeKgPerDay !== null && avgIntake !== null) {
    measuredTDEE = Math.round(avgIntake - slopeKgPerDay * KCAL_PER_KG);
  }
  // Calcul de contrôle (debug) : même fenêtre, même apport, pente OLS.
  const olsSlopeKgPerDay = est?.olsControl ?? null;
  const control = measuredTDEE !== null && olsSlopeKgPerDay !== null
    ? {
      method: 'ols',
      slopeKgPerWeek: round2(olsSlopeKgPerDay * 7),
      tdee: Math.round(avgIntake - olsSlopeKgPerDay * KCAL_PER_KG),
    }
    : null;
  // Intervalle à 95 % du TDEE (±kcal) et lisibilité — publiés avec le TDEE.
  const tdeeCi95Kcal = measuredTDEE !== null ? (est?.ci95 ?? null) : null;
  const trendReadable = measuredTDEE !== null ? isReadable(tdeeCi95Kcal) : null;
  // Tendance illisible : date au plus tôt où elle peut le devenir (lecture
  // seule, aucune décision ne s'appuie dessus).
  const readableFrom = trendReadable === false
    ? projectReadability({ sigmaKg: est?.sigma ?? null, windowSize: size, windowStart, windowEnd, extensionBlocked })
    : null;

  // Garde-fou de plausibilité : un résultat juste arithmétiquement peut être
  // faux physiologiquement (tendance de poids faussée par une balance au kg
  // près ou un début de fenêtre atypique). Hors plage, AUCUN TDEE n'est publié :
  // `adaptiveTDEE` passe à null, et tout ce qui en dépend (recalibration,
  // plateau, bilan) le traite comme absent. Le calcul brut reste exposé dans
  // `measuredTDEE` pour l'expliquer, jamais pour s'en servir.
  //
  // Discordance entre deux fenêtres : aucun TDEE adopté, et pas de statut
  // global de plausibilité — « Lecture provisoire » prime sur « Mesure
  // incohérente ». Le statut de chaque valeur reste dans `tdeeDiscordance`.
  const discordant = measuredTDEE !== null && tdeeDiscordance !== null;
  const tdeeCheck = discordant ? null : checkTDEE(measuredTDEE, data?.profile, smoothedWeight, today);
  const adaptiveTDEE = discordant || tdeeCheck?.status === TDEE_CHECK.IMPLAUSIBLE ? null : measuredTDEE;

  // Série lissée destinée au TRACÉ seul (bande d'état). `x` est l'index réel
  // dans l'horizon de scan, jamais l'index après filtrage : un trou de pesée
  // doit s'afficher comme un segment plus long, pas comprimer le temps.
  //
  // Seul le DERNIER segment est tracé : une courbe qui joindrait l'avant et
  // l'après d'une coupure dessinerait une évolution jamais mesurée.
  const weightSeries = smoothedEntries
    .map((e, x) => ({ x, y: e.smoothed ?? null }))
    .filter((p) => p.x > lastCut && p.y !== null);

  return {
    smoothedWeight,
    weightSeries,
    adaptiveTDEE,
    // Calcul brut, même hors plage — affichage d'explication uniquement.
    measuredTDEE,
    // null sans TDEE calculé ; sinon { status, bmr, minKcal, lowKcal, maxKcal }
    tdeeCheck,
    // Méthode de la pente retenue, et calcul de contrôle OLS (debug seul).
    slopeMethod: 'theil-sen',
    control,
    // Demi-largeur de l'intervalle à 95 % du TDEE (kcal), null sans TDEE.
    tdeeCi95: tdeeCi95Kcal,
    // Intervalle ≤ ±300 kcal ? null sans TDEE.
    trendReadable,
    // Illisible : { date, windowSize } au plus tôt, ou null si imprévisible.
    readableFrom,
    // Taille de la fenêtre retenue (14, 21 ou 28 j) et résolution de balance.
    windowSize: size,
    // Allongement refusé : null, ou { reason: 'cut'|'implausible'|'horizon'|'discordant', date }.
    extensionBlocked,
    // Fenêtres qui se contredisent : null, ou { short, long }, chacune
    // { windowSize, windowStart, windowEnd, tdee, ci95, checkStatus }.
    // Non null ⇒ adaptiveTDEE et tdeeCheck sont null : lecture provisoire.
    tdeeDiscordance: discordant ? tdeeDiscordance : null,
    scaleResolutionKg: resolutionKg,
    // null sans calibration ; sinon { start, seedTDEE, requiredDays, crossedDays, active }
    calibration,
    weightTrendPerWeek,
    avgIntake,
    confidence,
    hasEnoughData: hasEnoughData && !calibration?.active,
    overlapDays,
    heavyWorkDays,
    interpolatedCount,
    windowStart,
    windowEnd,
    windowAgeDays,
    // Jours neutralisés par une COUPURE (pas par le début de calibration).
    excludedDays: entries.filter((e) => isExcluded(e.date, periods, 'nutrition')).length,
  };
}
