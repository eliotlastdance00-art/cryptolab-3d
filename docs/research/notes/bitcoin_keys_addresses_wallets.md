# Bitcoin keys, addresses and HD wallets: algorithms, byte formats, test vectors and JS libraries (for a browser "Wallet lab")

Method note: All BIP texts and vector files were downloaded raw from github.com/bitcoin/bips (master) and github.com/trezor/python-mnemonic on 2026-12-12. Values below were copied from those files. In addition, every value marked **[VERIFIED-RUN]** was recomputed locally in Node v26.5.1 using @noble/curves 2.5.0, @noble/hashes 2.5.0, @scure/base 2.5.1, @scure/bip32 2.5.0, @scure/bip39 2.5.0 and matched exactly. (Script kept at /private/tmp/claude-501/s/448210605470/scratchpad/verify_vectors.mjs; scratch, may be cleaned.) Values marked **[COMPUTED, NOT IN A BIP]** were produced by that script but do not appear in any primary-source test vector.

**IMPORTANT CORRECTION to the assignment brief:** for private key 1, the brief labels the addresses the wrong way round. **1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH is the COMPRESSED-key address, and 1EHNa6Q4Jz2uvNExL497mE43ikXhwF6kZm is the UNCOMPRESSED-key address** [VERIFIED-RUN]. See Q3.

## Q1. Private keys: valid range, entropy, WIF

### Takeaway

A private key is a 256-bit integer k with 1 ≤ k ≤ n−1, where n = FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFE BAAEDCE6 AF48A03B BFD25E8C D0364141. WIF = Base58Check(0x80 or 0xEF ‖ 32-byte k [‖ 0x01 if the pubkey is compressed]). The checksum is the first 4 bytes of SHA256(SHA256(payload)).

### Cited Findings

