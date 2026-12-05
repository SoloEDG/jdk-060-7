import {
  bandOf, distance, hearingRange, samplePoints, sourceKind, sourcePoints, strikePoints, strikeLabels as strikeLabel, sampleLabels as sampleLabel,
  type SampleId, type SourceId, type StrikeId,
} from './rig';

export const profileIds = ['slow', 'fast', 'two'] as const;
export type PullProfile = (typeof profileIds)[number];
export const neighborIds = ['empty', 'packed', 'wrong'] as const;
export type NeighborId = (typeof neighborIds)[number];

export const profileLabels: Record<PullProfile, string> = { slow: '缓推', fast: '急推', two: '两段推' };
export const profileNotes: Record<PullProfile, string> = {
  slow: '到达差拉开，纸面浅印最清楚',
  fast: '到达差压缩，两响容易并作一响',
  two: '中途停一次杆，折返处另起一记',
};
export const neighborLabels: Record<NeighborId, string> = { empty: '空邻', packed: '满邻', wrong: '错邻' };
export const neighborNotes: Record<NeighborId, string> = {
  empty: '邻位空出，敲声更脆',
  packed: '邻位顶紧，敲声压低',
  wrong: '邻位对调，浅印被挤偏一格',
};
export const bandLabels = { low: '低频', high: '高频' } as const;

export type TrialConfig = { strike: StrikeId; sample: SampleId; profile: PullProfile; neighbor: NeighborId };

export type Component = {
  /** 第几拍到达，越早越近。 */
  arrival: number;
  band: 'low' | 'high';
  level: number;
  /** 锁框谐响不指向具体松动处。 */
  source: SourceId | null;
  resonance?: boolean;
};
export type PaperMark = { kind: 'ghost' | 'skew' | 'echo'; source: SourceId; at: SourceId };
export type Recording = { config: TrialConfig; components: readonly Component[]; marks: readonly PaperMark[] };

export const markLabels: Record<PaperMark['kind'], string> = {
  ghost: '浮印', skew: '框影', echo: '错格浅印',
};
export const markNotes: Record<PaperMark['kind'], string> = {
  ghost: '字块底面虚接，字边发虚',
  skew: '框线一侧压偏',
  echo: '邻座留出残印',
};

const profileArrival: Record<PullProfile, number> = { slow: 1, fast: -1, two: 0 };
const neighborArrival: Record<NeighborId, number> = { empty: -1, packed: 1, wrong: 0 };
const mergeWindow: Record<PullProfile, number> = { slow: 1, fast: 1, two: 2 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const gaps = (config: TrialConfig, source: SourceId) => ({
  strike: distance(strikePoints[config.strike], sourcePoints[source]),
  sample: distance(samplePoints[config.sample], sourcePoints[source]),
});
const audible = (config: TrialConfig, source: SourceId) => {
  const gap = gaps(config, source);
  return gap.strike <= hearingRange && gap.sample <= hearingRange;
};
const arrivalOf = (config: TrialConfig, source: SourceId) => {
  const gap = gaps(config, source);
  return clamp(1 + Math.floor((gap.strike + gap.sample) / 3) + profileArrival[config.profile] + neighborArrival[config.neighbor], 1, 9);
};
const levelOf = (config: TrialConfig, source: SourceId) => {
  const gap = gaps(config, source);
  return 2 + (gap.strike <= 3 ? 1 : 0) + (gap.sample <= 3 ? 1 : 0) + (config.neighbor === 'empty' ? 1 : 0);
};

const seatOrder = ['seat-1', 'seat-2', 'seat-3', 'seat-4'] as const;
const neighborSeat = (id: SourceId): SourceId => {
  const index = seatOrder.indexOf(id as (typeof seatOrder)[number]);
  return seatOrder[index >= seatOrder.length - 1 ? Math.max(0, index - 1) : index + 1];
};
const strikeBand: Record<StrikeId, 'low' | 'high'> = {
  'strike-left': 'low', 'strike-right': 'low', 'strike-top': 'high', 'strike-bottom': 'high',
};
/** 听到任一处锁框松动，敲点都会激起锁框共鸣；不同来源可同成一声，听上去像一个更远而均匀的响峰。 */
const strikeResonance = (config: TrialConfig): Component => ({
  arrival: 3 + (config.profile === 'fast' ? 0 : 1),
  band: strikeBand[config.strike],
  level: 2,
  resonance: true,
  source: null,
});

const blockMarks = (config: TrialConfig, source: SourceId): PaperMark[] => {
  const marks: PaperMark[] = [];
  if (config.profile !== 'fast' && config.neighbor !== 'packed') marks.push({ kind: 'ghost', source, at: source });
  if (config.neighbor === 'wrong') marks.push({ kind: 'echo', source, at: neighborSeat(source) });
  return marks;
};

/** 模拟一处或两处松动在给定试拉下留下的声振分量与纸面浅印。 */
export function simulate(sources: readonly SourceId[], config: TrialConfig): Recording {
  const heard = sources
    .filter(source => audible(config, source))
    .map(source => ({ source, arrival: arrivalOf(config, source), level: levelOf(config, source), band: bandOf(source) }))
    .sort((a, b) => a.arrival - b.arrival || (a.band === 'low' ? -1 : 1));

  const components: Component[] = [];
  for (const hit of heard) {
    const merge = components.find(item => item.band === hit.band && Math.abs(item.arrival - hit.arrival) <= mergeWindow[config.profile]);
    if (merge) {
      merge.arrival = Math.max(merge.arrival, hit.arrival) + 1;
      merge.level = Math.min(6, Math.max(merge.level, hit.level));
    } else {
      components.push({ ...hit });
    }
  }
  const heardFrames = heard.filter(hit => sourceKind(hit.source) === 'frame');
  if (heardFrames.length) components.push(strikeResonance(config));
  components.sort((a, b) => a.arrival - b.arrival || (a.band === 'low' ? -1 : 1));

  const marks = heard.flatMap(hit => sourceKind(hit.source) === 'block' ? blockMarks(config, hit.source) : []);
  if (heardFrames.length && config.profile !== 'slow') {
    // 框影落在最靠近敲点的一段：不同段的共鸣会留下同一道框影。
    const segment = heardFrames.reduce((best, hit) =>
      distance(strikePoints[config.strike], sourcePoints[hit.source]) < distance(strikePoints[config.strike], sourcePoints[best.source]) ? hit : best).source;
    marks.push({ kind: 'skew', source: segment, at: segment });
  }
  return { config, components, marks };
}

export const sameConfig = (a: TrialConfig, b: TrialConfig) =>
  a.strike === b.strike && a.sample === b.sample && a.profile === b.profile && a.neighbor === b.neighbor;

export const configLabel = (config: TrialConfig) =>
  `${strikeLabel[config.strike]} · ${sampleLabel[config.sample]}拾振 · ${profileLabels[config.profile]} · ${neighborLabels[config.neighbor]}`;
export const levelWord = (level: number) => level <= 3 ? '轻' : level <= 4 ? '中' : '响';
export const describeComponent = (item: Component) =>
  `${item.arrival}拍·${bandLabels[item.band]}·${levelWord(item.level)}${item.resonance ? '·框鸣' : ''}`;
