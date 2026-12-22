import { num } from './mathUtils.js';
import { addDays, toKey, dayTypeFromKey } from './dateUtils.js';
import { fmtInt, fmtSigned } from './format.js';
import { formatSleep } from './quickEntry.js';
import { deviceAt, isExcluded, isReferenceMeasure } from '../models/protocol.js';
import { INTAKE_MIN_KCAL, INTAKE_MAX_KCAL, WEIGHT_MIN_KG, WEIGHT_MAX_KG } from '../constants/config.js';

/**
 * Liens entre tes mesures — module PUR, lecture seule.
 *
 * Chaque diagnostic du produit lit UNE mesure. Ici on les croise deux à deux,
 * d'un jour sur l'autre s'il le faut. Le danger est connu : à force de croiser,
 * on finit par trouver. D'où les garde-fous :
 *   - liste FERMÉE de croisements, écrite avant de voir les données ;
 *   - corrélation de rangs (un jour extrême ne décide pas seul) ;
 *   - tendance commune dans le temps retirée des deux séries ;
 *   - nombre de jours corrigé de l'autocorrélation ;
 *   - correction de Holm sur l'ensemble des croisements testés ;
 *   - écart minimal utile : un lien certain mais minuscule n'est pas montré.
 * Un lien n'est pas une cause, et rien ici ne change une cible.
 */
export const PATTERN_WINDOW_DAYS = 90;
export const PATTERN_MIN_DAYS = 21;
const MIN_GROUP_DAYS = 6;
const ALPHA = 0.05;
// Seuil d’une « piste ». À 0,05 sur 8 croisements, du bruit pur en affichait une
// fois sur quatre à une fois sur trois (simulation du 2026-12-22).
const HINT_ALPHA = 0.01;

export const STRENGTH = { SOLID: 'solid', HINT: 'hint' };

const inRange = (v, lo, hi) => (v >= lo && v <= hi ? v : null);
const kcal = (d) => d.nutrition && inRange(num(d.day.intake?.kcal), INTAKE_MIN_KCAL, INTAKE_MAX_KCAL);
const macro = (field) => (d) => (kcal(d) ? num(d.day.intake?.[field]) || null : null);
const weight = (d) => d.nutrition && inRange(num(d.day.weight), WEIGHT_MIN_KG, WEIGHT_MAX_KG);
const sleep = (d) => d.sleepRef && inRange(num(d.day.sleep?.durationMin), 30, 1080);
const steps = (d) => d.stepsRef && (num(d.day.expenditure?.steps) || null);
const weekend = (d) => (dayTypeFromKey(d.key) === 'we' ? 1 : 0);

const asKcal = (v) => `${fmtInt(v)} kcal`;
const asSteps = (v) => `${fmtInt(v)} pas`;
const asGrams = (v) => `${fmtInt(v)} g`;

/**
 * `x(jour, veille)` et `y(jour, veille)`. `min` : écart minimal utile entre les
 * deux groupes. `low` / `high` nomment les groupes, `cut` écrit le seuil.
 */
