import {
  GENESIS,
  genesisMiningJob,
  mineChunk,
  type ChunkResult,
  type MiningJob,
} from '@application/index';
import { FakeComputeEngine } from '../../../tests/fakes/fakeCompute';
import { InlineComputeEngine } from '../compute/InlineComputeEngine';
import { ChunkedMiningEngine } from './ChunkedMiningEngine';
import { CHUNK, runScheduled, type ChunkExecutor } from './chunkRunner';

const near = (before: number, after: number): MiningJob => ({
  headerHex: GENESIS.headerHex,
  bits: GENESIS.bits,
  start: GENESIS.nonce - before,
  end: GENESIS.nonce + after,
});

describe('mineChunk', () => {
  it('finds the genesis nonce and its hash', () => {
    const r = mineChunk(near(10, 10), GENESIS.nonce - 10, 20);
    expect(r.found).toEqual({ nonce: GENESIS.nonce, hash: GENESIS.hash });
    expect(r.tried).toBe(11);
    expect(r.bestZeroBits).toBe(43);
  });
});

describe('runScheduled', () => {
  /**
   * Knows where the genesis nonce is instead of hashing to it: these tests are
   * about which chunks run and which find wins. Real hashing is tested above
   * and in ChunkedMiningEngine; some 200,000 hashes here timed out on slow CI runs.
   */
  function pretendChunk(start: number, count: number): ChunkResult {
    const hit = GENESIS.nonce >= start && GENESIS.nonce < start + count;
    return {
      start,
      tried: hit ? GENESIS.nonce - start + 1 : count,
      ...(hit && { found: { nonce: GENESIS.nonce, hash: GENESIS.hash } }),
      bestZeroBits: hit ? 43 : 0,
      samples: [],
    };
  }

  /** Executes chunks out of order: higher chunks finish first, as a fast worker might. */
  function shuffledExecutors(n: number): ChunkExecutor[] {
    return Array.from(
      { length: n },
      (_, i) => (_job, start, count) =>
        new Promise<ChunkResult>((resolve) =>
          setTimeout(() => resolve(pretendChunk(start, count)), (n - i) * 3),
        ),
    );
  }

  it('returns the lowest valid nonce even when lanes finish out of order', async () => {
    // A fake executor that also reports a (pretend) higher find, to prove the minimum wins.
    const job = near(2 * CHUNK + 5, CHUNK);
    const lanes = shuffledExecutors(3);
    const liar: ChunkExecutor = async (_job, start, count) => ({
      ...pretendChunk(start, count),
      ...(start > GENESIS.nonce && { found: { nonce: start, hash: 'f'.repeat(64) } }),
    });
    const outcome = await runScheduled(job, [...lanes, liar], () => undefined).done;
    expect(outcome.found).toEqual({ nonce: GENESIS.nonce, hash: GENESIS.hash });
    expect(outcome.tried).toBeGreaterThan(2 * CHUNK);
  });

  it('keeps the lowest nonce when a higher find arrives later', async () => {
    // The first lane answers at once; the second reports a (pretend) higher find after it.
    const prompt: ChunkExecutor = async (_job, start, count) => pretendChunk(start, count);
    const late: ChunkExecutor = async (_job, start, count) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { ...pretendChunk(start, count), found: { nonce: start, hash: 'f'.repeat(64) } };
    };
    const outcome = await runScheduled(near(5, CHUNK), [prompt, late], () => undefined).done;
    expect(outcome.found?.nonce).toBe(GENESIS.nonce);
  });

  it('reports progress with a measured hashrate and samples', async () => {
    const seen: number[] = [];
    let t = 0;
    await runScheduled(
      near(CHUNK, 1),
      shuffledExecutors(1),
      (p) => {
        seen.push(p.tried);
        expect(p.hashrate).toBeGreaterThan(0);
      },
      () => (t += 200),
    ).done;
    expect(seen.at(-1)).toBe(CHUNK + 1);
  });

  it('stops issuing chunks after cancel', async () => {
    const run = runScheduled(near(5 * CHUNK, 1), shuffledExecutors(1), () => undefined);
    run.cancel();
    const outcome = await run.done;
    expect(outcome.found).toBeUndefined();
    expect(outcome.tried).toBeLessThanOrEqual(CHUNK);
  });

  it('ends without a find when the range has none', async () => {
    const job = { ...near(0, 0), start: 0, end: 1000 };
    expect(
      (await runScheduled(job, shuffledExecutors(2), () => undefined).done).found,
    ).toBeUndefined();
  });
});

describe('ChunkedMiningEngine', () => {
  it('says the search failed instead of "not found" when a chunk cannot be hashed', async () => {
    const run = new ChunkedMiningEngine(new FakeComputeEngine('fail')).start(
      near(5, 5),
      () => undefined,
    );
    expect(await run.done).toMatchObject({ failed: true, tried: 0 });
  });

  it('cancelling ends every chunk that is still being hashed', async () => {
    const compute = new FakeComputeEngine('hold');
    const run = new ChunkedMiningEngine(compute).start(near(5 * CHUNK, 1), () => undefined);
    expect(compute.jobs).toHaveLength(compute.parallelism);
    run.cancel();
    expect(compute.jobs.every((job) => job.outcome?.kind === 'cancelled')).toBe(true);
    const outcome = await run.done;
    expect(outcome.found).toBeUndefined();
    expect(outcome.failed).toBeUndefined();
  });

  it('one failed chunk stops the others', async () => {
    const compute = new FakeComputeEngine('hold');
    const run = new ChunkedMiningEngine(compute).start(near(5 * CHUNK, 1), () => undefined);
    compute.jobs[0]?.settle({ kind: 'failed' });
    expect((await run.done).failed).toBe(true);
    expect(compute.jobs).toHaveLength(compute.parallelism);
  });

  it('witnesses the genesis hash from the smallest story reach', async () => {
    const job = { ...genesisMiningJob(1_000_000), start: GENESIS.nonce - 3000 };
    const outcome = await new ChunkedMiningEngine(new InlineComputeEngine()).start(
      job,
      () => undefined,
    ).done;
    expect(outcome.found?.hash).toBe(GENESIS.hash);
  });
});
