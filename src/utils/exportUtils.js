import { toKey, startOfWeek, addDays, fmtFr } from './dateUtils.js';
import { extractSignals } from './adaptiveTDEE.js';
import { TDEE_CHECK, IMPLAUSIBLE_LABEL, implausibleDetail, tdeeQualifier } from './plausibility.js';
import { fmtTDEE, fmtPrecision, UNREADABLE_LABEL, discordanceLabel, fmtDiscordance } from './trendUncertainty.js';
import { PRESETS, DEFAULT_STEPS_TARGET, MEASURE_SOURCES } from '../constants/config.js';
import { isExcluded, measureSource, isCyclingSuspended, isTrainingSuspended, formatInfoActivities } from '../models/protocol.js';
import { computeSingleTarget, DEFAULT_TDEE } from './presetUtils.js';
import { formatCoachContext } from './coachContext.js';

/**
 * Ligne de protocole : le réglage sur lequel tourne l'app au moment de l'export.
 *
 * Sans elle, le rapport publiait des mesures sans dire à quoi elles étaient
 * censées obéir — un lecteur extérieur (ou un coach) devait deviner le preset
 * et les cibles, ou se fier à des chiffres mémorisés qui périment dès la
 * première recalibration. Les cibles sont LUES depuis le state, jamais
 * recalculées : la source de vérité reste `data.targets`.
 */
export function formatProtocol(data) {
  const presetId = data?.presetId ?? 'maintenance';
  const label = PRESETS[presetId]?.label ?? presetId;
  const t = data?.targets ?? {};

  const kcal = (k) => (t[k]?.kcal != null ? `${Math.round(t[k].kcal)}` : '—');
  // Le plancher protéines est le même sur les trois types de jour ; on publie
  // celui de TRAIN, en repli sur OFF si des cibles anciennes sont incomplètes.
  const protein = t.train?.protein ?? t.off?.protein ?? null;
  const steps = data?.stepsTarget ?? DEFAULT_STEPS_TARGET;
  const today = toKey(new Date());
  // Phase où l'effort est interdit : aucun objectif d'activité n'est publié.
  // L'afficher ferait lire au coach une consigne que la phase suspend.
  const stepsStr = isTrainingSuspended(today, data?.phases ?? [])
    ? ' | Objectif pas : suspendu (phase en cours, pas = contexte)'
    : ` | Objectif pas : ${Number(steps).toLocaleString('fr-FR')}/j`;

  // Phase sans cyclage : la cible servie est la cible unique, pas TRAIN/OFF.
  // Publier les cibles cyclées ferait lire au cardiologue ou au coach des
  // chiffres que l'app n'applique pas.
  if (isCyclingSuspended(today, data?.phases ?? [])) {
    const single = computeSingleTarget(presetId, data?.baseTDEE ?? DEFAULT_TDEE, t);
    return (
      `🎯 Preset : ${label} | Cible unique : ${single.kcal} kcal/j (cyclage TRAIN/OFF suspendu)` +
      ` · protéines ${single.protein} g` +
      stepsStr
    );
  }

  return (
    `🎯 Preset : ${label} | Cibles : TRAIN ${kcal('train')} / OFF ${kcal('off')}` +
    ` / WE ${kcal('we')} kcal` +
    (protein != null ? ` · protéines ${Math.round(protein)} g` : '') +
    stepsStr
  );
}

const fmtDayFr = (key) => key.split('-').reverse().join('/');

/**
 * Lignes de contexte daté : phases, coupures, chronologie des montres.
 *
 * Un lecteur extérieur (cardiologue, coach) doit savoir sans deviner que le
 * TDEE ignore une période, et qu'une VFC d'octobre ne vient pas de la même
 * montre qu'une VFC d'août. Aucune ligne si la liste est vide : un state sans
 * protocole daté produit le même rapport qu'avant.
 */
export function formatContext(data) {
  const lines = [];
  for (const ph of data?.phases ?? []) {
    const end = ph.endedAt
      ? `clôturée le ${fmtDayFr(ph.endedAt)}`
      : ph.plannedEnd ? `fin prévue le ${fmtDayFr(ph.plannedEnd)}` : 'sans fin prévue';
    lines.push(`🩺 Phase : ${ph.label ?? ph.type} depuis le ${fmtDayFr(ph.start)} · ${end}`);
  }
  const periods = data?.periods ?? [];
  for (const p of periods.filter((x) => x.type !== 'partial')) {
    lines.push(
      `⛔ ${p.label ?? 'Période non suivie'} : ${fmtDayFr(p.start)} → ${fmtDayFr(p.end)}` +
      ` — exclue des calculs (${p.scope ?? 'nutrition'})`
    );
  }
  // Jours de mesure montre partielle : une ligne groupée, pas une par jour.
  const partial = periods.filter((x) => x.type === 'partial');
  if (partial.length > 0) {
    const spans = partial.map((p) => (p.start === p.end ? fmtDayFr(p.start) : `${fmtDayFr(p.start)} → ${fmtDayFr(p.end)}`));
    lines.push(`◐ Mesures montre partielles, exclues des références pas/sommeil : ${spans.join(', ')}`);
  }
  const devices = data?.devices ?? [];
  if (devices.length > 0) {
    const bits = devices.map((d) => {
      const name = MEASURE_SOURCES[d.source] ?? d.source;
      if (d.from && d.to) return `${name} du ${fmtDayFr(d.from)} au ${fmtDayFr(d.to)}`;
      if (d.to) return `${name} jusqu’au ${fmtDayFr(d.to)}`;
      if (d.from) return `${name} depuis le ${fmtDayFr(d.from)}`;
      return name;
    });
    lines.push(`⌚ Montre : ${bits.join(' · ')}`);
  }
  return lines;
}

