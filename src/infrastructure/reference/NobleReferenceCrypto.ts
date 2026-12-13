import { schnorr, secp256k1 } from '@noble/curves/secp256k1.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bech32, bech32m, createBase58check } from '@scure/base';
import { HDKey } from '@scure/bip32';
import { entropyToMnemonic, mnemonicToSeedSync } from '@scure/bip39';
import { wordlist as english } from '@scure/bip39/wordlists/english.js';
import type { DerivedKey, ReferenceCrypto, SegwitProgram } from '@application/index';

const base58check = createBase58check(sha256);
const EMPTY = new Uint8Array(0);

/** Adapter: ReferenceCrypto backed by the audited noble/scure libraries. */
export const nobleReferenceCrypto: ReferenceCrypto = {
  sha256: (m) => sha256(m),
  hash160: (m) => ripemd160(sha256(m)),
  keccak256: (m) => keccak_256(m),

  publicKey: (sk, compressed) => secp256k1.getPublicKey(sk, compressed),
  schnorrPublicKey: (sk) => schnorr.getPublicKey(sk),
  schnorrSign: (m, sk, aux) => schnorr.sign(m, sk, aux),
  schnorrVerify: (sig, m, pk) => schnorr.verify(sig, m, pk),
  taprootOutputKey(internalKey, merkleRoot) {
    const { taggedHash, lift_x, pointToBytes } = schnorr.utils;
    const P = lift_x(toBigInt(internalKey));
    const t = toBigInt(taggedHash('TapTweak', internalKey, merkleRoot ?? EMPTY));
    return pointToBytes(P.add(schnorr.Point.BASE.multiply(t)));
  },

  mnemonicFromEntropy: (entropy) => entropyToMnemonic(entropy, english),
  seedFromMnemonic: (mnemonic, passphrase) => mnemonicToSeedSync(mnemonic, passphrase),
  deriveKey(seed, path): DerivedKey {
    const key = HDKey.fromMasterSeed(seed).derive(path);
    if (!key.privateKey || !key.publicKey) throw new Error(`cannot derive ${path}`);
    return {
      xprv: key.privateExtendedKey,
      xpub: key.publicExtendedKey,
      privateKey: key.privateKey,
      publicKey: key.publicKey,
    };
  },

  encodeBase58Check: (payload) => base58check.encode(payload),
  decodeBase58Check: (text) => attempt(() => base58check.decode(text)),
  encodeSegwitAddress(hrp, version, program) {
    const coder = version === 0 ? bech32 : bech32m;
    return coder.encode(hrp, [version, ...coder.toWords(program)]);
  },
  decodeSegwitAddress: (hrp, address) => attempt(() => decodeSegwit(hrp, address)),
};

/** BIP173 + BIP350 decoding rules (version, checksum variant, program length). */
function decodeSegwit(hrp: string, address: string): SegwitProgram | null {
  const variant = address.charAt(hrp.length + 1).toLowerCase() === 'q' ? bech32 : bech32m;
  const { prefix, words } = variant.decode(address as `${string}1${string}`);
  const [version, ...data] = words;
  if (prefix !== hrp || version === undefined || version > 16) return null;
  const program = variant.fromWords(data);
  if (program.length < 2 || program.length > 40) return null;
  if (version === 0 && program.length !== 20 && program.length !== 32) return null;
  return { version, program };
}

function toBigInt(bytes: Uint8Array): bigint {
  return bytes.reduce((n, b) => (n << 8n) | BigInt(b), 0n);
}

function attempt<T>(fn: () => T | null): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}
