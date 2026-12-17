import { useCallback, useEffect, useRef, useState } from 'react';
import {
  genesisMiningJob,
  verifyGenesisNonce,
  type MiningOutcome,
  type MiningProgress,
  type MiningReach,
  type MiningRun,
} from '@application/index';
import { useDependencies } from '../app/dependencies';

/** Live data the 3D scene reads every frame without re-rendering React. */
export interface MiningFeed {
  /** Leading-zero-bit counts waiting to be drawn as hashes flying at the target. */
  queue: number[];
  running: boolean;
  /** performance.now() when the block was found, to time the reveal. */
  foundAt: number | null;
}

export interface Witness {
  readonly nonce: number;
  readonly hash: string;
  readonly tried: number;
  readonly seconds: number;
  /** True when the learner's own check (independent of the engine) agrees. */
  readonly verified: boolean;
}

export type MiningStatus = 'idle' | 'running' | 'found' | 'stopped' | 'failed';

/**
 * Runs the genesis nonce search through the MiningEngine port and keeps a
 * cheap feed for the 3D scene. A find is re-verified on this thread, so the
 * witness card never relies on the workers' word alone.
 */
export function useGenesisMining() {
  const { mining } = useDependencies();
  const [status, setStatus] = useState<MiningStatus>('idle');
  const [progress, setProgress] = useState<MiningProgress>();
  const [witness, setWitness] = useState<Witness>();
  const feed = useRef<MiningFeed>({ queue: [], running: false, foundAt: null });
  const run = useRef<MiningRun | null>(null);

  const stop = useCallback(() => {
    run.current?.cancel();
    run.current = null;
    feed.current.running = false;
    setStatus((s) => (s === 'running' ? 'stopped' : s));
  }, []);

  const start = useCallback(
    (reach: MiningReach) => {
      run.current?.cancel();
      feed.current = { queue: [], running: true, foundAt: null };
      setStatus('running');
      setWitness(undefined);
      const current = mining().start(genesisMiningJob(reach), (p) => {
        setProgress(p);
        // Keep the queue short: the scene draws what it can, the rest is history.
        feed.current.queue = [...feed.current.queue, ...p.samples].slice(-96);
      });
      run.current = current;
      void current.done.then((outcome: MiningOutcome) => {
        if (run.current !== current) return;
        run.current = null;
        feed.current.running = false;
        if (outcome.failed) setStatus('failed');
        if (!outcome.found) return;
        const check = verifyGenesisNonce(outcome.found.nonce);
        feed.current.foundAt = performance.now();
        setWitness({
          nonce: outcome.found.nonce,
          hash: check.hash,
          tried: outcome.tried,
          seconds: outcome.elapsedMs / 1000,
          verified: check.valid && check.hash === outcome.found.hash,
        });
        setStatus('found');
      });
    },
    [mining],
  );

  useEffect(() => () => run.current?.cancel(), []);

  return { status, progress, witness, feed, start, stop, parallelism: mining().parallelism };
}