- secp256k1 group order n = `fffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141` [VERIFIED-RUN from @noble/curves `Point.CURVE().n`]. BIP32 treats a key as invalid if parse256(IL) is 0 or ≥ n. This is the same validity rule (1..n−1) — [BIP32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- BIP340 requires a fresh, uniformly random, unpredictable 32-byte `rand`/aux value per signature, and warns that reusing a key across RFC6979-ECDSA and BIP340 can leak the key through nonce reuse — [BIP340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki)
- bitcoinjs-lib uses `window.crypto.getRandomValues` in browsers (via `randombytes`) or Node `crypto.randomBytes`. Its ECC backend (tiny-secp256k1) uses RFC6979 deterministic nonces "to help prevent k re-use" — [bitcoinjs-lib README](https://github.com/bitcoinjs/bitcoinjs-lib)
- Base58Check encoding prepends a version byte, appends a 4-byte checksum, and converts the whole thing as a big-endian bignum to base 58. Each leading 0x00 byte becomes one leading '1' — [Bitcoin Wiki: Base58Check encoding](https://en.bitcoin.it/wiki/Base58Check_encoding)
- **WIF for k = 1 [VERIFIED-RUN]:**
  - mainnet uncompressed (0x80 ‖ k): `5HpHagT65TZzG1PH3CSu63k8DbpvD8s5ip4nEB3kEsreAnchuDf`
  - mainnet compressed (0x80 ‖ k ‖ 0x01): `KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn`
  - testnet compressed (0xEF ‖ k ‖ 0x01): `cMahea7zqjxrtgAbB7LSGbcQUr1uX1ojuat9jZodMN87JcbXMTcA`
- BIP84 gives a primary-source WIF example: the m/84'/0'/0'/0/0 key is `KyZpNDKnfs94vbrwhJneDi77V6jF64PWPF8x5cdJb8ifgg2DUc9d` with pubkey `0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c` [VERIFIED-RUN] — [BIP84](https://github.com/bitcoin/bips/blob/master/bip-0084.mediawiki)
- BIP49 gives a testnet WIF `cULrpoZGXiuC19Uhvykx7NugygA3k86b3hmdCeyvHYQZSxojGyXJ` = hex `c9bdb49cfbaedca21c4b1f3a7803c34636b1d7dc55a717132443fc3f4c5867e8` — [BIP49](https://github.com/bitcoin/bips/blob/master/bip-0049.mediawiki)

### Inferences

- Lab RNG: use `crypto.getRandomValues(new Uint8Array(32))` and reject if the value is 0 or ≥ n (rejection sampling). A reject happens with probability about 2^-128. Noble's `secp256k1.utils.randomSecretKey()` does this for you.
- What the leading WIF character means: mainnet uncompressed starts with '5', mainnet compressed with 'K'/'L', testnet compressed with 'c'. This is consistent with the examples above. The general rule was not separately sourced.

### Gaps

- The "5/K/L/9/c" prefix rules are standard, but I did not fetch a primary page that lists them explicitly. Only the example values above are verified.

## Q2. Public keys: point multiplication, SEC encodings, x-only keys

### Takeaway

K = k·G. SEC compressed is 33 bytes: 0x02 (even y) or 0x03 (odd y) ‖ X. SEC uncompressed is 65 bytes: 0x04 ‖ X ‖ Y. A BIP340 x-only key is the 32-byte X, with the point implicitly taken to have even Y. Taproot uses x-only keys.

### Cited Findings

- **k = 1 public keys (= generator G) [VERIFIED-RUN]:**
  - uncompressed: `0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8`
  - compressed: `0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798`. BIP173 uses this exact pubkey for its address examples — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
- BIP32 serP(P) is the SEC1 compressed form (0x02 + (y&1)) ‖ ser256(x). When importing an xpub, implementations must check that X is on the curve — [BIP32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- BIP340: a public key is the X coordinate of a point P with even Y. The tagged hash is hash_name(x) = SHA256(SHA256(tag) ‖ SHA256(tag) ‖ x). The signature satisfies s⋅G = R + tagged_hash(r ‖ pk ‖ m)⋅P — [BIP340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki)
- BIP340 official vectors: [test-vectors.csv](https://github.com/bitcoin/bips/blob/master/bip-0340/test-vectors.csv). It has 19 rows (index 0–18) with columns `index,secret key,public key,aux_rand,message,signature,verification result,comment`. Row 0: sk `…0003`, pk `F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9`, aux 00×32, msg 00×32, sig `E907831F80848D1069A5371B402410364BDF1C5F8307B0084C55F1CE2DCA821525F66A4A85EA8B71E482A74F382D2CE5EBEEE8FDB2172F477DF4900D310536C0`, TRUE. Row 1: sk `B7E151628AED2A6ABF7158809CF4F3C762E7160F38B4DA56A784D9045190CFEF`, pk `DFF1D77F2A671C5F36183726DB2341BE58FEAE1DA2DECED843240F7B502BA659`, aux `…0001`, msg `243F6A8885A308D313198A2E03707344A4093822299F31D0082EFA98EC4E6C89`, sig `6896BD60EEAE296DB48A229FF71DFE071BDE413E6D43F917DC8DCF8C78DE33418906D11AC976ABCCB20B091292BFF4EA897EFCB639EA871CFA95F6DE339E4B0A`, TRUE. **All 19 rows passed** (sign where sk is given, and verify) with @noble/curves `schnorr` [VERIFIED-RUN].

### Inferences

- For teaching: show that the same X with the 02 and 03 prefixes gives two different points (y and p−y). An x-only key drops that parity bit, so Taproot normalizes the secret key (k or n−k) to get even Y. See `taproot_tweak_seckey` in BIP341.
- Lab tests can ship the BIP340 CSV as a fixture and loop over it exactly as in the verification script.

### Gaps

- None material.

## Q3. Address types: exact steps and verified examples

### Takeaway

- P2PKH = Base58Check(0x00 ‖ HASH160(pubkey)).
- P2SH = Base58Check(0x05 ‖ HASH160(redeemScript)).
- P2WPKH / P2WSH = Bech32(hrp "bc"/"tb", [witver 0] + convertbits(program, 8→5)), with a 20- or 32-byte program.
- P2TR = Bech32m(hrp, [witver 1] + 5-bit(32-byte x-only output key Q)), where Q = P + int(hash_TapTweak(P))·G for a key-path-only output.

### Cited Findings

- **Private key 1, verified addresses [VERIFIED-RUN]:**
  - HASH160(uncompressed pubkey) = `91b24bf9f5288532960ac687abb035127b1d28a5` → P2PKH **`1EHNa6Q4Jz2uvNExL497mE43ikXhwF6kZm` (uncompressed)**
  - HASH160(compressed pubkey) = `751e76e8199196d454941c45d1b3a323f1433bd6` → P2PKH **`1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH` (compressed)**
  - testnet P2PKH (0x6F), compressed: `mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r`
  - P2SH-P2WPKH (redeemScript `0014‖h160`, version 0x05): `3JvL6Ymt8MVWiCNHC7oWU6nLeHNJKLZGLN` [COMPUTED, NOT IN A BIP]
  - P2WPKH: `bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4` / testnet `tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx`. These match BIP173's examples exactly — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
  - P2TR (BIP86-style key-path tweak, no script tree): `bc1pmfr3p9j00pfxjh0zmgp99y8zftmd3s5pmedqhyptwy6lm87hf5sspknck9` [COMPUTED, NOT IN A BIP]. Note: BIP350's vector `bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0` = `5120 79be…1798` is the **untweaked** G x-coordinate. It is an encoding vector, not a properly tweaked Taproot address.
- BIP173 P2WSH examples (script = `key OP_CHECKSIG` with the G pubkey): mainnet `bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3`, testnet `tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7` — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
- BIP49 worked P2SH-P2WPKH example: keyhash `38971f73930f6c141d977ac4fd4a727c854935b3` → scriptSig/redeem `001438971f73930f6c141d977ac4fd4a727c854935b3` → HASH160 `336caa13e08b96080a32b5d818d59b4ab3b36742` → testnet `2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2` — [BIP49](https://github.com/bitcoin/bips/blob/master/bip-0049.mediawiki)
- Segwit address format: HRP "bc" (mainnet) / "tb" (testnet); data = 1 char witness version + the 2–40-byte witness program regrouped MSB-first into 5-bit groups and zero-padded at the end — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
- Bech32 string rules:
  - at most 90 chars
  - HRP is 1–83 ASCII chars in the range 33–126
  - the separator is the last '1'
  - data charset `qpzry9x8gf2tvdw0s3jn54khce6mua7l` (excludes 1, b, i, o)
  - 6-char checksum
  - no mixed case
  - GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
  - hrp_expand = [ord>>5] + [0] + [ord&31]
  - Bech32 verify: polymod(...) == 1
  - guaranteed to detect any error affecting ≤ 4 characters; < 1 in 10^9 chance of missing more errors
  - Source: [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
- Bech32m changes only the final constant: XOR with `0x2bc830a3` instead of 1. Witness v0 must use Bech32, and v1–v16 must use Bech32m. Decoders must check the encoding against the version, the program length 2–40, version ≤ 16, and that a v0 program is exactly 20 or 32 bytes — [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki)
- **Why Bech32m:** in Bech32, "whenever the final character is a 'p', inserting or deleting any number of 'q' characters immediately preceding it does not invalidate the checksum". v0 was unaffected because its addresses only have two allowed lengths. Allowing both encodings for v0 was rejected because it "makes it equivalent to only have 29 bits of checksum". A valid Bech32 string and a valid Bech32m string of the same length differ in at least 3 characters. The break in forward compatibility was intentional: tests had found wallets that would burn funds when sending to v1 — [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki)
- Taproot tweak: t = int(hash_TapTweak(P ‖ h)), and the tweak fails if t ≥ n. Q = lift_x(P) + t·G, and the output is x(Q) plus a parity bit. With no script path, use Q = P + int(hash_TapTweak(bytes(P)))·G — [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki)
- **BIP173 test vectors (copy):**
  - valid Bech32 strings: `A12UEL5L`, `a12uel5l`, `an83characterlonghumanreadablepartthatcontainsthenumber1andtheexcludedcharactersbio1tt5tgs`
  - valid segwit address: `BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4` → `0014751e76e8199196d454941c45d1b3a323f1433bd6`
  - invalid: `tc1qw508d6qejxtdg4y5r3zarvary0c5xw7kg3g4ty` (HRP)
  - invalid: `bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5` (checksum)
  - invalid: `BC13W508D6QEJXTDG4Y5R3ZARVARY0C5XW7KN40WF2` (witness version)
  - invalid: `bc1rw5uspcuh` (program length)
  - invalid: `BC1QR508D6QEJXTDG4Y5R3ZARVARYV98GJ9P` (v0 length)
  - invalid: `tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sL5k7` (mixed case)
  - invalid: `bc1zw508d6qejxtdg4y5r3zarvaryvqyzf3du` (>4 bits padding)
  - invalid: `tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3pjxtptv` (non-zero padding)
  - invalid: `A1G7SGD8` (checksum computed with uppercase HRP)
  - invalid: `10a06t8` and `1qzzfhee` (empty HRP)
  - Source: [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)
- **BIP350 test vectors (copy):**
  - valid Bech32m strings: `A1LQFN3A`, `a1lqfn3a`, `abcdef1l7aum6echk45nj3s0wdvt2fg8x9yrzpqzd3ryx`, `split1checkupstagehandshakeupstreamerranterredcaperredlc445v`
  - valid v1 address: `bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y` → `5128751e…3bd6751e…3bd6`
  - valid v16 address: `BC1SW50QGDZ25J` → `6002751e`
  - valid v2 address: `bc1zw508d6qejxtdg4y5r3zarvaryvaxxpcs` → `5210751e76e8199196d454941c45d1b3a323`
  - valid testnet v1 address: `tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c` → `5120000000c4a5…6433`
  - valid v1 address: `bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0` → `512079be667e…1798`
  - invalid: `bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd` (Bech32 used instead of Bech32m)
  - invalid: `bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kemeawh` (Bech32m used instead of Bech32)
  - invalid: `bc1pw5dgrnzv` (1-byte program)
  - invalid: `BC130XLXVLHEMJA6C4DQV22UAPCTQUPFHLXM9H8Z3K2E72Q4K9HCZ7VQ7ZWS8R` (witness version)
  - invalid: `M1VUXWEZ` (checksum computed with uppercase HRP)
  - Source: [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki)
- [VERIFIED-RUN] @scure/base `bech32.decode` accepts `bc1qw508…v8f3t4` and `bech32m.decode` rejects it. For `bc1p0xlx…h2y7hd` it is the other way round. This confirms the checksum polymorphism.

### Inferences

- The lab should implement Bech32 by hand (it is about 40 lines) and cross-check it against @scure/base. Show the checksum polymorphism by flipping the final constant (1 vs 0x2bc830a3) and showing that the same payload produces a different last 6 characters.
- Testnet/regtest prefixes for safe demos: testnet P2PKH 0x6F ('m'/'n'), testnet WIF 0xEF, Bech32 HRP "tb". Regtest HRP is "bcrt". That last value comes from Bitcoin Core chainparams knowledge; I did not fetch it from a primary source.

### Gaps

- The regtest HRP "bcrt" and the testnet P2SH version byte 0xC4 were not confirmed from a fetched primary source in this session.

## Q4. Base58 alphabet and its rationale

### Takeaway

The alphabet is `123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz` (58 symbols). It removes 0, O, I and l because they look alike in some fonts. Each leading zero byte is encoded as a '1'.

### Cited Findings

- Alphabet string, and the rationale: "Don't want 0OIl characters that look the same in some fonts". Base58Check adds a version byte and a 4-byte double-SHA256 checksum. The leading-'1' rule preserves leading 0x00 bytes. The wiki warns that bignum libraries which clip or prepend zero bytes can produce valid-looking but unspendable addresses — [Bitcoin Wiki: Base58Check encoding](https://en.bitcoin.it/wiki/Base58Check_encoding)
- Bech32 instead uses a case-insensitive base32 charset chosen with visual-similarity data, which is better for QR codes and reading aloud (about 15% longer) — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)

### Inferences

- Lab exercise: P2PKH addresses start with '1' because of the 0x00 version byte. That byte is a "leading zero" encoded as '1'.

### Gaps

- None.

## Q5. HD wallets: BIP32, BIP39, BIP44/49/84/86

### Takeaway

Steps from randomness to an address:

1. Generate entropy.
2. Convert it to a BIP39 mnemonic (entropy + checksum bits, split into 11-bit word indexes).
3. Derive the seed with PBKDF2-HMAC-SHA512 (2048 iterations, 64 bytes).
4. Compute the BIP32 master key with HMAC-SHA512("Bitcoin seed", seed).
5. Derive child keys along the path m/purpose'/coin'/account'/change/index.
6. Encode the address with the scheme that matches the purpose: 44 = P2PKH, 49 = P2SH-P2WPKH, 84 = P2WPKH, 86 = P2TR.

### Cited Findings

**BIP32** — [BIP32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)

- Master key: I = HMAC-SHA512(Key = "Bitcoin seed", Data = S), where the seed is 128–512 bits (256 advised). The master secret is IL and the chain code is IR. The key is invalid if IL = 0 or IL ≥ n.
- Indices 0..2^31−1 are normal and 2^31..2^32−1 are hardened. i_H = i + 2^31.
- Hardened private child: I = HMAC-SHA512(c_par, 0x00 ‖ ser256(k_par) ‖ ser32(i)).
- Normal child: I = HMAC-SHA512(c_par, serP(point(k_par)) ‖ ser32(i)).
- The child secret is k_i = IL + k_par mod n, and the child chain code is IR. If IL ≥ n or k_i = 0, the key is invalid: skip to the next i (probability below 2^-127).
- Public derivation CKDpub works only for non-hardened indices.
- An xpub reveals all non-hardened descendant public keys.
- Key identifier = HASH160(serP(K)). Fingerprint = the first 4 bytes of the identifier.
- Serialization is 78 bytes:
  - version (4)
  - depth (1)
  - parent fingerprint (4; 0 for the master)
  - child number (4, big-endian)
  - chain code (32)
  - key data (33): serP(K), or 0x00 ‖ k
- Version bytes: mainnet 0x0488B21E (xpub) / 0x0488ADE4 (xprv); testnet 0x043587CF (tpub) / 0x04358394 (tprv).
- Base58Check of the 78 bytes gives exactly 111 characters.
- **Test vector 1**, seed `000102030405060708090a0b0c0d0e0f`:
  - m xpub `xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8`
  - m xprv `xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi`
  - m/0H xpub `xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw`
  - m/0H xprv `xprv9uHRZZhk6KAJC1avXpDAp4MDc3sQKNxDiPvvkX8Br5ngLNv1TxvUxt4cV1rGL5hj6KCesnDYUhd7oWgT11eZG7XnxHrnYeSvkzY7d2bhkJ7`
  - m/0H/1 xpub `xpub6ASuArnXKPbfEwhqN6e3mwBcDTgzisQN1wXN9BJcM47sSikHjJf3UFHKkNAWbWMiGj7Wf5uMash7SyYq527Hqck2AxYysAA7xmALppuCkwQ`
  - m/0H/1 xprv `xprv9wTYmMFdV23N2TdNG573QoEsfRrWKQgWeibmLntzniatZvR9BmLnvSxqu53Kw1UmYPxLgboyZQaXwTCg8MSY3H2EU4pWcQDnRnrVA1xe8fs`
  - m/0H/1/2H xprv `xprv9z4pot5VBttmtdRTWfWQmoH1taj2axGVzFqSb8C9xaxKymcFzXBDptWmT7FwuEzG3ryjH4ktypQSAewRiNMjANTtpgP4mLTj34bhnZX7UiM`
  - m/0H/1/2H/2 xprv `xprvA2JDeKCSNNZky6uBCviVfJSKyQ1mDYahRjijr5idH2WwLsEd4Hsb2Tyh8RfQMuPh7f7RtyzTtdrbdqqsunu5Mm3wDvUAKRHSC34sJ7in334`
  - m/0H/1/2H/2/1000000000 xprv `xprvA41z7zogVVwxVSgdKUHDy1SKmdb533PjDz7J6N6mV6uS3ze1ai8FHa8kmHScGpWmj4WggLyQjgPie1rFSruoUihUZREPSL39UNdE3BBDu76`
  - xpub `xpub6H1LXWLaKsWFhvm6RVpEL9P4KfRZSW7abD2ttkWP3SSQvnyA8FSVqNTEcYFgJS2UaFcxupHiYkro49S8yGasTvXEYBVPamhGW6cFJodrTHy`
- The m and m/0H strings match [VERIFIED-RUN]. Decoded raw fields for TV1 m [VERIFIED-RUN]:
  - chain code `873dff81c02f525623fd1fe5167eac3a55a049de3d314bb42ee227ffed37d508`
  - private key `e8f32e723decf4051aefac8e2c93c9c5b214313817cdb01a1494b917c8436b35`
  - pubkey `0339a36013301597daef41fbe593a02cc513d0b55527ec2df1050e2e8ff49c85c2`
  - fingerprint `3442193e`, which is the parent fingerprint of m/0H
  - m/0H private key `edb2e14f9ee77d26dd93b4ecede8d16ed408ce149b6cd80b0715a2d911a0afea`
- BIP32 also has test vectors 2–5. TV5 contains invalid keys, for example `xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHL` (invalid checksum) and the "zero depth with non-zero parent fingerprint" cases.

**BIP39** — [BIP39](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki)

- ENT is 128–256 bits, a multiple of 32. CS = ENT/32 bits, taken as the first bits of SHA256(entropy). MS = (ENT+CS)/11 words. 128→12 words, 160→15, 192→18, 224→21, 256→24.
- Each 11-bit group indexes a 2048-word list.
- Seed = PBKDF2(password = mnemonic in UTF-8 NFKD, salt = "mnemonic" + passphrase in NFKD, 2048 iterations, HMAC-SHA512, 64 bytes).
- Every passphrase yields a valid wallet, which gives plausible deniability.
- Non-English wordlists are "strongly discouraged".
- **Official wordlists (10):** English, Japanese, Korean, Spanish, Chinese Simplified, Chinese Traditional, French, Italian, Czech, Portuguese — [bip-0039-wordlists.md](https://github.com/bitcoin/bips/blob/master/bip-0039/bip-0039-wordlists.md). **There is no Turkish (or Russian) list in the BIP.**
- Trezor python-mnemonic ships **extra non-BIP lists: russian.txt and turkish.txt**, and its vectors.json has keys including `russian` and `turkish` — [trezor/python-mnemonic wordlists](https://github.com/trezor/python-mnemonic/tree/master/src/mnemonic/wordlist), [vectors.json](https://github.com/trezor/python-mnemonic/blob/master/vectors.json)
- @scure/bip39 ships exactly the 10 BIP lists (czech, english, french, italian, japanese, korean, portuguese, simplified-chinese, spanish, traditional-chinese). **It has no Turkish list** [checked in the installed package 2.5.0 and in the repo `src/wordlists`] — [scure-bip39](https://github.com/paulmillr/scure-bip39)
- **Trezor vectors (passphrase "TREZOR"; 24 English entries)** — [vectors.json](https://github.com/trezor/python-mnemonic/blob/master/vectors.json):
  - Entropy `00000000000000000000000000000000`:
    - mnemonic `abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about`
    - seed `c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04`
    - xprv `xprv9s21ZrQH143K3h3fDYiay8mocZ3afhfULfb5GX8kCBdno77K4HiA15Tg23wpbeF1pLfs1c5SPmYHrEpTuuRhxMwvKDwqdKiGJS9XFKzUsAF`
    - all three [VERIFIED-RUN]
  - Entropy `ffffffffffffffffffffffffffffffff`:
    - mnemonic `zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong`
    - seed `ac27495480225222079d7be181583751e86f571027b0497b5b5d11218e0a8a13332572917f0f8e5a589620c6f15b11c61dee327651a14c34e18231052e48c069`
  - Entropy 00×32:
    - mnemonic `abandon` ×23 + `art`
    - seed `bda85446c68413707090a52022edd26a1c9462295029f2e60cd7c4f2bbd3097170af7a4d73245cafa9c3cca8d561a7c3de6f5d4a10be8ed2a5e608d68f92fcc8`
  - Entropy ff×32:
    - mnemonic `zoo` ×23 + `vote`
    - seed `dd48c104698c30cfe2b6142103248622fb7bb0ff692eebb00089b32d22484e1613912f0a5b694407be899ffd31ed3992c456cdf60f5d4564b8ba3f05a69890ad`
  - Last entry, entropy `f585c11aec520db57dd353c69554b21a89b20fb0650966fa0a9d6f74fd989d8f`:
    - mnemonic `void come effort suffer camp survey warrior heavy shoot primary clutch crush open amazing screen patrol group space point ten exist slush involve unfold`
    - seed `01f5bced59dec48e362f2c45b5de68b9fd6c92c6634f44d6d40aab69056506f0e35524a518034ddc1192e1dacd32c1ed3eaa3c3b131c88ed8e7e54c49a5d0998`
- BIP39 also points to a Japanese test file with heavily normalized symbol passphrases: https://github.com/bip32JP/bip32JP.github.io/blob/master/test_JP_BIP39.json (useful for NFKD tests).

**Paths**

- BIP44: m / purpose' / coin_type' / account' / change / address_index. coin_type 0' = Bitcoin (0x80000000) and 1' = Bitcoin Testnet (0x80000001). change 0 = external (receive) and 1 = internal (change) — [BIP44](https://github.com/bitcoin/bips/blob/master/bip-0044.mediawiki)
- BIP84 vectors (mnemonic "abandon … about", **no passphrase**) — [BIP84](https://github.com/bitcoin/bips/blob/master/bip-0084.mediawiki):
  - rootpriv `zprvAWgYBBk7JR8Gjrh4UJQ2uJdG1r3WNRRfURiABBE3RvMXYSrRJL62XuezvGdPvG6GFBZduosCc1YP5wixPox7zhZLfiUm8aunE96BBa4Kei5`
  - m/84'/0'/0'/0/0 → `bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu` [VERIFIED-RUN]
  - m/84'/0'/0'/0/1 → pubkey `03e775fd51f0dfb8cd865d9ff1cca2a158cf651fe997fdc9fee9c1d3b5e995ea77`, address `bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g`
  - m/84'/0'/0'/1/0 → pubkey `03025324888e429ab8e3dbaf1f7802648b9cd01e9b418485c5fa4c1b9b5700e1a6`, address `bc1q8c6fshw2dlwun7ekn9qwf37cu2rn755upcp6el`
  - Note that BIP84 uses SLIP-132-style zprv/zpub prefixes, not xprv.
- BIP86 vectors (same mnemonic, no passphrase) — [BIP86](https://github.com/bitcoin/bips/blob/master/bip-0086.mediawiki):
  - rootpriv `xprv9s21ZrQH143K3GJpoapnV8SFfukcVBSfeCficPSGfubmSFDxo1kuHnLisriDvSnRRuL2Qrg5ggqHKNVpxR86QEC8w35uxmGoggxtQTPvfUu`
  - m/86'/0'/0'/0/0:
    - internal_key `cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115`
    - output_key `a60869f0dbcf1dc659c9cecbaf8050135ea9e8cdc487053f1dc6880949dc684c`
    - address `bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr`
    - [VERIFIED-RUN, including the manual TapTweak]
  - m/86'/0'/0'/0/1: `bc1p4qhjn9zdvkux4e44uhx8tc55attvtyu358kutcqkudyccelu0was9fqzwh`
  - m/86'/0'/0'/1/0: `bc1p3qkhfews2uk44qtvauqyr2ttdsw7svhkl9nkm9s9c3x4ax5h60wqwruhk7`
- BIP49 vector (testnet, m/49'/1'/0'/0/0, same mnemonic) → `2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2` — [BIP49](https://github.com/bitcoin/bips/blob/master/bip-0049.mediawiki)
- BIP44 contains **no address test vectors**. The same mnemonic gives m/44'/0'/0'/0/0 → `1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA` and BIP49 mainnet m/49'/0'/0'/0/0 → `37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf` [COMPUTED, NOT IN A BIP].

### Inferences

- One mnemonic ("abandon … about", empty passphrase) can drive a single end-to-end lab test suite across all four purposes. The 44 and mainnet-49 values are self-computed, so cross-check them against a second implementation (bitcoinjs-lib or Bitcoin Core) before treating them as gold.
- A good teaching contrast: with passphrase "TREZOR" vs "", the same 12 words produce completely different seeds (c55257… vs the BIP84/86 root).

### Gaps

- No official test vectors for BIP44 P2PKH addresses were found in the BIP.

## Q6. Where coins are "stored"; watch-only, backups, hardware wallets, multisig

### Takeaway

Wallets hold keys (or seeds), not coins. Coins are UTXOs locked by scriptPubKeys on the blockchain. Whoever can produce a valid witness or signature for a UTXO controls it.

### Cited Findings

- An extended public key can derive all non-hardened descendant public keys (and so their addresses) without any private key. This is the cryptographic basis of watch-only wallets. Leaking an xpub together with any one non-hardened child private key can reveal the parent private key, which is why hardened derivation exists — [BIP32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki) (the BIP's security section discusses this)
- An address is a 1-to-1 encoding of a scriptPubKey (for example `0014 <20B>` for P2WPKH, `5120 <32B>` for P2TR). The BIP173/350 vectors list address → scriptPubKey pairs — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki), [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki)
- P2WSH encodes SHA256 of a witness script, which is the usual container for multisig. The BIP173 example script is `key OP_CHECKSIG` — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki)

### Inferences

- Teaching narrative:
  - The seed backup (12/24 words, plus an optional passphrase) is the wallet. Anyone who has the words has the funds.
  - Hardware wallets keep keys off the internet-connected machine and sign inside the device.
  - Multisig (e.g., 2-of-3 in P2WSH, or Taproot script/MuSig) removes the single point of failure.
  - These are standard concepts. I did not fetch a dedicated primary source this session, e.g., Mastering Bitcoin 3e chapters on wallets.

### Gaps

- No Mastering Bitcoin 3rd edition or learnmeabitcoin page was fetched. The UTXO/hardware-wallet/multisig narrative here is uncited background, so the report writer should cite Mastering Bitcoin 3e (github.com/bitcoinbook/bitcoinbook) if needed.

## Q7. JavaScript libraries: audit status, sizes, WebCrypto

### Takeaway

Recommended stack: @noble/curves (secp256k1 + schnorr), @noble/hashes (sha256/512, ripemd160, hmac, pbkdf2), @scure/base (base58check, bech32/bech32m), @scure/bip32 and @scure/bip39. All are by the same author, have zero or minimal dependencies, and work in the browser. Current versions (Dec 2026, npm): curves 2.5.0, hashes 2.5.0, base 2.5.1, bip32 2.5.0, bip39 2.5.0; bitcoinjs-lib 7.0.5. The v2 packages are ESM with `.js` subpath imports, e.g. `@noble/hashes/legacy.js` for ripemd160 and `@scure/bip39/wordlists/english.js`.

### Cited Findings

- @noble/curves: "Audited & minimal". Its README lists audits including a Cure53 audit from Sept 2024 (in-repo PDF `2024-09-cure53-audit-nbl4.pdf`, funded by OpenSats). secp256k1 is "15KB (gzipped)" — [noble-curves](https://github.com/paulmillr/noble-curves)
- @noble/hashes: audited by Cure53 (Jan 2022 report). sha256 is "2.7KB (gzipped)" — [noble-hashes](https://github.com/paulmillr/noble-hashes)
- @scure/base: "4KB (gzipped)". It was independently audited at v1.0.0 (Jan 2022, Cure53). The README now also lists a **self-audit** at v2.2.0 (Apr 2026) — [scure-base](https://github.com/paulmillr/scure-base)
- @scure/bip32: "18KB gzipped with all dependencies bundled". Cure53 audited v1.0.1 (Jan 2022), and it was self-audited at v2.2.0 (Apr 2026) — [scure-bip32](https://github.com/paulmillr/scure-bip32)
- @scure/bip39: "14KB (gzipped) with one wordlist, 79KB with all of them". Cure53 audited v1.0.0 (Jan 2022), and it was self-audited at v2.2.0 (Apr 2026) — [scure-bip39](https://github.com/paulmillr/scure-bip39)
- @noble/secp256k1 (4.8KB gzipped): "The current version has not been independently audited". v1 was audited by Cure53 in Apr 2021. The README points to noble-curves for "improved security" — [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1)
- bitcoinjs-lib: the README tells users to audit dependencies themselves and warns there is no tooling to verify that the npm release matches GitHub. ECC is pluggable (tiny-secp256k1, RFC6979). Recommended browser use is via browserify — [bitcoinjs-lib](https://github.com/bitcoinjs/bitcoinjs-lib)
- WebCrypto (SubtleCrypto) supports PBKDF2 as a deriveKey/deriveBits algorithm — [MDN SubtleCrypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)

### Inferences

- Note the nuance in the audit status: the scure v2 lines have only been independently audited in their v1 predecessors. The 2026 audits are self-audits. A lab should state this accurately.
- WebCrypto can do HMAC-SHA512 and PBKDF2-SHA512, so it can run BIP39 seed and BIP32 master-key computation natively and asynchronously. It does **not** provide secp256k1 (its ECDSA curves are the NIST P-curves) or RIPEMD-160. That claim about curves comes from general knowledge, not a fetched MDN page. A JS library is therefore still required for those. A nice lab demo is to cross-check `crypto.subtle` PBKDF2 output against @noble/hashes `pbkdf2`.
- Bundle estimate for the full stack: roughly 20–35 KB gzipped plus one wordlist, since the scure packages share noble dependencies. This is an inference from the README figures; I did not measure it.

### Gaps

- I did not measure bundle sizes in an actual build. The figures above are the README claims.
- An MDN statement of WebCrypto's named-curve list was not captured this session.

## Q8. Security teaching points and safe demo practice

### Takeaway

Key messages:

- Never reuse or bias nonces. Use RFC6979 for ECDSA and BIP340 aux randomness for Schnorr.
- Avoid address reuse, and use a fresh index per receive for privacy.
- Treat the seed phrase (and passphrase) as the money.
- Run demos on testnet/regtest prefixes, with explicit "do not fund" warnings.

### Cited Findings

- On nonces, BIP340 says rand "must be a fresh uniformly random 32-byte string which is not even partially predictable". It also says that using the same key for both RFC6979-ECDSA and BIP340 can leak the key through nonce reuse — [BIP340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki)
- tiny-secp256k1 in bitcoinjs uses RFC6979 to prevent k reuse — [bitcoinjs-lib](https://github.com/bitcoinjs/bitcoinjs-lib)
- Bech32 and Bech32m implementations "SHOULD NOT implement correction" beyond hinting at error locations, because auto-correction can turn a mistyped address into a valid wrong one and lose funds — [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki), [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki)
- Base58 bignum pitfalls (clipped or extra leading zeros) can create "valid-looking addresses which can be sent to, but cannot be spent from" — [Bitcoin Wiki](https://en.bitcoin.it/wiki/Base58Check_encoding)
- BIP39 software must warn when a mnemonic's checksum is invalid — [BIP39](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki)
- The BIP32 child-key derivation uses a fresh index per address via the change/address_index levels — [BIP44](https://github.com/bitcoin/bips/blob/master/bip-0044.mediawiki)

### Inferences

- Lab defaults:
  - Default to testnet versions (0x6F, 0xEF, "tb", tpub/tprv 0x043587CF/0x04358394).
  - Show a persistent banner: "Educational. Keys generated in a browser tab are not safe for real funds."
  - Never send keys to a server, and never store them in localStorage.
  - Prefer the well-known vector keys (k = 1, "abandon … about") for demos. These are publicly known keys, so any funds sent to them get swept immediately. That makes them a vivid lesson.
- Include a nonce-reuse demo: two ECDSA signatures with the same k let you solve for the private key. Use a toy or deliberately broken signer, clearly labelled.

### Gaps

- I found no primary BIP that quantifies the privacy cost of address reuse. Treat it as a standard teaching point and cite it to Mastering Bitcoin or the Bitcoin Wiki if a citation is required.