/** Libellé de source entre parenthèses — vide si inconnue. */
const sourceTag = (source) => (source ? ` (${MEASURE_SOURCES[source] ?? source})` : '');

/** Résumé lisible du sommeil saisi — chaîne vide si rien n'est renseigné. */
export function formatSleep(sleep) {
  if (!sleep) return '';
  const bits = [];
  if (sleep.score) bits.push(`score ${sleep.score}`);
  if (sleep.durationMin) {
    const t = parseInt(sleep.durationMin, 10);
    if (!isNaN(t) && t > 0) bits.push(`${Math.floor(t / 60)}h${String(t % 60).padStart(2, '0')}`);
  }
  if (sleep.hrv) bits.push(`VFC ${sleep.hrv} ms`);
  // SDNN Apple Santé : publié à part, jamais confondu avec le RMSSD.
  if (sleep.hrvSdnn) bits.push(`SDNN ${sleep.hrvSdnn} ms`);
  if (sleep.rhr) bits.push(`FC repos ${sleep.rhr} bpm`);
  return bits.join(' · ');
}

/**
 * Un jour porte-t-il la moindre information ?
 *
 * Prédicat UNIQUE, partagé par la ligne du jour et par le test de la semaine.
 * Les deux avaient divergé : la semaine ignorait le sommeil, si bien qu'une
 * semaine où seules les nuits étaient renseignées s'annonçait « aucune donnée
 * saisie » alors que le rapport contenait ses relevés.
 */
function hasAnyData(day) {
  return Boolean(
    day && (
      day.intake?.kcal || day.workout || day.expenditure?.kcal || day.expenditure?.steps
      || day.weight || day.waist || day.heavyWork || day.atypical || day.notes || formatSleep(day.sleep)
      || formatInfoActivities(day.infoActivities)
    )
  );
}

function formatDay(key, day, data) {
  const label = fmtFr(key);
  const sleepStr = formatSleep(day?.sleep);
  const devices = data?.devices ?? [];
  // Marque de coupure : le lecteur doit voir qu'un jour vide de la période
  // n'est pas un oubli, et qu'un jour renseigné n'entre pas dans le TDEE.
  const cut = (isExcluded(key, data?.periods ?? []) ? ' _(période non suivie)_' : '')
    + (isExcluded(key, data?.periods ?? [], 'recovery') ? ' _(mesure montre partielle)_' : '');

  if (!hasAnyData(day)) return `- **${label}**${cut} : Aucune donnée saisie`;

  const parts = [];
  if (day.intake?.kcal) {
    parts.push(
      `Apport: ${Math.round(day.intake.kcal)} kcal` +
      ` (P: ${Math.round(day.intake.protein ?? 0)}g` +
      ` / G: ${Math.round(day.intake.carbs ?? 0)}g` +
      ` / L: ${Math.round(day.intake.fat ?? 0)}g)`
    );
  }
  if (day.expenditure?.kcal) parts.push(`Dépense: ${Math.round(day.expenditure.kcal)} kcal`);
  if (day.expenditure?.steps) {
    parts.push(
      `Pas: ${Number(day.expenditure.steps).toLocaleString('fr-FR')}` +
      sourceTag(measureSource(key, day, 'steps', devices))
    );
  }
  if (day.workout) parts.push(`Séance: ${day.workout === 'none' ? 'aucune (repos déclaré)' : day.workout}`);
  if (day.heavyWork) parts.push('Chantier: oui');
  if (day.atypical) parts.push('Jour atypique: oui');
  // Séances Apple Santé : info seulement, publiées pour le lecteur, lues par aucun calcul.
  const infoActs = formatInfoActivities(day.infoActivities);
  if (infoActs) parts.push(`Activités (info): ${infoActs}`);
  if (day.weight) parts.push(`Poids: ${day.weight} kg`);
  if (day.waist) parts.push(`Tour de taille: ${day.waist} cm`);
  if (sleepStr) parts.push(`Sommeil: ${sleepStr}${sourceTag(measureSource(key, day, 'sleep', devices))}`);
  if (day.notes) parts.push(`Notes: ${day.notes}`);

  return `- **${label}**${cut} : ${parts.join(' | ')}`;
}

