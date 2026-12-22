import { WEIGHT_MIN_KG, WEIGHT_MAX_KG, INTAKE_MIN_KCAL, INTAKE_MAX_KCAL } from '../constants/config.js';

/**
 * Import du raccourci iOS « VibeFit Santé » (option B, backlog n°5).
 *
 * Le raccourci lit Apple Santé (MyFitnessPal y écrit les repas, la montre le
 * reste), range les valeurs dans un dictionnaire PLAT et le copie dans le
 * presse-papier. L'app web installée sur l'écran d'accueil a son propre
 * stockage, séparé de Safari : un lien ouvert par le raccourci écrirait dans
 * la mauvaise copie. D'où le presse-papier, lu par un bouton.
 *
 * Format (toutes les clés facultatives sauf une valeur au moins) :
 *   { date: 'YYYY-MM-DD', kcal, protein, carbs, fat, steps, weight,
 *     sleepMin, sleepStages, sleepDurations, rhr, hrvSdnn, hrv }
 * Plusieurs dictionnaires à la suite = plusieurs jours (aujourd'hui, hier).
 * `sleepStages` + `sleepDurations` (phases brutes) priment sur `sleepMin`.
 * Les valeurs peuvent arriver en texte, avec unité ou virgule décimale
 * (« 2 159,3 kcal ») : c'est ce que produit Raccourcis selon les actions.
 */

