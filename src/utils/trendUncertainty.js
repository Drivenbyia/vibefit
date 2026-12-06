import { KCAL_PER_KG, SCALE_RESOLUTIONS, DEFAULT_SCALE_RESOLUTION, TREND_MAX_CI95_KCAL, TREND_GOOD_CI95_KCAL, TREND_WINDOW_SIZES, TDEE_RUPTURE_MARGIN_DAYS, TDEE_MAX_PLAUSIBLE_KCAL } from '../constants/config.js';
import { addDays } from './dateUtils.js';

/** Résolution de la balance (kg) : une des valeurs admises, sinon le défaut. */
export const sanitizeScaleResolution = (v) =>
  SCALE_RESOLUTIONS.includes(v) ? v : DEFAULT_SCALE_RESOLUTION;

// Quantiles t de Student à 97,5 % (intervalle bilatéral à 95 %), ddl 1 → 30.
// Sur 14 points, 1,96 sous-estimerait l'intervalle de ~10 %.
const T975 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228,
  2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042];
const t975 = (df) => (df >= 1 && df <= 30 ? T975[df - 1] : 1.96);

/**
 * Erreur standard d'une pente (kg/j), bruit de quantification inclus :
 * σ² = résidus/(n − 2) + résolution²/12, SE = σ / √Σ(x − x̄)².
 *
 * Sans `givenSlope` : droite des moindres carrés. Avec : résidus autour de
 * cette pente (Theil-Sen), ordonnée à l'origine = médiane de y − pente·x.
 * La formule OLS sert alors d'approximation de l'erreur — Theil-Sen a une
 * efficacité proche (~91 %) sous bruit gaussien.
 *
 * Seuls les points MESURÉS comptent : un poids interpolé n'est pas une
 * observation, il gonflerait n et rétrécirait l'intervalle à tort.
 *
 * @param {{x: number, y: number}[]} points — x = index réel du jour
 * @returns {{ slope, se, df, sigma } | null} null sous 3 points ou x tous égaux.
 *   `sigma` (kg) = bruit d'une pesée autour de la droite, quantification incluse.
 */
