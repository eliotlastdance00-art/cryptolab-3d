import type { Checkpoint } from '../checkpoints/Checkpoint';
import type { ShareSchema } from '../share/schema';

export type LabStatus = 'available' | 'planned';

/** Delivery phase: 1 = MVP, 2 = advanced labs. */
export type Phase = 1 | 2;

/** What a lab is about. How hard it is is a separate tag, never a section. */
export type Section =
  'logic' | 'numbers' | 'shapes' | 'change' | 'counting' | 'chance' | 'vectors' | 'cryptography';

/** A lab's place inside its section: where to start, the main idea, the far end. */
export type Difficulty = 'intro' | 'core' | 'deep';

/**
 * Everything the app needs to know about one lab, kept in the lab's own folder.
 * Its words live in the locale files under `lab.<id>.*`, so a manifest stays
 * language-free; its view is found by id in the presentation layer.
 */
export interface LabManifest<Id extends string = string> {
  /** Part of the route, shared links and saved progress: never change it once shipped. */
  readonly id: Id;
  readonly order: number;
  readonly phase: Phase;
  readonly status: LabStatus;
  readonly section: Section;
  readonly difficulty: Difficulty;
  /** Mathematics Subject Classification 2020 code (msc2020.org). */
  readonly msc: string;
  readonly checkpoints: readonly Checkpoint[];
  /**
   * What the lab may put in a shared link. Private keys, nonces and secrets
   * are deliberately absent: a link must never leak them.
   */
  readonly share: ShareSchema;
}

/** Checks a manifest and keeps its id as a literal type, so `LabId` is exact. */
export const defineLab = <const Id extends string>(manifest: LabManifest<Id>): LabManifest<Id> =>
  manifest;
