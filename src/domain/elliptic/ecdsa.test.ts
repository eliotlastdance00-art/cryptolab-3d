import {
  createHash,
  createPublicKey,
  generateKeyPairSync,
  sign as nodeSign,
  verify as nodeVerify,
} from 'node:crypto';
import { DomainError } from '../shared/DomainError';
import { enumeratePoints, INFINITY, makeCurve, type Point } from './curve';
import { publicKey, sign, verify, type Domain } from './ecdsa';
import { SECP256K1 } from './presets';

const big = (b64url: string) => BigInt(`0x${Buffer.from(b64url, 'base64url').toString('hex')}`);
const hex32 = (n: bigint) => n.toString(16).padStart(64, '0');
const digest = (msg: string) => BigInt(`0x${createHash('sha256').update(msg).digest('hex')}`);

describe('ECDSA on secp256k1, cross-checked with Node/OpenSSL', () => {
  const { privateKey, publicKey: nodePub } = generateKeyPairSync('ec', { namedCurve: 'secp256k1' });
  const jwk = privateKey.export({ format: 'jwk' });
  const d = big(jwk.d!);
  const Q: Point = { x: big(jwk.x!), y: big(jwk.y!) };
  const msg = 'Salam, blokçeýn!';

  it('derives the same public key as OpenSSL', () => {
    expect(publicKey(SECP256K1, d)).toEqual(Q);
  });

  it('verifies a signature produced by OpenSSL', () => {
    const sig = nodeSign('sha256', Buffer.from(msg), {
      key: privateKey,
      dsaEncoding: 'ieee-p1363',
    });
    const r = BigInt(`0x${sig.subarray(0, 32).toString('hex')}`);
    const s = BigInt(`0x${sig.subarray(32).toString('hex')}`);
    expect(verify(SECP256K1, Q, digest(msg), { r, s }).valid).toBe(true);
    expect(verify(SECP256K1, Q, digest(`${msg}!`), { r, s }).valid).toBe(false);
  });

  it('produces signatures that OpenSSL accepts', () => {
    const sig = sign(SECP256K1, d, digest(msg), 0x1234567890abcdefn)!;
    const p1363 = Buffer.from(hex32(sig.r) + hex32(sig.s), 'hex');
    const key = createPublicKey(nodePub.export({ format: 'pem', type: 'spki' }));
    expect(nodeVerify('sha256', Buffer.from(msg), { key, dsaEncoding: 'ieee-p1363' }, p1363)).toBe(
      true,
    );
  });
});

describe('toy ECDSA on y² = x³ + 7 over 𝔽₉₇ (order 79)', () => {
  const curve = makeCurve(0n, 7n, 97n);
  const G = enumeratePoints(curve)[0]!;
  const dom: Domain = { curve, G, n: 79n };

  it('signs and verifies every message hash for a fixed key', () => {
    const Q = publicKey(dom, 23n);
    for (let z = 0n; z < 79n; z++) {
      const sig = sign(dom, 23n, z, 31n);
      if (!sig) continue;
      const t = verify(dom, Q, z, sig);
      expect(t.valid).toBe(true);
      expect(t.u1).toBeDefined();
    }
  });

  it('rejects a wrong key, out-of-range values and 𝒪', () => {
    const sig = sign(dom, 23n, 42n, 31n)!;
    expect(verify(dom, publicKey(dom, 25n), 42n, sig).valid).toBe(false);
    expect(verify(dom, publicKey(dom, 23n), 42n, { r: 0n, s: sig.s }).valid).toBe(false);
    expect(verify(dom, publicKey(dom, 23n), 42n, { r: sig.r, s: 79n }).valid).toBe(false);
    expect(verify(dom, INFINITY, 42n, sig).valid).toBe(false);
  });

  it('toy-size weakness: r keeps only x, so a second key can verify (X and −X share x)', () => {
    const sig = sign(dom, 23n, 42n, 31n)!;
    const accepting = Array.from({ length: 78 }, (_, i) => BigInt(i + 1)).filter(
      (key) => verify(dom, publicKey(dom, key), 42n, sig).valid,
    );
    expect(accepting).toEqual([23n, 24n]);
  });

  it('validates key and nonce ranges', () => {
    expect(() => sign(dom, 0n, 1n, 5n)).toThrow(DomainError);
    expect(() => sign(dom, 5n, 1n, 79n)).toThrow(DomainError);
  });

  it('returns undefined when the nonce yields r = 0 or s = 0', () => {
    // search the tiny group for a degenerate nonce/hash combination
    let degenerate = false;
    for (let k = 1n; k < 79n && !degenerate; k++)
      for (let z = 0n; z < 79n && !degenerate; z++)
        if (sign(dom, 23n, z, k) === undefined) degenerate = true;
    expect(degenerate).toBe(true);
  });
});
