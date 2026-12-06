import { memo } from 'react';
import { PALETTE } from '../../../constants/config.js';
import { TDEE_CHECK } from '../../../utils/plausibility.js';
import { discordanceLabel } from '../../../utils/trendUncertainty.js';
import { fmtDayMonth } from '../../../utils/format.js';

const fr = (n) => Math.round(n).toLocaleString('fr-FR');

function Reading({ reading }) {
  const { windowSize, windowStart, windowEnd, tdee, ci95, checkStatus } = reading;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="vf-tabular" style={{ fontSize: 20, fontWeight: 900, color: PALETTE.ink }}>
        ~{fr(tdee)}
        <span style={{ fontSize: 11, fontWeight: 500, color: PALETTE.muted, marginLeft: 4 }}>
          {ci95 != null ? `(±${fr(ci95)})` : ''}
        </span>
      </div>
      <div style={{ fontSize: 11, color: PALETTE.muted, lineHeight: 1.4 }}>
        {windowSize} j · du {fmtDayMonth(windowStart)} au {fmtDayMonth(windowEnd)}
        {ci95 != null && <><br />entre {fr(tdee - ci95)} et {fr(tdee + ci95)}</>}
      </div>
      {checkStatus === TDEE_CHECK.IMPLAUSIBLE && (
        <div style={{ fontSize: 11, fontWeight: 700, color: PALETTE.warn, marginTop: 2 }}>hors plage plausible</div>
      )}
    </div>
  );
}

/**
 * Deux fenêtres qui se contredisent (décision du 2026-12-06) : aucun TDEE
 * adopté, les deux lectures côte à côte, cibles inchangées.
 */
function TdeeDiscordance({ discordance }) {
  return (
    <div role="status">
      <div style={{ fontSize: 12, fontWeight: 700, color: PALETTE.warn, marginBottom: 8 }}>
        {discordanceLabel(discordance)}
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <Reading reading={discordance.short} />
        <Reading reading={discordance.long} />
      </div>
      <div style={{ fontSize: 11, color: PALETTE.muted, marginTop: 10, lineHeight: 1.5 }}>
        Aucun TDEE adopté : cibles inchangées, pas de recalibration.
      </div>
    </div>
  );
}

export default memo(TdeeDiscordance);
