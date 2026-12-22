import { memo } from 'react';
import { PALETTE } from '../../../constants/config.js';
import { STRENGTH, PATTERN_MIN_DAYS } from '../../../utils/patterns.js';
import Card from '../../ui/Card.jsx';
import PatternRow from './PatternRow.jsx';

const emptyText = (tested) => (tested === 0
  ? `Il faut au moins ${PATTERN_MIN_DAYS} jours où deux mesures se croisent. Continue la saisie, la recherche se fait seule.`
  : `${tested} croisements testés sur 90 jours, aucun lien assez net pour être montré.`);

/**
 * Liens trouvés entre les mesures. `solidOnly` + `onOpen` : version d'Aujourd'hui,
 * le lien net le plus fort (jamais une simple piste) et un renvoi vers la Semaine, où la liste et ses réserves
 * complètes se lisent.
 */
function PatternsCard({ patterns, solidOnly = false, onOpen = null }) {
  const { found, solid, tested } = patterns;
  const shown = solidOnly ? solid.slice(0, 1) : found;
  return (
    <Card>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {shown.length === 0 && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{emptyText(tested)}</p>}
        {shown.map((p) => <PatternRow key={p.id} title={p.title} low={p.low} high={p.high} note={p.note} solid={p.strength === STRENGTH.SOLID} />)}
        {onOpen ? (
          <button type="button" onClick={onOpen} className="vf-body" style={{ minHeight: 44, border: 'none', borderRadius: 14, background: PALETTE.surfaceRaised, color: PALETTE.ink, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            {found.length > 1 ? `Voir les ${found.length} liens trouvés` : 'Voir le détail'}
          </button>
        ) : shown.length > 0 && (
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: PALETTE.muted }}>
            {tested} croisements testés sur 90 jours. Un lien n’est pas une cause, et aucun ne change tes cibles.
          </p>
        )}
      </div>
    </Card>
  );
}

export default memo(PatternsCard);