export function slopeWithError(points, resolutionKg, givenSlope = null) {
  const n = points.length;
  if (n < 3) return null;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const my = points.reduce((a, p) => a + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  if (sxx === 0) return null;
  const slope = givenSlope ?? sxy / sxx;
  const predict = givenSlope === null
    ? (x) => my + slope * (x - mx)
    : ((a) => (x) => a + slope * x)(medianOf(points.map((p) => p.y - slope * p.x)));
  let ssr = 0;
  for (const p of points) ssr += (p.y - predict(p.x)) ** 2;
  const variance = ssr / (n - 2) + (resolutionKg ** 2) / 12;
  return { slope, se: Math.sqrt(variance / sxx), df: n - 2, sigma: Math.sqrt(variance) };
}

function medianOf(values) {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

/** Demi-largeur de l'intervalle à 95 % sur le TDEE (kcal/j), arrondie. */
export function tdeeCi95(fit) {
  if (!fit) return null;
  return Math.round(t975(fit.df) * fit.se * KCAL_PER_KG);
}

/** Précision de la mesure, issue de l'intervalle. */
export const PRECISION = { GOOD: 'good', MEDIUM: 'medium', POOR: 'poor' };
export const PRECISION_LABELS = { good: 'bonne', medium: 'moyenne', poor: 'insuffisante' };

export function precisionOf(ci95) {
  if (ci95 == null) return null;
  if (ci95 <= TREND_GOOD_CI95_KCAL) return PRECISION.GOOD;
  if (ci95 <= TREND_MAX_CI95_KCAL) return PRECISION.MEDIUM;
  return PRECISION.POOR;
}

export const isReadable = (ci95) => ci95 != null && ci95 <= TREND_MAX_CI95_KCAL;

export const UNREADABLE_LABEL = 'Tendance pas encore lisible';

/**
 * Quand la tendance deviendra-t-elle lisible ? Date AU PLUS TÔT, pas une
 * promesse : elle suppose une pesée par jour et un bruit de pesée inchangé
 * (`sigmaKg`). Sur n pesées quotidiennes, Σ(x − x̄)² = n(n² − 1)/12 : la
 * largeur de l'intervalle ne dépend plus que de la longueur de la fenêtre.
 *
 * Une fenêtre plus longue n'est possible que si son début reste après la
 * rupture qui bloque l'allongement (plus la marge), ou, sans rupture, après
 * le début de la fenêtre actuelle — ce qui précède n'a pas pu être utilisé.
 *
 * @returns {{ date: string, windowSize: number } | null} null si rien ne
 *   permet de l'annoncer : bruit trop fort même sur la fenêtre la plus longue,
 *   allongement refusé pour incohérence, ou tendance déjà lisible.
 */
export function projectReadability({ sigmaKg, windowSize, windowStart, windowEnd, extensionBlocked }) {
  if (!(sigmaKg > 0) || !windowStart || !windowEnd) return null;
  if (extensionBlocked?.reason === 'implausible' || extensionBlocked?.reason === 'discordant') return null;
  const minStart = extensionBlocked?.date
    ? addDays(extensionBlocked.date, TDEE_RUPTURE_MARGIN_DAYS + 1)
    : windowStart;
  let best = null;
  for (const len of TREND_WINDOW_SIZES.filter((l) => l > windowSize)) {
    const ci = t975(len - 2) * sigmaKg * KCAL_PER_KG / Math.sqrt((len * (len * len - 1)) / 12);
    if (ci > TREND_MAX_CI95_KCAL) continue;
    const end = addDays(minStart, len - 1);
    const date = end > windowEnd ? end : addDays(windowEnd, 1);
    if (!best || date < best.date) best = { date, windowSize: len };
  }
  return best;
}

const EXTENSION_CAUSES = {
  atypical: 'jour atypique',
  cut: 'reprise après coupure',
  implausible: 'elle donnerait un TDEE incohérent',
  horizon: 'fenêtre trop ancienne, saisis les jours récents',
  discordant: 'les deux fenêtres ne concordent pas',
};

/**
 * Pourquoi la fenêtre ne s'allonge pas — « fenêtre non allongée (jour
 * atypique du 24/10) ». Chaîne vide si rien ne bloque.
 */
export function extensionBlockedLabel(blocked) {
  if (!blocked) return '';
  const cause = EXTENSION_CAUSES[blocked.reason] ?? blocked.reason;
  const date = blocked.date && blocked.reason !== 'implausible' && blocked.reason !== 'discordant'
    ? ` du ${blocked.date.slice(8, 10)}/${blocked.date.slice(5, 7)}` : '';
  return `fenêtre non allongée (${cause}${date})`;
}

const fr = (n) => Math.round(n).toLocaleString('fr-FR');

/** « ~1 924 kcal (±491) » — jamais un chiffre sec. */
export const fmtTDEE = (tdee, ci95) =>
  `~${fr(tdee)} kcal` + (ci95 != null ? ` (±${fr(ci95)})` : '');

/** « entre 1 502 et 2 410 kcal/j » — l'intervalle dit en clair, sans « ± ». */
export const fmtRange = (tdee, ci95) => `entre ${fr(tdee - ci95)} et ${fr(tdee + ci95)} kcal/j`;

/** « Lisible au plus tôt le 17/11 avec une pesée par jour. » — vide si imprévisible. */
export const readableFromLabel = (readableFrom) =>
  readableFrom
    ? `Lisible au plus tôt le ${readableFrom.date.slice(8, 10)}/${readableFrom.date.slice(5, 7)} avec une pesée par jour.`
    : '';

/** « ±491 kcal (insuffisante) » */
export const fmtPrecision = (ci95) =>
  ci95 == null ? '—' : `±${fr(ci95)} kcal (${PRECISION_LABELS[precisionOf(ci95)]})`;

/** « Lecture provisoire — 21 j et 28 j ne concordent pas ». */
export const discordanceLabel = (d) =>
  `Lecture provisoire — ${d.short.windowSize} j et ${d.long.windowSize} j ne concordent pas`;

/** « 21 j : ~1 787 kcal (±324), sous le plancher · 28 j : ~2 238 kcal (±216) ». */
export const fmtDiscordance = (d) => [d.short, d.long]
  .map((r) => `${r.windowSize} j : ${fmtTDEE(r.tdee, r.ci95)}${outOfRangeNote(r)}`)
  .join(' · ');

// Valeur hors plage physiologique (statut « implausible » de plausibility.js).
const outOfRangeNote = (r) => {
  if (r.checkStatus !== 'implausible') return '';
  return r.tdee > TDEE_MAX_PLAUSIBLE_KCAL ? ', au-dessus du plafond' : ', sous le plancher';
};
