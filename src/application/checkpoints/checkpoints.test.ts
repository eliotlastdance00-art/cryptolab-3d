import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { labById, LABS, type LabId } from '../labs/catalog';
import { message } from '../shared/Message';
import {
  answerCheckpoint,
  attemptKey,
  isChallengeMet,
  labCheckpoints,
  meetChallenge,
  summarizeCheckpoints,
} from './attempts';
import { grade, within, type Checkpoint } from './Checkpoint';
import { ELLIPTIC_CHALLENGE } from '../labs/elliptic/checkpoints';
import { differsByOneCharacter, HASHING_CHALLENGE } from '../labs/hashing/checkpoints';

const checkpointsFor = (lab: LabId) => labById(lab).checkpoints;

const byId = (lab: LabId, id: string): Checkpoint => {
  const cp = checkpointsFor(lab).find((c) => c.id === id);
  if (!cp) throw new Error(`missing ${id}`);
  return cp;
};

describe('checkpoint catalog', () => {
  it.each(LABS.map((l) => [l.id]))('%s has at least two checkpoints with unique ids', (lab) => {
    const cps = checkpointsFor(lab);
    expect(cps.length).toBeGreaterThanOrEqual(2);
    expect(new Set(cps.map((c) => c.id)).size).toBe(cps.length);
  });

  it.each(LABS.flatMap((l) => checkpointsFor(l.id).map((c) => [`${l.id}/${c.id}`, c] as const)))(
    '%s computes its truth and explains it',
    (_key, cp) => {
      const graded = grade(cp, cp.truth() as never);
      expect(graded?.correct).toBe(true);
      expect(graded?.explanation.key).toBe(cp.prompt.key.replace(/prompt$/, 'explain'));
    },
  );

  it('SHA-256: accepts 108–148 flipped bits and reveals the real count', () => {
    const cp = byId('hashing', 'avalanche-bits');
    expect(grade(cp, 108)?.correct).toBe(true);
    expect(grade(cp, 148)?.correct).toBe(true);
    expect(grade(cp, 107)?.correct).toBe(false);
    expect(grade(cp, 200)?.correct).toBe(false);
    const truth = grade(cp, 128)?.truth as number;
    expect(truth).toBeGreaterThan(90);
    expect(grade(cp, 128)?.explanation.params).toMatchObject({ truth });
  });

  it('Merkle: tampering invalidates the old root', () => {
    expect(byId('merkle-tree', 'tamper-root').truth()).toBe(false);
    expect(byId('merkle-tree', 'proof-length').truth()).toBe(3);
  });

  it('PoW: a hash 0…218… does not meet target 0x17021709', () => {
    expect(byId('proof-of-work', 'target-0x17021709').truth()).toBe(false);
  });

  it('known truths of the other labs', () => {
    expect(byId('modular-arithmetic', 'inverse-3-11').truth()).toBe(4);
    expect(byId('hashing', 'padding-blocks').truth()).toBe(2);
    expect(byId('elliptic-curves', 'point-count-17').truth()).toBe(19);
    expect(byId('elliptic-curves', 'double-and-add-13').truth()).toBe(3);
    expect(byId('consensus', 'six-confirmations').truth()).toBe(true);
    expect(byId('zero-knowledge', 'cheater-10-rounds').truth()).toBe(1024);
    expect(byId('zero-knowledge', 'nonce-reuse').truth()).toBe(true);
    expect(byId('post-quantum', 'good-basis').truth()).toBe('good');
    expect(byId('post-quantum', 'lwe-without-noise').truth()).toBe(true);
  });
});

describe('grade', () => {
  it('rejects answers of the wrong kind', () => {
    expect(grade(byId('hashing', 'avalanche-bits'), 'many')).toBeUndefined();
    expect(grade(byId('hashing', 'avalanche-bits'), Number.NaN)).toBeUndefined();
    expect(grade(byId('merkle-tree', 'tamper-root'), 1)).toBeUndefined();
    expect(grade(byId('post-quantum', 'good-basis'), 'neither')).toBeUndefined();
    expect(grade(byId('post-quantum', 'good-basis'), 'bad')?.correct).toBe(false);
  });

  it('within() is an inclusive margin', () => {
    expect(within(10, 2)(12)).toBe(true);
    expect(within(10, 2)(12.5)).toBe(false);
  });
});

describe('attempts', () => {
  it('locks the first answer and reveals the truth', () => {
    const repo = new MemoryProgressRepository();
    const first = answerCheckpoint(repo, 'merkle-tree', 'tamper-root', true);
    expect(first).toMatchObject({ ok: true, value: { correct: false, truth: false } });
    expect(answerCheckpoint(repo, 'merkle-tree', 'tamper-root', false)).toEqual({
      ok: false,
      error: { key: 'checkpoint.error.locked' },
    });
    const views = labCheckpoints(repo, 'merkle-tree');
    expect(views[0]?.attempt).toMatchObject({ answer: true, correct: false, truth: false });
    expect(views[1]?.attempt).toBeUndefined();
    expect(summarizeCheckpoints(views)).toEqual({ answered: 1, correct: 0, total: 2 });
  });

  it('rejects unknown checkpoints and malformed answers without saving', () => {
    const repo = new MemoryProgressRepository();
    expect(answerCheckpoint(repo, 'hashing', 'nope', 1).ok).toBe(false);
    expect(answerCheckpoint(repo, 'hashing', 'avalanche-bits', 'x').ok).toBe(false);
    expect(repo.attempts.size).toBe(0);
  });

  it('records a challenge once its check passes', () => {
    const repo = new MemoryProgressRepository();
    const challenge = { id: 'big', goal: message('test.goal'), check: (x: number) => x > 3 };
    expect(meetChallenge(repo, 'hashing', challenge, 1)).toBe(false);
    expect(isChallengeMet(repo, 'hashing', 'big')).toBe(false);
    expect(meetChallenge(repo, 'hashing', challenge, 5)).toBe(true);
    expect(meetChallenge(repo, 'hashing', challenge, 6)).toBe(true);
    expect(repo.attempts.get(attemptKey('hashing', 'challenge', 'big'))).toEqual({
      answer: null,
      correct: true,
    });
  });
});

describe('lab challenges', () => {
  it('hashing: one changed character and ≥ 140 flipped bits', () => {
    expect(differsByOneCharacter('abc', 'abd')).toBe(true);
    expect(differsByOneCharacter('abc', 'abc')).toBe(false);
    expect(differsByOneCharacter('abc', 'abcd')).toBe(false);
    expect(differsByOneCharacter('aýb', 'aüb')).toBe(true);
    expect(HASHING_CHALLENGE.check({ a: 'abc', b: 'abd', distance: 140 })).toBe(true);
    expect(HASHING_CHALLENGE.check({ a: 'abc', b: 'abd', distance: 139 })).toBe(false);
    expect(HASHING_CHALLENGE.check({ a: 'abc', b: 'xyz', distance: 200 })).toBe(false);
  });

  it('elliptic: k·G reaches 𝒪', () => {
    expect(ELLIPTIC_CHALLENGE.check({ k: 19, result: null })).toBe(true);
    expect(ELLIPTIC_CHALLENGE.check({ k: 5, result: { x: 1, y: 2 } })).toBe(false);
  });
});
