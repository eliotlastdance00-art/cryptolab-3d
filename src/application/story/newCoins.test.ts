import { sceneAt } from './chapter';
import {
  broadcastBlock,
  CHEAT_CLAIMS,
  genesisCoinbase,
  LEARNER_NODE,
  MAX_SUPPLY_SAT,
  NEW_COINS_SCENES,
  newCoinsScene,
  quizScore,
  STORY_NETWORK,
  STORY_NODES,
  SUBSIDY_ERAS,
} from './newCoins';

describe('chapter 2: new coins', () => {
  it('has five sourced scenes and clamps the index', () => {
    expect(NEW_COINS_SCENES.map((s) => s.id)).toEqual([
      'coinbase',
      'rule',
      'cheat',
      'network',
      'recap',
    ]);
    NEW_COINS_SCENES.forEach((s) => expect(s.sources.length).toBeGreaterThan(0));
    expect(newCoinsScene(-3).id).toBe('coinbase');
    expect(newCoinsScene(99).id).toBe('recap');
    expect(() => sceneAt([], 0)).toThrow();
  });

  it('finds the 50 BTC in the output, and the headline in the input', () => {
    const c = genesisCoinbase();
    expect(c.headline).toBe(
      'The Times 03/Jan/2009 Chancellor on brink of second bailout for banks',
    );
    expect(c.rewardSat).toBe(5_000_000_000n);
    expect(c.limitSat).toBe(c.rewardSat);
    expect(c.tx.inputs[0]?.coinbase).toBe(true);
  });

  it('lists the eras from 50 BTC to zero, the supply ending at the cap', () => {
    expect(SUBSIDY_ERAS).toHaveLength(34);
    expect(SUBSIDY_ERAS[0]).toMatchObject({ era: 0, firstHeight: 0, subsidySat: 5_000_000_000n });
    expect(SUBSIDY_ERAS[0]?.supplySat).toBe(1_050_000_000_000_000n);
    expect(SUBSIDY_ERAS.at(-1)?.subsidySat).toBe(0n);
    expect(SUBSIDY_ERAS.at(-1)?.supplySat).toBe(MAX_SUPPLY_SAT);
  });

  it('spreads an honest block to all 16 nodes', () => {
    const b = broadcastBlock(CHEAT_CLAIMS[0]!, new Set());
    expect(STORY_NETWORK.points).toHaveLength(STORY_NODES);
    expect(b.check.ok).toBe(true);
    expect(b.deliveries).toHaveLength(STORY_NODES - 1);
    expect(b.behind).toEqual([]);
  });

  it('stops every overpaying block at the learner’s own peers', () => {
    const peers = STORY_NETWORK.graph[LEARNER_NODE]!;
    for (const claim of CHEAT_CLAIMS.slice(1)) {
      const b = broadcastBlock(claim, new Set());
      expect(b.check.ok).toBe(false);
      expect(b.deliveries.map((d) => d.node).sort()).toEqual([...peers].sort());
      expect(b.deliveries.every((d) => !d.accepted)).toBe(true);
    }
  });

  it('keeps going with nodes switched off, and names the nodes left behind', () => {
    const someOff = broadcastBlock(CHEAT_CLAIMS[0]!, new Set([5, 9]));
    expect(someOff.deliveries).toHaveLength(STORY_NODES - 3);
    const peers = STORY_NETWORK.graph[LEARNER_NODE]!;
    const isolated = broadcastBlock(CHEAT_CLAIMS[0]!, new Set(peers));
    expect(isolated.deliveries).toEqual([]);
    expect(isolated.behind).toHaveLength(STORY_NODES - 1 - peers.length);
  });

  it('scores the recap', () => {
    expect(quizScore({})).toBe(0);
    expect(quizScore({ source: 'coinbase', cheat: 'rejected', server: 'everyNode' })).toBe(3);
    expect(quizScore({ source: 'headline', cheat: 'rejected' })).toBe(1);
  });
});
