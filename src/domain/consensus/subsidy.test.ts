import {
  blockSubsidy,
  checkCoinbase,
  FIRST_ZERO_ERA,
  HALVING_INTERVAL,
  halvingsAt,
  MAX_SUPPLY_SAT,
  SAT_PER_BTC,
  supplyThrough,
} from './subsidy';

describe('block subsidy', () => {
  it('starts at 50 BTC and halves every 210,000 blocks', () => {
    expect(blockSubsidy(0)).toBe(50n * SAT_PER_BTC);
    expect(blockSubsidy(209_999)).toBe(50n * SAT_PER_BTC);
    expect(blockSubsidy(210_000)).toBe(25n * SAT_PER_BTC);
    expect(blockSubsidy(420_000)).toBe(1_250_000_000n);
    expect(blockSubsidy(840_000)).toBe(312_500_000n);
  });

  it('reaches 1 sat in era 32 and zero from era 33; zero from 64 halvings on', () => {
    expect(blockSubsidy(32 * HALVING_INTERVAL)).toBe(1n);
    expect(FIRST_ZERO_ERA).toBe(33);
    expect(blockSubsidy(33 * HALVING_INTERVAL)).toBe(0n);
    expect(blockSubsidy(64 * HALVING_INTERVAL)).toBe(0n);
  });

  it('caps the supply just under 21 million BTC', () => {
    expect(MAX_SUPPLY_SAT).toBe(2_099_999_997_690_000n);
    expect(supplyThrough(0)).toBe(50n * SAT_PER_BTC);
    expect(supplyThrough(209_999)).toBe(10_500_000n * SAT_PER_BTC);
    expect(supplyThrough(70 * HALVING_INTERVAL)).toBe(MAX_SUPPLY_SAT);
  });

  it('rejects heights that are not block numbers', () => {
    expect(() => halvingsAt(-1)).toThrow();
    expect(() => halvingsAt(1.5)).toThrow();
  });
});

describe('checkCoinbase', () => {
  it('accepts the subsidy plus fees, and anything less', () => {
    expect(checkCoinbase(1, 0n, 50n * SAT_PER_BTC)).toEqual({
      ok: true,
      limitSat: 50n * SAT_PER_BTC,
    });
    expect(checkCoinbase(1, 1_000n, 50n * SAT_PER_BTC + 1_000n).ok).toBe(true);
    expect(checkCoinbase(1, 0n, 0n).ok).toBe(true);
  });

  it('rejects one satoshi too much as bad-cb-amount', () => {
    expect(checkCoinbase(1, 0n, 50n * SAT_PER_BTC + 1n)).toEqual({
      ok: false,
      reason: 'bad-cb-amount',
      limitSat: 50n * SAT_PER_BTC,
    });
    expect(() => checkCoinbase(1, -1n, 0n)).toThrow();
  });
});
