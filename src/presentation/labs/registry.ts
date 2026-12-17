import type { LabId } from '@application/index';
import type { LabView } from './defineView';

/** Every lab folder's `view.ts`, found at build time: a new lab needs no line here. */
const FILES = import.meta.glob<LabView>('./*/view.ts', { eager: true, import: 'default' });

export const LAB_VIEWS: Readonly<Partial<Record<LabId, LabView['component']>>> = Object.fromEntries(
  Object.values(FILES).map((view) => [view.id, view.component]),
);
