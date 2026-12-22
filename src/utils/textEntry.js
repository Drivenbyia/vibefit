import { num } from './mathUtils.js';
import { fmtInt, fmtDec } from './format.js';
import { formatSleep } from './quickEntry.js';
import { WEIGHT_MIN_KG, WEIGHT_MAX_KG, INTAKE_MAX_KCAL } from '../constants/config.js';

/**
 * Saisie en une phrase — module PUR, 100 % local (aucun appel réseau).
 *
 *   « 76,5 kg, dormi 7h20, score 82, vfc 48 »
 *   « hier 2 100 kcal 140 prot resto »
 *
 * La phrase est tapée ou dictée au clavier de l'iPhone. Elle est découpée en
 * nombres et mots-clés, appariés dans un sens ou dans l'autre (« prot 140 » et
 * « 140 prot »). Rien n'est deviné : un nombre sans mesure, ou hors bornes,
 * est signalé (`unknown`), jamais écrit.
 */
export const TEXT_FIELDS = [
  { id: 'weight', label: 'Poids', path: ['weight'], bounds: [WEIGHT_MIN_KG, WEIGHT_MAX_KG], digits: 1, words: ['kg', 'kilo', 'kilos', 'poids', 'pesee'], format: (v) => `${fmtDec(v)} kg` },
  { id: 'kcal', label: 'Apport', path: ['intake', 'kcal'], bounds: [1, INTAKE_MAX_KCAL], words: ['kcal', 'cal', 'calorie', 'calories', 'apport'], format: (v) => `${fmtInt(v)} kcal` },
  { id: 'protein', label: 'Protéines', path: ['intake', 'protein'], bounds: [0, 600], words: ['prot', 'prots', 'proteine', 'proteines'], format: (v) => `${fmtInt(v)} g` },
  { id: 'carbs', label: 'Glucides', path: ['intake', 'carbs'], bounds: [0, 1500], words: ['glu', 'glucide', 'glucides'], format: (v) => `${fmtInt(v)} g` },
  { id: 'fat', label: 'Lipides', path: ['intake', 'fat'], bounds: [0, 600], words: ['lip', 'lipide', 'lipides'], format: (v) => `${fmtInt(v)} g` },
  { id: 'steps', label: 'Pas', path: ['expenditure', 'steps'], bounds: [0, 100000], words: ['pas'], format: (v) => `${fmtInt(v)} pas` },
  { id: 'sleep', label: 'Sommeil', path: ['sleep', 'durationMin'], bounds: [30, 1080], words: ['sommeil', 'dormi', 'nuit'], format: formatSleep },
  { id: 'sleepScore', label: 'Score', path: ['sleep', 'score'], bounds: [1, 100], words: ['score'], format: (v) => `${fmtInt(v)}/100` },
  { id: 'hrv', label: 'VFC', path: ['sleep', 'hrv'], bounds: [5, 250], words: ['vfc', 'hrv', 'ms'], format: (v) => `${fmtInt(v)} ms` },
  { id: 'rhr', label: 'FC repos', path: ['sleep', 'rhr'], bounds: [30, 120], words: ['fc', 'bpm', 'pouls'], format: (v) => `${fmtInt(v)} bpm` },
  { id: 'waist', label: 'Taille', path: ['waist'], bounds: [40, 200], digits: 1, words: ['taille', 'cm'], format: (v) => `${fmtDec(v)} cm` },
];

const FIELD = Object.fromEntries(TEXT_FIELDS.map((f) => [f.id, f]));
const WORD_TO_ID = Object.fromEntries(TEXT_FIELDS.flatMap((f) => f.words.map((w) => [w, f.id])));

