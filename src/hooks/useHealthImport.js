import { useCallback } from 'react';
import { parseHealthImports, applyHealthImports } from '../utils/healthImport.js';
import { emptyDay } from '../models/day.js';
import { toKey } from '../utils/dateUtils.js';
import { useTransientValue } from './useTransientValue.js';

/**
 * Bouton « Importer depuis Santé » : lit le presse-papier rempli par le
 * raccourci iOS. L'import met à jour ses propres valeurs, jamais une saisie
 * manuelle (`applyHealthImport`). Un ou plusieurs jours par import.
 */
/**
 * Raccourcis copie un dictionnaire comme un FICHIER JSON, pas comme du texte :
 * `readText()` renvoie alors vide. On parcourt donc les types du presse-papier
 * (texte d'abord, puis tout type « json ») avant de retomber sur `readText()`.
 */
async function readClipboardText() {
  if (navigator.clipboard?.read) {
    try {
      const items = await navigator.clipboard.read();
      // Une liste copiée par Raccourcis = un élément par jour : on les lit tous.
      const texts = [];
      for (const item of items) {
        const type = item.types.find((t) => t === 'text/plain')
          ?? item.types.find((t) => t.includes('json'));
        if (type) {
          const text = await (await item.getType(type)).text();
          if (text.trim()) texts.push(text);
        }
      }
      if (texts.length > 0) return texts.join('\n');
    } catch {
      // Type non lisible ou API refusée : on tente readText.
    }
  }
  return navigator.clipboard.readText();
}

export function useHealthImport(days, setData) {
  const [status, setStatus] = useTransientValue(5000);

  const importFromClipboard = useCallback(async () => {
    let text;
    try {
      text = await readClipboardText();
    } catch {
      setStatus({ ok: false, msg: 'Lecture du presse-papier refusée — appuie sur « Coller » quand l’iPhone le demande.' });
      return;
    }
    try {
      const imports = parseHealthImports(text, toKey(new Date()));
      // Calcul hors du setData : l'updater reste pur.
      const { patch, message } = applyHealthImports(days, imports, emptyDay);
      setData((prev) => ({ ...prev, days: { ...prev.days, ...patch } }));
      setStatus({ ok: true, msg: message });
    } catch (err) {
      setStatus({ ok: false, msg: `Import impossible : ${err.message}.` });
    }
  }, [days, setData, setStatus]);

  return { status, importFromClipboard };
}
