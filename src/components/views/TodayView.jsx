import { useDayMetrics } from '../../hooks/useDayMetrics.js';
import { useVibeStatus } from '../../hooks/useVibeStatus.js';
import StatusBand from './today/StatusBand.jsx';
import BackupReminderCard from './today/BackupReminderCard.jsx';
import BalanceCard from './today/BalanceCard.jsx';
import MacrosCard from './today/MacrosCard.jsx';
import IntakeCard from './today/IntakeCard.jsx';
import AtypicalDayCard from './today/AtypicalDayCard.jsx';
import ExpenditureCard from './today/ExpenditureCard.jsx';
import WorkoutCard from './today/WorkoutCard.jsx';
import PhaseRestCard from './today/PhaseRestCard.jsx';
import { usePhase } from '../../hooks/usePhase.js';
import { deviceAt } from '../../models/protocol.js';
import InfoActivitiesCard from './today/InfoActivitiesCard.jsx';
import AppleEntryGuide from './today/AppleEntryGuide.jsx';
import { WeightCard, WaistCard } from './today/BodyCards.jsx';
import SleepCard from './today/SleepCard.jsx';
import NotesCard from './today/NotesCard.jsx';
import EntryChecklist from './today/EntryChecklist.jsx';
import { useEntryChecklist } from '../../hooks/useEntryChecklist.js';
import { useDayPlan } from '../../hooks/useDayPlan.js';
import { usePatterns } from '../../hooks/usePatterns.js';
import { useTodayDashboard } from '../../hooks/useTodayDashboard.js';
import HealthImportButton from './today/HealthImportButton.jsx';
import YesterdayGap from './today/YesterdayGap.jsx';
import NowCard from './today/NowCard.jsx';
import TextEntryBar from './today/TextEntryBar.jsx';
import PatternsCard from './week/PatternsCard.jsx';
import TodayWidgets from './today/TodayWidgets.jsx';
import Fold from '../ui/Fold.jsx';
import CardStack from '../ui/CardStack.jsx';
import { PALETTE } from '../../constants/config.js';
import { TONE } from '../../utils/vibeStatus.js';
import { TONES } from './today/statusBandTheme.js';

/**
 * Aujourd'hui (DESIGN.md §3 ter) : d'abord ce qu'il reste à faire
 * (« Maintenant »), puis la saisie (une phrase, ou l'import Santé), les cartes
 * d'état en pile, les widgets et le lien le plus net entre les mesures. Le
 * « + » (monté dans App) enchaîne les mesures manuelles. Les cartes de saisie
 * complètes restent intactes sous « Saisie détaillée ».
 */
export default function TodayView({ dateKey, day, updateDay, targets, stepsTarget, data, onOpenWeek, backup, onExportBackup, setDateKey, onQuickEntry, healthImport, textEntry }) {
  const {
    dt, intake, steps, isMonday, isToday,
    computedKcal, macroDelta, showMacroWarning, showUndereatAlert,
  } = useDayMetrics(dateKey, day, targets, data?.phases);
  const status = useVibeStatus(data, targets);
  const { phase, trainingSuspended } = usePhase(data, dateKey);
  const { items, yesterday, jumpTo } = useEntryChecklist(data, dateKey, day, isToday);
  const { plan, weekGap, usual } = useDayPlan({ data, dateKey, day, dt, targets, isToday });
  const patterns = usePatterns(data);
  const { rings, weightSeries } = useTodayDashboard({ days: data?.days, dateKey, day, dt, stepsTarget });
  const device = deviceAt(dateKey, data?.devices ?? []);
  const statusTone = TONES[status?.tone] ?? TONES[TONE.IDLE];

  return (
    <div style={{ padding: '14px 14px 120px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <NowCard plan={plan} weekGap={weekGap} rings={rings} onPick={onQuickEntry} />
      <TextEntryBar entry={textEntry} />
      {isToday && <HealthImportButton status={healthImport.status} onImport={healthImport.importFromClipboard} compact />}
      <CardStack items={[
        isToday && status && { id: 'status', label: status.headline, tone: statusTone.color, toneSoft: statusTone.bg, node: <StatusBand status={status} onOpenWeek={onOpenWeek} /> },
        isToday && backup?.overdue && { id: 'backup', label: backup.never ? 'Aucune sauvegarde' : 'Sauvegarde à refaire', tone: PALETTE.warn, toneSoft: PALETTE.warnSoft, node: <BackupReminderCard status={backup} onExport={onExportBackup} /> },
        yesterday && { id: 'yesterday', label: 'Hier à compléter', tone: PALETTE.warn, toneSoft: PALETTE.warnSoft, node: <YesterdayGap yesterday={yesterday} onOpen={() => setDateKey(yesterday.key)} /> },
      ].filter(Boolean)} />
      <TodayWidgets day={day} dt={dt} weightSeries={weightSeries} usual={usual} isToday={isToday} onPick={onQuickEntry} />
      {isToday && patterns.solid.length > 0 && <PatternsCard patterns={patterns} solidOnly onOpen={onOpenWeek} />}
      <Fold title="Saisie détaillée" hint={isMonday ? 'tour de taille du lundi, macros, séance, notes' : 'jour atypique, macros, séance, notes'}>
        <EntryChecklist items={items} isToday={isToday} yesterday={null} onJump={jumpTo} onOpenYesterday={() => {}} />
        <AtypicalDayCard atypical={!!day.atypical} onToggle={() => updateDay({ atypical: !day.atypical })} />
        <BalanceCard intake={intake} target={dt.kcal} />
        <MacrosCard day={day} dt={dt} intake={intake} computedKcal={computedKcal} macroDelta={macroDelta} showMacroWarning={showMacroWarning} />
        <div id="entry-intake"><IntakeCard day={day} updateDay={updateDay} intake={intake} showUndereatAlert={showUndereatAlert} /></div>
        <div id="entry-steps"><ExpenditureCard day={day} updateDay={updateDay} steps={steps} stepsTarget={stepsTarget} showHeavyWork={!trainingSuspended} derivedStepsSource={device} /></div>
        {trainingSuspended
          ? <PhaseRestCard label={phase.label ?? phase.type} stepsTarget={stepsTarget} />
          : <WorkoutCard day={day} updateDay={updateDay} />}
        <InfoActivitiesCard activities={day.infoActivities} />
        <div id="entry-weight"><WeightCard day={day} updateDay={updateDay} scaleResolutionKg={data?.scaleResolutionKg} /></div>
        {(isMonday || day.waist) && <WaistCard day={day} updateDay={updateDay} isMonday={isMonday} />}
        {device === 'apple_watch' && <AppleEntryGuide />}
        <div id="entry-sleep"><SleepCard day={day} updateDay={updateDay} /></div>
        <NotesCard day={day} updateDay={updateDay} />
      </Fold>
    </div>
  );
}