const ATYPICAL = /\b(resto|restaurant|jeune|ecart)\b/;
const NOT_ATYPICAL = /\b(?:pas|sans|aucun)\s+(?:de\s+|d')?(?:resto|restaurant|jeune|ecart)\b/g;

const normalize = (text) => String(text ?? '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u00a0\u202f]/g, ' ')
  .replace(/’/g, "'");

// Durée (7h20, 7 h, 7,5 h) · nombre groupé (1 850) · nombre (76,5 / 8k) · séparateur · mot
const TOKEN = /(\d{1,2}(?:[.,]\d+)?)\s*h(?:eures?)?(?![a-z])(?:\s*(\d{1,2})(?!\d))?|(\d{1,3}(?: \d{3})+)(?![\d.,]\d|\d)|(\d+(?:[.,]\d+)?)(k(?![a-z]))?|([,;\n])|([a-z]+)/g;

const toNumber = (s) => parseFloat(s.replace(',', '.'));
const inBounds = (id, v) => v >= FIELD[id].bounds[0] && v <= FIELD[id].bounds[1];
/** « sommeil 7 » = heures, « sommeil 440 » = minutes. */
const toUnit = (id, v) => (id === 'sleep' && v <= 24 ? v * 60 : v);

function tokenize(text) {
  return [...text.matchAll(TOKEN)].flatMap(([raw, hours, minutes, grouped, plain, kilo, sep, word]) => {
    if (hours) return [{ type: 'num', raw, value: toNumber(hours) * 60 + num(minutes), id: 'sleep' }];
    if (grouped) return [{ type: 'num', raw, value: Number(grouped.replace(/ /g, '')), parts: grouped.split(' ') }];
    if (plain) return [{ type: 'num', raw, value: toNumber(plain) * (kilo ? 1000 : 1) }];
    if (sep) return [{ type: 'sep' }];
    return WORD_TO_ID[word] ? [{ type: 'key', id: WORD_TO_ID[word] }] : [];
  });
}

/**
 * @returns {{ values: Object, unknown: string[], atypical: boolean, yesterday: boolean, empty: boolean }}
 *   `values` : { [id]: nombre }, dans les bornes de chaque mesure.
 */
export function parseTextEntry(text) {
  const clean = normalize(text);
  const yesterday = /\bhier\b/.test(clean);
  const withoutNegation = clean.replace(NOT_ATYPICAL, ' ');
  const atypical = ATYPICAL.test(withoutNegation);

  const queue = tokenize(withoutNegation);
  const values = {};
  const unknown = [];
  let pendingKey = null;
  let pendingNum = null;
  let last = null;

  const assign = (id, token) => {
    const v = token.id ? token.value : toUnit(id, token.value);
    if (inBounds(id, v)) {
      const scale = 10 ** (FIELD[id].digits ?? 0);
      values[id] = Math.round(v * scale) / scale;
    } else unknown.push(token.raw.trim());
    last = id;
    pendingKey = null;
    pendingNum = null;
  };
  const dropNumber = () => {
    if (pendingNum) unknown.push(pendingNum.raw.trim());
    pendingNum = null;
  };

  while (queue.length > 0) {
    const t = queue.shift();
    if (t.type === 'sep') {
      dropNumber();
      pendingKey = null;
      last = null;
    } else if (t.type === 'num' && t.id) {
      dropNumber();
      assign(t.id, t);
    } else if (t.type === 'num') {
      dropNumber();
      if (!pendingKey) pendingNum = t;
      else if (t.parts && !inBounds(pendingKey, t.value)) {
        // « score 82 120 g de prot » : l'espace séparait deux nombres.
        const [head, ...rest] = t.parts;
        assign(pendingKey, { raw: head, value: Number(head) });
        queue.unshift({ type: 'num', raw: rest.join(' '), value: Number(rest.join('')) });
      } else assign(pendingKey, t);
    } else if (pendingNum) assign(t.id, pendingNum);
    // « 76,5 kg de poids », « score de sommeil 82 » : le mot précise, il n'ouvre rien.
    else if (t.id !== last && !(pendingKey === 'sleepScore' && t.id === 'sleep')) pendingKey = t.id;
  }
  dropNumber();

  return { values, unknown, atypical, yesterday, empty: Object.keys(values).length === 0 && !atypical };
}

const readPath = (day, [head, leaf]) => (leaf ? day?.[head]?.[leaf] : day?.[head]);

/** Lignes de l'aperçu : ce qui sera écrit, et la valeur remplacée s'il y en a une. */
export function previewTextEntry({ values, atypical }, day) {
  const rows = TEXT_FIELDS.filter((f) => values[f.id] !== undefined).map((f) => {
    const before = num(readPath(day, f.path));
    return {
      id: f.id, label: f.label, value: f.format(values[f.id]),
      replaces: before > 0 && before !== values[f.id] ? f.format(before) : null,
    };
  });
  return atypical ? [...rows, { id: 'atypical', label: 'Jour atypique', value: 'oui', replaces: null }] : rows;
}

/** Nouveau jour avec les valeurs lues — en chaîne, comme toutes les saisies. */
export function applyTextEntry({ values, atypical }, day) {
  const next = TEXT_FIELDS.reduce((acc, { id, path: [head, leaf] }) => {
    if (values[id] === undefined) return acc;
    const v = String(values[id]);
    return { ...acc, [head]: leaf ? { ...(acc[head] ?? {}), [leaf]: v } : v };
  }, day);
  return atypical ? { ...next, atypical: true } : next;
}
