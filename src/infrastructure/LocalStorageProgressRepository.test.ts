import { LocalStorageProgressRepository } from './LocalStorageProgressRepository';

describe('LocalStorageProgressRepository', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips completed labs', () => {
    const repo = new LocalStorageProgressRepository();
    repo.saveCompleted(new Set(['hashing', 'consensus']));
    expect([...repo.loadCompleted()].sort()).toEqual(['consensus', 'hashing']);
  });

  it('returns an empty set for corrupted or foreign data', () => {
    const repo = new LocalStorageProgressRepository();
    localStorage.setItem('cryptolab3d:progress:v1', '{not json');
    expect(repo.loadCompleted().size).toBe(0);
    localStorage.setItem('cryptolab3d:progress:v1', '{"a":1}');
    expect(repo.loadCompleted().size).toBe(0);
    localStorage.setItem('cryptolab3d:progress:v1', '["hashing","evil",3]');
    expect([...repo.loadCompleted()]).toEqual(['hashing']);
  });

  it('round-trips checkpoint attempts and keeps earlier ones', () => {
    const repo = new LocalStorageProgressRepository();
    repo.saveAttempt('hashing/checkpoint/a', { answer: 120, correct: true });
    repo.saveAttempt('pow/checkpoint/b', { answer: false, correct: true });
    repo.saveAttempt('proof-of-work/challenge/c', { answer: null, correct: true });
    const loaded = new LocalStorageProgressRepository().loadAttempts();
    expect(loaded.get('hashing/checkpoint/a')).toEqual({ answer: 120, correct: true });
    expect(loaded.has('pow/checkpoint/b')).toBe(false); // unknown lab
    expect(loaded.get('proof-of-work/challenge/c')).toEqual({ answer: null, correct: true });
  });

  it('ignores corrupted attempt data', () => {
    const repo = new LocalStorageProgressRepository();
    localStorage.setItem('cryptolab3d:attempts:v1', '{not json');
    expect(repo.loadAttempts().size).toBe(0);
    localStorage.setItem('cryptolab3d:attempts:v1', '[1]');
    expect(repo.loadAttempts().size).toBe(0);
    localStorage.setItem(
      'cryptolab3d:attempts:v1',
      JSON.stringify({
        'hashing/checkpoint/ok': { answer: 'x', correct: false },
        'hashing/checkpoint/bad': { answer: {}, correct: true },
        'hashing/checkpoint/nan': { answer: 1, correct: 'yes' },
        'hashing/checkpoint/null': null,
      }),
    );
    expect([...repo.loadAttempts().keys()]).toEqual(['hashing/checkpoint/ok']);
  });
});
