import { configLabel, describeComponent, sameConfig, simulate, type Recording, type TrialConfig } from './acoustics';
import { candidateById, candidates, mentionedSources } from './candidates';
import { installedFor, initialHoldings, restorePart, spareFor, swapPart, type Holding } from './inventory';
import type { JournalEntry } from './journal';
import { recommendTrials, survivorsFrom, soundSurvivorsFrom } from './hub';
import { trueCause, type SourceId } from './rig';

/** 一案只留给六杆试拉。 */
export const pullBudget = 6;

export type CaseState = {
  readings: readonly Recording[];
  survivors: readonly string[];
  diagnosis: string | null;
  holdings: readonly Holding[];
  journal: readonly JournalEntry[];
  swapped: readonly SourceId[];
  verified: boolean;
  closed: boolean;
  lastVerdict: Verdict | null;
};

export type Verdict = { tone: 'quiet' | 'partial' | 'confirmed' | 'mismatch'; message: string };

const readingLine = (reading: Recording) => reading.components.length
  ? reading.components.map(describeComponent).join(' / ') + (reading.marks.length ? `；浅印 ${reading.marks.length} 处` : '；无浅印')
  : '无响峰、无浅印';

export const beginCase = (): CaseState => ({
  readings: [], survivors: candidates.map(item => item.id), diagnosis: null,
  holdings: initialHoldings(), journal: [], swapped: [], verified: false, closed: false, lastVerdict: null,
});

export const pullsLeft = (state: CaseState) => Math.max(0, pullBudget - state.readings.length);

/** 拉起一次试拉，复录本坊真实松动的声振与纸面浅印。 */
export function pullTrial(state: CaseState, config: TrialConfig): CaseState {
  if (state.closed || state.diagnosis || pullsLeft(state) === 0) return state;
  const reading = simulate(trueCause, config);
  const board = [...state.readings, reading];
  const exact = survivorsFrom(board, candidates);
  const sound = soundSurvivorsFrom(board, candidates);
  const entry: JournalEntry = {
    kind: 'trial', label: `试拉 · ${configLabel(config)}`,
    reading: readingLine(reading), exact: exact.length, sound: sound.length,
  };
  const exhausted = board.length >= pullBudget;
  const verdict: Verdict = reading.components.length === 0
    ? { tone: 'quiet', message: exhausted ? '这一拉没有响峰，纸面也无浅印；试拉次数已用尽，另立新案或就此判断。' : '这一拉没有响峰，纸面也无浅印。换敲点或拾振位再试。' }
    : exact.length === 1
      ? { tone: 'confirmed', message: `只有「${candidateById(exact[0].id)?.label}」同时符合声振与纸面读数，可以定因。` }
      : exact.length === 0
        ? { tone: 'mismatch', message: '这组读数与现有候选都对不上。记下读数，另换组合。' }
        : { tone: 'partial', message: `声振同响的有 ${sound.length} 条，纸面读完后仍存 ${exact.length} 条候选。` };
  return { ...state, readings: board, survivors: exact.map(item => item.id), journal: [...state.journal, entry], lastVerdict: verdict };
}

export const canDiagnose = (state: CaseState) => !state.closed && !state.diagnosis && state.survivors.length === 1;

export function diagnose(state: CaseState, basis: string): CaseState {
  if (!canDiagnose(state)) return state;
  const id = state.survivors[0];
  const entry: JournalEntry = { kind: 'diagnosis', label: `定因 · ${candidateById(id)?.label}`, basis };
  return { ...state, diagnosis: id, journal: [...state.journal, entry], lastVerdict: null };
}

export const canSwap = (state: CaseState, source: SourceId) =>
  Boolean(!state.closed && state.diagnosis && mentionedSources(state.diagnosis).includes(source)
    && installedFor(state.holdings, source) && spareFor(state.holdings, source));

/** 换件只在诊断点名该处、库存里有对号备件时成立。 */
export function swap(state: CaseState, source: SourceId): CaseState {
  if (!canSwap(state, source)) return state;
  const result = swapPart(state.holdings, source);
  if (!result) return state;
  const entry: JournalEntry = {
    kind: 'swap', label: `换件 · ${sourceLabelOf(source)}`,
    detail: `换下 ${result.entry.removedSerial}，装入 ${result.entry.addedSerial}；件号入账。`,
  };
  return { ...state, holdings: result.holdings, swapped: [...state.swapped, source], verified: false, journal: [...state.journal, entry], lastVerdict: null };
}

