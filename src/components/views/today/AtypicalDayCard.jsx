import { memo } from 'react';
import { Utensils } from 'lucide-react';
import { PALETTE } from '../../../constants/config.js';
import Card from '../../ui/Card.jsx';
import Pill from '../../ui/Pill.jsx';

/**
 * Jour atypique — jeûne, gros restaurant, écart. Repère publié dans l'export
 * pour le coach ; depuis le 2026-11-30 il ne coupe plus la fenêtre du TDEE.
 * Les données du jour restent comptées : l'apport est réel.
 *
 * `umber` (rampe catégorielle) comme le chantier : ce marquage qualifie la
 * nature du jour, ce n'est ni un manque ni un dépassement.
 */
function AtypicalDayCard({ atypical, onToggle }) {
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Utensils size={16} color={PALETTE.umber} />
        <div className="vf-body" style={{ fontSize: 14, fontWeight: 700, color: PALETTE.ink, letterSpacing: '0.02em' }}>
          JOUR ATYPIQUE
        </div>
      </div>
      <div style={{ display: 'flex' }}>
        <Pill active={atypical} color={PALETTE.umber} onClick={onToggle}>
          Jeûne · resto · écart
        </Pill>
      </div>
      <div style={{ fontSize: 11, color: PALETTE.muted, marginTop: 6, lineHeight: 1.4 }}>
        Signalé au coach dans l’export. Tes saisies restent comptées dans le
        TDEE : continue de te peser le lendemain.
      </div>
    </Card>
  );
}

export default memo(AtypicalDayCard);