const parseOne = (line) => {
  const n = parseFloat(line.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/**
 * « 2 159,3 kcal » → 2159.3 ; vide ou illisible → null.
 * Plusieurs lignes (« 1113\n0 ») = un échantillon par source (iPhone, montre)
 * renvoyé par « Regrouper par Jour » : on garde le plus grand. Additionner
 * compterait deux fois les mêmes pas.
 */
export function parseHealthNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const values = v.split(/[\r\n]+/).map(parseOne).filter((n) => n !== null);
  return values.length ? Math.max(...values) : null;
}

/** Objets JSON de premier niveau d'un texte, accolades dans les chaînes ignorées. */
function objectChunks(s) {
  const chunks = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = depth > 0;
    else if (c === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (c === '}' && depth > 0) {
      depth--;
      if (depth === 0) chunks.push(s.slice(start, i + 1));
    }
  }
  // Dictionnaire coupé en route : le garder, pour que sa lecture échoue
  // au lieu d'importer en silence une partie des jours.
  return depth > 0 ? [...chunks, s.slice(start)] : chunks;
}

/**
 * Texte collé → objets, un par jour. Tolère ce qui les entoure (texte ajouté
 * par Raccourcis, retours à la ligne, virgules d'une liste).
 */
function extractDays(text) {
  const s = String(text ?? '').trim();
  if (!s) throw new Error('le presse-papier est vide — relance le raccourci juste avant');
  try {
    const chunks = objectChunks(s);
    return chunks.length > 0 ? chunks.map((c) => JSON.parse(c)) : [JSON.parse(s)];
  } catch {
    throw new Error(`le presse-papier ne contient pas les données du raccourci (reçu : « ${s.slice(0, 40)}${s.length > 40 ? '…' : ''} »)`);
  }
}

/** « 1:02:03 », « 20:27 », « 59 » → secondes ; illisible → null. */
function durationSeconds(text) {
  const parts = String(text).trim().split(':');
  if (parts.some((p) => !/^\d+([.,]\d+)?$/.test(p))) return null;
  return parts.reduce((acc, p) => acc * 60 + parseFloat(p.replace(',', '.')), 0);
}

// Phases qui ne sont pas du sommeil (libellés anglais de Santé, et français au cas où).
const NOT_ASLEEP = new Set(['awake', 'inbed', 'in bed', 'éveillé', 'au lit']);

/**
 * Durée de sommeil depuis les phases brutes envoyées par le raccourci :
 * `sleepStages` (« Core\nDeep\nAwake… ») et `sleepDurations` (« 20:27\n43:23… »),
 * alignées ligne à ligne. Les phases « Awake » et « In Bed » sont écartées.
 * Calcul fait ici parce que les filtres « Valeur » de Raccourcis comparent un
 * libellé français à une valeur anglaise et n'écartent rien.
 * @returns {number|null} minutes
 */
export function sleepMinutesFromStages(stages, durations) {
  if (typeof stages !== 'string' || typeof durations !== 'string') return null;
  const names = stages.split(/[\r\n]+/).map((n) => n.trim()).filter(Boolean);
  const secs = durations.split(/[\r\n]+/).map((d) => d.trim()).filter(Boolean).map(durationSeconds);
  if (!names.length || names.length !== secs.length || secs.some((n) => n === null)) return null;
  const total = names.reduce((acc, n, i) => (NOT_ASLEEP.has(n.toLowerCase()) ? acc : acc + secs[i]), 0);
  return total > 0 ? total / 60 : null;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const int = (n) => String(Math.round(n));

/**
 * Sommeil : Raccourcis additionne des durées dont l'unité dépend de l'action
 * (secondes, minutes ou heures). Une nuit fait 30 min à 18 h : au-delà de
 * 1080 c'est forcément des secondes, à 24 ou moins des heures.
 */
const toSleepMinutes = (n) => (n > 1080 ? n / 60 : n <= 24 ? n * 60 : n);

const HMS = /^(?:(\d+(?:[.,]\d+)?)h(?:eures?|ours?|rs?)?)?(?:(\d+(?:[.,]\d+)?)(?:m(?:in(?:utes?)?)?|$))?(?:(\d+(?:[.,]\d+)?)s(?:ec(?:ondes?|onds?)?)?)?$/i;
const toNum = (s) => (s ? parseFloat(s.replace(',', '.')) : 0);

/**
 * Durée totale de sommeil (secours quand les phases sont inexploitables) →
 * minutes. « 7:42:10 » et « 7 h 42 min » étaient lus « 7 », donc 7 h 00.
 * Une forme inconnue rend null : mieux vaut rien qu'une nuit tronquée.
 */
export function parseSleepTotal(v) {
  if (typeof v !== 'string') return typeof v === 'number' && Number.isFinite(v) ? toSleepMinutes(v) : null;
  const lines = v.split(/[\r\n]+/).map((l) => l.replace(/,\s+/g, '').replace(/[\s\u00a0\u202f]/g, '')).filter(Boolean);
  const minutes = lines.map((line) => {
    if (line.includes(':')) {
      const secs = durationSeconds(line);
      return secs === null ? null : secs / 60;
    }
    if (/^\d+(?:[.,]\d+)?$/.test(line)) return toSleepMinutes(toNum(line));
    const m = line.match(HMS);
    return m ? toNum(m[1]) * 60 + toNum(m[2]) + toNum(m[3]) / 60 : null;
  }).filter((n) => n !== null);
  return minutes.length > 0 ? Math.max(...minutes) : null;
}

// clé importée → [chemin dans le jour, bornes, formatage]
const FIELDS = {
  kcal: [['intake', 'kcal'], [INTAKE_MIN_KCAL, INTAKE_MAX_KCAL], int],
  protein: [['intake', 'protein'], [0, 600], int],
  carbs: [['intake', 'carbs'], [0, 1500], int],
  fat: [['intake', 'fat'], [0, 600], int],
  steps: [['expenditure', 'steps'], [0, 100000], int],
  weight: [['weight'], [WEIGHT_MIN_KG, WEIGHT_MAX_KG], (n) => String(Math.round(n * 10) / 10)],
  sleepMin: [['sleep', 'durationMin'], [30, 1080], int],
  rhr: [['sleep', 'rhr'], [30, 120], int],
  hrvSdnn: [['sleep', 'hrvSdnn'], [5, 250], int],
  hrv: [['sleep', 'hrv'], [5, 250], int],
};

/** Un dictionnaire → { key, day, fields }, ou null sans valeur exploitable. */
function readDay(raw, fallbackKey) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('format inattendu');
  const key = typeof raw.date === 'string' && ISO_DAY.test(raw.date.trim()) ? raw.date.trim() : fallbackKey;
  if (!key) return null;

  const sleepMin = sleepMinutesFromStages(raw.sleepStages, raw.sleepDurations) ?? parseSleepTotal(raw.sleepMin);
  const day = {};
  const fields = [];
  for (const [name, [path, [lo, hi], fmt]] of Object.entries(FIELDS)) {
    const n = name === 'sleepMin' ? sleepMin : parseHealthNumber(raw[name]);
    if (n === null || n < lo || n > hi) continue;
    const [head, leaf] = path;
    if (leaf) day[head] = { ...(day[head] ?? {}), [leaf]: fmt(n) };
    else day[head] = fmt(n);
    fields.push(name);
  }
  return fields.length > 0 ? { key, day, fields } : null;
}

/**
 * Texte du presse-papier → [{ key, day, fields }], un par jour ; lève une
 * Error lisible si aucun jour n'est exploitable.
 *
 * Le raccourci envoie un dictionnaire (aujourd'hui) ou plusieurs (aujourd'hui
 * et hier, pour rattraper un soir oublié). Un dictionnaire sans date vaut pour
 * aujourd'hui s'il est SEUL ; parmi plusieurs il est ignoré : le ranger au
 * hasard écrirait les repas d'hier sur aujourd'hui.
 *
 * `day` est un jour PARTIEL, à passer à `applyHealthImport`. Une valeur hors
 * bornes (0 kcal un jour sans repas, poids absurde) est ignorée.
 */
export function parseHealthImports(text, today) {
  const raws = extractDays(text);
  const days = raws.map((raw) => readDay(raw, raws.length === 1 ? today : null)).filter(Boolean);
  if (days.length === 0) throw new Error('aucune valeur exploitable');
  return days;
}

/** Premier jour du presse-papier — voir `parseHealthImports`. */
export const parseHealthImport = (text, today) => parseHealthImports(text, today)[0];

const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

/**
 * Applique un import à un jour existant (ou vide).
 *
 * Règle (décision du 2026-11-15) : l'import met à jour ce qu'il a lui-même
 * écrit, jamais une saisie manuelle. Chaque valeur importée est mémorisée
 * dans `day.imported` (« intake.kcal » → « 767 »). Au prochain import :
 *   - champ vide                       → rempli ;
 *   - champ égal à sa valeur importée  → remplacé (journée complétée depuis) ;
 *   - champ différent                  → saisi ou corrigé à la main : conservé.
 * Un import à 16 h ne fige donc plus les repas : celui de 23 h 55 les complète.
 *
 * @returns {{ day: Object, written: string[], kept: string[] }}
 *   `written` : champs écrits ou mis à jour ; `kept` : saisies manuelles
 *   conservées malgré une valeur importée différente.
 */
export function applyHealthImport(existing, partial, base) {
  const day = { ...base, ...(existing ?? {}) };
  const imported = { ...(day.imported ?? {}) };
  const written = [];
  const kept = [];

  for (const [name, [path]] of Object.entries(FIELDS)) {
    const [head, leaf] = path;
    const next = leaf ? partial?.[head]?.[leaf] : partial?.[head];
    if (isBlank(next)) continue;
    const id = path.join('.');
    const current = leaf ? day[head]?.[leaf] : day[head];
    const ownedByImport = isBlank(current) || String(current) === imported[id];
    if (!ownedByImport) {
      if (String(current) !== next) kept.push(name);
      continue;
    }
    imported[id] = next;
    if (String(current ?? '') === next) continue;
    if (leaf) day[head] = { ...(day[head] ?? {}), [leaf]: next };
    else day[head] = next;
    written.push(name);
  }

  return { day: { ...day, imported }, written, kept };
}

/**
 * Applique tous les jours d'un import. Pur : rend les jours modifiés et le
 * compte rendu, une ligne par jour.
 * @returns {{ patch: Object, message: string }}
 */
export function applyHealthImports(days, imports, emptyDay) {
  const patch = {};
  const lines = imports.map(({ key, day: partial }) => {
    const { day, written, kept } = applyHealthImport(patch[key] ?? days?.[key], partial, emptyDay());
    patch[key] = day;
    const date = `${key.slice(8, 10)}/${key.slice(5, 7)}`;
    const done = written.length > 0
      ? `${written.length} valeur(s) importée(s) ou mise(s) à jour`
      : 'rien de nouveau';
    return `${date} : ${done}${kept.length ? `, ${kept.length} saisie(s) manuelle(s) conservée(s)` : ''}`;
  });
  return { patch, message: lines.join(' · ') };
}