const sourceLabelOf = (source: SourceId) => candidateById(source)?.label ?? source;

export function restore(state: CaseState, source: SourceId): CaseState {
  if (state.closed || !state.swapped.includes(source)) return state;
  return {
    ...state, holdings: restorePart(state.holdings, source),
    swapped: state.swapped.filter(item => item !== source), verified: false,
    journal: [...state.journal, { kind: 'swap', label: `退回 · ${sourceLabelOf(source)}`, detail: '原装件装回，备件退库。' }],
  };
}

/** 复验必须换一组没试过的试拉，不能拿定因那一杆自证。 */
export const canVerify = (state: CaseState, config: TrialConfig) =>
  Boolean(!state.closed && pullsLeft(state) > 0 && state.diagnosis && state.swapped.length > 0
    && !isTried(state, config));

/** 复验：换掉点名件后，以另一组试拉确认不再有响峰与浅印。 */
export function verifyTrial(state: CaseState, config: TrialConfig): CaseState {
  if (!canVerify(state, config)) return state;
  const remaining = mentionedSources(state.diagnosis as string).filter(source => !state.swapped.includes(source));
  const reading = simulate(remaining, config);
  const passed = reading.components.length === 0 && reading.marks.length === 0;
  const entry: JournalEntry = {
    kind: 'verify', label: `复验 · ${passed ? '静音' : '仍有响'}`,
    detail: `${configLabel(config)}：${readingLine(reading)}`,
    passed,
  };
  return {
    ...state, verified: passed, readings: [...state.readings, reading],
    journal: [...state.journal, entry], lastVerdict: null,
  };
}

export const canClose = (state: CaseState) =>
  Boolean(!state.closed && state.diagnosis && state.verified
    && mentionedSources(state.diagnosis).every(source => state.swapped.includes(source)));

export function closeCase(state: CaseState): CaseState {
  if (!canClose(state)) return state;
  return {
    ...state, closed: true,
    journal: [...state.journal, { kind: 'closed', label: '结案', detail: '读、换、验三关齐备，处置依据可核。' }],
    lastVerdict: null,
  };
}

export const resetCase = (): CaseState => ({
  ...beginCase(),
  journal: [{ kind: 'reset', label: '另立新案', detail: '旧读数清空，库存由库房复位。' }],
});

export const candidatesSurviving = (state: CaseState) => candidates.filter(item => state.survivors.includes(item.id));

/** 下一手的建议：先按现存候选分开，再避开已试组合；换件后另荐复验组合。 */
export function recommendedTrials(state: CaseState, options: readonly TrialConfig[], limit = 4) {
  if (state.closed) return [];
  const untried = options.filter(option => !state.readings.some(reading => sameConfig(reading.config, option)));
  if (state.diagnosis && state.swapped.length > 0) {
    return untried.slice(0, limit).map(config => ({ config, groups: 0, split: 0, fresh: true, verify: true }));
  }
  if (state.survivors.length <= 1) return [];
  return recommendTrials(candidatesSurviving(state), state.readings, options)
    .filter(plan => untried.some(option => sameConfig(option, plan.config)))
    .slice(0, limit)
    .map(plan => ({ ...plan, verify: false }));
}

export const triedConfigs = (state: CaseState) => state.readings.map(item => item.config);
export const isTried = (state: CaseState, config: TrialConfig) => state.readings.some(item => sameConfig(item.config, config));

export const caseVerdict = (state: CaseState): Verdict => {
  if (state.lastVerdict) return state.lastVerdict;
  if (state.closed) return { tone: 'confirmed', message: '本案已结，读数与件号都留档可核。' };
  if (state.verified) return { tone: 'confirmed', message: '复验静音。确认点名件均已换下后结案。' };
  if (state.swapped.length) return { tone: 'partial', message: '换件已入账。须用另一组试拉复验，静音才可结案。' };
  if (state.diagnosis) return { tone: 'partial', message: '已定因。换掉点名件后，用另一组试拉复验。' };
  if (state.readings.length) return { tone: 'quiet', message: '继续凑读数：先让声振与纸面把候选收到一条。' };
  return { tone: 'quiet', message: '落第一杆，让声振与纸面留下读数。' };
};
