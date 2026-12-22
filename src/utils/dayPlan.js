import { num, calculateWeeklyBalance, nutritionScope } from './mathUtils.js';
import { addDays } from './dateUtils.js';
import { fmtInt, fmtSignedInt } from './format.js';

/**
 * « Maintenant » — ce que la journée appelle encore. Module PUR, lecture seule.
 *
 * L'app affichait des totaux ; la soustraction, et ce qu'elle implique, restait
 * à faire de tête. Règles de prudence :
 *   - jamais d'invitation à compenser un dépassement ;
 *   - jamais d'invitation à dépasser l'apport pour finir les protéines ;
 *   - aucune consigne d'activité (les pas restent un constat).
 */
// Marge « dans la cible », la même que la tendance hebdomadaire (±100 kcal).
const ON_TARGET_KCAL = 100;
// Source maigre de repère : blanc de poulet cuit, ~31 g de protéines et 165 kcal / 100 g.
const LEAN_PROTEIN_PER_100G = 31;
const LEAN_KCAL_PER_G_PROTEIN = 165 / LEAN_PROTEIN_PER_100G;
// Sous ce reste, les protéines sont tenues : 5 g est l'erreur d'une pesée d'aliment.
const PROTEIN_DONE_G = 5;
const WEEK_WELL_UNDER_KCAL = -300;
const WEEK_MIN_DAYS = 4;

export const PLAN = { EMPTY: 'empty', OPEN: 'open', DONE: 'done', OVER: 'over', NO_TARGET: 'noTarget', PAST: 'past' };

const leanExample = (g) => {
  const grams = Math.round((g / LEAN_PROTEIN_PER_100G) * 10) * 10;
  return `environ ${fmtInt(grams)} g de poulet cuit (${fmtInt(Math.round((g * LEAN_KCAL_PER_G_PROTEIN) / 10) * 10)} kcal)`;
};

/** Écart moyen à la cible des 7 jours qui précèdent `dateKey` — null sous 4 jours comparables. */
export function recentGap({ days, dateKey, targetsOn, phases = [], periods = [] }) {
  const list = Array.from({ length: 7 }, (_, i) => addDays(dateKey, i - 7)).map((key) => ({ key, day: days?.[key] ?? null }));
  const { targetGap, comparableDays } = calculateWeeklyBalance(nutritionScope(list, periods), targetsOn, phases);
  return comparableDays >= WEEK_MIN_DAYS ? targetGap / comparableDays : null;
}

function proteinLine(left, kcalLeft) {
  if (left <= PROTEIN_DONE_G) return 'Protéines tenues : le reste est libre.';
  if (kcalLeft !== null && left * LEAN_KCAL_PER_G_PROTEIN > kcalLeft) {
    const reachable = Math.max(0, Math.floor(kcalLeft / LEAN_KCAL_PER_G_PROTEIN / 5) * 5);
    return reachable > 0
      ? `Les ${fmtInt(left)} g de protéines ne tiennent plus dans ce reste. Vise ${fmtInt(reachable)} g, sans dépasser.`
      : `Il manque ${fmtInt(left)} g de protéines : à répartir plus tôt demain, pas à rattraper ce soir.`;
  }
  return `Encore ${fmtInt(left)} g de protéines : ${leanExample(left)}, par exemple.`;
}

/**
 * @param {{ intake, protein, target: {kcal, protein}, isToday: boolean, weekGap: number|null }} input
 * @returns {{ kind, headline, detail }}
 */
export function dayPlan({ intake, protein, target, isToday, weekGap = null }) {
  const eaten = num(intake);
  const kcalTarget = target?.kcal ?? null;
  const proteinLeft = Math.max(0, num(target?.protein) - num(protein));
  const goal = kcalTarget !== null ? `${fmtInt(kcalTarget)} kcal et ${fmtInt(num(target?.protein))} g de protéines` : `${fmtInt(num(target?.protein))} g de protéines`;

  if (eaten <= 0) {
    return { kind: PLAN.EMPTY, headline: isToday ? 'La journée est ouverte' : 'Repas non saisis', detail: `${isToday ? 'À viser' : 'La cible était de'} ${goal}.` };
  }
  if (!isToday) {
    const gap = kcalTarget !== null ? eaten - kcalTarget : null;
    const headline = gap === null ? `${fmtInt(eaten)} kcal` : Math.abs(gap) <= ON_TARGET_KCAL ? 'Dans la cible' : `${fmtInt(Math.abs(gap))} kcal ${gap > 0 ? 'au-dessus' : 'en dessous'}`;
    return { kind: PLAN.PAST, headline, detail: proteinLeft <= PROTEIN_DONE_G ? 'Protéines tenues.' : `Il a manqué ${fmtInt(proteinLeft)} g de protéines.` };
  }
  if (kcalTarget === null) {
    return { kind: PLAN.NO_TARGET, headline: 'Pas de cible calorique', detail: proteinLine(proteinLeft, null) };
  }

  const left = kcalTarget - eaten;
  if (left < -ON_TARGET_KCAL) {
    const week = weekGap === null ? '' : ` Tes 7 derniers jours sont à ${fmtSignedInt(weekGap)} kcal/j.`;
    return { kind: PLAN.OVER, headline: `${fmtInt(-left)} kcal au-dessus`, detail: `Rien à rattraper demain : reprends ta cible normale.${week}` };
  }
  if (left <= ON_TARGET_KCAL) {
    return { kind: PLAN.DONE, headline: 'Cible atteinte', detail: proteinLeft <= PROTEIN_DONE_G ? 'Apport et protéines tenus.' : `Il manque ${fmtInt(proteinLeft)} g de protéines : à répartir plus tôt demain, pas à rattraper ce soir.` };
  }
  const under = weekGap !== null && weekGap < WEEK_WELL_UNDER_KCAL
    ? ` Tu es déjà ${fmtInt(-weekGap)} kcal/j sous ta cible depuis 7 jours : inutile de te restreindre ce soir.` : '';
  return { kind: PLAN.OPEN, headline: `Il te reste ${fmtInt(left)} kcal`, detail: proteinLine(proteinLeft, left) + under };
}
