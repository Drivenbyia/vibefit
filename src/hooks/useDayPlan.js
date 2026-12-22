import { useMemo } from 'react';
import { dayPlan, recentGap } from '../utils/dayPlan.js';
import { usualValues } from '../utils/patterns.js';
import { targetResolver } from '../utils/targetHistory.js';

/**
 * Carte « Maintenant » : ce qu'il reste au jour affiché, l'écart des 7 jours
 * précédents (chacun jugé contre la cible de SA date) et les valeurs
 * habituelles qui situent les widgets.
 */
export function useDayPlan({ data, dateKey, day, dt, targets, isToday }) {
  const { days, phases, periods, targetHistory } = data;
  const weekGap = useMemo(
    () => recentGap({ days, dateKey, targetsOn: targetResolver(targets, targetHistory ?? []), phases, periods }),
    [days, dateKey, targets, targetHistory, phases, periods]
  );
  const plan = useMemo(
    () => dayPlan({ intake: day.intake.kcal, protein: day.intake.protein, target: dt, isToday, weekGap }),
    [day.intake.kcal, day.intake.protein, dt, isToday, weekGap]
  );
  const usual = useMemo(() => usualValues(data, dateKey), [data, dateKey]);
  return { plan, weekGap, usual };
}
