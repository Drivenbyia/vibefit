import { describe, it, expect } from 'vitest';
import { parseHealthImports, parseSleepTotal, applyHealthImports } from '../healthImport.js';
import { emptyDay } from '../../models/day.js';

const TODAY = '2026-12-22';
const today = { date: TODAY, kcal: '900 kcal', steps: '3000' };
const yesterday = { date: '2026-12-21', kcal: '1 850,4 kcal', steps: '8123\n40' };
const both = `${JSON.stringify(today)}\n${JSON.stringify(yesterday)}`;

describe('parseSleepTotal', () => {
  it('lit heures et minutes sous toutes leurs formes', () => {
    for (const v of ['7:42:00', '7 h 42 min', '7h42', '7 heures, 42 minutes', '7 h 42 min 0 s', '462 min', '462', '7,7', '27 720', '27\u202f720 s', 27720, 462]) {
      expect(parseSleepTotal(v), String(v)).toBeCloseTo(462, 5);
    }
  });
  it('rend null plutôt qu’une nuit tronquée', () => {
    for (const v of ['7 h environ', 'inconnu', '', null, undefined, '7:xx:10']) expect(parseSleepTotal(v), String(v)).toBeNull();
  });
  it('les phases priment, la durée totale sert de secours', () => {
    const night = (o) => parseHealthImports(JSON.stringify({ date: TODAY, ...o }), TODAY)[0].day.sleep.durationMin;
    expect(night({ sleepMin: '7:42:10', sleepStages: 'Core\nAwake', sleepDurations: '6:00:00\n30:00' })).toBe('360');
    expect(night({ sleepMin: '7:42:10', sleepStages: 'Core\nAwake', sleepDurations: '6:00:00' })).toBe('462');
  });
});

describe('import de plusieurs jours', () => {
  it('range chaque dictionnaire à sa date, à la suite ou en liste', () => {
    for (const text of [both, JSON.stringify([today, yesterday]), `Voici : ${both} fin`]) {
      expect(parseHealthImports(text, TODAY).map((d) => [d.key, d.day.intake.kcal])).toEqual([[TODAY, '900'], ['2026-12-21', '1850']]);
    }
  });
  it('un jour vide n’empêche pas l’autre', () => {
    const text = `${JSON.stringify({ date: TODAY, kcal: '' })}\n${JSON.stringify(yesterday)}`;
    expect(parseHealthImports(text, TODAY).map((d) => d.key)).toEqual(['2026-12-21']);
  });
  it('sans date : aujourd’hui s’il est seul, ignoré parmi plusieurs', () => {
    expect(parseHealthImports('{"kcal":"1500"}', TODAY)[0].key).toBe(TODAY);
    expect(parseHealthImports(`{"kcal":"1500"}\n${JSON.stringify(yesterday)}`, TODAY).map((d) => d.key)).toEqual(['2026-12-21']);
  });
  it('refuse un second jour coupé, et tolère des accolades dans un texte', () => {
    expect(() => parseHealthImports(both.slice(0, -5), TODAY)).toThrow('ne contient pas les données');
    expect(parseHealthImports('{"note":"a } b { \\" c","kcal":"1500"}', TODAY)[0].day.intake.kcal).toBe('1500');
  });
  it('complète hier sans toucher aux saisies manuelles ni muter les jours', () => {
    const days = { '2026-12-21': { ...emptyDay(), weight: '77', intake: { kcal: '2000', protein: '', carbs: '', fat: '' } } };
    const before = structuredClone(days);
    const { patch, message } = applyHealthImports(days, parseHealthImports(both, TODAY), emptyDay);
    expect(patch['2026-12-21']).toMatchObject({ weight: '77', intake: { kcal: '2000' }, expenditure: { steps: '8123' } });
    expect(patch[TODAY].intake.kcal).toBe('900');
    expect(message).toBe('22/12 : 2 valeur(s) importée(s) ou mise(s) à jour · 21/12 : 1 valeur(s) importée(s) ou mise(s) à jour, 1 saisie(s) manuelle(s) conservée(s)');
    expect(days).toEqual(before);
  });
});
