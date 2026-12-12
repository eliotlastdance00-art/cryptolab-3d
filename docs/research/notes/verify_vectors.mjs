import { secp256k1, schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { bytesToHex as hex, hexToBytes } from '@noble/hashes/utils.js';
import { createBase58check, bech32, bech32m } from '@scure/base';
import { HDKey } from '@scure/bip32';
import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import fs from 'fs';
const b58c = createBase58check(sha256);
const h160 = (b) => ripemd160(sha256(b));
const cat = (...a) => {
  const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of a) {
    o.set(x, i);
    i += x.length;
  }
  return o;
};
const k1 = hexToBytes('00'.repeat(31) + '01');
const pubU = secp256k1.getPublicKey(k1, false),
  pubC = secp256k1.getPublicKey(k1, true);
console.log('pubU', hex(pubU));
console.log('pubC', hex(pubC));
console.log('h160U', hex(h160(pubU)), 'h160C', hex(h160(pubC)));
console.log('P2PKH U', b58c.encode(cat([0x00], h160(pubU))));
console.log('P2PKH C', b58c.encode(cat([0x00], h160(pubC))));
console.log('testnet P2PKH C', b58c.encode(cat([0x6f], h160(pubC))));
console.log('WIF U', b58c.encode(cat([0x80], k1)));
console.log('WIF C', b58c.encode(cat([0x80], k1, [0x01])));
console.log('WIF testnet C', b58c.encode(cat([0xef], k1, [0x01])));
const redeem = cat([0x00, 0x14], h160(pubC));
console.log('P2SH-P2WPKH', b58c.encode(cat([0x05], h160(redeem))));
const w = bech32.toWords(h160(pubC));
w.unshift(0);
console.log('P2WPKH', bech32.encode('bc', w), 'tb', bech32.encode('tb', w));
// P2TR BIP86 for key 1
const tagged = (tag, ...m) => {
  const t = sha256(new TextEncoder().encode(tag));
  return sha256(cat(t, t, ...m));
};
const P = pubC.slice(1);
const t = tagged('TapTweak', P);
const Pp = secp256k1.Point.fromBytes(cat([2], P));
const Q = Pp.add(secp256k1.Point.BASE.multiply(BigInt('0x' + hex(t))));
const qx = Q.toBytes(true).slice(1);
const tw = bech32m.toWords(qx);
tw.unshift(1);
console.log('P2TR key1', bech32m.encode('bc', tw));
console.log('n', secp256k1.Point.CURVE().n.toString(16));
// BIP32 TV1
const m = HDKey.fromMasterSeed(hexToBytes('000102030405060708090a0b0c0d0e0f'));
console.log('m xprv', m.privateExtendedKey);
console.log('m xpub', m.publicExtendedKey);
console.log(
  'm chain',
  hex(m.chainCode),
  'priv',
  hex(m.privateKey),
  'pub',
  hex(m.publicKey),
  'fp',
  m.fingerprint.toString(16),
);
const c = m.derive("m/0'");
console.log(
  "m/0' xprv",
  c.privateExtendedKey,
  'pfp',
  c.parentFingerprint.toString(16),
  'priv',
  hex(c.privateKey),
);
// BIP39
console.log(
  'bip39 seed',
  hex(bip39.mnemonicToSeedSync(bip39.entropyToMnemonic(new Uint8Array(16), wordlist), 'TREZOR')),
);
console.log(
  'bip39 xprv',
  HDKey.fromMasterSeed(
    bip39.mnemonicToSeedSync(
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
      'TREZOR',
    ),
  ).privateExtendedKey,
);
// BIP84
const s = bip39.mnemonicToSeedSync(
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
);
const r = HDKey.fromMasterSeed(s);
const k84 = r.derive("m/84'/0'/0'/0/0");
const w84 = bech32.toWords(h160(k84.publicKey));
w84.unshift(0);
console.log(
  'BIP84',
  hex(k84.publicKey),
  bech32.encode('bc', w84),
  b58c.encode(cat([0x80], k84.privateKey, [1])),
);
const k86 = r.derive("m/86'/0'/0'/0/0");
const ik = k86.publicKey.slice(1);
const Q86 = secp256k1.Point.fromBytes(cat([2], ik)).add(
  secp256k1.Point.BASE.multiply(BigInt('0x' + hex(tagged('TapTweak', ik)))),
);
const w86 = bech32m.toWords(Q86.toBytes(true).slice(1));
w86.unshift(1);
console.log('BIP86', hex(ik), bech32m.encode('bc', w86));
const k44 = r.derive("m/44'/0'/0'/0/0");
console.log('BIP44 m/44h/0h/0h/0/0', b58c.encode(cat([0], h160(k44.publicKey))));
const k49 = r.derive("m/49'/0'/0'/0/0");
console.log(
  'BIP49 mainnet m/49h/0h/0h/0/0',
  b58c.encode(cat([5], h160(cat([0, 0x14], h160(k49.publicKey))))),
);
// BIP340 csv
let ok = 0,
  bad = 0;
for (const line of fs.readFileSync('../dl/bip340.csv', 'utf8').trim().split('\n').slice(1)) {
  const [i, sk, pk, aux, msg, sig, res] = line.split(',');
  let v;
  try {
    v = schnorr.verify(hexToBytes(sig), hexToBytes(msg), hexToBytes(pk));
  } catch (e) {
    v = false;
  }
  let sOK = true;
  if (sk)
    sOK = hex(schnorr.sign(hexToBytes(msg), hexToBytes(sk), hexToBytes(aux))).toUpperCase() === sig;
  if (v === (res === 'TRUE') && sOK) ok++;
  else {
    bad++;
    console.log('fail', i);
  }
}
console.log('bip340', ok, 'ok', bad, 'bad');
// bech32 vectors
for (const a of [
  'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd',
  'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
]) {
  for (const [n, e] of [
    ['bech32', bech32],
    ['bech32m', bech32m],
  ]) {
    try {
      e.decode(a);
      console.log(a.slice(0, 14), n, 'decodes');
    } catch (x) {
      console.log(a.slice(0, 14), n, 'rejects');
    }
  }
}
