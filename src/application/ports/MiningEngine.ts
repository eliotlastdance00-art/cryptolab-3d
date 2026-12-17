/** A nonce search over one 80-byte header: [start, end), stopping at the first hash ≤ target. */
export interface MiningJob {
  /** 80-byte header as hex; its own nonce bytes are ignored. */
  readonly headerHex: string;
  /** Compact target (nBits). */
  readonly bits: number;
  readonly start: number;
  /** Exclusive; at most 2^32. */
  readonly end: number;
}

export interface MiningProgress {
  readonly tried: number;
  /** Hashes per second, measured on this device. */
  readonly hashrate: number;
  /** Most leading zero bits seen so far (the "closest" hash). */
  readonly bestZeroBits: number;
  /** Leading zero bits of a sample of recent hashes, to draw them. */
  readonly samples: readonly number[];
}

export interface MiningOutcome {
  /** The lowest nonce in the range whose hash meets the target, if any. */
  readonly found?: { readonly nonce: number; readonly hash: string };
  /** The search broke off: "not found" would be a wrong conclusion. */
  readonly failed?: boolean;
  readonly tried: number;
  readonly elapsedMs: number;
}

export interface MiningRun {
  readonly done: Promise<MiningOutcome>;
  cancel(): void;
}

/** Port: runs a nonce search off the UI thread. Implemented in infrastructure (Web Workers). */
export interface MiningEngine {
  /** How many searches run side by side (CPU cores used). */
  readonly parallelism: number;
  start(job: MiningJob, onProgress: (progress: MiningProgress) => void): MiningRun;
}
