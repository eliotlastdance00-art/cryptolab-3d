import type { Lab, LabId, Phase } from './Lab';
import { LABS } from './catalog';

export interface LabCatalog {
  readonly labs: readonly Lab[];
  readonly byPhase: ReadonlyMap<Phase, readonly Lab[]>;
}

/** Use case: list labs in learning order, grouped by delivery phase. */
export function getLabCatalog(source: readonly Lab[] = LABS): LabCatalog {
  const labs = [...source].sort((a, b) => a.order - b.order);
  const byPhase = new Map<Phase, Lab[]>();
  for (const lab of labs) {
    const group = byPhase.get(lab.phase) ?? [];
    group.push(lab);
    byPhase.set(lab.phase, group);
  }
  return { labs, byPhase };
}

export function findLab(id: string, source: readonly Lab[] = LABS): Lab | undefined {
  return source.find((lab) => lab.id === (id as LabId));
}