export function getHistoricalWeeks(data, n = 8) {
  const days = data?.days ?? {};

  // Date locale (cohérente avec les clés de saisie) — pas la date UTC
  const today = toKey(new Date());
  const currentWeekStart = startOfWeek(today);

  const signals = extractSignals(data);
  const implausible = signals.tdeeCheck?.status === TDEE_CHECK.IMPLAUSIBLE;
  const tdeeStr = signals.calibration?.active
    ? `calibration en cours (${signals.calibration.crossedDays}/${signals.calibration.requiredDays} j croisés` +
      ` depuis le ${signals.calibration.start}) — TDEE de départ ${signals.calibration.seedTDEE} kcal`
    : signals.tdeeDiscordance
      ? `${discordanceLabel(signals.tdeeDiscordance)} (${fmtDiscordance(signals.tdeeDiscordance)})` +
        (data?.baseTDEE ? ` · cibles inchangées sur ${data.baseTDEE} kcal` : '')
    : implausible
      ? `${IMPLAUSIBLE_LABEL} (${implausibleDetail(signals.measuredTDEE, signals.tdeeCheck)})` +
        (data?.baseTDEE ? ` · cibles sur la dernière base valide ${data.baseTDEE} kcal` : '')
      : signals.adaptiveTDEE !== null
        ? `${fmtTDEE(signals.adaptiveTDEE, signals.tdeeCi95)}${tdeeQualifier(signals.tdeeCheck)}` +
          (signals.trendReadable === false ? ` — ${UNREADABLE_LABEL}, pas de recalibration` : '')
        : 'N/A (recouvrement poids × apport insuffisant)';
  const trendStr = signals.weightTrendPerWeek !== null
    ? `${signals.weightTrendPerWeek >= 0 ? '+' : ''}${signals.weightTrendPerWeek} kg/sem`
    : 'N/A';
  const intakeStr = signals.avgIntake !== null ? `${signals.avgIntake} kcal` : 'N/A';
  // Deux indicateurs : la complétude (jours saisis) et la précision (largeur
  // de l'intervalle). Le statut incohérent prime sur les deux : 100 % de jours
  // saisis ne disent rien d'une mesure hors plage physiologique.
  const completenessStr = implausible
    ? `sans objet, mesure incohérente (${signals.overlapDays} j croisés)`
    : `${signals.confidence}% (${signals.overlapDays} j croisés sur ${signals.windowSize} j)`;
  const precisionStr = implausible ? 'sans objet' : fmtPrecision(signals.tdeeCi95);

  const periodStr =
    signals.windowStart && signals.windowEnd
      ? `${signals.windowStart} → ${signals.windowEnd}` +
        (signals.windowAgeDays > 7 ? ` ⚠ fenêtre vieille de ${signals.windowAgeDays} j` : '')
      : signals.excludedDays > 0
        ? 'N/A (aucune fenêtre de 14 j hors période non suivie)'
        : 'N/A';
  // Le nombre de jours de chantier dans la fenêtre qualifie la REPRÉSENTATIVITÉ
  // du TDEE : une fenêtre riche en effort lourd décrit une quinzaine chargée,
  // et recalibrer dessus fixerait des cibles trop hautes pour une quinzaine
  // calme. Publié à côté de la période, jamais loin d'elle.
  const heavyStr = `${signals.heavyWorkDays} j de chantier`;

  const header =
    `⚡ TDEE adaptatif : ${tdeeStr} | Tendance poids : ${trendStr}` +
    ` | Complétude : ${completenessStr} | Précision : ${precisionStr} | Apport moyen : ${intakeStr}` +
    ` | Période : ${periodStr} | ${heavyStr}`;

  const lines = [
    `# Rapport VibeFit — ${n} dernières semaines\n`,
    header,
    formatProtocol(data),
    ...formatContext(data),
    '',
    ...formatCoachContext(data, { today }),
    '',
  ];

  // Semaines entièrement vides : regroupées sur une ligne en fin de rapport.
  // Un bloc par semaine vide coûtait de la lecture sans rien apprendre ; la
  // ligne garde le trou visible, sans le noyer.
  const emptyWeeks = [];
  for (let w = 0; w < n; w++) {
    const weekStart = startOfWeek(addDays(currentWeekStart, -w * 7));
    // Jours futurs exclus : « Aucune donnée saisie » sur demain se lirait
    // comme un trou de saisie alors que le jour n'a pas eu lieu.
    const weekDays = Array.from({ length: 7 }, (_, d) => addDays(weekStart, d))
      .filter((key) => key <= today)
      .map((key) => ({ key, day: days[key] ?? null }));

    if (!weekDays.some(({ day }) => hasAnyData(day))) {
      emptyWeeks.push(weekStart);
      continue;
    }

    lines.push(`## Semaine du ${fmtFr(weekStart)}`);
    weekDays.forEach(({ key, day }) => lines.push(formatDay(key, day, data)));
    lines.push('');
  }

  if (emptyWeeks.length > 0) {
    lines.push(`Aucune donnée saisie pour ${emptyWeeks.length > 1 ? 'les semaines' : 'la semaine'} du ${emptyWeeks.map(fmtDayFr).join(', ')}`);
    lines.push('');
  }

  return lines.join('\n');
}
