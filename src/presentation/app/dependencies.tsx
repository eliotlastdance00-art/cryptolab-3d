import { createContext, useContext, type ReactNode } from 'react';
import type {
  ComputeEngine,
  HashVerifier,
  MiningEngine,
  PreferencesRepository,
  ProgressRepository,
} from '@application/index';

export interface Dependencies {
  readonly progress: ProgressRepository;
  readonly hashVerifier: HashVerifier;
  readonly preferences: PreferencesRepository;
  /** Both are created on first use: Web Workers start only when a learner needs them. */
  readonly compute: () => ComputeEngine;
  readonly mining: () => MiningEngine;
}

const DependenciesContext = createContext<Dependencies | null>(null);

export function DependenciesProvider({
  value,
  children,
}: {
  value: Dependencies;
  children: ReactNode;
}) {
  return <DependenciesContext.Provider value={value}>{children}</DependenciesContext.Provider>;
}

export function useDependencies(): Dependencies {
  const deps = useContext(DependenciesContext);
  if (!deps) throw new Error('DependenciesProvider is missing');
  return deps;
}
