import type { Section } from '@application/index';
import type { MessageKey } from '../i18n';

/**
 * What a learner can do after a section. It describes the labs that exist, so a
 * section gets its goal together with its first lab; a test checks none is missing.
 */
export const SECTION_GOALS: Partial<Readonly<Record<Section, MessageKey>>> = {
  logic: 'section.logic.goal',
  numbers: 'section.numbers.goal',
  shapes: 'section.shapes.goal',
  cryptography: 'section.cryptography.goal',
};
