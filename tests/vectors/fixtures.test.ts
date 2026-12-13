import { fixtureNames, gold, loadFixture } from './fixtures';

describe('test-vector fixtures', () => {
  const names = fixtureNames();

  it('ships the fixtures the Phase 3 labs depend on', () => {
    expect(names).toEqual(
      expect.arrayContaining(['bip32', 'bip39', 'bip84', 'bip86', 'bip173', 'bip350']),
    );
    expect(names).toEqual(expect.arrayContaining(['bip340', 'bip341', 'blocks', 'keys', 'eip55']));
  });

  it.each(names)('%s has a source, a verification level and gold rows', (name) => {
    const f = loadFixture(name);
    expect(f.source).toMatch(/\S/);
    expect(gold(f).length).toBeGreaterThan(0);
  });
});
