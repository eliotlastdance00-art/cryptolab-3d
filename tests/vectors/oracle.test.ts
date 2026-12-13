import { bech32, bech32m } from '@scure/base';
import { loadReferenceCrypto } from '@infrastructure/reference/loadReferenceCrypto';
import type { ReferenceCrypto } from '@application/index';
import { gold, hex, loadFixture, nonGold, toHex } from './fixtures';

/**
 * Oracle suite: the reference adapter must reproduce every official vector.
 * Once it does, labs and domain code can be cross-checked against it.
 */
let ref: ReferenceCrypto;
beforeAll(async () => {
  ref = await loadReferenceCrypto();
});

const ascii = (s: string) => new TextEncoder().encode(s);
const p2pkh = (h160: Uint8Array, version = 0x00) =>
  ref.encodeBase58Check(Uint8Array.of(version, ...h160));
const witnessScript = ({ version, program }: { version: number; program: Uint8Array }) =>
  toHex(Uint8Array.of(version === 0 ? 0 : 0x50 + version, program.length, ...program));

describe('keys and addresses (private key 1)', () => {
  interface Key {
    privateKey: string;
    [field: string]: string;
  }
  const keys = loadFixture<Key>('keys');
  const [k] = gold(keys);
  const sk = () => hex(k!.privateKey);

  it('derives both SEC1 public keys and their HASH160', () => {
    const c = ref.publicKey(sk(), true);
    const u = ref.publicKey(sk(), false);
    expect(toHex(c)).toBe(k!.publicKeyCompressed);
    expect(toHex(u)).toBe(k!.publicKeyUncompressed);
    expect(toHex(ref.hash160(c))).toBe(k!.hash160Compressed);
    expect(toHex(ref.hash160(u))).toBe(k!.hash160Uncompressed);
  });

  it('encodes P2PKH (mainnet/testnet) and WIF with Base58Check', () => {
    expect(p2pkh(hex(k!.hash160Compressed!))).toBe(k!.p2pkhCompressed);
    expect(p2pkh(hex(k!.hash160Uncompressed!))).toBe(k!.p2pkhUncompressed);
    expect(p2pkh(hex(k!.hash160Compressed!), 0x6f)).toBe(k!.p2pkhTestnetCompressed);
    expect(ref.encodeBase58Check(Uint8Array.of(0x80, ...sk(), 0x01))).toBe(k!.wifCompressed);
    expect(ref.encodeBase58Check(Uint8Array.of(0x80, ...sk()))).toBe(k!.wifUncompressed);
  });

  it('round-trips Base58Check and rejects a corrupted checksum', () => {
    expect(toHex(ref.decodeBase58Check(k!.p2pkhCompressed!)!)).toBe(`00${k!.hash160Compressed}`);
    expect(ref.decodeBase58Check(`${k!.p2pkhCompressed!.slice(0, -1)}N`)).toBeNull();
  });

  it('encodes P2WPKH with Bech32', () => {
    const h = hex(k!.hash160Compressed!);
    expect(ref.encodeSegwitAddress('bc', 0, h)).toBe(k!.p2wpkh);
    expect(ref.encodeSegwitAddress('tb', 0, h)).toBe(k!.p2wpkhTestnet);
  });

  it('derives the Ethereum address from Keccak-256 of the uncompressed key', () => {
    const digest = ref.keccak256(ref.publicKey(sk(), false).slice(1));
    expect(`0x${toHex(digest.slice(12))}`).toBe(k!.ethereum!.toLowerCase());
  });

  it('reproduces the computed (non-normative) P2SH-P2WPKH and P2TR rows', () => {
    const [c] = nonGold(keys);
    const pub = ref.publicKey(sk(), true);
    const redeem = Uint8Array.of(0x00, 0x14, ...ref.hash160(pub));
    expect(p2pkh(ref.hash160(redeem), 0x05)).toBe(c!.p2shP2wpkh);
    const q = ref.taprootOutputKey(pub.slice(1), null);
    expect(ref.encodeSegwitAddress('bc', 1, q)).toBe(c!.p2tr);
  });
});

describe('BIP340 Schnorr signatures', () => {
  interface Row {
    index: number;
    secretKey: string | null;
    publicKey: string;
    auxRand: string | null;
    message: string;
    signature: string;
    valid: boolean;
    comment: string;
  }
  const rows = gold(loadFixture<Row>('bip340'));

  it.each(rows.filter((r) => r.secretKey).map((r) => [r.index, r]))(
    'vector %i: derives the key and signs deterministically',
    (_i, r) => {
      const sk = hex(r.secretKey!);
      expect(toHex(ref.schnorrPublicKey(sk))).toBe(r.publicKey);
      expect(toHex(ref.schnorrSign(hex(r.message), sk, hex(r.auxRand!)))).toBe(r.signature);
    },
  );

  it.each(rows.map((r) => [r.index, r.valid, r]))('vector %i verifies as %s', (_i, valid, r) => {
    const ok = (() => {
      try {
        return ref.schnorrVerify(hex(r.signature), hex(r.message), hex(r.publicKey));
      } catch {
        return false; // e.g. a public key that is not on the curve
      }
    })();
    expect(ok).toBe(valid);
  });
});

describe('BIP341 Taproot output keys', () => {
  interface Row {
    internalPubkey: string;
    merkleRoot: string | null;
    tweakedPubkey: string;
    scriptPubKey: string;
    address: string;
  }
  it.each(gold(loadFixture<Row>('bip341')).map((r) => [r.address, r]))('%s', (_a, r) => {
    const root = r.merkleRoot === null ? null : hex(r.merkleRoot);
    const q = ref.taprootOutputKey(hex(r.internalPubkey), root);
    expect(toHex(q)).toBe(r.tweakedPubkey);
    expect(`5120${toHex(q)}`).toBe(r.scriptPubKey);
    expect(ref.encodeSegwitAddress('bc', 1, q)).toBe(r.address);
  });
});

