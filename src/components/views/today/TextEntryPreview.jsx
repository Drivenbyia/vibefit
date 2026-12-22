import { PALETTE } from '../../../constants/config.js';

/** Ce que la phrase va écrire : une puce par mesure, l'ancienne valeur barrée si elle est remplacée. */
export default function TextEntryPreview({ rows, unknown, target }) {
  return (
    <div aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 4px', fontSize: 13 }}>
      {rows.length > 0 && (
        <>
          <span style={{ color: PALETTE.muted }}>Sera enregistré pour <strong style={{ color: PALETTE.ink }}>{target}</strong></span>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {rows.map((r) => (
              <li key={r.id} className="vf-tabular" style={{ background: PALETTE.deepSoft, borderRadius: 999, padding: '6px 12px' }}>
                <span style={{ color: PALETTE.deep }}>{r.label}</span> <strong>{r.value}</strong>
                {r.replaces && <s style={{ color: PALETTE.muted, marginLeft: 6 }} aria-label={`remplace ${r.replaces}`}>{r.replaces}</s>}
              </li>
            ))}
          </ul>
        </>
      )}
      {unknown.length > 0 && <span style={{ color: PALETTE.warn }}>Ignoré : {unknown.join(', ')}. Précise la mesure ou vérifie la valeur.</span>}
      {rows.length === 0 && unknown.length === 0 && <span style={{ color: PALETTE.muted }}>Exemples : dormi 7h20, vfc 48, 140 g de prot, 8200 pas, resto, hier 2100 kcal.</span>}
    </div>
  );
}
