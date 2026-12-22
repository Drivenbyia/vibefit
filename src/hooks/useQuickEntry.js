import { useState, useMemo, useCallback } from 'react';
import { nextMissing, MANUAL_METRICS, MANUAL_METRIC_IDS, quickMetric, lastKnown, metricRange, snap, initialDraft } from '../utils/quickEntry.js';

/**
 * Panneau de saisie rapide (« + ») : mesure choisie, valeur en cours sur la
 * réglette, enregistrement. Le brouillon reste local tant que « Enregistrer »
 * n'est pas touché — fermer le panneau n'écrit rien.
 *
 * Ouvert par le « + » (`openFlow`), le panneau ENCHAÎNE : enregistrer ouvre la
 * mesure manuelle suivante encore vide. Ouvert depuis un anneau ou un widget
 * (`open`), il corrige une seule mesure et se referme.
 *
 * `targets` : { kcal, protein, steps } du jour affiché.
 */
export function useQuickEntry({ day, days, dateKey, updateDay, targets, scaleResolutionKg }) {
  const [metricId, setMetricId] = useState(null);
  const [draft, setDraft] = useState(0);
  const [flow, setFlow] = useState(false);

  const ctx = useCallback((id) => {
    const metric = quickMetric(id);
    const previous = lastKnown(days, dateKey, metric.read);
    const anchor = metric.read(day) || previous;
    const range = metricRange(metric, { anchor, scaleResolutionKg });
    return { metric, previous, range };
  }, [day, days, dateKey, scaleResolutionKg]);

  const show = useCallback((id) => {
    const { metric, previous, range } = ctx(id);
    setMetricId(metric.id);
    setDraft(initialDraft(metric, { day, previous, target: targets?.[metric.id], range }));
  }, [ctx, day, targets]);

  const open = useCallback((id = 'kcal') => { setFlow(false); show(id); }, [show]);
  const openFlow = useCallback(() => {
    setFlow(true);
    show(nextMissing(day, dateKey) ?? MANUAL_METRIC_IDS[0]);
  }, [show, day, dateKey]);

  const close = useCallback(() => setMetricId(null), []);

  const current = useMemo(() => (metricId ? ctx(metricId) : null), [metricId, ctx]);

  const change = useCallback((value) => {
    if (current) setDraft(snap(Number(value), current.range));
  }, [current]);

  const nudge = useCallback((direction) => {
    if (current) setDraft((d) => snap(d + direction * current.range.step, current.range));
  }, [current]);

  const nextId = flow && metricId ? nextMissing(day, dateKey, metricId) : null;
  const save = useCallback(() => {
    if (!current) return;
    updateDay(current.metric.patch(day, draft));
    if (nextId) show(nextId);
    else setMetricId(null);
  }, [current, day, draft, updateDay, nextId, show]);

  // Déjà saisi ce jour-là — la coche des puces du panneau.
  const filled = useMemo(() => MANUAL_METRICS.filter((m) => m.read(day) > 0).map((m) => m.id), [day]);

  return {
    isOpen: metricId != null,
    metric: current?.metric ?? null,
    range: current?.range ?? null,
    draft, filled,
    next: nextId ? quickMetric(nextId) : null,
    open, openFlow, pick: show, close, change, nudge, save,
  };
}
