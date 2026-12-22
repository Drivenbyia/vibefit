import { useState, useMemo, useCallback } from 'react';
import { parseTextEntry, previewTextEntry, applyTextEntry } from '../utils/textEntry.js';
import { emptyDay } from '../models/day.js';
import { addDays, toKey } from '../utils/dateUtils.js';
import { fmtDayMonth } from '../utils/format.js';
import { useTransientValue } from './useTransientValue.js';

/**
 * Saisie en une phrase : lecture en direct, aperçu, écriture à la validation.
 * Écrit sur le jour affiché, ou sur la veille réelle si la phrase dit « hier ».
 */
export function useTextEntry({ days, setData, dateKey }) {
  const [text, setText] = useState('');
  const [message, setMessage] = useTransientValue(4000);

  const parsed = useMemo(() => parseTextEntry(text), [text]);
  const targetKey = parsed.yesterday ? addDays(toKey(new Date()), -1) : dateKey;
  const rows = useMemo(() => previewTextEntry(parsed, days?.[targetKey]), [parsed, days, targetKey]);

  const save = useCallback(() => {
    if (parsed.empty) return;
    setData((prev) => ({
      ...prev,
      days: { ...prev.days, [targetKey]: applyTextEntry(parsed, { ...emptyDay(), ...(prev.days[targetKey] ?? {}) }) },
    }));
    setMessage(`Enregistré le ${fmtDayMonth(targetKey)} : ${rows.map((r) => r.label.toLowerCase()).join(', ')}.`);
    setText('');
  }, [parsed, targetKey, rows, setData, setMessage]);

  return { text, setText, rows, unknown: parsed.unknown, targetKey, canSave: !parsed.empty, save, message };
}
