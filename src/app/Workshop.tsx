import { useEffect, useReducer, useState } from 'react';
import { CluePanel, chapters } from '../features/clues';
import { SortCase, getSort, sorts } from '../features/inventory';
import { PlatePanel } from '../features/layout';
import { PressPanel } from '../features/press';
import { ProgressTrack, writeArchive } from '../features/progress';
import {
  DiagnosticPanel, caseVerdict, closeCase, diagnose, pullTrial, readCase, recommendedTrials,
  resetCase, restore, sampleIds, strikeIds, swap, trialOptions, verifyTrial, writeCase,
} from '../features/diagnostic';
import type { PlateCommand, PressCommand } from '../shared/commands';
import { WorkshopHeader } from './WorkshopHeader';
import { routeAction, startSession } from './session';
import type { TrialConfig } from '../features/diagnostic';

export function Workshop() {
  const [state, dispatch] = useReducer(routeAction, undefined, startSession);
  const [slot, selectSlot] = useState(0);
  const [sort, selectSort] = useState<string | null>(null);
  const [archived, setArchived] = useState<string | null>(null);
  const [diagnostic, setDiagnostic] = useState(readCase);
  const [trial, setTrial] = useState<TrialConfig>({ strike: 'strike-top', sample: 'seat-2', profile: 'slow', neighbor: 'empty' });
  const [diagOpen, setDiagOpen] = useState(true);
  const chapter = chapters[state.chapter];
  const archiveSheet = state.milestones.find(item => item.chapterId === archived)?.sheet;
  const finished = state.milestones.some(item => item.chapterId === chapter.id);
  const full = state.milestones.length === chapters.length;

  useEffect(() => { writeArchive(state.milestones); }, [state.milestones]);
  useEffect(() => { writeCase(diagnostic); }, [diagnostic]);

  function routePlate(command: PlateCommand) {
    setArchived(null);
    if (command.type === 'swap') selectSlot(command.to);
    if (command.type === 'clear') selectSort(null);
    dispatch({ type: 'plate', command });
  }

  function chooseSlot(index: number) {
    selectSlot(index);
    if (sort && !state.plate[index]) {
      routePlate({ type: 'place', sortId: sort, slot: index });
      selectSort(null);
    }
  }

  const trialPath = trialOptions(strikeIds, sampleIds);
  const survivorPlans = recommendedTrials(diagnostic, trialPath);
  function diagnosisBasis(value: typeof diagnostic) {
    const readings = value.readings.length;
    return readings === 1
      ? '第一拉的声振与纸面已只剩一条相符的候选。'
      : `${readings} 拉的声振与纸面合并后，只余一条相符的候选。`;
  }

  function routePress(command: PressCommand) {
    setArchived(null);
    dispatch({ type: 'press', command });
  }

  function enter(index: number) {
    if (index === state.chapter) return;
    selectSlot(0);
    selectSort(null);
    setArchived(null);
    dispatch({ type: 'enter', index });
  }

  return <main className="workshop">
    <WorkshopHeader chapter={chapter} index={state.chapter} finished={finished} />
    <DiagnosticPanel state={diagnostic} config={trial} setConfig={setTrial}
      plans={survivorPlans} verdict={caseVerdict(diagnostic)}
      onPull={() => setDiagnostic(value => pullTrial(value, trial))}
      onDiagnose={() => setDiagnostic(value => diagnose(value, diagnosisBasis(value)))}
      onSwap={source => setDiagnostic(value => swap(value, source))}
      onRestore={source => setDiagnostic(value => restore(value, source))}
      onVerify={() => setDiagnostic(value => verifyTrial(value, trial))}
      onClose={() => setDiagnostic(value => closeCase(value))}
      onReset={() => setDiagnostic(resetCase())}
      onUsePlan={config => setTrial(config)} open={diagOpen} toggle={() => setDiagOpen(value => !value)} />
    <div className="workbench">
      <aside className="column">
        <CluePanel chapter={chapter} />
        <SortCase plate={state.plate} selected={sort} choose={id => selectSort(sort === id ? null : id)} />
      </aside>
      <div className="column central">
        <PlatePanel plate={state.plate} sorts={sorts} activeSlot={slot} chooseSlot={chooseSlot} command={routePlate} holding={sort !== null} />
        <div className={'receipt ' + (state.result?.passed ? 'passed' : 'neutral')} role="status">
          <strong>{full ? '册匣已解' : state.result?.passed ? '验印通过' : '印坊提示'}</strong>
          <span>{state.result?.message ?? (full ? '三张过关样张已入藏。' : sort ? `已取「${getSort(sort)?.glyph}」，点版面空格放入。` : '每次拉杆都会留下独立样张。依据纸面判断谜句。')}</span>
        </div>
        <ProgressTrack chapters={chapters} milestones={state.milestones} active={state.chapter} enter={enter} viewSheet={setArchived} reviewing={archived} blocked={state.plate.some(Boolean)} />
      </div>
      <PressPanel pressure={state.pressure} ink={state.ink} sheet={archiveSheet ?? state.sheet}
        command={routePress} canPrint={state.plate.some(Boolean)} stale={state.stale && !archiveSheet} viewingArchive={Boolean(archiveSheet)} />
    </div>
  </main>;
}