const PAIRS = [
  { id: 'sleep-kcal', x: sleep, y: kcal, min: 100, cut: formatSleep, format: asKcal, low: (c) => `Nuits de moins de ${c}`, high: () => 'Nuits plus longues', up: 'Tu manges plus après une nuit longue', down: 'Tu manges plus après une nuit courte' },
  { id: 'sleep-steps', x: sleep, y: steps, min: 800, cut: formatSleep, format: asSteps, low: (c) => `Nuits de moins de ${c}`, high: () => 'Nuits plus longues', up: 'Tu marches plus après une nuit longue', down: 'Tu marches plus après une nuit courte' },
  { id: 'steps-sleep', x: (_d, prev) => prev && steps(prev), y: sleep, min: 15, cut: fmtInt, format: formatSleep, low: (c) => `Veille sous ${c} pas`, high: () => 'Veille au-dessus', up: 'Tu dors plus après une journée active', down: 'Tu dors moins après une journée active' },
  { id: 'kcal-sleep', x: (_d, prev) => prev && kcal(prev), y: sleep, min: 15, cut: fmtInt, format: formatSleep, low: (c) => `Veille sous ${c} kcal`, high: () => 'Veille au-dessus', up: 'Tu dors plus après avoir mangé plus', down: 'Tu dors moins après avoir mangé plus' },
  { id: 'carbs-weight', x: (_d, prev) => prev && macro('carbs')(prev), y: (d, prev) => (prev && weight(d) && weight(prev) ? weight(d) - weight(prev) : null), min: 0.2, cut: fmtInt, format: (v) => `${fmtSigned(v)} kg`, low: (c) => `Veille sous ${c} g de glucides`, high: () => 'Veille au-dessus', up: 'La balance monte le lendemain des glucides', down: 'La balance baisse le lendemain des glucides', note: 'De l’eau et du glycogène, pas du gras.' },
  { id: 'weekend-kcal', binary: true, x: weekend, y: kcal, min: 100, format: asKcal, low: () => 'Lundi à vendredi', high: () => 'Week-end', up: 'Tu manges plus le week-end', down: 'Tu manges moins le week-end' },
  { id: 'weekend-protein', binary: true, x: weekend, y: macro('protein'), min: 12, format: asGrams, low: () => 'Lundi à vendredi', high: () => 'Week-end', up: 'Plus de protéines le week-end', down: 'Moins de protéines le week-end' },
  { id: 'weekend-steps', binary: true, x: weekend, y: steps, min: 800, format: asSteps, low: () => 'Lundi à vendredi', high: () => 'Week-end', up: 'Tu marches plus le week-end', down: 'Tu marches moins le week-end' },
];

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Rangs, ex æquo à leur rang moyen. */
export function ranks(xs) {
  const order = xs.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = new Array(xs.length);
  for (let a = 0; a < order.length;) {
    let b = a;
    while (b + 1 < order.length && order[b + 1].v === order[a].v) b++;
    for (let k = a; k <= b; k++) out[order[k].i] = (a + b) / 2 + 1;
    a = b + 1;
  }
  return out;
}

/** Résidus après retrait d'une tendance linéaire. */
function detrend(ys, ts) {
  const mt = mean(ts);
  const my = mean(ys);
  const den = ts.reduce((s, t) => s + (t - mt) ** 2, 0);
  const slope = den === 0 ? 0 : ts.reduce((s, t, i) => s + (t - mt) * (ys[i] - my), 0) / den;
  return ys.map((y, i) => y - my - slope * (ts[i] - mt));
}

/** Corrélation de deux séries déjà centrées. */
function correlation(a, b) {
  const den = Math.sqrt(a.reduce((s, v) => s + v * v, 0) * b.reduce((s, v) => s + v * v, 0));
  return den === 0 ? 0 : a.reduce((s, v, i) => s + v * b[i], 0) / den;
}

/** p bilatérale d'une loi normale (Abramowitz & Stegun 26.2.17). */
function normalP(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)
    * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return Math.min(1, 2 * tail);
}

/** Corrélation de rangs hors tendance, et sa p sur le nombre EFFECTIF de jours. */
export function rankTest(xs, ys, ts) {
  const a = detrend(ranks(xs), ts);
  const b = detrend(ranks(ys), ts);
  const r = correlation(a, b);
  const auto = correlation(a.slice(1), a.slice(0, -1)) * correlation(b.slice(1), b.slice(0, -1));
  const n = xs.length * Math.min(1, (1 - auto) / (1 + auto));
  if (n <= 5) return { r, p: 1 };
  const bounded = Math.max(-0.999, Math.min(0.999, r));
  return { r, p: normalP(Math.atanh(bounded) * Math.sqrt(n - 4)) };
}

