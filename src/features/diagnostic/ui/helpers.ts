import { candidateById } from '../model/candidates';
import type { Candidate } from '../model/candidates';

export const survivorLabels = (state: { survivors: readonly string[] }): Candidate[] =>
  state.survivors.map(candidateById).filter((item): item is Candidate => Boolean(item));
