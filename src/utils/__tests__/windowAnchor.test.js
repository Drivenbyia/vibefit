import { describe, it, expect, vi, afterEach } from 'vitest';
import { extractSignals } from '../adaptiveTDEE.js';

// Série réelle 24/10 → 05/12 (balance 0,5 kg). Le 06/12, rien n'est encore
// saisi. Avant la décision du 2026-12-06, ce jour vide faisait glisser la
// fenêtre au 09/11 → 06/12 : 2 238 → 2 279 kcal sans nouvelle donnée.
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
  ['2026-11-29', 77, 1724], ['2026-11-30', 77.5, 1801], ['2026-12-01', 77.5, 1796],
  ['2026-12-02', 76.5, 1766], ['2026-12-03', 77, 1672], ['2026-12-04', 77, 1984],
  ['2026-12-05', 77, 1526],
];
const ATYPICAL = ['2026-11-14', '2026-11-20', '2026-11-26'];

export const buildReal = (extra = {}) => ({
  days: {
    ...Object.fromEntries(REAL.map(([k, w, kcal]) => [k, {
      weight: w === null ? '' : String(w), intake: { kcal: String(kcal) }, atypical: ATYPICAL.includes(k),
    }])),
    ...extra,
  },
  periods: [{ id: 'cut', type: 'untracked', start: '2026-08-20', end: '2026-10-23', scope: 'nutrition' }],
  calibration: { start: '2026-10-24', seedTDEE: 2050, requiredDays: 14 },
  baseTDEE: 2050,
  profile: { sex: 'male', birthYear: 1991, heightCm: 175 },
});

const viewedOn = (day) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, day, 20, 0));
};
afterEach(() => vi.useRealTimers());

describe('fenêtre TDEE ancrée sur la dernière saisie (décision du 2026-12-06)', () => {
  it('le 05/12 : fenêtre 08/11 → 05/12', () => {
    viewedOn(5);
    const s = extractSignals(buildReal());
    expect(s.windowStart).toBe('2026-11-08');
    expect(s.windowEnd).toBe('2026-12-05');
    expect(s.windowAgeDays).toBe(0);
  });

  it.each([6, 7, 8])('le %i/12 sans saisie : même fenêtre, même TDEE qu’au 05/12', (day) => {
    viewedOn(5);
    const ref = extractSignals(buildReal());
    viewedOn(day);
    const s = extractSignals(buildReal());
    expect(s.windowEnd).toBe('2026-12-05');
    expect(s.windowAgeDays).toBe(day - 5);
    expect(s.measuredTDEE).toBe(ref.measuredTDEE);
    expect(s.tdeeCi95).toBe(ref.tdeeCi95);
  });

  it('un jour avec pesée seule ne déplace pas la fenêtre', () => {
    viewedOn(6);
    const s = extractSignals(buildReal({ '2026-12-06': { weight: '77', intake: { kcal: '' } } }));
    expect(s.windowEnd).toBe('2026-12-05');
  });

  it('un jour croisé de plus déplace la fenêtre d’un jour', () => {
    viewedOn(6);
    const s = extractSignals(buildReal({ '2026-12-06': { weight: '77', intake: { kcal: '1800' } } }));
    expect(s.windowEnd).toBe('2026-12-06');
    expect(s.windowStart).toBe('2026-11-09');
  });
});
