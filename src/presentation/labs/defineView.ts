import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { LabId } from '@application/index';

export interface LabView {
  readonly id: LabId;
  readonly component: LazyExoticComponent<ComponentType>;
}

/** A lab's `view.ts`: names the lab and loads its component only when it is opened. */
export const defineView = (
  id: LabId,
  load: () => Promise<{ default: ComponentType }>,
): LabView => ({ id, component: lazy(load) });
