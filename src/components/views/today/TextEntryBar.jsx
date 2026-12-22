import { ArrowUp } from 'lucide-react';
import { PALETTE } from '../../../constants/config.js';
import { addDays, fmtFr, toKey } from '../../../utils/dateUtils.js';
import TextEntryPreview from './TextEntryPreview.jsx';

const targetLabel = (key) => {
  const today = toKey(new Date());
  if (key === today) return 'aujourd’hui';
  return key === addDays(today, -1) ? 'hier' : fmtFr(key);
};

/**
 * Saisie en une phrase, tapée ou dictée au micro du clavier. L'aperçu montre
 * exactement ce qui sera écrit, et sur quel jour ; rien n'est enregistré avant
 * la validation. 16 px au champ : en dessous, iOS zoome à la mise au point.
 */
export default function TextEntryBar({ entry }) {
  const { text, setText, rows, unknown, targetKey, canSave, save, message } = entry;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} style={{ background: PALETTE.surface, borderRadius: 24, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done" autoComplete="off"
          aria-label="Saisir en une phrase" placeholder="76,5 kg, score 82, 1850 kcal"
          className="vf-body vf-field"
          style={{ flex: 1, minWidth: 0, minHeight: 48, padding: '0 14px', borderRadius: 16, border: 'none', background: PALETTE.bg, color: PALETTE.ink, fontSize: 16 }}
        />
        <button type="submit" disabled={!canSave} aria-label="Enregistrer la phrase" className="vf-press"
          style={{ width: 48, height: 48, borderRadius: 16, border: 'none', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: canSave ? 'pointer' : 'default', background: canSave ? PALETTE.deep : PALETTE.surfaceRaised, color: canSave ? PALETTE.inkSoft : PALETTE.muted }}>
          <ArrowUp size={22} strokeWidth={3} />
        </button>
      </div>
      {text.trim() !== '' && <TextEntryPreview rows={rows} unknown={unknown} target={targetLabel(targetKey)} />}
      <div role="status" style={{ fontSize: 13, color: message ? PALETTE.deep : PALETTE.muted, padding: '0 4px', display: text.trim() === '' ? 'block' : 'none' }}>
        {message ?? 'Tape ou dicte tes mesures, dans l’ordre que tu veux.'}
      </div>
    </form>
  );
}
