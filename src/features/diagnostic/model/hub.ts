import { simulate, type Recording, type TrialConfig } from './acoustics';
import type { Candidate } from './candidates';
import { configKey, signature, soundSignature } from './inference';

/** 敲点 × 拾振位 × 推杆 × 邻块的全部组合。 */
export function trialOptions(strikes: readonly TrialConfig['strike'][], samples: readonly TrialConfig['sample'][]) {
  const options: TrialConfig[] = [];
  for (const strike of strikes) for (const sample of samples)
    for (const profile of ['slow', 'fast', 'two'] as const) for (const neighbor of ['empty', 'packed', 'wrong'] as const)
      options.push({ strike, sample, profile, neighbor });
  return options;
}

/** 同时符合声振与纸面的候选。 */
export const survivorsFrom = (board: readonly Recording[], pool: readonly Candidate[]) =>
  pool.filter(candidate => board.every(reading => signature(simulate(candidate.sources, reading.config)) === signature(reading)));

/** 声振本身就分不开的候选。 */
export const soundSurvivorsFrom = (board: readonly Recording[], pool: readonly Candidate[]) =>
  pool.filter(candidate => board.every(reading => soundSignature(simulate(candidate.sources, reading.config)) === soundSignature(reading)));

export type Plan = { config: TrialConfig; groups: number; split: number; fresh: boolean };

/** 给仍存候选排下一手：分组最多、最大一组最小；同分时优先没试过的组合。 */
export function recommendTrials(survivors: readonly Candidate[], board: readonly Recording[], options: readonly TrialConfig[]): Plan[] {
  if (survivors.length <= 1) return [];
  return options
    .map(config => {
      const buckets = new Map<string, number>();
      for (const candidate of survivors) {
        const key = signature(simulate(candidate.sources, config));
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
      return {
        config,
        groups: buckets.size,
        split: Math.max(...[...buckets.values()]),
        fresh: !board.some(reading => configKey(reading.config) === configKey(config)),
      };
    })
    .sort((a, b) => b.groups - a.groups || a.split - b.split || Number(b.fresh) - Number(a.fresh));
}
