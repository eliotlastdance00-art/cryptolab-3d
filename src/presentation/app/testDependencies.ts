import type { HashVerifier, LabId, ProgressRepository } from '@application/index';
import type { Dependencies } from './dependencies';

/** In-memory fakes for component tests. */
export function fakeDependencies(over: Partial<Dependencies> = {}): Dependencies {
  const saved = new Set<LabId>();
  const progress: ProgressRepository = {
    loadCompleted: () => saved,
    saveCompleted: (s) => s.forEach((x) => saved.add(x)),
  };
  const hashVerifier: HashVerifier = { sha256: () => Promise.reject(new Error('not in tests')) };
  return { progress, hashVerifier, ...over };
}
