import { invariant } from '../shared/DomainError';

/**
 * Where new bitcoin comes from: the block subsidy, as Bitcoin Core computes it.
 *
 * Source (read 2026-12-13): bitcoin/bitcoin src/validation.cpp `GetBlockSubsidy`
 * and the `bad-cb-amount` check in `ConnectBlock`; src/kernel/chainparams.cpp
 * sets `nSubsidyHalvingInterval = 210000` on mainnet.
 */
export const SAT_PER_BTC = 100_000_000n;
export const HALVING_INTERVAL = 210_000;
export const INITIAL_SUBSIDY_SAT = 50n * SAT_PER_BTC;

/** How many halvings have happened by `height`. */
export function halvingsAt(height: number): number {
  invariant(Number.isSafeInteger(height) && height >= 0, `blok belgisi ≥ 0 bitin san: ${height}`);
  return Math.floor(height / HALVING_INTERVAL);
}

/** `GetBlockSubsidy`: 50 BTC shifted right once per halving; zero from 64 halvings on. */
export function blockSubsidy(height: number): bigint {
  const halvings = halvingsAt(height);
  return halvings >= 64 ? 0n : INITIAL_SUBSIDY_SAT >> BigInt(halvings);
}

/** The first halving era whose subsidy is zero sat: from then on, no new coins at all. */
export const FIRST_ZERO_ERA = (() => {
  let era = 0;
  while (INITIAL_SUBSIDY_SAT >> BigInt(era) > 0n) era++;
  return era;
})();

/** Every coin the rule allows from block 0 through `height`, inclusive. */
export function supplyThrough(height: number): bigint {
  const full = halvingsAt(height);
  let sum = 0n;
  for (let era = 0; era < Math.min(full, 64); era++)
    sum += BigInt(HALVING_INTERVAL) * (INITIAL_SUBSIDY_SAT >> BigInt(era));
  const inEra = BigInt(height - full * HALVING_INTERVAL + 1);
  return sum + inEra * blockSubsidy(height);
}

/** The most bitcoin that can ever exist under the rule (computed, not quoted). */
export const MAX_SUPPLY_SAT = supplyThrough(FIRST_ZERO_ERA * HALVING_INTERVAL);

export type CoinbaseCheck =
  | { readonly ok: true; readonly limitSat: bigint }
  | { readonly ok: false; readonly reason: 'bad-cb-amount'; readonly limitSat: bigint };

/**
 * The check every node runs on every block: the coinbase may pay out at most
 * the subsidy plus the fees of the block's transactions. One satoshi more and
 * the whole block is invalid.
 */
export function checkCoinbase(height: number, feesSat: bigint, paidSat: bigint): CoinbaseCheck {
  invariant(feesSat >= 0n && paidSat >= 0n, 'mukdarlar otrisatel bolup bilmez');
  const limitSat = blockSubsidy(height) + feesSat;
  return paidSat > limitSat
    ? { ok: false, reason: 'bad-cb-amount', limitSat }
    : { ok: true, limitSat };
}
