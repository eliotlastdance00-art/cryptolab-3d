import { bytesFromHex } from '@domain/bytes';
import { toHex } from '@domain/hashing';
import { createHeaderHasher, displayZeroBits, targetFromCompact, targetHex } from '@domain/pow';
import { readPushes } from '@domain/script';
import type { MiningJob } from '../ports/MiningEngine';

/**
 * Chapter 1 of the Bitcoin journey: the genesis block, 3 January 2009.
 * Everything here is real and sourced; the words live in the locale files
 * under `story.genesis.<scene>.*`, so this module stays language-free.
 */
export interface Source {
  readonly label: string;
  readonly url: string;
}

export type GenesisSceneId = 'letter' | 'headline' | 'assemble' | 'mine' | 'witness';

/** What the learner does in a scene (the story waits for it, but never blocks Next). */
export type SceneAction = 'open-letter' | 'decode' | 'assemble' | 'mine' | 'none';

export interface StoryScene {
  readonly id: GenesisSceneId;
  /** The moment the scene shows, as ISO-8601 UTC. */
  readonly at: string;
  readonly action: SceneAction;
  readonly sources: readonly Source[];
}

const MEMPOOL_GENESIS: Source = {
  label: 'mempool.space · block 0',
  url: 'https://mempool.space/api/block/000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f',
};
const MEMPOOL_COINBASE: Source = {
  label: 'mempool.space · genesis coinbase',
  url: 'https://mempool.space/api/tx/4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b/hex',
};

export const GENESIS_SCENES: readonly StoryScene[] = [
  {
    id: 'letter',
    at: '2008-10-31T18:10:00Z',
    action: 'open-letter',
    sources: [
      {
        label: 'Satoshi Nakamoto Institute · Bitcoin P2P e-cash paper',
        url: 'https://satoshi.nakamotoinstitute.org/emails/cryptography/1/',
      },
      {
        label: 'Wikipedia · Satoshi Nakamoto',
        url: 'https://en.wikipedia.org/wiki/Satoshi_Nakamoto',
      },
    ],
  },
  { id: 'headline', at: '2009-01-03T18:15:05Z', action: 'decode', sources: [MEMPOOL_COINBASE] },
  {
    id: 'assemble',
    at: '2009-01-03T18:15:05Z',
    action: 'assemble',
    sources: [
      MEMPOOL_GENESIS,
      {
        label: 'Bitcoin Wiki · Block hashing algorithm',
        url: 'https://en.bitcoin.it/wiki/Block_hashing_algorithm',
      },
    ],
  },
  { id: 'mine', at: '2009-01-03T18:15:05Z', action: 'mine', sources: [MEMPOOL_GENESIS] },
  {
    id: 'witness',
    at: '2009-01-03T18:15:05Z',
    action: 'none',
    sources: [
      MEMPOOL_GENESIS,
      { label: 'Bitcoin Wiki · Genesis block', url: 'https://en.bitcoin.it/wiki/Genesis_block' },
    ],
  },
];

/** The scene at `index`, clamped to the chapter. */
export const genesisScene = (index: number): StoryScene =>
  GENESIS_SCENES[Math.max(0, Math.min(GENESIS_SCENES.length - 1, index))] as StoryScene;

/** The real genesis block, byte for byte (Bitcoin Core chainparams; mempool.space). */
export const GENESIS = {
  headerHex:
    '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c',
  hash: '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f',
  nonce: 2083236893,
  bits: 0x1d00ffff,
  time: 1231006505,
  /** scriptSig of the coinbase input: nBits, the number 4, and the headline. */
  coinbaseScriptSigHex:
    '04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73',
  /** 50 BTC, the first block subsidy (output value 0x000000012a05f200 sat). */
  rewardSat: 5_000_000_000,
} as const;

/** The six header fields with their real genesis bytes (wire order), for the assembly scene. */
export interface GenesisField {
  readonly key: 'version' | 'prevBlock' | 'merkleRoot' | 'time' | 'bits' | 'nonce';
  readonly start: number;
  readonly end: number;
  readonly hex: string;
}

const FIELD_SPANS: readonly Omit<GenesisField, 'hex'>[] = [
  { key: 'version', start: 0, end: 4 },
  { key: 'prevBlock', start: 4, end: 36 },
  { key: 'merkleRoot', start: 36, end: 68 },
  { key: 'time', start: 68, end: 72 },
  { key: 'bits', start: 72, end: 76 },
  { key: 'nonce', start: 76, end: 80 },
];

export function genesisFields(): readonly GenesisField[] {
  return FIELD_SPANS.map((f) => ({
    ...f,
    hex: GENESIS.headerHex.slice(f.start * 2, f.end * 2),
  }));
}

export interface DecodedHeadline {
  /** Each push: its opcode byte, data as hex, and data as text when it is printable. */
  readonly pushes: readonly { opcode: number; hex: string; text?: string }[];
  readonly headline: string;
}

const printable = (bytes: Uint8Array) => bytes.every((b) => b >= 0x20 && b < 0x7f);

/** Use case: read the coinbase scriptSig of the genesis block, push by push. */
export function decodeGenesisHeadline(): DecodedHeadline {
  const pushes = readPushes(bytesFromHex(GENESIS.coinbaseScriptSigHex)).map((p) => ({
    opcode: p.opcode,
    hex: toHex(p.data),
    ...(printable(p.data) && p.data.length > 4 && { text: new TextDecoder().decode(p.data) }),
  }));
  return { pushes, headline: pushes.find((p) => p.text)?.text ?? '' };
}

/** Difficulty 1: the target the genesis block had to meet, and the expected tries (2^32). */
export const GENESIS_TARGET_HEX = targetHex(targetFromCompact(GENESIS.bits));
export const EXPECTED_TRIES_AT_DIFFICULTY_1 = 2 ** 32;

/** How far before Satoshi's nonce the learner's search starts; 'all' means from nonce 0. */
export type MiningReach = 1_000_000 | 50_000_000 | 'all';

/**
 * Use case: the nonce search a learner runs to witness the genesis hash.
 *
 * No nonce below Satoshi's meets the target for this header: a full scan of
 * 0…2,083,236,892 with createHeaderHasher (10 processes, 2026-12-13) found
 * none. So every reach, including 'all', ends on the real genesis hash. The range
 * runs past the real nonce, so the search genuinely has to find it; the engine
 * returns the lowest valid nonce in the range.
 */
export function genesisMiningJob(reach: MiningReach): MiningJob {
  const start = reach === 'all' ? 0 : Math.max(0, GENESIS.nonce - reach);
  return {
    headerHex: GENESIS.headerHex,
    bits: GENESIS.bits,
    start,
    end: GENESIS.nonce + 1_000_000,
  };
}

/** Verifies a found nonce independently of the engine: the learner's own check. */
export function verifyGenesisNonce(nonce: number): {
  hash: string;
  zeroBits: number;
  valid: boolean;
} {
  const out = new Uint8Array(32);
  createHeaderHasher(bytesFromHex(GENESIS.headerHex)).hash(nonce, out);
  const hash = toHex(out.slice().reverse());
  return {
    hash,
    zeroBits: displayZeroBits(out),
    valid: BigInt(`0x${hash}`) <= targetFromCompact(GENESIS.bits),
  };
}
