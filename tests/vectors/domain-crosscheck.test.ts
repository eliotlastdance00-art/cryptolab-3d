import { SECP256K1, isInfinity, publicKey, sha256, toHex as domainHex } from '@domain/index';
import { loadReferenceCrypto } from '@infrastructure/reference/loadReferenceCrypto';
import type { ReferenceCrypto } from '@application/index';
import { gold, hex, loadFixture, toHex } from './fixtures';

/**
 * Cross-check: our hand-written, trace-emitting domain code must agree with
 * the official vectors and with the reference oracle.
 */
let ref: ReferenceCrypto;
beforeAll(async () => {
  ref = await loadReferenceCrypto();
});

const sha256d = (b: Uint8Array) => sha256(sha256(b));
const toBig = (s: string) => BigInt(`0x${s}`);

/** SEC1 compressed encoding of a domain point. */
function compressed(privateKey: bigint): string {
  const P = publicKey(SECP256K1, privateKey);
  if (isInfinity(P)) throw new Error('point at infinity');
  return (P.y % 2n === 0n ? '02' : '03') + P.x.toString(16).padStart(64, '0');
}

describe('domain SHA-256 vs block headers', () => {
  interface Block {
    name: string;
    header: string;
    hash: string;
  }
  it.each(gold(loadFixture<Block>('blocks')).map((b) => [b.name, b]))(
    '%s: double SHA-256 of the 80-byte header is the block hash',
    (_n, b) => {
      const header = hex(b.header);
      expect(header).toHaveLength(80);
      expect(domainHex(sha256d(header).reverse())).toBe(b.hash);
    },
  );

  it('agrees with the oracle on arbitrary input', () => {
    const msg = new TextEncoder().encode('CryptoLab 3D');
    expect(domainHex(sha256(msg))).toBe(toHex(ref.sha256(msg)));
  });
});

describe('domain secp256k1 vs official public keys', () => {
  it('private key 1 gives the generator G', () => {
    const [k] = gold(loadFixture<{ publicKeyCompressed: string }>('keys'));
    expect(compressed(1n)).toBe(k!.publicKeyCompressed);
  });

  it('BIP32 test-vector-1 master key', () => {
    const [tv] = gold(loadFixture<{ master: { privateKey: string; publicKey: string } }>('bip32'));
    expect(compressed(toBig(tv!.master.privateKey))).toBe(tv!.master.publicKey);
  });

  const withKeys = gold(
    loadFixture<{ index: number; secretKey: string | null; publicKey: string }>('bip340'),
  ).filter((r) => r.secretKey);

  it.each(withKeys.map((r) => [r.index, r]))('BIP340 vector %i x-only key', (_i, r) => {
    expect(compressed(toBig(r.secretKey!)).slice(2)).toBe(r.publicKey);
  });

  it('agrees with the oracle on a random-looking key', () => {
    const sk = '1f'.repeat(32);
    expect(compressed(toBig(sk))).toBe(toHex(ref.publicKey(hex(sk), true)));
  });
});
