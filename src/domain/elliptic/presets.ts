import { makeCurve, type Point } from './curve';
import type { Domain } from './ecdsa';

/** Bitcoin's curve: y² = x³ + 7 over p = 2²⁵⁶ − 2³² − 977 (SEC 2). */
export const SECP256K1: Domain = {
  curve: makeCurve(0n, 7n, 2n ** 256n - 2n ** 32n - 977n),
  G: {
    x: 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
    y: 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n,
  } satisfies Point,
  n: 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n,
};
