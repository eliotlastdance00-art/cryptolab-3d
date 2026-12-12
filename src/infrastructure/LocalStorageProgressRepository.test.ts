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
});
