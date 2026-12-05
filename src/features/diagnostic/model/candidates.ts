import type { SourceId } from './rig';
import { frameIds, labelSources, seatIds, sourceKind } from './rig';

export type Candidate = { id: string; label: string; sources: readonly SourceId[]; kind: 'single' | 'pair' };

const sourceIds: readonly SourceId[] = [...seatIds, ...frameIds];

/** 固定次序：甲至丁字块在前，四个锁框在后。 */
function ordered(sources: readonly SourceId[]) {
  return [...sources].sort((a, b) => {
    const blockA = sourceKind(a) === 'block' ? 0 : 1;
    const blockB = sourceKind(b) === 'block' ? 0 : 1;
    return blockA - blockB || sourceIds.indexOf(a) - sourceIds.indexOf(b);
  });
}
function make(sources: readonly SourceId[]): Candidate {
  const orderedSources = ordered(sources);
  return {
    id: orderedSources.join('+'), label: labelSources(orderedSources),
    sources: orderedSources, kind: sources.length === 2 ? 'pair' : 'single',
  };
}

/** 一台印框的候选解释：单处 8 条、两处 28 条。 */
export const candidates: readonly Candidate[] = [
  ...sourceIds.map(source => make([source])),
  ...sourceIds.flatMap((a, i) => sourceIds.slice(i + 1).map(b => make([a, b]))),
];

export const candidateById = (id: string) => candidates.find(item => item.id === id);
export const mentionedSources = (id: string): SourceId[] => id.split('+') as SourceId[];
export const candidateLabel = (id: string) => candidateById(id)?.label ?? id;
