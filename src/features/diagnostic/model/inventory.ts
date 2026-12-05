import type { SourceId } from './rig';
import { allSources, isSeat, sourceLabel, sourceSerial } from './rig';

export type Holding = {
  serial: string;
  source: SourceId;
  label: string;
  state: 'installed' | 'spare' | 'removed';
  note: string;
};

const installedNote = (source: SourceId) => isSeat(source) ? '在版原装' : '在框原装';

/** 入坊机件账：八处原装件 + 两件备件。 */
export const initialHoldings = (): Holding[] => [
  ...allSources.map(source => ({
    serial: `${sourceSerial(source)}·原装`, source, label: sourceLabel(source),
    state: 'installed' as const, note: installedNote(source),
  })),
  { serial: '字-01·备件', source: 'seat-1', label: '旧字块一件', state: 'spare', note: '库房件' },
  { serial: '框-左·备件', source: 'frame-left', label: '旧左框一段', state: 'spare', note: '库房件' },
];

export const spareFor = (holdings: readonly Holding[], source: SourceId) =>
  holdings.find(item => item.state === 'spare' && item.source === source);
export const installedFor = (holdings: readonly Holding[], source: SourceId) =>
  holdings.find(item => item.state === 'installed' && item.source === source);
export const removedFor = (holdings: readonly Holding[], source: SourceId) =>
  holdings.find(item => item.state === 'removed' && item.source === source);

export type SwapEntry = { removedSerial: string; addedSerial: string };

/** 把一处原装件换成对号备件：换下件入“待查”，备件转“已装入”。 */
export function swapPart(holdings: readonly Holding[], source: SourceId): { holdings: Holding[]; entry: SwapEntry } | null {
  const installed = installedFor(holdings, source);
  const spare = spareFor(holdings, source);
  if (!installed || !spare) return null;
  return {
    holdings: holdings.map(item =>
      item.serial === installed.serial ? { ...item, state: 'removed' as const, note: '换下待查' }
        : item.serial === spare.serial ? { ...item, state: 'installed' as const, note: '复验用件' }
          : item),
    entry: { removedSerial: installed.serial, addedSerial: spare.serial },
  };
}

/** 退回原装件，备件归库。 */
export function restorePart(holdings: readonly Holding[], source: SourceId): Holding[] {
  const removed = removedFor(holdings, source);
  const installed = installedFor(holdings, source);
  if (!removed || !installed) return [...holdings];
  return holdings.map(item =>
    item.serial === removed.serial ? { ...item, state: 'installed' as const, note: installedNote(source) }
      : item.serial === installed.serial ? { ...item, state: 'spare' as const, note: '库房件' }
        : item);
}