function testPair(pair, days) {
  const points = days
    .map((d, i) => ({ t: d.t, x: pair.x(d, days[i - 1] ?? null), y: pair.y(d, days[i - 1] ?? null) }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (points.length < PATTERN_MIN_DAYS) return null;

  const xs = points.map((p) => p.x);
  const sorted = [...xs].sort((a, b) => a - b);
  const cut = pair.binary ? 1 : sorted[Math.floor(sorted.length / 2)];
  const low = points.filter((p) => p.x < cut).map((p) => p.y);
  const high = points.filter((p) => p.x >= cut).map((p) => p.y);
  if (low.length < MIN_GROUP_DAYS || high.length < MIN_GROUP_DAYS) return null;

  const { r, p } = rankTest(xs, points.map((q) => q.y), points.map((q) => q.t));
  return { pair, cut, r, p, n: points.length, low: mean(low), high: mean(high), lowDays: low.length, highDays: high.length };
}

/** Holm : p corrigées du nombre de croisements testés. */
export function holm(ps) {
  const order = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  const out = new Array(ps.length);
  let floor = 0;
  order.forEach(({ p, i }, k) => {
    floor = Math.max(floor, Math.min(1, p * (ps.length - k)));
    out[i] = floor;
  });
  return out;
}

const describe = ({ pair, cut, n, low, high, lowDays, highDays }, strength) => ({
  id: pair.id,
  strength,
  title: high > low ? pair.up : pair.down,
  low: { label: pair.low(pair.cut?.(cut)), value: pair.format(low), days: lowDays },
  high: { label: pair.high(), value: pair.format(high), days: highDays },
  note: pair.note ?? null,
  days: n,
});

/**
 * @returns {{ found: Object[], tested: number }} `found` trié du plus solide
 *   au plus fragile ; `tested` = croisements réellement testables (assez de jours).
 */
export function findPatterns(data, { today = toKey(new Date()) } = {}) {
  const periods = data?.periods ?? [];
  const devices = data?.devices ?? [];
  const ref = { devices, periods, referenceSource: devices.length > 0 ? deviceAt(today, devices) : null };
  // Aujourd'hui est exclu : apport et pas n'y sont pas terminés.
  const days = Array.from({ length: PATTERN_WINDOW_DAYS }, (_, t) => {
    const key = addDays(today, t - PATTERN_WINDOW_DAYS);
    const day = data?.days?.[key] ?? {};
    return {
      key, t, day,
      nutrition: !isExcluded(key, periods, 'nutrition'),
      sleepRef: isReferenceMeasure(key, day, 'sleep', ref),
      stepsRef: isReferenceMeasure(key, day, 'steps', ref),
    };
  });

  const tests = PAIRS.map((pair) => testPair(pair, days)).filter(Boolean);
  const adjusted = holm(tests.map((t) => t.p));
  const found = tests
    .map((t, i) => ({ ...t, adjusted: adjusted[i] }))
    // Le sens lu dans les moyennes doit être celui de la corrélation.
    .filter((t) => t.p < HINT_ALPHA && Math.abs(t.high - t.low) >= t.pair.min && Math.sign(t.high - t.low) === Math.sign(t.r))
    .sort((a, b) => a.p - b.p)
    .map((t) => describe(t, t.adjusted < ALPHA ? STRENGTH.SOLID : STRENGTH.HINT));
  return { found, tested: tests.length };
}

// --- Valeur habituelle -------------------------------------------------------
const USUAL_WINDOW_DAYS = 28;
const USUAL_MIN_DAYS = 10;
const USUAL_FIELDS = {
  sleep: ['sleep', (day) => inRange(num(day?.sleep?.durationMin), 30, 1080)],
  rhr: ['sleep', (day) => inRange(num(day?.sleep?.rhr), 30, 120)],
};

/**
 * Médiane des 28 jours qui PRÉCÈDENT `dateKey`, même montre qu'à cette date.
 * null sous 10 valeurs. Un repère, jamais un verdict.
 */
export function usualValues(data, dateKey) {
  const periods = data?.periods ?? [];
  const devices = data?.devices ?? [];
  const ref = { devices, periods, referenceSource: devices.length > 0 ? deviceAt(dateKey, devices) : null };
  return Object.fromEntries(Object.entries(USUAL_FIELDS).map(([id, [measure, read]]) => {
    const values = Array.from({ length: USUAL_WINDOW_DAYS }, (_, i) => addDays(dateKey, -i - 1))
      .filter((key) => isReferenceMeasure(key, data?.days?.[key], measure, ref))
      .map((key) => read(data?.days?.[key]))
      .filter((v) => v !== null)
      .sort((a, b) => a - b);
    return [id, values.length >= USUAL_MIN_DAYS ? values[Math.floor(values.length / 2)] : null];
  }));
}

