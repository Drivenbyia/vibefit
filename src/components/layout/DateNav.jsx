import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PALETTE } from '../../constants/config.js';
import { addDays } from '../../utils/dateUtils.js';

const navButtonStyle = {
  background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 12,
  cursor: 'pointer', color: PALETTE.ink, display: 'flex', flexShrink: 0,
  minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center',
};

const dayLabel = (key, today) => {
  if (key === today) return 'Aujourd’hui';
  if (key === addDays(today, -1)) return 'Hier';
  return new Date(`${key}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

/**
 * Navigation de l'en-tête : les flèches changent de SEMAINE, la bande
 * (`WeekStrip`) choisit le jour. Un tap sur la date ramène à aujourd'hui.
 * On n'avance pas au-delà d'aujourd'hui.
 */
export default function DateNav({ dateKey, setDateKey, today }) {
  const next = addDays(dateKey, 7);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
      <button type="button" onClick={() => setDateKey(addDays(dateKey, -7))} style={navButtonStyle} aria-label="Semaine précédente">
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        onClick={() => setDateKey(today)}
        className="vf-body"
        aria-label={`${dayLabel(dateKey, today)} — revenir à aujourd’hui`}
        style={{
          minHeight: 44, minWidth: 104, padding: '0 6px', background: 'transparent', border: 'none',
          color: PALETTE.ink, fontSize: 15, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
        }}
      >
        {dayLabel(dateKey, today)}
      </button>
      <button type="button" disabled={dateKey >= today} onClick={() => setDateKey(next > today ? today : next)}
        style={{ ...navButtonStyle, opacity: dateKey >= today ? 0.35 : 1 }} aria-label="Semaine suivante">
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
