import { describe, it, expect, vi, afterEach } from 'vitest';
import { extractSignals } from '../adaptiveTDEE.js';
import { diagnose, DIAGNOSIS } from '../plateauProtocol.js';
import { summarizeStatus, STATUS_KIND } from '../vibeStatus.js';
import { recalibrationBlock } from '../recalibration.js';
import { formatCoachContext } from '../coachContext.js';
import { getHistoricalWeeks } from '../exportUtils.js';
import { weeklyCheckIn } from '../weeklyCheckIn.js';
import { TDEE_CHECK } from '../plausibility.js';
import { discordanceLabel, fmtDiscordance, extensionBlockedLabel } from '../trendUncertainty.js';
import { buildReal } from './fixtures/realSeries.js';

// Espaces fines insécables de toLocaleString('fr-FR') ramenées à des espaces.
const plain = (str) => str.replace(/\u202f/g, ' ');

// Décision du 2026-12-06 : série réelle au 05/12. 21 j ~1 787 (1 463 – 2 111)
// contre 28 j ~2 238 (±216) : l'allongement est refusé, aucun TDEE adopté.
const viewedOn = (day) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, day, 20, 0));
};
afterEach(() => vi.useRealTimers());

const signalsAt05 = () => {
  viewedOn(5);
  return extractSignals(buildReal());
};

describe('cohérence à l’allongement de la fenêtre TDEE (décision du 2026-12-06)', () => {
  it('refuse le 28 j qui sort de la fourchette du 21 j : aucun TDEE adopté', () => {
    const s = signalsAt05();
    expect(s.windowSize).toBe(21);
    expect(s.extensionBlocked).toEqual({ reason: 'discordant', date: '2026-11-08' });
    expect(s.adaptiveTDEE).toBeNull();
    expect(s.measuredTDEE).toBe(1787);
    expect(s.tdeeDiscordance).toEqual({
      short: { windowSize: 21, windowStart: '2026-11-15', windowEnd: '2026-12-05', tdee: 1787, ci95: 324, checkStatus: TDEE_CHECK.IMPLAUSIBLE },
      long: { windowSize: 28, windowStart: '2026-11-08', windowEnd: '2026-12-05', tdee: 2238, ci95: 216, checkStatus: TDEE_CHECK.VALID },
    });
    expect(s.readableFrom).toBeNull();
  });

  it('prime sur « Mesure incohérente » : pas de statut global de plausibilité', () => {
    const s = signalsAt05();
    expect(s.tdeeDiscordance.short.checkStatus).toBe(TDEE_CHECK.IMPLAUSIBLE);
    expect(s.tdeeCheck).toBeNull();
    expect(diagnose({ signals: s }).status).toBe(DIAGNOSIS.DISCORDANT_MEASURE);
  });

  it('bande d’état : « Lecture provisoire », deux valeurs, cibles inchangées', () => {
    const s = signalsAt05();
    const v = summarizeStatus({ diagnosis: diagnose({ signals: s }), signals: s });
    expect(v.kind).toBe(STATUS_KIND.TREND_DISCORDANT);
    expect(v.headline).toBe('Lecture provisoire');
    expect(plain(v.detail)).toContain('21 j et 28 j ne concordent pas');
    expect(plain(v.detail)).toContain('~1 787 kcal (±324)');
    expect(plain(v.detail)).toContain('~2 238 kcal (±216)');
    expect(plain(v.detail)).toContain('Cibles inchangées');
  });

  it('recalibration bloquée, avec les deux valeurs', () => {
    const s = signalsAt05();
    const r = recalibrationBlock(s, 2050);
    expect(r.canRecalibrate).toBe(false);
    expect(plain(r.blockedReason)).toContain('Lecture provisoire — 21 j et 28 j ne concordent pas');
    expect(plain(r.blockedReason)).toContain('21 j : ~1 787 kcal (±324), sous le plancher');
    expect(r.blockedReason).not.toContain('Mesure incohérente');
  });

  it('export, contexte coach et bilan de la semaine disent la discordance', () => {
    const s = signalsAt05();
    const header = getHistoricalWeeks(buildReal()).split('\n').find((l) => l.startsWith('⚡'));
    expect(header).toContain('Lecture provisoire — 21 j et 28 j ne concordent pas');
    expect(header).not.toContain('Mesure incohérente');
    expect(formatCoachContext(buildReal(), { today: '2026-12-05' }).join('\n')).toContain('aucun TDEE adopté');
    const r = weeklyCheckIn({ week: { weekStart: '2026-11-30', weight: 77 }, tdee: { discordance: s.tdeeDiscordance } });
    expect(r.lines.find((l) => l.label === 'TDEE mesuré')).toMatchObject({ value: 'provisoire' });
    expect(plain(r.action.text)).toContain('ne concordent pas');
  });

  it('libellés', () => {
    const d = signalsAt05().tdeeDiscordance;
    expect(discordanceLabel(d)).toBe('Lecture provisoire — 21 j et 28 j ne concordent pas');
    expect(plain(fmtDiscordance(d))).toBe('21 j : ~1 787 kcal (±324), sous le plancher · 28 j : ~2 238 kcal (±216)');
    expect(extensionBlockedLabel({ reason: 'discordant', date: '2026-11-08' }))
      .toBe('fenêtre non allongée (les deux fenêtres ne concordent pas)');
  });

  it('fenêtres concordantes : allongement inchangé jusqu’à 28 j', () => {
    viewedOn(5);
    const days = {};
    for (let i = 0; i < 28; i++) {
      const d = new Date(2026, 10, 8 + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days[key] = { weight: String((80 - (0.5 / 7) * i).toFixed(1)), intake: { kcal: '2000' } };
    }
    const s = extractSignals({ days, profile: { sex: 'male', birthYear: 1991, heightCm: 175 } });
    expect(s.windowSize).toBe(28);
    expect(s.tdeeDiscordance).toBeNull();
    expect(s.adaptiveTDEE).not.toBeNull();
  });
});
