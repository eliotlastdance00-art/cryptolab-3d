import { LocalStoragePreferencesRepository } from './LocalStoragePreferencesRepository';

describe('LocalStoragePreferencesRepository', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips the language', () => {
    new LocalStoragePreferencesRepository().saveLanguage('en');
    expect(new LocalStoragePreferencesRepository().loadLanguage()).toBe('en');
  });

  it('ignores missing or unknown values', () => {
    const repo = new LocalStoragePreferencesRepository();
    expect(repo.loadLanguage()).toBeUndefined();
    localStorage.setItem('cryptolab3d:lang:v1', 'fr');
    expect(repo.loadLanguage()).toBeUndefined();
  });

  it('survives a storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const repo = new LocalStoragePreferencesRepository(broken);
    expect(repo.loadLanguage()).toBeUndefined();
    expect(() => repo.saveLanguage('tk')).not.toThrow();
  });
});
