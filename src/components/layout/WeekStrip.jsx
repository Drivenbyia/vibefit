import { PALETTE } from '../../constants/config.js';
import { addDays, startOfWeek, shortFr, fmtFr } from '../../utils/dateUtils.js';
import { dayChecklist } from '../../utils/dayCompleteness.js';

/**
 * Les 7 jours de la semaine affichée, un appui pour y aller. La jauge sous
 * chaque date dit ce qui est saisi (poids, sommeil, apport, pas) : verte
 * complète, or s'il manque quelque chose un jour passé, neutre aujourd'hui.
 */
export default function WeekStrip({ dateKey, setDateKey, today, days = {} }) {
  const start = startOfWeek(dateKey);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, marginBottom: 12 }}>
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((key) => {
        const items = dayChecklist(days[key]);
        const done = items.filter((item) => item.done).length;
        const on = key === dateKey;
        const future = key > today;
        const color = done === items.length ? PALETTE.deep : key === today ? PALETTE.ink : PALETTE.warn;
        return (
          <button
            key={key} type="button" disabled={future} onClick={() => setDateKey(key)}
            aria-current={on ? 'date' : undefined}
            aria-label={`${fmtFr(key)}${future ? '' : ` : ${done} mesures sur ${items.length}`}`}
            className="vf-press"
            style={{
              minHeight: 58, padding: '7px 0 8px', border: 'none', borderRadius: 14, cursor: future ? 'default' : 'pointer',
              background: on ? PALETTE.ink : 'rgba(21,15,26,.62)', color: on ? PALETTE.inkSoft : PALETTE.ink, opacity: future ? 0.45 : 1,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            }}
          >
            <span className="vf-body" style={{ fontSize: 11, fontWeight: 600 }}>{shortFr(key)}</span>
            <span className="vf-hero vf-tabular" style={{ fontSize: 17, lineHeight: 1.1 }}>{Number(key.slice(8, 10))}</span>
            <span aria-hidden="true" style={{ width: 26, height: 5, borderRadius: 9, overflow: 'hidden', background: on ? PALETTE.muted : PALETTE.line }}>
              <span style={{ display: 'block', height: '100%', width: `${(done / items.length) * 100}%`, background: on && key === today && done < items.length ? PALETTE.inkSoft : color }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
