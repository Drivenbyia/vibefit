import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { extractSignals } from '../adaptiveTDEE.js';
import { getHistoricalWeeks } from '../exportUtils.js';

// Série réelle 24/10 → 29/11 (balance 0,5 kg), rapport du 30/11. Repas
// sociaux cochés « atypique » les 14/11, 20/11 et 26/11 ; pas de pesée les
// 20/11, 22/11 et 26/11 ; le 30/11 n'est pas encore saisi.
// Avant la décision du 2026-11-30 : fenêtre 06/11 → 19/11, « vieille de 11 j »,
// ~2 465 kcal (±543), jamais allongée.
const REAL = [
  ['2026-10-24', 77, 1000], ['2026-10-25', 76.7, 1741], ['2026-10-26', 77, 1977],
  ['2026-10-27', 76, 2074], ['2026-10-28', 77, 2152], ['2026-10-29', 77.5, 2073],
  ['2026-10-30', 78, 1772], ['2026-10-31', 78, 2296], ['2026-11-01', 78, 1941],
  ['2026-11-02', 78, 2289], ['2026-11-03', 78, 2257], ['2026-11-04', 78, 1526],
  ['2026-11-05', 78, 1835], ['2026-11-06', 78, 2000], ['2026-11-07', 78.5, 1647],
  ['2026-11-08', 77.5, 2428], ['2026-11-09', 79, 2500], ['2026-11-10', 78, 1588],
  ['2026-11-11', 78.5, 1375], ['2026-11-12', 78, 2159], ['2026-11-13', 78, 1540],
  ['2026-11-14', 78, 1869], ['2026-11-15', 77.5, 1378], ['2026-11-16', 77, 1709],
  ['2026-11-17', 77, 1683], ['2026-11-18', 77.5, 1962], ['2026-11-19', 77.5, 1683],
  ['2026-11-20', null, 2106], ['2026-11-21', 77.5, 1951], ['2026-11-22', null, 1703],
  ['2026-11-23', 76.8, 1744], ['2026-11-24', 76.5, 1299], ['2026-11-25', 76.5, 1605],
  ['2026-11-26', null, 2361], ['2026-11-27', 76, 2146], ['2026-11-28', 76, 1922],
  ['2026-11-29', 77, 1724],
];
const ATYPICAL = ['2026-11-14', '2026-11-20', '2026-11-26'];
// Fenêtre 02/11 → 29/11 : −0,5 kg/sem, apport moyen 1 857 kcal.
const EXPECTED = { tdee: 2407, ci95: 197, trend: -0.5, intake: 1857 };
const CUT = { id: 'cut', type: 'untracked', start: '2026-08-20', end: '2026-10-23', scope: 'nutrition' };

const build = ({ atypical = ATYPICAL, until = '2026-11-29', periods = [CUT], calibrationStart = '2026-10-24' } = {}) => ({
  days: Object.fromEntries(REAL.filter(([k]) => k <= until).map(([k, w, kcal]) => [k, {
    weight: w === null ? '' : String(w), intake: { kcal: String(kcal) }, atypical: atypical.includes(k),
  }])),
  periods,
  calibration: { start: calibrationStart, seedTDEE: 2050, requiredDays: 14 },
  baseTDEE: 2050,
  profile: { sex: 'male', birthYear: 1991, heightCm: 175 },
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 30, 20, 0));
});
afterEach(() => vi.useRealTimers());

describe('fenêtre TDEE — jours atypiques fréquents (rapport du 30/11)', () => {
  it('fenêtre récente allongée à 28 j : plus de fenêtre vieille de 11 j', () => {
    const s = extractSignals(build());
    expect(s.windowEnd).toBe('2026-11-29');
    expect(s.windowAgeDays).toBe(1);
    expect(s.windowSize).toBe(28);
    expect(s.windowStart).toBe('2026-11-02');
    expect(s.extensionBlocked).toBeNull();
    expect(s.trendReadable).toBe(true);
    expect(s.tdeeCi95).toBeLessThanOrEqual(300);
  });

  it('TDEE recalculé sur la série réelle', () => {
    const s = extractSignals(build());
    expect(s.adaptiveTDEE).toBe(EXPECTED.tdee);
    expect(s.tdeeCi95).toBe(EXPECTED.ci95);
    expect(s.weightTrendPerWeek).toBe(EXPECTED.trend);
    expect(s.avgIntake).toBe(EXPECTED.intake);
    expect(s.overlapDays).toBe(25); // 28 j moins les 3 jours sans pesée
  });

  it('les jours atypiques ne changent rien au calcul : apport et pesées comptent', () => {
    const tagged = extractSignals(build());
    const plain = extractSignals(build({ atypical: [] }));
    expect(tagged.windowStart).toBe(plain.windowStart);
    expect(tagged.adaptiveTDEE).toBe(plain.adaptiveTDEE);
    expect(tagged.avgIntake).toBe(plain.avgIntake);
  });

  it('export : plus d’avertissement « fenêtre vieille »', () => {
    const header = getHistoricalWeeks(build()).split('\n').find((l) => l.startsWith('⚡'));
    expect(header).toContain('Période : 2026-11-02 → 2026-11-29');
    expect(header).not.toContain('vieille');
  });
});

describe('fenêtre TDEE — les vraies ruptures restent infranchissables', () => {
  it('coupure de suivi : l’allongement ne la traverse pas, marge comprise', () => {
    const cut = { id: 'cut2', type: 'untracked', start: '2026-11-05', end: '2026-11-08', scope: 'nutrition' };
    const s = extractSignals(build({ periods: [CUT, cut] }));
    // 21 j depuis le 29/11 commencent le 09/11 : la marge (06 → 08/11) touche la coupure.
    expect(s.windowSize).toBe(14);
    expect(s.windowStart).toBe('2026-11-16');
    expect(s.extensionBlocked).toEqual({ reason: 'cut', date: '2026-11-08' });
  });

  it('début de calibration : aucune donnée antérieure n’entre dans la fenêtre', () => {
    const s = extractSignals(build({ calibrationStart: '2026-11-07' }));
    expect(s.windowStart >= '2026-11-07').toBe(true);
    expect(s.extensionBlocked).toMatchObject({ reason: 'cut' });
  });

  it('fenêtre ancienne qui ne peut plus s’allonger : signalée, plus arrêtée en silence', () => {
    // Rien de saisi depuis le 15/11 : seule une fenêtre ancienne existe.
    const s = extractSignals(build({ until: '2026-11-15' }));
    expect(s.windowEnd).toBe('2026-11-15');
    expect(s.windowAgeDays).toBe(15);
    expect(s.windowSize).toBe(14);
    expect(s.extensionBlocked).toEqual({ reason: 'horizon', date: null });
  });
});
