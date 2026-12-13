/**
 * Port: an audited, independent implementation of Bitcoin/Ethereum primitives.
 *
 * Labs compute everything with our own step-by-step domain code; this port is
 * the trusted second opinion they compare against (and what tests use as an
 * oracle). It is loaded lazily, so the libraries behind it never enter the
 * initial bundle.
 */
export interface ReferenceCrypto {
  sha256(message: Uint8Array): Uint8Array;
  /** RIPEMD-160(SHA-256(m)), the 20-byte hash inside P2PKH/P2WPKH. */
  hash160(message: Uint8Array): Uint8Array;
  /** Ethereum's Keccak-256 (not FIPS-202 SHA3-256). */
  keccak256(message: Uint8Array): Uint8Array;

  /** secp256k1 public key in SEC1 form: 33 bytes compressed or 65 uncompressed. */
  publicKey(secretKey: Uint8Array, compressed: boolean): Uint8Array;
  /** BIP340: 32-byte x-only public key. */
  schnorrPublicKey(secretKey: Uint8Array): Uint8Array;
  schnorrSign(message: Uint8Array, secretKey: Uint8Array, auxRand: Uint8Array): Uint8Array;
  schnorrVerify(signature: Uint8Array, message: Uint8Array, publicKey: Uint8Array): boolean;
  /** BIP341: Q = P + H_TapTweak(P || root)·G, returned x-only. */
  taprootOutputKey(internalKey: Uint8Array, merkleRoot: Uint8Array | null): Uint8Array;

  /** BIP39 (English wordlist). */
  mnemonicFromEntropy(entropy: Uint8Array): string;
  /** BIP39: PBKDF2-HMAC-SHA512, 2048 rounds, salt "mnemonic" + passphrase. */
  seedFromMnemonic(mnemonic: string, passphrase: string): Uint8Array;
  /** BIP32 derivation, e.g. path "m/84'/0'/0'/0/0". */
  deriveKey(seed: Uint8Array, path: string): DerivedKey;

  encodeBase58Check(payload: Uint8Array): string;
  decodeBase58Check(text: string): Uint8Array | null;
  /** BIP173 (v0, Bech32) / BIP350 (v1+, Bech32m) segwit address. */
  encodeSegwitAddress(hrp: string, version: number, program: Uint8Array): string;
  decodeSegwitAddress(hrp: string, address: string): SegwitProgram | null;
}

export interface DerivedKey {
  readonly xprv: string;
  readonly xpub: string;
  readonly privateKey: Uint8Array;
  readonly publicKey: Uint8Array;
}

export interface SegwitProgram {
  readonly version: number;
  readonly program: Uint8Array;
}

/** How the composition root hands the port out: on demand, as a lazy chunk. */
export type ReferenceCryptoLoader = () => Promise<ReferenceCrypto>;
