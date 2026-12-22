import { memo } from 'react';
import { PALETTE } from '../../../constants/config.js';
import { PLAN } from '../../../utils/dayPlan.js';
import { fmtSignedInt } from '../../../utils/format.js';
import ActivityRings from './ActivityRings.jsx';

const TONE = { [PLAN.DONE]: PALETTE.deep, [PLAN.OVER]: PALETTE.alert };

/**
 * « Maintenant » — la première chose de l'écran : ce qu'il reste, dit en une
 * phrase, puis les anneaux qui le montrent. Encre neutre tant que la journée
 * est en cours (un reste n'est pas un manque), vert atteint, corail au-dessus.
 */
function NowCard({ plan, weekGap, rings, onPick }) {
  return (
    <section className="vf-rise" aria-label="Maintenant" style={{ background: PALETTE.surface, borderRadius: 24, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h2 className="vf-hero vf-tabular" style={{ margin: 0, fontSize: 32, lineHeight: 1.1, color: TONE[plan.kind] ?? PALETTE.ink }}>{plan.headline}</h2>
        <p style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.4, color: PALETTE.ink }}>{plan.detail}</p>
      </div>
      <ActivityRings rings={rings} onPick={onPick} />
      {weekGap !== null && (
        <div style={{ fontSize: 13, color: PALETTE.muted }}>
          7 jours précédents : <span className="vf-tabular" style={{ color: PALETTE.ink, fontWeight: 600 }}>{fmtSignedInt(weekGap)} kcal/j</span> par rapport à la cible
        </div>
      )}
    </section>
  );
}

export default memo(NowCard);
