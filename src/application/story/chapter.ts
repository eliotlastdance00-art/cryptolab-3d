/**
 * What every story chapter shares. A chapter is a list of scenes; each scene
 * has one thing for the learner to do and its sources. The words live in the
 * locale files under `story.<chapter>.<scene>.*`, so chapters stay language-free.
 */
export interface Source {
  readonly label: string;
  readonly url: string;
}

export interface ChapterScene<Id extends string = string, Action extends string = string> {
  readonly id: Id;
  /** The historical moment the scene shows, as ISO-8601 UTC, when it has one. */
  readonly at?: string;
  /** What the learner does here (the story waits for it, but never blocks Next). */
  readonly action: Action;
  readonly sources: readonly Source[];
  /**
   * Source code for the code layer, shown exactly as written. Scenes without it
   * use the locale message `story.<chapter>.<scene>.code` instead.
   */
  readonly code?: string;
}

/** The chapters, in reading order. Each one is a route: `/story/<id>`. */
export const CHAPTERS = ['genesis', 'new-coins'] as const;
export type ChapterId = (typeof CHAPTERS)[number];

/** The scene at `index`, clamped to the chapter. */
export function sceneAt<S>(scenes: readonly S[], index: number): S {
  const scene = scenes[Math.max(0, Math.min(scenes.length - 1, index))];
  if (scene === undefined) throw new Error('bölümde sahna ýok');
  return scene;
}

/** Shared sources, quoted by more than one chapter. */
export const SOURCES = {
  whitepaper: {
    label: 'Satoshi Nakamoto · Bitcoin: A Peer-to-Peer Electronic Cash System',
    url: 'https://bitcoin.org/bitcoin.pdf',
  },
  coreValidation: {
    label: 'Bitcoin Core · validation.cpp (GetBlockSubsidy, bad-cb-amount)',
    url: 'https://github.com/bitcoin/bitcoin/blob/master/src/validation.cpp',
  },
  coreParams: {
    label: 'Bitcoin Core · chainparams.cpp (nSubsidyHalvingInterval)',
    url: 'https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp',
  },
  p2p: {
    label: 'Bitcoin Developer Guide · P2P network',
    url: 'https://developer.bitcoin.org/devguide/p2p_network.html',
  },
  genesisCoinbase: {
    label: 'mempool.space · genesis coinbase',
    url: 'https://mempool.space/api/tx/4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b/hex',
  },
} as const satisfies Record<string, Source>;
