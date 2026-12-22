import { describe, it, expect } from 'vitest';
import { parseTextEntry, previewTextEntry, applyTextEntry } from '../textEntry.js';
import { emptyDay } from '../../models/day.js';

const values = (text) => parseTextEntry(text).values;

describe('parseTextEntry', () => {
  it('lit une phrase du matin', () => {
    expect(values('76,5 kg, dormi 7h20, score 82, vfc 48')).toEqual({ weight: 76.5, sleep: 440, sleepScore: 82, hrv: 48 });
  });
  it('accepte le mot avant ou après le nombre, sans ponctuation', () => {
    expect(values('prot 140 glu 150 lip 60')).toEqual({ protein: 140, carbs: 150, fat: 60 });
    expect(values('1850 kcal 140 g de prot 8200 pas')).toEqual({ kcal: 1850, protein: 140, steps: 8200 });
    expect(values('score 82 1850 kcal')).toEqual({ sleepScore: 82, kcal: 1850 });
    expect(values('poids 76,5 kg score 80')).toEqual({ weight: 76.5, sleepScore: 80 });
  });
  it('lit les milliers espacés, les k et les espaces insécables', () => {
    expect(values('2 100 kcal, 8,2k pas')).toEqual({ kcal: 2100, steps: 8200 });
    expect(values('1\u202f850 kcal')).toEqual({ kcal: 1850 });
  });
  it('sépare deux nombres que l’espace faisait passer pour un millier', () => {
    expect(values('score 82 120 g de prot')).toEqual({ sleepScore: 82, protein: 120 });
  });
  it('lit les durées de sommeil sous toutes leurs formes', () => {
    for (const t of ['7h20 de sommeil', 'dormi 7 h 20', 'sommeil 440', '7H20']) expect(values(t)).toEqual({ sleep: 440 });
    expect(values('sommeil 7,5 h')).toEqual({ sleep: 450 });
    expect(values('score de sommeil 82')).toEqual({ sleepScore: 82 });
  });
  it('signale ce qu’il ne comprend pas, sans rien écrire', () => {
    expect(parseTextEntry('42')).toMatchObject({ values: {}, unknown: ['42'], empty: true });
    expect(parseTextEntry('780 kg, 1850 kcal')).toMatchObject({ values: { kcal: 1850 }, unknown: ['780'] });
    expect(parseTextEntry('')).toMatchObject({ values: {}, unknown: [], empty: true });
  });
  it('reconnaît hier et le jour atypique, mais pas sa négation', () => {
    expect(parseTextEntry('hier 2100 kcal resto')).toMatchObject({ yesterday: true, atypical: true, values: { kcal: 2100 } });
    expect(parseTextEntry('jeûne').atypical).toBe(true);
    expect(parseTextEntry('pas de resto, 1800 kcal')).toMatchObject({ atypical: false, values: { kcal: 1800 } });
  });
});

describe('aperçu et écriture', () => {
  const day = { ...emptyDay(), weight: '77', intake: { kcal: '1200', protein: '60', carbs: '', fat: '' } };
  it('montre la valeur remplacée', () => {
    const rows = previewTextEntry(parseTextEntry('1850 kcal, 77 kg'), day);
    expect(rows.find((r) => r.id === 'kcal').replaces).toMatch(/^1\s200 kcal$/);
    expect(rows.find((r) => r.id === 'weight').replaces).toBeNull();
  });
  it('écrit en chaîne, garde le reste et ne mute pas le jour', () => {
    const before = structuredClone(day);
    const next = applyTextEntry(parseTextEntry('1850 kcal, score 82'), day);
    expect(next.intake).toEqual({ kcal: '1850', protein: '60', carbs: '', fat: '' });
    expect(next.sleep.score).toBe('82');
    expect(next.weight).toBe('77');
    expect(next.atypical).toBe(false);
    expect(day).toEqual(before);
  });
});
