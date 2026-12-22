import { describe, it, expect } from 'vitest';
import { findPatterns, usualValues, ranks, holm, STRENGTH } from '../patterns.js';
import { addDays } from '../dateUtils.js';

const TODAY = '2026-12-06';
const generator = (seed) => {
  let s = seed;
  const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
};
/** `effect` : kcal de plus par minute de sommeil en moins. */
const build = (n, { seed = 5, effect = 0, drift = 0 } = {}) => {
  const g = generator(seed);
  return Object.fromEntries(Array.from({ length: n }, (_, i) => {
    const sleep = 430 + g() * 40 + drift * i;
    return [addDays(TODAY, i - n), {
      intake: { kcal: String(1850 + g() * 150 - effect * (sleep - 430) + drift * 5 * i), protein: String(110 + g() * 20), carbs: '180' },
      expenditure: { steps: String(8000 + g() * 1500) },
      sleep: { durationMin: String(sleep), rhr: '55' },
    }];
  }));
};
const find = (days, extra = {}) => findPatterns({ days, ...extra }, { today: TODAY });

describe('findPatterns', () => {
  it('trouve un lien réel, dans le bon sens et chiffré', () => {
    const { found } = find(build(60, { effect: 5 }));
    expect(found[0]).toMatchObject({ id: 'sleep-kcal', strength: STRENGTH.SOLID, title: 'Tu manges plus après une nuit courte' });
    expect(found[0].low.days + found[0].high.days).toBe(60);
  });
  it('reste presque toujours muet sur du bruit', () => {
    const runs = Array.from({ length: 200 }, (_, i) => find(build(60, { seed: 100 + i * 37 })));
    expect(runs.filter((r) => r.found.length > 0).length / runs.length).toBeLessThan(0.12);
  });
  it('ne prend pas deux séries qui montent ensemble pour un lien', () => {
    const runs = Array.from({ length: 60 }, (_, i) => find(build(60, { seed: 9 + i * 53, drift: 2 })));
    expect(runs.filter((r) => r.found.some((p) => p.id === 'sleep-kcal')).length).toBeLessThan(6);
  });
  it('ne teste rien sous 21 jours, ni sans donnée', () => {
    expect(find(build(15))).toEqual({ found: [], tested: 0 });
    expect(findPatterns({}, { today: TODAY })).toEqual({ found: [], tested: 0 });
  });
  it('ignore aujourd’hui, les coupures et les nuits d’une autre montre', () => {
    const days = build(60, { effect: 5 });
    expect(find({ ...days, [TODAY]: { intake: { kcal: '7000' }, sleep: { durationMin: '900' } } })).toEqual(find(days));
    const periods = [{ type: 'untracked', start: '2026-01-01', end: TODAY, scope: 'nutrition' }];
    expect(find(days, { periods }).found.some((p) => p.id.includes('kcal'))).toBe(false);
    const devices = [{ source: 'garmin', from: null, to: '2026-12-01' }, { source: 'apple_watch', from: '2026-12-02', to: null }];
    expect(find(days, { devices }).found.some((p) => p.id.includes('sleep'))).toBe(false);
  });
});

describe('outils', () => {
  it('rangs ex æquo et correction de Holm', () => {
    expect(ranks([10, 20, 10, 30])).toEqual([1.5, 3, 1.5, 4]);
    expect(holm([0.01, 0.04, 0.03]).map((p) => Math.round(p * 100))).toEqual([3, 6, 6]);
  });
  it('valeur habituelle : médiane des 28 jours précédents, null sous 10', () => {
    expect(usualValues({ days: build(20) }, TODAY).rhr).toBe(55);
    expect(usualValues({ days: build(8) }, TODAY).rhr).toBeNull();
  });
});
