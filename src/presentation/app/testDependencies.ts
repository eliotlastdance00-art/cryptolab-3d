import type { HashVerifier } from '@application/index';
import { FakeMiningEngine } from '../../../tests/fakes/fakeMining';
import { MemoryPreferencesRepository } from '../../../tests/fakes/memoryPreferences';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import type { Dependencies } from './dependencies';

/** In-memory fakes for component tests. */
export function fakeDependencies(over: Partial<Dependencies> = {}): Dependencies {
  const hashVerifier: HashVerifier = { sha256: () => Promise.reject(new Error('not in tests')) };
  return {
    progress: new MemoryProgressRepository(),
    hashVerifier,
    preferences: new MemoryPreferencesRepository(),
    mining: () => new FakeMiningEngine(),
    ...over,
  };
}
