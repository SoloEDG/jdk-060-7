export type Point = readonly [number, number];

export const seatIds = ['seat-1', 'seat-2', 'seat-3', 'seat-4'] as const;
export type SeatId = (typeof seatIds)[number];
export const frameIds = ['frame-left', 'frame-right', 'frame-top', 'frame-bottom'] as const;
export type FrameId = (typeof frameIds)[number];
export type SourceId = SeatId | FrameId;

export const strikeIds = ['strike-left', 'strike-right', 'strike-top', 'strike-bottom'] as const;
export type StrikeId = (typeof strikeIds)[number];
/** 四个座位各设一处可采样拾振位。 */
export const sampleIds = ['seat-1', 'seat-2', 'seat-3', 'seat-4'] as const;
export type SampleId = (typeof sampleIds)[number];

/** 印框平面坐标：横向 0–10，纵向 0–6。 */
export const strikePoints: Record<StrikeId, Point> = {
  'strike-left': [0, 3], 'strike-right': [10, 3], 'strike-top': [5, 0], 'strike-bottom': [5, 6],
};
export const sourcePoints: Record<SourceId, Point> = {
  'seat-1': [2, 3], 'seat-2': [4, 3], 'seat-3': [6, 3], 'seat-4': [8, 3],
  'frame-left': [0, 3], 'frame-right': [10, 3], 'frame-top': [5, 0], 'frame-bottom': [5, 6],
};
export const samplePoints: Record<SampleId, Point> = {
  'seat-1': [2, 3], 'seat-2': [4, 3], 'seat-3': [6, 3], 'seat-4': [8, 3],
};

export const seatLabels: Record<SeatId, string> = {
  'seat-1': '甲座', 'seat-2': '乙座', 'seat-3': '丙座', 'seat-4': '丁座',
};
export const frameLabels: Record<FrameId, string> = {
  'frame-left': '左段锁框', 'frame-right': '右段锁框', 'frame-top': '上段锁框', 'frame-bottom': '下段锁框',
};
export const frameShort: Record<FrameId, string> = {
  'frame-left': '左', 'frame-right': '右', 'frame-top': '上', 'frame-bottom': '下',
};
export const strikeLabels: Record<StrikeId, string> = {
  'strike-left': '敲左端', 'strike-right': '敲右端', 'strike-top': '敲上沿', 'strike-bottom': '敲下沿',
};
export const strikeNote: Record<StrikeId, string> = {
  'strike-left': '近左框与甲乙座', 'strike-right': '近右框与丙丁座',
  'strike-top': '近上框与丙丁座', 'strike-bottom': '近下框与甲乙座',
};
export const sampleLabels: Record<SampleId, string> = {
  'seat-1': '甲座', 'seat-2': '乙座', 'seat-3': '丙座', 'seat-4': '丁座',
};

export const isSeat = (id: SourceId): id is SeatId => seatIds.includes(id as SeatId);
export const isFrame = (id: SourceId): id is FrameId => frameIds.includes(id as FrameId);
export const sourceKind = (id: SourceId) => isSeat(id) ? 'block' as const : 'frame' as const;
export const sourceLabel = (id: SourceId) => isSeat(id) ? `${seatLabels[id]}字块` : frameLabels[id as FrameId];
export const labelSources = (sources: readonly SourceId[]) => sources.map(sourceLabel).join(' + ');
export const sourceLabels: Record<SourceId, string> = {
  'seat-1': '甲座', 'seat-2': '乙座', 'seat-3': '丙座', 'seat-4': '丁座',
  'frame-left': '左框', 'frame-right': '右框', 'frame-top': '上框', 'frame-bottom': '下框',
};
export const sourceSerial = (id: SourceId) => isSeat(id) ? `字-0${seatIds.indexOf(id) + 1}` : `框-${frameShort[id as FrameId]}`;

/** 近左半与左右框偏低频；右半与上下框偏高频。 */
export const bandOf = (id: SourceId): 'low' | 'high' =>
  id === 'seat-1' || id === 'seat-2' || id === 'frame-left' || id === 'frame-right' ? 'low' : 'high';

export function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** 敲点与拾振位都落在此半径内，才听得见该处松动。 */
export const hearingRange = 7;

export const allSources: readonly SourceId[] = [...seatIds, ...frameIds];

/** 本坊固定待查的一处松动：甲座字块与左段锁框同时作用。 */
export const trueCause: readonly SourceId[] = ['seat-1', 'frame-left'];

/** 上沿或下沿 × 乙座或丙座，敲点与拾振位才能覆盖全框八处。 */
export const isFullCoverage = (strike: StrikeId, sample: SampleId) =>
  allSources.every(source =>
    distance(strikePoints[strike], sourcePoints[source]) <= hearingRange &&
    distance(samplePoints[sample], sourcePoints[source]) <= hearingRange);
