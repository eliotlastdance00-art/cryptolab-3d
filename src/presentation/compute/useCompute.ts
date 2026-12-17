import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComputeJob, ComputeTask, TaskInput, TaskOutput } from '@application/index';
import { useDependencies } from '../app/dependencies';

export interface ComputeState<T> {
  readonly status: 'idle' | 'running' | 'failed';
  /** Done so far, 0 to 1. Unset until a job has run long enough to report. */
  readonly share?: number;
  /** The last finished result; it stays on screen while the next one is computed. */
  readonly value?: T;
}

/** Runs one job at a time off the UI thread. Leaving the page cancels it. */
export function useCompute<K extends ComputeTask>(task: K) {
  const { compute } = useDependencies();
  const [state, setState] = useState<ComputeState<TaskOutput<K>>>({ status: 'idle' });
  const current = useRef<ComputeJob<TaskOutput<K>> | null>(null);

  const start = useCallback(
    (input: TaskInput<K>) => {
      current.current?.cancel();
      const keep = (
        next: Omit<ComputeState<TaskOutput<K>>, 'value'>,
        s: ComputeState<TaskOutput<K>>,
      ) => ({ ...next, ...(s.value !== undefined && { value: s.value }) });
      setState((s) => keep({ status: 'running' }, s));
      const job = compute().run(task, input, (share) =>
        setState((s) => (current.current === job ? keep({ status: 'running', share }, s) : s)),
      );
      current.current = job;
      void job.done.then((outcome) => {
        // A newer job, or leaving the page, has taken over.
        if (current.current !== job) return;
        current.current = null;
        if (outcome.kind === 'done') setState({ status: 'idle', value: outcome.value });
        else setState((s) => keep({ status: outcome.kind === 'failed' ? 'failed' : 'idle' }, s));
      });
    },
    [compute, task],
  );

  const stop = useCallback(() => current.current?.cancel(), []);

  useEffect(
    () => () => {
      current.current?.cancel();
      current.current = null;
    },
    [],
  );

  return { ...state, start, stop };
}