describe('BIP39 mnemonics (Trezor vectors)', () => {
  interface Row {
    entropy: string;
    mnemonic: string;
    passphrase: string;
    seed: string;
    rootXprv: string;
  }
  it.each(gold(loadFixture<Row>('bip39')).map((r) => [r.entropy, r]))('%s', (_e, r) => {
    expect(ref.mnemonicFromEntropy(hex(r.entropy))).toBe(r.mnemonic);
    const seed = ref.seedFromMnemonic(r.mnemonic, r.passphrase);
    expect(toHex(seed)).toBe(r.seed);
    expect(ref.deriveKey(seed, 'm').xprv).toBe(r.rootXprv);
  });
});

describe('BIP32 / BIP84 / BIP86 derivation', () => {
  interface Tv {
    seed: string;
    master: { privateKey: string; publicKey: string };
    chain: { path: string; xprv: string; xpub?: string }[];
  }
  const [tv] = gold(loadFixture<Tv>('bip32'));

  it('derives the BIP32 test-vector-1 master key', () => {
    const m = ref.deriveKey(hex(tv!.seed), 'm');
    expect(toHex(m.privateKey)).toBe(tv!.master.privateKey);
    expect(toHex(m.publicKey)).toBe(tv!.master.publicKey);
  });

  it.each(tv!.chain.map((c) => [c.path, c]))('BIP32 chain %s', (path, c) => {
    const key = ref.deriveKey(hex(tv!.seed), path);
    expect(key.xprv).toBe(c.xprv);
    if (c.xpub) expect(key.xpub).toBe(c.xpub);
  });

  interface Account {
    mnemonic: string;
    passphrase: string;
    path: string;
    address: string;
    rootXprv?: string;
    internalKey?: string;
    outputKey?: string;
  }
  const seedOf = (a: Account) => ref.seedFromMnemonic(a.mnemonic, a.passphrase);

  it.each(gold(loadFixture<Account>('bip84')).map((a) => [a.path, a]))('BIP84 %s', (_p, a) => {
    const key = ref.deriveKey(seedOf(a), a.path);
    expect(ref.encodeSegwitAddress('bc', 0, ref.hash160(key.publicKey))).toBe(a.address);
  });

  it.each(gold(loadFixture<Account>('bip86')).map((a) => [a.path, a]))('BIP86 %s', (_p, a) => {
    const seed = seedOf(a);
    if (a.rootXprv) expect(ref.deriveKey(seed, 'm').xprv).toBe(a.rootXprv);
    const internal = ref.deriveKey(seed, a.path).publicKey.slice(1);
    const output = ref.taprootOutputKey(internal, null);
    if (a.internalKey) expect(toHex(internal)).toBe(a.internalKey);
    if (a.outputKey) expect(toHex(output)).toBe(a.outputKey);
    expect(ref.encodeSegwitAddress('bc', 1, output)).toBe(a.address);
  });
});

describe.each([
  ['bip173', bech32],
  ['bip350', bech32m],
] as const)('%s segwit strings', (name, coder) => {
  interface Row {
    kind: 'validChecksum' | 'invalidChecksum' | 'validAddress' | 'invalidAddress';
    string: string;
    scriptPubKey?: string;
  }
  const rows = gold(loadFixture<Row>(name));
  const of = (kind: Row['kind']) => rows.filter((r) => r.kind === kind).map((r) => [r.string]);
  const decodes = (s: string) => {
    try {
      coder.decode(s as `${string}1${string}`, 90);
      return true;
    } catch {
      return false;
    }
  };
  const hrpOf = (s: string) => s.slice(0, s.lastIndexOf('1')).toLowerCase();

  it.each(of('validChecksum'))('accepts checksum %s', (s) => expect(decodes(s)).toBe(true));
  it.each(of('invalidChecksum'))('rejects checksum %s', (s) => expect(decodes(s)).toBe(false));

  it.each(rows.filter((r) => r.kind === 'validAddress').map((r) => [r.string, r]))(
    'decodes address %s',
    (s, r) => {
      const decoded = ref.decodeSegwitAddress(hrpOf(s), s);
      expect(decoded && witnessScript(decoded)).toBe(r.scriptPubKey);
    },
  );

  it.each(of('invalidAddress'))('rejects address %s', (s) => {
    expect(ref.decodeSegwitAddress('bc', s)).toBeNull();
    expect(ref.decodeSegwitAddress('tb', s)).toBeNull();
  });
});

describe('Ethereum hashing', () => {
  it('Keccak-256 of the empty string (and it is not SHA3-256)', () => {
    const [v] = gold(loadFixture<{ keccak256: string; sha3_256: string }>('keccak'));
    expect(toHex(ref.keccak256(ascii('')))).toBe(v!.keccak256);
    expect(v!.keccak256).not.toBe(v!.sha3_256);
  });

  it.each(gold(loadFixture<{ address: string }>('eip55')).map((v) => [v.address]))(
    'EIP-55 checksum %s',
    (address) => {
      const lower = address.slice(2).toLowerCase();
      const digest = toHex(ref.keccak256(ascii(lower)));
      const checksummed = [...lower]
        .map((ch, i) => (parseInt(digest[i]!, 16) >= 8 ? ch.toUpperCase() : ch))
        .join('');
      expect(`0x${checksummed}`).toBe(address);
    },
  );
});
