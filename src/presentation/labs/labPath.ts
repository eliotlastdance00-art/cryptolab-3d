import type { LabId } from '@application/index';

/** The lab's route. Links shared before must keep working, so it depends on the id alone. */
export const labPath = (id: LabId): string => `/lab/${id}`;
