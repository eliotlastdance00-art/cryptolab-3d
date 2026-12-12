import { mod, modInverse, modPow } from '../modular';
import { invariant } from '../shared/DomainError';

/**
 * Schnorr identification (1989) in a subgroup of order q of ℤₚ*.
 *
 *   setup     secret x,          public y = gˣ
 *   commit    random r,          t = gʳ                      (prover → verifier)
 *   challenge c ∈ [0, |C|)                                   (verifier → prover)
 *   response  s = r + c·x mod q                              (prover → verifier)
 *   verify    gˢ ≡ t·yᶜ (mod p)
 *
 * Completeness: gʳ⁺ᶜˣ = gʳ·(gˣ)ᶜ. Soundness: two answers to one commitment
 * reveal x. Zero knowledge: valid transcripts can be simulated without x.
 */
export interface SchnorrGroup {
  readonly p: bigint;
  readonly q: bigint;
  readonly g: bigint;
}

/** Checks the structure; primality of p and q is the caller's (tested) promise. */
export function makeSchnorrGroup(p: bigint, q: bigint, g: bigint): SchnorrGroup {
  invariant(p > 3n && q > 1n, 'p we q uly bolmaly');
  invariant((p - 1n) % q === 0n, 'q p − 1 sanyň bölüjisi bolmaly');
  invariant(g > 1n && g < p, 'g [2, p − 1] aralygynda bolmaly');
  invariant(modPow(g, q, p) === 1n, 'g-niň tertibi q bolmaly (g^q ≡ 1)');
  return { p, q, g };
}

/** Toy group: p = 1019 = 2·509 + 1 (safe prime), g = 4 = 2² generates the squares, order 509. */
export const TOY_SCHNORR = makeSchnorrGroup(1019n, 509n, 4n);

function checkExponent(group: SchnorrGroup, e: bigint, name: string) {
  invariant(e >= 0n && e < group.q, `${name} [0, q) aralygynda bolmaly`);
}

export function schnorrPublicKey(group: SchnorrGroup, secret: bigint): bigint {
  invariant(secret > 0n && secret < group.q, 'gizlin açar [1, q) aralygynda bolmaly');
  return modPow(group.g, secret, group.p);
}

export function schnorrCommit(group: SchnorrGroup, nonce: bigint): bigint {
  checkExponent(group, nonce, 'r');
  return modPow(group.g, nonce, group.p);
}

export function schnorrRespond(
  group: SchnorrGroup,
  nonce: bigint,
  challenge: bigint,
  secret: bigint,
): bigint {
  checkExponent(group, nonce, 'r');
  checkExponent(group, challenge, 'c');
  return mod(nonce + challenge * secret, group.q);
}

export interface SchnorrVerification {
  /** gˢ mod p */
  readonly left: bigint;
  /** t·yᶜ mod p */
  readonly right: bigint;
  readonly valid: boolean;
}

export function schnorrVerify(
  group: SchnorrGroup,
  publicKeyY: bigint,
  commitment: bigint,
  challenge: bigint,
  response: bigint,
): SchnorrVerification {
  const left = modPow(group.g, mod(response, group.q), group.p);
  const right = mod(commitment * modPow(publicKeyY, challenge, group.p), group.p);
  return { left, right, valid: left === right };
}

/**
 * The simulator: pick c and s first, then solve for t = gˢ·y⁻ᶜ. The transcript
 * verifies yet uses no secret, so a transcript alone teaches nothing about x.
 * A cheater can do the same, but must fix c before seeing the real challenge.
 */
export function simulateCommitment(
  group: SchnorrGroup,
  publicKeyY: bigint,
  challenge: bigint,
  response: bigint,
): bigint {
  checkExponent(group, challenge, 'c');
  checkExponent(group, response, 's');
  const yInv = modInverse(publicKeyY, group.p);
  invariant(yInv !== undefined, 'y ters elementli bolmaly');
  return mod(modPow(group.g, response, group.p) * modPow(yInv, challenge, group.p), group.p);
}

/**
 * Special soundness: answers (c₁, s₁), (c₂, s₂) to the same commitment give
 * x = (s₁ − s₂)/(c₁ − c₂) mod q. This is why a nonce must never be reused.
 */
export function extractSecret(
  group: SchnorrGroup,
  first: { readonly challenge: bigint; readonly response: bigint },
  second: { readonly challenge: bigint; readonly response: bigint },
): bigint {
  const dc = mod(first.challenge - second.challenge, group.q);
  const inv = modInverse(dc, group.q);
  invariant(inv !== undefined && dc !== 0n, 'iki jogap dürli c üçin bolmaly');
  return mod((first.response - second.response) * inv, group.q);
}
