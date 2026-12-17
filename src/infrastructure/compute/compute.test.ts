import { runExperiment, type JobOutcome } from '@application/index';
import { createComputeEngine } from './createComputeEngine';
import { InlineComputeEngine } from './InlineComputeEngine';
import { runJob, type JobReply, type JobRequest } from './protocol';
import { WorkerComputeEngine, type ComputeWorker } from './WorkerComputeEngine';

const INPUT = { bits: 2, trials: 10, seed: 1 };
const RESULT = runExperiment(2, 10, 1);

/** Copies messages as a real worker does, and answers only when the test says so. */
class StubWorker implements ComputeWorker {
  onmessage: Worker['onmessage'] = null;
  onerror: Worker['onerror'] = null;
  onmessageerror: Worker['onmessageerror'] = null;
  request: JobRequest | undefined;
  terminated = false;
  postMessage(request: JobRequest) {
    this.request = structuredClone(request);
  }
  terminate() {
    this.terminated = true;
  }
  reply(message: JobReply) {
    this.onmessage?.call(this as never, { data: structuredClone(message) } as MessageEvent);
  }
  work() {
    if (!this.request) throw new Error('no job was sent');
    this.reply({ outcome: runJob(this.request, () => undefined) });
  }
  crash() {
    (this.onerror as (() => void) | null)?.();
  }
}

function pool(parallelism: number) {
  const workers: StubWorker[] = [];
  const engine = new WorkerComputeEngine(parallelism, () => {
    const w = new StubWorker();
    workers.push(w);
    return w;
  });
  const run = () => engine.run('pow-experiment', INPUT);
  return { engine, workers, run };
}

describe('WorkerComputeEngine', () => {
  it('starts no worker until there is a job, then keeps it for the next one', async () => {
    const { workers, run } = pool(2);
    expect(workers).toHaveLength(0);
    for (let i = 0; i < 2; i++) {
      const job = run();
      workers[0]!.work();
      expect(await job.done).toEqual({ kind: 'done', value: RESULT });
    }
    expect(workers).toHaveLength(1);
  });

  it('passes progress on', () => {
    const { engine, workers } = pool(1);
    const shares: number[] = [];
    void engine.run('pow-experiment', INPUT, (share) => shares.push(share));
    workers[0]!.reply({ share: 0.4 });
    expect(shares).toEqual([0.4]);
  });

  it('runs as many jobs as it has workers, and the rest in order', async () => {
    const { workers, run } = pool(2);
    const jobs = [run(), run(), run()];
    expect(workers).toHaveLength(2);
    workers[1]!.work();
    await jobs[1]!.done;
    expect(workers).toHaveLength(2);
    workers[1]!.work();
    expect((await jobs[2]!.done).kind).toBe('done');
  });

  it('cancelling ends the worker, and the next job gets a new one', async () => {
    const { workers, run } = pool(1);
    const job = run();
    const next = run();
    job.cancel();
    expect(await job.done).toEqual({ kind: 'cancelled' });
    expect(workers[0]!.terminated).toBe(true);
    workers[1]!.work();
    expect((await next.done).kind).toBe('done');
  });

  it('cancelling a waiting job leaves the running one alone', async () => {
    const { workers, run } = pool(1);
    const running = run();
    const waiting = run();
    waiting.cancel();
    expect(await waiting.done).toEqual({ kind: 'cancelled' });
    expect(workers[0]!.terminated).toBe(false);
    workers[0]!.work();
    expect((await running.done).kind).toBe('done');
    expect(workers).toHaveLength(1);
  });

  it('cancelling a finished job does not end the worker of the next one', async () => {
    const { workers, run } = pool(1);
    const first = run();
    workers[0]!.work();
    await first.done;
    const second = run();
    first.cancel();
    expect(workers[0]!.terminated).toBe(false);
    workers[0]!.work();
    expect((await second.done).kind).toBe('done');
  });

  it('reports a worker that crashes or never loads, and still runs the next job', async () => {
    const { workers, run } = pool(1);
    const broken = run();
    const next = run();
    workers[0]!.crash();
    expect(await broken.done).toEqual({ kind: 'failed' });
    expect(workers[0]!.terminated).toBe(true);
    workers[1]!.work();
    expect((await next.done).kind).toBe('done');
  });

  it('reports a worker that cannot even be created', async () => {
    const engine = new WorkerComputeEngine(1, () => {
      throw new Error('blocked');
    });
    expect(await engine.run('pow-experiment', INPUT).done).toEqual({ kind: 'failed' });
  });
});

describe('InlineComputeEngine', () => {
  it('is the fallback without Web Workers, with the same result', async () => {
    expect(typeof Worker).toBe('undefined');
    const engine = createComputeEngine();
    expect(engine).toBeInstanceOf(InlineComputeEngine);
    const outcome: JobOutcome<unknown> = await engine.run('pow-experiment', INPUT).done;
    expect(outcome).toEqual({ kind: 'done', value: RESULT });
  });

  it('can be cancelled before it starts', async () => {
    const job = new InlineComputeEngine().run('pow-experiment', INPUT);
    job.cancel();
    expect(await job.done).toEqual({ kind: 'cancelled' });
  });
});

describe('runJob', () => {
  it('turns a crash into "failed"', () => {
    const broken = { task: 'mine-chunk', input: undefined } as const;
    expect(runJob(broken, () => undefined)).toEqual({ kind: 'failed' });
  });

  it('reports at most every 100 ms', () => {
    const shares: number[] = [];
    let t = 0;
    // Ten trials, 30 ms apart: one report at 120 ms and one at 240 ms.
    runJob(
      { task: 'pow-experiment', input: INPUT },
      (share) => shares.push(share),
      () => (t += 30),
    );
    expect(shares).toEqual([0.4, 0.8]);
  });
});
