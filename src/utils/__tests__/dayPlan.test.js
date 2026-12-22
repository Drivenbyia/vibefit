import { describe, it, expect } from 'vitest';
import { dayPlan, recentGap, PLAN } from '../dayPlan.js';

const target = { kcal: 1850, protein: 130 };
const plan = (o) => dayPlan({ intake: '0', protein: '0', target, isToday: true, ...o });

describe('dayPlan', () => {
  it('donne le reste et un exemple chiffré', () => {
    const p = plan({ intake: '1120', protein: '62' });
    expect(p).toMatchObject({ kind: PLAN.OPEN, headline: 'Il te reste 730 kcal' });
    expect(p.detail).toContain('68 g de protéines');
    expect(p.detail).toContain('220 g de poulet');
  });
  it('n’invite jamais à dépasser l’apport pour finir les protéines', () => {
    const p = plan({ intake: '1600', protein: '50' });
    expect(p.detail).toContain('sans dépasser');
    expect(p.detail).toContain('Vise 45 g');
  });
  it('n’invite jamais à compenser un dépassement', () => {
    const p = plan({ intake: '2300', protein: '130', weekGap: -60 });
    expect(p.kind).toBe(PLAN.OVER);
    expect(p.detail).toContain('Rien à rattraper');
    expect(p.detail).toContain('−60 kcal/j');
  });
  it('dit de ne pas se restreindre après une semaine très basse', () => {
    expect(plan({ intake: '1000', protein: '130', weekGap: -450 }).detail).toContain('inutile de te restreindre');
    expect(plan({ intake: '1000', protein: '130', weekGap: -100 }).detail).not.toContain('restreindre');
  });
  it('couvre journée vide, cible atteinte, sans cible et jour passé', () => {
    expect(plan({}).kind).toBe(PLAN.EMPTY);
    expect(plan({ intake: '1800', protein: '128' })).toMatchObject({ kind: PLAN.DONE, detail: 'Apport et protéines tenus.' });
    expect(plan({ intake: '900', protein: '40', target: { kcal: null, protein: 160 } }).kind).toBe(PLAN.NO_TARGET);
    expect(plan({ intake: '1500', protein: '100', isToday: false })).toMatchObject({ kind: PLAN.PAST, headline: '350 kcal en dessous' });
  });
});

describe('recentGap', () => {
  const targets = { rest: target, off: target, train: target, we: { kcal: null, protein: 130 } };
  const phases = [{ type: 'medical_stop', start: '2026-11-01', endedAt: null }];
  const days = Object.fromEntries(['01', '02', '03', '04'].map((d) => [`2026-12-${d}`, { intake: { kcal: '1750' } }]));
  it('moyenne les jours saisis avant la date, jamais le jour lui-même', () => {
    const withToday = { ...days, '2026-12-06': { intake: { kcal: '300' } } };
    expect(recentGap({ days: withToday, dateKey: '2026-12-06', targetsOn: targets, phases })).toBe(-100);
  });
  it('se tait sous 4 jours comparables', () => {
    expect(recentGap({ days, dateKey: '2026-12-04', targetsOn: targets, phases })).toBeNull();
  });
});
