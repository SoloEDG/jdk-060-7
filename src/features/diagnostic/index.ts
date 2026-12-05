export { type TrialConfig } from './model/acoustics';
export { trialOptions } from './model/hub';
export { sampleIds, strikeIds } from './model/rig';
export {
  beginCase, pullTrial, diagnose, swap, restore, verifyTrial, closeCase, resetCase,
  caseVerdict, canVerify, pullsLeft, pullBudget, triedConfigs, candidatesSurviving, recommendedTrials, type CaseState, type Verdict,
} from './model/session';
export { readCase, writeCase } from './lib/store';
export { DiagnosticPanel } from './ui/DiagnosticPanel';
