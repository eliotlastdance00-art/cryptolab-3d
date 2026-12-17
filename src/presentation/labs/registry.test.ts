import { LABS } from '@application/index';
import { labPath } from './labPath';
import { LAB_VIEWS } from './registry';

describe('lab views', () => {
  it('has one view for every available lab, and none without a lab', () => {
    const available = LABS.filter((l) => l.status === 'available').map((l) => l.id);
    expect(Object.keys(LAB_VIEWS).sort()).toEqual([...available].sort());
  });

  it('keeps the routes of shipped labs', () => {
    const routes = LABS.map((l) => labPath(l.id));
    for (const shipped of [
      '/lab/modular-arithmetic',
      '/lab/hashing',
      '/lab/merkle-tree',
      '/lab/elliptic-curves',
      '/lab/proof-of-work',
      '/lab/consensus',
      '/lab/zero-knowledge',
      '/lab/post-quantum',
    ])
      expect(routes).toContain(shipped);
  });
});
