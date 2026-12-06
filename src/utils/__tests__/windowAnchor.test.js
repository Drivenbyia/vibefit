import { describe, it, expect, vi, afterEach } from 'vitest';
import { extractSignals } from '../adaptiveTDEE.js';
import { buildReal } from './fixtures/realSeries.js';

// Série réelle au 05/12 (fixtures/realSeries.js). Le 06/12, rien n'est encore
// saisi. Avant la décision du 2026-12-06, ce jour vide faisait glisser la
// fenêtre d'un jour : 2 238 → 2 279 kcal sans nouvelle donnée.

const viewedOn = (day) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, day, 20, 0));
};
afterEach(() => vi.useRealTimers());

describe('fenêtre TDEE ancrée sur la dernière saisie (décision du 2026-12-06)', () => {
  it('le 05/12 : fenêtre ancrée au 05/12 (21 j, 28 j refusé pour discordance)', () => {
    viewedOn(5);
    const s = extractSignals(buildReal());
    expect(s.windowStart).toBe('2026-11-15');
    expect(s.windowEnd).toBe('2026-12-05');
    expect(s.windowAgeDays).toBe(0);
    expect(s.tdeeDiscordance.long.windowStart).toBe('2026-11-08');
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
    expect(s.windowStart).toBe('2026-11-16');
  });
});
