import type { CaseState } from '../model/session';
import { beginCase } from '../model/session';

const storageKey = 'typepress-jdk060.diagnostic.v1';

function isCaseState(value: unknown): value is CaseState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<CaseState>;
  return Array.isArray(state.readings) && Array.isArray(state.survivors)
    && Array.isArray(state.holdings) && Array.isArray(state.journal) && Array.isArray(state.swapped)
    && typeof state.verified === 'boolean' && typeof state.closed === 'boolean'
    && (state.diagnosis === null || typeof state.diagnosis === 'string');
}

export function readCase(): CaseState {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) || 'null');
    return isCaseState(parsed) ? parsed : beginCase();
  } catch {
    return beginCase();
  }
}

export function writeCase(state: CaseState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
