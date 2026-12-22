import { useMemo } from 'react';
import { findPatterns, STRENGTH } from '../utils/patterns.js';

/** Liens entre les mesures — mêmes résultats sur Aujourd'hui et dans la Semaine. */
export function usePatterns(data) {
  return useMemo(() => {
    const result = findPatterns(data);
    return { ...result, solid: result.found.filter((p) => p.strength === STRENGTH.SOLID) };
  }, [data]);
}
