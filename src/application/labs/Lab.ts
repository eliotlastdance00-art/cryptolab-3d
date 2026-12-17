import type { Checkpoint } from '../checkpoints/Checkpoint';
import type { ShareSchema } from '../share/schema';

export type LabStatus = 'available' | 'planned';

/** What a lab is about, in page order. How hard it is is a separate tag, never a section. */
export const SECTIONS = [
  'logic',
  'numbers',
  'shapes',
  'change',
  'counting',
  'chance',
  'vectors',
  'cryptography',
] as const;
export type Section = (typeof SECTIONS)[number];

/** A lab's place inside its section: where to start, the main idea, the far end. */
export type Difficulty = 'intro' | 'core' | 'deep';

/**
 * Everything the app needs to know about one lab, kept in the lab's own folder.
 * Its words live in the locale files under `lab.<id>.*`, so a manifest stays
 * language-free; its view is found by id in the presentation layer.
 */
export interface LabManifest<Id extends string = string, Need extends string = string> {
  /** Part of the route, shared links and saved progress: never change it once shipped. */
  readonly id: Id;
  /** Its place within the section, from 1. */
  readonly order: number;
  readonly status: LabStatus;
  readonly section: Section;
  readonly difficulty: Difficulty;
  /** Labs whose ideas this one uses. Advice for the learner: nothing is locked. */
  readonly needs: readonly Need[];
  /** Mathematics Subject Classification 2020 code (msc2020.org). */
  readonly msc: string;
  readonly checkpoints: readonly Checkpoint[];
  /**
   * What the lab may put in a shared link. Private keys, nonces and secrets
   * are deliberately absent: a link must never leak them.
   */
  readonly share: ShareSchema;
}

/** Checks a manifest and keeps its ids as literal types, so `LabId` is exact. */
export const defineLab = <const Id extends string, const Need extends string = never>(
  manifest: LabManifest<Id, Need>,
): LabManifest<Id, Need> => manifest;
