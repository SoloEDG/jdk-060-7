import type { Recording, TrialConfig } from './acoustics';

export const configKey = (config: TrialConfig) => [config.strike, config.sample, config.profile, config.neighbor].join('/');

/** 声振 + 纸面浅印的完整读数。锁框共鸣在两类读数里都留下同样的一记，所以单凭它抹不掉差异。 */
export const signature = (recording: Recording) => JSON.stringify([
  recording.components.map(item => [item.arrival, item.band, item.level, Boolean(item.resonance)]),
  recording.marks.map(item => [item.at, item.kind]),
]);

/** 只看声振的读数。 */
export const soundSignature = (recording: Recording) => JSON.stringify(
  recording.components.map(item => [item.arrival, item.band, item.level, Boolean(item.resonance)]),
);
