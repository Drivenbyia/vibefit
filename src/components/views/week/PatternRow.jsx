import { PALETTE } from '../../../constants/config.js';

function Side({ label, value, days }) {
  return (
    <div style={{ background: PALETTE.bg, borderRadius: 16, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={{ fontSize: 13, color: PALETTE.muted, lineHeight: 1.3 }}>{label}</span>
      <span className="vf-hero vf-tabular" style={{ fontSize: 24, lineHeight: 1.15, marginTop: 'auto' }}>{value}</span>
      <span style={{ fontSize: 12, color: PALETTE.muted }}>moyenne sur {days} j</span>
    </div>
  );
}

/** Un lien : la phrase, sa solidité en toutes lettres, et les deux groupes de jours comparés. */
export default function PatternRow({ title, low, high, note, solid }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.25 }}>{title}</h3>
        <span style={{ fontSize: 13, color: solid ? PALETTE.deep : PALETTE.muted }}>{solid ? 'Lien net' : 'Piste à confirmer, peut être un hasard'}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        <Side label={low.label} value={low.value} days={low.days} />
        <Side label={high.label} value={high.value} days={high.days} />
      </div>
      {note && <span style={{ fontSize: 13, color: PALETTE.muted }}>{note}</span>}
    </div>
  );
}
