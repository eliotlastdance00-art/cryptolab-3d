import { bytesFromHex, parseTransaction, type Transaction } from '@domain/bytes';
import {
  blockSubsidy,
  checkCoinbase,
  FIRST_ZERO_ERA,
  HALVING_INTERVAL,
  INITIAL_SUBSIDY_SAT,
  MAX_SUPPLY_SAT,
  SAT_PER_BTC,
  supplyThrough,
  type CoinbaseCheck,
} from '@domain/consensus';
import { fibonacciSphere, nearestGraph, relay, type Delivery, type Point3 } from '@domain/network';
import { readPushes } from '@domain/script';
import { sceneAt, SOURCES, type ChapterScene } from './chapter';
import { CORE_COINBASE_CHECK, CORE_SUBSIDY, RELAY_LOOP } from './newCoinsCode';

/**
 * Chapter 2: where new bitcoin comes from, and who checks it. Learners leave
 * chapter 1 with two open questions: did the headline create the 50 BTC, and
 * with no server, who decides? This chapter answers both with the real rule
 * (Bitcoin Core's GetBlockSubsidy and bad-cb-amount) run in the browser.
 */
export type NewCoinsSceneId = 'coinbase' | 'rule' | 'cheat' | 'network' | 'recap';
export type NewCoinsAction = 'find-coin' | 'explore-rule' | 'cheat' | 'switch-off' | 'quiz';
export type NewCoinsScene = ChapterScene<NewCoinsSceneId, NewCoinsAction>;

export const NEW_COINS_SCENES: readonly NewCoinsScene[] = [
  {
    id: 'coinbase',
    action: 'find-coin',
    sources: [SOURCES.whitepaper, SOURCES.genesisCoinbase],
  },
  {
    id: 'rule',
    action: 'explore-rule',
    sources: [SOURCES.coreValidation, SOURCES.coreParams, SOURCES.whitepaper],
    code: CORE_SUBSIDY,
  },
  {
    id: 'cheat',
    action: 'cheat',
    sources: [SOURCES.coreValidation, SOURCES.p2p],
    code: CORE_COINBASE_CHECK,
  },
  {
    id: 'network',
    action: 'switch-off',
    sources: [SOURCES.whitepaper, SOURCES.p2p],
    code: RELAY_LOOP,
  },
  { id: 'recap', action: 'quiz', sources: [SOURCES.whitepaper] },
];

export const newCoinsScene = (index: number): NewCoinsScene => sceneAt(NEW_COINS_SCENES, index);

/** The genesis coinbase transaction, byte for byte (mempool.space /api/tx/4a5e1e4b…/hex). */
export const GENESIS_COINBASE_HEX =
  '01000000010000000000000000000000000000000000000000000000000000000000000000ffffffff4d04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73ffffffff0100f2052a01000000434104678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5fac00000000';

export interface CoinbaseStory {
  readonly tx: Transaction;
  /** The headline, read from the input's scriptSig: a note, not money. */
  readonly headline: string;
  /** The output value: the only place new coins appear. */
  readonly rewardSat: bigint;
  /** What the rule allowed in block 0. */
  readonly limitSat: bigint;
}

/** Use case: open the genesis coinbase and find where the 50 BTC really comes from. */
export function genesisCoinbase(): CoinbaseStory {
  const tx = parseTransaction(bytesFromHex(GENESIS_COINBASE_HEX));
  const pushes = readPushes(tx.inputs[0]?.scriptSig ?? new Uint8Array());
  const text = pushes.at(-1)?.data ?? new Uint8Array();
  return {
    tx,
    headline: new TextDecoder().decode(text),
    rewardSat: tx.outputs[0]?.valueSat ?? 0n,
    limitSat: blockSubsidy(0),
  };
}

/** The three parts a learner may think created the coin; only the output did. */
export const COIN_PARTS = ['headline', 'output', 'nonce'] as const;
export type CoinPart = (typeof COIN_PARTS)[number];
export const COIN_SOURCE: CoinPart = 'output';

export interface SubsidyEra {
  readonly era: number;
  readonly firstHeight: number;
  readonly subsidySat: bigint;
  /** All coins the rule allows by the end of this era. */
  readonly supplySat: bigint;
}

/** Every era from 50 BTC down to the first one that pays nothing. */
export const SUBSIDY_ERAS: readonly SubsidyEra[] = Array.from(
  { length: FIRST_ZERO_ERA + 1 },
  (_, era) => {
    const firstHeight = era * HALVING_INTERVAL;
    return {
      era,
      firstHeight,
      subsidySat: blockSubsidy(firstHeight),
      supplySat: supplyThrough(firstHeight + HALVING_INTERVAL - 1),
    };
  },
);
export { HALVING_INTERVAL, INITIAL_SUBSIDY_SAT, MAX_SUPPLY_SAT, SAT_PER_BTC };

/**
 * The story's network: 16 nodes evenly on a sphere, each linked to its 3
 * nearest. The size is an illustration; the real number of nodes changes all
 * the time and is not claimed here. Node 0 is the learner's own.
 */
export const STORY_NODES = 16;
export const LEARNER_NODE = 0;
const POINTS: readonly Point3[] = fibonacciSphere(STORY_NODES);
export const STORY_NETWORK = {
  points: POINTS,
  graph: nearestGraph(POINTS, 3),
} as const;

/** The block the learner mines in the cheat scene: block 1, which holds only its coinbase. */
export const CHEAT_HEIGHT = 1;
export const CHEAT_FEES_SAT = 0n;
export const CHEAT_CLAIMS: readonly bigint[] = [
  50n * SAT_PER_BTC,
  50n * SAT_PER_BTC + 1n,
  100n * SAT_PER_BTC,
  21_000_000n * SAT_PER_BTC,
];

export interface BlockBroadcast {
  /** What the block's coinbase pays its miner. */
  readonly paidSat: bigint;
  readonly check: CoinbaseCheck;
  /** Who got the block, in order, and what each one decided. */
  readonly deliveries: readonly Delivery[];
  /** Online nodes the block never reached (cut off by offline neighbours). */
  readonly behind: readonly number[];
}

/**
 * Use case: the learner's node broadcasts a block paying itself `claimSat`.
 * Every other node runs the same check on its own copy of the rules.
 */
export function broadcastBlock(claimSat: bigint, offline: ReadonlySet<number>): BlockBroadcast {
  const check = checkCoinbase(CHEAT_HEIGHT, CHEAT_FEES_SAT, claimSat);
  const online = (n: number) => !offline.has(n);
  const deliveries = relay(STORY_NETWORK.graph, LEARNER_NODE, online, check.ok);
  const reached = new Set([LEARNER_NODE, ...deliveries.map((d) => d.node)]);
  const behind = check.ok
    ? STORY_NETWORK.points.map((_, n) => n).filter((n) => online(n) && !reached.has(n))
    : [];
  return { paidSat: claimSat, check, deliveries, behind };
}

/** The recap: three questions, each answered by one scene of the chapter. */
export const QUIZ = [
  { id: 'source', options: ['headline', 'coinbase', 'bank'], answer: 'coinbase' },
  { id: 'cheat', options: ['accepted', 'rejected', 'vote'], answer: 'rejected' },
  { id: 'server', options: ['company', 'everyNode', 'satoshi'], answer: 'everyNode' },
] as const;
export type QuizId = (typeof QUIZ)[number]['id'];

export const quizScore = (answers: Partial<Record<QuizId, string>>): number =>
  QUIZ.filter((q) => answers[q.id] === q.answer).length;
