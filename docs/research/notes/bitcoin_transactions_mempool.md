# Bitcoin Transactions, Signing, Mempool & Fee Market (for "Transaction builder lab" + "Mempool & fee market simulator")

Research date: 2026-12-12. Primary sources were downloaded and checked: BIP texts from github.com/bitcoin/bips, Bitcoin Core release notes, Core `master` source headers, and mempool.space docs plus live API responses. Values marked **[verified locally]** were recomputed in Python in this session.

---

## 1. UTXO model, txid, wtxid

### Takeaway

A transaction spends earlier outputs, each named by an outpoint (32-byte txid + 4-byte little-endian vout), and creates new outputs (8-byte LE satoshi value + scriptPubKey). The txid is the double-SHA256 of the serialization **without** marker, flag or witness. Explorers show that hash byte-reversed. The wtxid is the same hash taken over the full segwit serialization.

### Cited Findings

- Segwit serialization is `[nVersion][marker][flag][txins][txouts][witness][nLockTime]`. marker MUST be `0x00` and flag MUST be non-zero, currently `0x01`. — [BIP141](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki)
- BIP141 defines `txid` over the traditional serialization `[nVersion][txins][txouts][nLockTime]` and `wtxid` over the serialization with witness. The coinbase wtxid is defined as 0x00…00. The block's witness root is committed in a coinbase OP_RETURN output. — [BIP141](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki)
- Inside the transaction the outpoint stores the txid in internal byte order. Example: block 170's input stores `c997a5e5…fcd37 04` in the raw hex, and the API/explorer shows the prev txid as `0437cd7f8525ceed2324359c2d0ba26006d92d856a9c20fa0241106ee5a597c9`, which is byte-reversed. — [mempool.space API tx f4184f…](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16)
- **[verified locally]** SHA256(SHA256(raw block-170 tx)) with its bytes reversed = `f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16`, which matches the displayed txid. — computed from the hex served by [mempool.space /api/tx/:txid/hex](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16/hex)
- Fee = sum(input values) − sum(output values). Block 170 spends a 50 BTC coinbase output (5,000,000,000 sat) into 10 BTC + 40 BTC, so fee = 0. — [mempool.space API](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16)

### Inferences

- Change outputs are an ordinary output back to the sender. Block 170 is a historical example: 40 BTC went back to Satoshi's own P2PK key, the same pubkey as the spent output.
- Taking the txid from non-witness data only is what fixes third-party malleability: changing the signature encoding in the witness changes the wtxid but not the txid. The lab can show this by flipping a witness byte and recomputing both hashes.
- Byte-reversal is a display convention: the hash is shown as a little-endian 256-bit integer. The lab should keep "internal order" and "display order" side by side.

### Gaps

- I did not fetch the original Satoshi-client rationale for the reversed display. It is commonly explained as uint256 being printed as a little-endian integer.

---

## 2. Serialization (byte level) with annotated real examples

### Takeaway

Pre-segwit layout: version (4 LE) | CompactSize #inputs | inputs (32 txid + 4 vout + CompactSize scriptSig length + scriptSig + 4 sequence) | CompactSize #outputs | outputs (8 value + CompactSize scriptPubKey length + scriptPubKey) | locktime (4 LE). Segwit inserts `00 01` after the version and adds one witness stack per input before the locktime. Each stack is a CompactSize item count, then for each item a CompactSize length and the item bytes.

### Cited Findings

**Example A: first P2P transaction, block 170 (Satoshi → Hal Finney), legacy P2PK, 275 bytes, weight 1100.** — [mempool.space API](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16) (block_height 170, block_time 1231731025)

Raw hex:
`0100000001c997a5e56e104102fa209c6a852dd90660a20b2d9c352423edce25857fcd3704000000004847304402204e45e16932b8af514961a1d3a1a25fdf3f4f7732e9d624c6c61548ab5fb8cd410220181522ec8eca07de4860a4acdd12909d831cc56cbbac4622082221a8768d1d0901ffffffff0200ca9a3b00000000434104ae1a62fe09c5f51b13905f07f06b99a2f7159b2225f374cd378d71302fa28414e7aab37397f554a7df5f142c21c1b7303b8a0626f1baded5c72a704f7e6cd84cac00286bee0000000043410411db93e1dcdb8a016b49840f8c53bc1eb68a382e97b1482ecad7b148a6909a5cb2e0eaddfb84ccf9744464f82e160bfa9b8b64f9d4c03f999b8643f656b412a3ac00000000`

| Bytes                       | Field                                                        | Meaning                                        |
| --------------------------- | ------------------------------------------------------------ | ---------------------------------------------- |
| `01000000`                  | version                                                      | 1 (LE)                                         |
| `01`                        | input count                                                  | 1                                              |
| `c997a5e5…fcd3704` (32 B)   | prev txid (internal order)                                   | display: `0437cd7f…a597c9`                     |
| `00000000`                  | vout                                                         | 0                                              |
| `48`                        | scriptSig length                                             | 72                                             |
| `47` + `3044…0901`          | scriptSig = PUSH 71 bytes: DER sig + sighash byte `01` (ALL) | `30 44 02 20 <r 32B> 02 20 <s 32B> 01`         |
| `ffffffff`                  | sequence                                                     | final                                          |
| `02`                        | output count                                                 | 2                                              |
| `00ca9a3b00000000`          | value                                                        | 1,000,000,000 sat = 10 BTC (to Hal)            |
| `43` + `41 04ae1a…cd84c ac` | scriptPubKey (67 B)                                          | PUSH65 uncompressed pubkey, OP_CHECKSIG (P2PK) |
| `00286bee00000000`          | value                                                        | 4,000,000,000 sat = 40 BTC (change to Satoshi) |
| `43` + `41 0411db…412a3 ac` | scriptPubKey                                                 | P2PK                                           |
| `00000000`                  | locktime                                                     | 0                                              |

**Example B: BIP143 "Native P2WPKH" official vector (mixed P2PK + P2WPKH inputs, segwit serialization).** — [BIP143](https://github.com/bitcoin/bips/blob/master/bip-0143.mediawiki)

- Unsigned: `0100000002fff7f7881a8099afa6940d42d1e7f6362bec38171ea3edf433541db4e4ad969f0000000000eeffffffef51e1b804cc89d182d279655c3aa89e815b1b309fe287d9b2b55d57b90ec68a0100000000ffffffff02202cb206000000001976a9148280b37df378db99f66f85c95a783a76ac7a6d5988ac9093510d000000001976a9143bde42dbee7e4dbe6a21b2d50ce2f0167faa815988ac11000000`
  - nVersion `01000000` | txin `02` [`fff7f788…969f` `00000000` `00` `eeffffff`] [`ef51e1b8…c68a` `01000000` `00` `ffffffff`] | txout `02` [`202cb20600000000` `1976a914 8280b37d…6d59 88ac`] [`9093510d00000000` `1976a914 3bde42db…815988ac`] | nLockTime `11000000` (=17)
- Input 0 is P2PK: scriptPubKey `2103c9f4836b9a4f77fc0d81f7bcb01b7f1b35916864b9476c241ce9fc198bd25432ac`, value 6.25 BTC, privkey `bbc27228ddcb9209d7fd6f36b02f7dfa6252af40bb2f1cbc7a557da8027ff866`.
- Input 1 is P2WPKH: scriptPubKey `00141d0f172a0ecb48aee1be1f2687d2963ae33f71a1`, value 6 BTC, privkey `619c335025c7f4012e556c2a58b2506e30b8511b53ade95ea316fd8c3286feb9`, pubkey `025476c2e83188368da1ff3e292e7acafcdb3566bb0ad253f62fc70f07aeee6357`.
- Signed: `01000000000102fff7f7881a8099afa6940d42d1e7f6362bec38171ea3edf433541db4e4ad969f00000000494830450221008b9d1dc26ba6a9cb62127b02742fa9d754cd3bebf337f7a55d114c8e5cdd30be022040529b194ba3f9281a99f2b1c0a19c0489bc22ede944ccf4ecbab4cc618ef3ed01eeffffffef51e1b804cc89d182d279655c3aa89e815b1b309fe287d9b2b55d57b90ec68a0100000000ffffffff02202cb206000000001976a9148280b37df378db99f66f85c95a783a76ac7a6d5988ac9093510d000000001976a9143bde42dbee7e4dbe6a21b2d50ce2f0167faa815988ac000247304402203609e17b84f6a7d30c80bfa610b5b4542f32a8a0d5447a12fb1366d7f01cc44a0220573a954c4518331561406f90300e8f3358f51928d43c212a8caed02de67eebee0121025476c2e83188368da1ff3e292e7acafcdb3566bb0ad253f62fc70f07aeee635711000000`
  - BIP143's breakdown: nVersion `01000000`, **marker `00`, flag `01`**, txin 0 has scriptSig `4948 3045…ed01` (P2PK sig), txin 1 has an empty scriptSig `00`. The witness section has `00` (empty stack for input 0) and `02` items for input 1: `47 <71-byte sig ending 01>` and `21 <33-byte pubkey>`. nLockTime `11000000`.
- CompactSize (varint) encoding, standard in Bitcoin serialization: value < 0xFD is 1 byte; `FD`+uint16 LE; `FE`+uint32 LE; `FF`+uint64 LE. — BIP141 and BIP341 use `compact_size` without redefining it ([BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki)). The thresholds come from general Bitcoin reference knowledge and were not re-fetched; see Gaps.

### Inferences

- Example B is the best single vector for a "Transaction builder lab": every byte is labeled in the BIP, it has both legacy and segwit inputs, and it includes the sighash intermediates (section 4). Example A works as the narrative "history" example. Note that its signature uses legacy sighash, which would have to be recomputed to verify it.
- A parser can tell segwit from legacy by checking for a `00` byte where the input count would be, followed by a non-zero flag. A legacy transaction with 0 inputs is invalid anyway.

### Gaps

- I did not fetch a primary source page for the CompactSize byte thresholds (`0xFD/0xFE/0xFF`). They are well known (Core `serialize.h`) but not quoted here.
- I did not pull a "pure" mainnet 1-in-2-out P2WPKH transaction. BIP143's vector is a synthetic transaction, but it is official.

---

## 3. Script: stack machine, opcodes, templates, evaluation

### Takeaway

Script is a stack-based, non-Turing-complete language. Legacy evaluation runs scriptSig, then runs scriptPubKey on the resulting stack. Since BIP16 the two have run as separate executions that share the stack. Success means the stack top is non-zero ("true"). Segwit v0 and v1 use an empty scriptSig and take the data from the witness. The script executed is derived from the witness program: P2WPKH maps to an implicit P2PKH, P2WSH to the witnessScript, and P2TR to a key path or a script path through a control block.

### Cited Findings

- Opcode bytes visible in official vectors: P2PKH = `76 a9 14 <20B> 88 ac` (OP_DUP OP_HASH160 PUSH20 OP_EQUALVERIFY OP_CHECKSIG). P2PK = `21|41 <pubkey> ac` (PUSH33 or PUSH65, then OP_CHECKSIG). P2WPKH = `00 14 <20B>` (OP_0 PUSH20). P2TR = `51 20 <32B>` (OP_1 PUSH32). — [BIP143](https://github.com/bitcoin/bips/blob/master/bip-0143.mediawiki); [BIP341 wallet vectors](https://github.com/bitcoin/bips/blob/master/bip-0341/wallet-test-vectors.json)
- For P2WPKH the BIP143 scriptCode is `1976a914{20-byte-pubkey-hash}88ac`, which is P2PKH run against the witness (sig, pubkey). The example's scriptCode is `1976a9141d0f172a0ecb48aee1be1f2687d2963ae33f71a188ac`. — [BIP143](https://github.com/bitcoin/bips/blob/master/bip-0143.mediawiki)
- OP_CHECKLOCKTIMEVERIFY redefines OP_NOP2 (0xb1) — [BIP65](https://github.com/bitcoin/bips/blob/master/bip-0065.mediawiki). OP_CHECKSEQUENCEVERIFY redefines OP_NOP3 (0xb2) — [BIP112](https://github.com/bitcoin/bips/blob/master/bip-0112.mediawiki).
- Taproot script path: control block `c`, leaf version `v = c[0] & 0xfe`, with 0xc0 for BIP342 tapscript. `k0 = hash_TapLeaf(v || compact_size(len s) || s)`. Merkle nodes use `hash_TapBranch(min || max)` (lexicographic sort). Tweak `t = hash_TapTweak(p || k_m)`. — [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki)
- Annex: if there are ≥2 witness elements and the last starts with `0x50`, that element is the annex. It is removed before execution, and users SHOULD NOT use it. — [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki)
- Standardness limits (Core master `policy.h`): MAX_STANDARD_P2WSH_SCRIPT_SIZE 3600, MAX_STANDARD_P2WSH_STACK_ITEMS 100, MAX_STANDARD_P2WSH_STACK_ITEM_SIZE 80, MAX_STANDARD_TAPSCRIPT_STACK_ITEM_SIZE 80, MAX_STANDARD_SCRIPTSIG_SIZE 1650, MAX_P2SH_SIGOPS 15, MAX_TX_LEGACY_SIGOPS 2500, DEFAULT_PERMIT_BAREMULTISIG true, TX versions 1..3 standard. — [bitcoin/src/policy/policy.h](https://github.com/bitcoin/bitcoin/blob/master/src/policy/policy.h)
- Core test data files exist on master: `src/test/data/script_tests.json` (~242 KB), `tx_valid.json` (~87 KB), `tx_invalid.json` (~56 KB), `sighash.json` (~210 KB). — [bitcoin/src/test/data](https://github.com/bitcoin/bitcoin/tree/master/src/test/data)

### Inferences (step-through a lab can animate. These are standard semantics, not re-quoted from a single source.)

- **P2PKH**: stack after scriptSig is `[sig, pubkey]`. OP_DUP gives `[sig, pk, pk]`. OP_HASH160 gives `[sig, pk, H(pk)]`. PUSH `<hash>` gives `[sig, pk, H(pk), hash]`. OP_EQUALVERIFY pops two and fails if they differ, leaving `[sig, pk]`. OP_CHECKSIG pops both and pushes 1 or 0.
- **P2SH** (BIP16): scriptPubKey `a9 14 <20B> 87` (OP_HASH160 <h> OP_EQUAL). If that returns true, the last scriptSig push (redeemScript) is deserialized and executed on the remaining stack.
- **P2WSH**: `00 20 <sha256(witnessScript)>`. The last witness item is the witnessScript, and it must hash, single SHA256, to the program.
- **OP_CHECKMULTISIG m-of-n**: pops n, n pubkeys, m, m sigs, plus one extra dummy element (the off-by-one bug). The dummy must be empty (NULLDUMMY, BIP147).
- **OP_RETURN (0x6a)** makes an output provably unspendable. It is used for data. Policy is covered in section 6.
- **P2TR key path**: the witness is a single 64-byte Schnorr signature (65 bytes if the sighash type is not DEFAULT). Script path: the witness is `[stack items…, script, control block]`.

### Gaps

- I did not fetch the BIP16, BIP147 or BIP342 texts this session. The P2SH/NULLDUMMY/tapscript details above come from well-established background knowledge.
- I did not inspect the `script_tests.json` format. It is an array of `[scriptSig, scriptPubKey, flags, expected_error, comment]` entries (some with witness/amount prefixes); check before using.

---

## 4. Signing: sighash types, legacy vs BIP143 vs BIP341, DER, low-S, RFC6979, BIP340, Taproot tweak

### Takeaway

Three signature-message algorithms are in use. **Legacy**: a modified copy of the transaction with the sighash type appended, double-SHA256. **BIP143** (segwit v0): a fixed 10-field preimage that commits to the input amount, double-SHA256. **BIP341** (taproot): the tagged hash `TapSighash` over `0x00 || SigMsg`, with single SHA256 sub-hashes, committing to all spent amounts and scriptPubKeys. ECDSA signatures are strict DER with low-S. Schnorr signatures are 64 bytes (BIP340).

### Cited Findings

**BIP143 preimage** — [BIP143](https://github.com/bitcoin/bips/blob/master/bip-0143.mediawiki):
1 nVersion (4 LE); 2 hashPrevouts (32); 3 hashSequence (32); 4 outpoint (32+4); 5 scriptCode; 6 amount (8 LE); 7 nSequence (4); 8 hashOutputs (32); 9 nLockTime (4); 10 sighash type (4 LE).

- hashPrevouts is dSHA256 of all outpoints, or 32 zero bytes if ANYONECANPAY. hashSequence is dSHA256 of all nSequence, or zeros if ANYONECANPAY, SINGLE or NONE. hashOutputs is dSHA256 of all outputs; for SINGLE with index < #outputs it covers only the matching output; otherwise zeros.
- Native P2WPKH vector (input 1, SIGHASH_ALL): hashPrevouts `96b827c8483d4e9b96712b6713a7b68d6e8003a781feba36c31143470b4efd37`; hashSequence `52b0a642eea2fb7ae638c36f6252b6750293dbe574a806984b8e4d8548339a3b`; hashOutputs `863ef3e1a92afbfdb97f31ad0fc7683ee943e9abcf2501590ff8f6551f47e5e5`.
- Full preimage: `0100000096b827c8483d4e9b96712b6713a7b68d6e8003a781feba36c31143470b4efd3752b0a642eea2fb7ae638c36f6252b6750293dbe574a806984b8e4d8548339a3bef51e1b804cc89d182d279655c3aa89e815b1b309fe287d9b2b55d57b90ec68a010000001976a9141d0f172a0ecb48aee1be1f2687d2963ae33f71a188ac0046c32300000000ffffffff863ef3e1a92afbfdb97f31ad0fc7683ee943e9abcf2501590ff8f6551f47e5e51100000001000000`
- sigHash `c37af31116d1b27caf68aae9e3ac82f1477929014d5b917657d0eb49478cb670`. Signature `304402203609e17b84f6a7d30c80bfa610b5b4542f32a8a0d5447a12fb1366d7f01cc44a0220573a954c4518331561406f90300e8f3358f51928d43c212a8caed02de67eebee01`.
- BIP143 also includes P2SH-P2WPKH, P2WSH (with OP_CODESEPARATOR), P2SH-P2WSH 6-of-6 multisig with all six sighash combos, and "no FindAndDelete" examples. — [BIP143](https://github.com/bitcoin/bips/blob/master/bip-0143.mediawiki)

**BIP341 SigMsg** — [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki):

- Valid hash_type values: `0x00` (SIGHASH_DEFAULT, same as ALL), `0x01, 0x02, 0x03, 0x81, 0x82, 0x83`. Any other value is invalid. SINGLE without a matching output is invalid.
- Order: hash_type(1) ‖ nVersion(4) ‖ nLockTime(4) ‖ [if not ACP: sha_prevouts, sha_amounts, sha_scriptpubkeys, sha_sequences (32 each)] ‖ [if not NONE/SINGLE: sha_outputs] ‖ spend_type(1) = ext_flag·2 + annex_present ‖ [ACP: outpoint(36), amount(8), scriptPubKey(35), nSequence(4)] or [input_index(4)] ‖ [sha_annex] ‖ [SINGLE: sha_single_output].
- Sub-hashes use **single** SHA256. Maximum length 206 bytes; formula `174 − 49·is_anyonecanpay − 32·is_none + 32·has_annex`.
- Differences from BIP143: commits to all spent scriptPubKeys and all input amounts (to prevent fee lies to hardware wallets), commits to all nSequence under NONE/SINGLE, and commits to spend_type and annex.
- BIP341 wallet vectors (`wallet-test-vectors.json`, top-level keys `version`, `scriptPubKey`, `keyPathSpending`). keyPathSpending[0] has 7 inputSpending cases. Case 0: txinIndex 0, hashType 3 (SINGLE), internalPrivkey `6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa`, tweak `b86e7be8f39bab32a6f2c0443abbc210f0edac0e2c53d501b36b64437d9c6c70`, tweakedPrivkey `2405b971772ad26915c8dcdf10f238753a9b837e5f8e6a86fd7c0cce5b7296d9`, sigMsg `0003020000000065cd1de3b33bb4…6e33cba0` (leading `00` is the sighash epoch byte), sigHash `2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555`, expected witness `ed7c1647cb97379e76892be0cacff57ec4a7102aa24296ca39af7541246d8ff14d38958d4cc1e2e478e4d4a764bbfd835b16d4e314b72937b29833060b87276c03` (64-byte sig + `03` hashtype byte). Shared intermediates: hashPrevouts `e3b33bb4ef3a52ad1fffb555c0d82828eb22737036eaeb02a235d82b909c4c3f`, hashAmounts `58a6964a4f5f8f0b642ded0a8a553be7622a719da71d1f5befcefcdee8e0fde6`, hashScriptPubkeys `23ad0f61ad2bca5ba6a7693f50fce988e17c3780bf2b1e720cfbb38fbdd52e21`, hashSequences `18959c7221ab5ce9e26c3cd67b22c24f8baa54bac281d8e6b05e400e6c3a957e`, hashOutputs `a2e6dab7c1f0dcd297c8d61647fd17d821541ea69c3cc37dcbad7f90d4eb4bc5`. — [bip-0341/wallet-test-vectors.json](https://github.com/bitcoin/bips/blob/master/bip-0341/wallet-test-vectors.json)
- scriptPubKey vector 0: internalPubkey `d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d`, no script tree, tweakedPubkey `53a1f6e454df1aa2776a2814a721372d6258050de330b3c6d10ee8f4e0dda343`, address `bc1p2wsldez5mud2yam29q22wgfh9439spgduvct83k3pm50fcxa5dps59h4z5`. — same file

**Taproot tweak** — [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki): `t = int(hash_TapTweak(bytes(P) || merkle_root))`, `Q = P + t·G` (P lifted to even y). With no scripts, BIP341 recommends `Q = P + int(hash_TapTweak(bytes(P)))·G`. The secret key is tweaked the same way after negating d if P has odd y.

**BIP340 Schnorr** — [BIP340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki):

- Tagged hash: `hash_name(x) = SHA256(SHA256(tag) || SHA256(tag) || x)`.
- Sign(sk, m, a): d' = int(sk), fail if 0 or ≥ n. P = d'G. d = d' if has_even_y(P), else n − d'. t = bytes(d) XOR hash_BIP0340/aux(a). rand = hash_BIP0340/nonce(t ‖ bytes(P) ‖ m). k' = int(rand) mod n, fail if 0. R = k'G. k = k' if has_even_y(R), else n − k'. e = int(hash_BIP0340/challenge(bytes(R) ‖ bytes(P) ‖ m)) mod n. sig = bytes(R) ‖ bytes((k + e·d) mod n). Verifying before returning is recommended.
- Do not reuse a key across RFC6979-ECDSA and BIP340 with RFC6979-derived rand (risk of nonce reuse).
- Test vectors `bip-0340/test-vectors.csv`: 19 vectors (indices 0–18). Columns: index, secret key, public key, aux_rand, message, signature, verification result, comment. 0–4 TRUE, 5–14 FALSE (e.g. #5 "public key not on the curve", #6 "has_even_y(R) is false", #8 "negated s value", #13 "sig[32:64] is equal to curve order"), 15–18 TRUE with variable-length messages of 0/1/17/100 bytes (added 2022-12). Vector 0: sk `…0003`, pk `F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9`, aux and msg all zeros, sig `E907831F80848D1069A5371B402410364BDF1C5F8307B0084C55F1CE2DCA821525F66A4A85EA8B71E482A74F382D2CE5EBEEE8FDB2172F477DF4900D310536C0`. — [bip-0340/test-vectors.csv](https://github.com/bitcoin/bips/blob/master/bip-0340/test-vectors.csv)

**DER + low-S**:

- Strict DER (BIP66): `0x30 [total-len] 0x02 [R-len] [R] 0x02 [S-len] [S] [sighash]`. — [BIP66](https://github.com/bitcoin/bips/blob/master/bip-0066.mediawiki)
- LOW_S (BIP146): S must be in [1, `0x7FFFFFFF FFFFFFFF FFFFFFFF FFFFFFFF 5D576E73 57A4501D DFE92F46 681B20A0`] (n/2). A high S is trivially malleated to n − S. BIP146 also defines NULLFAIL (a failing signature must be empty). — [BIP146](https://github.com/bitcoin/bips/blob/master/bip-0146.mediawiki). The visible effect is that ECDSA sigs are 71–72 bytes with sighash (r may need a 0x00 pad, s never does). BIP143 example sigs: 0x47 = 71 bytes and 0x48 = 72 bytes.

**RFC6979**:

- The RFC 6979 appendix has no secp256k1 vectors. Widely used community vectors came from a 2013 Bitcoin Forum thread: private key 1, message "Satoshi Nakamoto", SHA-256 gives k = `8F8A276C19F4149656B280621E358CCE24F5F52542772691EE69063B74F15D15`. — [RFC 6979](https://datatracker.ietf.org/doc/html/rfc6979); [bitcointalk topic 285142](https://bitcointalk.org/index.php?topic=285142.20)
- **[verified locally]** My own HMAC-DRBG implementation of RFC6979 (secp256k1 n, SHA-256, x and h as 32-byte big-endian, h = SHA256(msg) mod n) reproduces k = `8f8a276c…74f15d15` for (x=1, "Satoshi Nakamoto"). It also gives (x=1, "All those moments will be lost in time, like tears in rain. Time to die...") → `38aa22d72376b4dbc472e06c3ba403ee0a394da63fc58d88686c611aba98d6b3` and (x=n−1, "Satoshi Nakamoto") → `33a19b60e25fb6f4435af53a3d42d493644827367e6453928554f43e49aa6f90`. These two match the community vectors as I remember them; cross-check before shipping. Script: `/private/tmp/claude-501/s/448210605470/scratchpad/r6979.py`.
- Caveat: an arXiv paper (2026) reports implementations diverge when the hash ≥ n. It says some libraries (libsecp256k1 < 0.2.0, NBitcoin, dcrd, btcec v2) seed with an unreduced hash. — [arXiv 2611.18449](https://arxiv.org/pdf/2611.18449) (not read in full)

### Inferences

- For the lab, sighash flags can be shown as a matrix of "which parts are committed". BIP341's SigMsg is easy to animate as a byte strip with conditional segments.
- With @noble/curves the signatures should match the BIP143 example: RFC6979 is deterministic and the library applies low-S by default. This could be a self-test, but the BIP does not state that its signatures were produced with RFC6979, so the match is not guaranteed. Check it empirically.

### Gaps

- No legacy-sighash vector was extracted this session. Core's `sighash.json` contains `[raw_tx, script, input_index, hashType, expected_sighash]` entries (format from memory; verify).
- The other BIP341 inputSpending cases (1–6) were not transcribed. Use the JSON file directly.

---

## 5. Size, weight, fees, dust, RBF, CPFP, package relay

### Takeaway

weight = base_size × 3 + total_size, and vsize = ceil(weight / 4). Block limit: 4,000,000 WU. Fee rate is sat/vB. Since Core 30 the default relay floor is 0.1 sat/vB. Full-RBF has been the default since Core 28 and unconditional since Core 29. Core 31 (April 2026) replaced ancestor/descendant limits with cluster mempool, using a 64-tx / 101 kvB cluster limit and feerate-diagram RBF.

### Cited Findings

- "Transaction weight is defined as Base transaction size * 3 + Total transaction size". "Virtual transaction size is defined as Transaction weight / 4 (rounded up to the next integer)". Block weight ≤ 4,000,000. — [BIP141](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki)
- Block 170 (no witness) is 275 bytes, weight 1100 (= 275 × 4). — [mempool.space API](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16)
- Core `policy.h` (master): MAX_STANDARD_TX_WEIGHT 400,000; MIN_STANDARD_TX_NONWITNESS_SIZE 65; DUST_RELAY_TX_FEE 3000 sat/kvB; DEFAULT_MIN_RELAY_TX_FEE 100 sat/kvB (= 0.1 sat/vB); DEFAULT_INCREMENTAL_RELAY_FEE 100; DEFAULT_BLOCK_MIN_TX_FEE 1 sat/kvB; DEFAULT_BLOCK_RESERVED_WEIGHT 8000; MAX_DUST_OUTPUTS_PER_TX 1 (ephemeral dust); DEFAULT_CLUSTER_LIMIT 64; DEFAULT_CLUSTER_SIZE_LIMIT_KVB 101; MAX_OP_RETURN_RELAY = MAX_STANDARD_TX_WEIGHT/4. DEFAULT_ANCESTOR_LIMIT 25 and DEFAULT_DESCENDANT_LIMIT 25 constants **still exist in the header**, but the 31.0 notes say these limits are no longer enforced. Their remaining role is unclear and was not investigated. — [policy.h](https://github.com/bitcoin/bitcoin/blob/master/src/policy/policy.h)
- BIP125 (opt-in RBF): signaled by any input with nSequence < 0xfffffffe, or inherited from an unconfirmed signaling ancestor. Rules: (1) originals signal; (2) no new unconfirmed inputs; (3) absolute fee ≥ sum of originals; (4) pays its own bandwidth at ≥ minrelay (incremental); (5) ≤ 100 transactions evicted. — [BIP125](https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki)
- Core 28.0 (2 Oct 2024): `-mempoolfullrbf` default changed 0→1. TRUC (v3) transactions are standard, max 10,000 vB, with limits on spending unconfirmed outputs and sibling eviction. Opportunistic 1-parent-1-child (1p1c) package relay (TRUC parents may pay 0 fee). Pay-to-Anchor (P2A) standard output type. Limited package RBF ("All clusters being conflicted against must be of size 2 or lower"). — [Bitcoin Core 28.0 notes](https://bitcoincore.org/en/releases/28.0/)
- Core 29.0 (14 Apr 2025): `-mempoolfullrbf` option removed, "making full replace-by-fee the standard behavior". Ephemeral dust allows one dust output in a zero-fee transaction, which the child must spend. Orphan parents are fetched from all announcing peers. — [Bitcoin Core 29.0 notes](https://bitcoincore.org/en/releases/29.0/)
- Core 30.0 (10 Oct 2025): `-minrelaytxfee` and `-incrementalrelayfee` defaults set to 0.1 sat/vB; `-blockmintxfee` 0.001 sat/vB; `-datacarriersize` default 100,000 ("effectively uncaps"; `=83` restores the old limit); multiple OP_RETURN outputs allowed, with the limit applying to their combined size; max 2500 legacy sigops per standard tx (in preparation for BIP54); `-maxorphantx` has no effect; orphanage DoS limits per peer. — [Bitcoin Core 30.0 notes](https://bitcoincore.org/en/releases/30.0/). The OP_RETURN change was contested (Knots opposition): [bitcoinist](https://bitcoinist.com/bitcoin-core-v30-goes-live-op_return-debate/)
- Core 31.0 (19 Apr 2026): **cluster mempool**. Default cluster cap is 64 tx and 101 kvB. Ancestor/descendant limits are removed. RBF is accepted only if the mempool's feerate diagram is strictly better (for singleton clusters: higher fee and feerate). The CPFP carve-out is removed (use TRUC + sibling eviction instead). 1p1c parents may be below minrelay, even 0 fee. The fee-estimator minimum bucket drops to 0.1 sat/vB. `-paytxfee`/`settxfee` removed. New `-privatebroadcast` (Tor/I2P). — [Bitcoin Core 31.0 notes](https://bitcoincore.org/en/releases/31.0/)
- Cluster mempool concepts: a cluster is a connected component of related unconfirmed txs. A linearization is an ordering, and chunks are feerate-sorted groups mined together. Block building takes chunks by decreasing feerate. Eviction uses the lowest chunk feerate. Related Optech items: #30285 linearization (2024-08), #32545 spanning-forest linearization (2026-01), #34616 cost model (2026-03), #34075 chunk feerates for mempool-based fee estimation (2026-08). — [Bitcoin Optech: cluster mempool](https://bitcoinops.org/en/topics/cluster-mempool/)

### Inferences (derived arithmetic. Verify in the lab against a library.)

- **P2WPKH 1-in-2-out ≈ 141 vB.** Overhead: version 4 + in-count 1 + out-count 1 + locktime 4 = 10 B × 4 = 40 WU, plus marker+flag 2 WU, so 42 WU (10.5 vB). P2WPKH input: 36 outpoint + 1 empty scriptSig + 4 seq = 41 B × 4 = 164 WU, plus witness (1 count + 1+72 sig + 1+33 pk = 108 WU), so 272 WU (68 vB). P2WPKH output: 8 + 1 + 22 = 31 B, 124 WU (31 vB). Total 42 + 272 + 248 = 562 WU = 140.5, rounded up to **141 vB**. With a 71-byte signature it is 561 WU, still 141 vB.
- P2TR key-path input: 164 WU + witness (1 + 1 + 64) = 230 WU (57.5 vB). P2TR output: 8 + 1 + 34 = 43 B (43 vB). P2PKH input ≈ 148 B; P2PKH output 34 B.
- **Dust threshold** from DUST_RELAY_TX_FEE 3 sat/vB × (output size + estimated spending-input size): P2PKH (34 + 148) × 3 = **546 sat**; P2WPKH (31 + 67) × 3 = **294 sat**; P2TR (43 + 57.5) × 3 ≈ **330 sat**. These are the commonly cited figures. I derived them from the Core formula (GetDustThreshold in policy.cpp, not fetched).
- RBF since 31.0 is best explained to students as "the new mempool must be better at every point of the fee-vs-size curve". BIP125's rules 3 and 4 still roughly describe the singleton case.
- **CPFP**: a child with a high fee rate pulls a low-fee parent into a chunk. Chunk feerate = (fee_p + fee_c) / (vsize_p + vsize_c). The simulator should compute chunk feerates, not individual ones.

### Gaps

- BIP431 (TRUC) and the exact TRUC rules (1 unconfirmed parent/child, child ≤ 1000 vB) were not fetched. The child-size figure is from memory; verify against [BIP431](https://github.com/bitcoin/bips/blob/master/bip-0431.mediawiki).
- Whether Core 32 (expected around Oct 2026) has shipped, and with which policy changes, was not checked.
- The policy.cpp dust formula was not fetched directly.

---

## 6. Propagation, mempool policy, fee estimation, mempool.space visualization/API

### Takeaway

Transactions spread by announcement and request. Blocks spread with BIP152 compact blocks (6-byte short IDs) so peers rebuild them from their own mempools. Core's mempool defaults are 300 MB, 336 h expiry and 0.1 sat/vB minimum relay. mempool.space has a public REST and WebSocket API with `Access-Control-Allow-Origin: *`, so a static site can call it directly. The rate limits are unpublished (HTTP 429 when exceeded).

### Cited Findings

- Core mempool defaults (`kernel/mempool_options.h`): DEFAULT_MAX_MEMPOOL_SIZE_MB 300; blocksonly 5 MB; DEFAULT_MEMPOOL_EXPIRY_HOURS 336 (14 days); non-standard txs rejected by default. — [mempool_options.h](https://github.com/bitcoin/bitcoin/blob/master/src/kernel/mempool_options.h)
- BIP152 compact blocks: messages `sendcmpct` (bool + version, 1 or 2 for segwit), `cmpctblock` (header, nonce, short IDs, prefilled txs), `getblocktxn`, `blocktxn`. High-bandwidth mode sends cmpctblock unsolicited, possibly before full validation. Low-bandwidth mode announces with inv/headers first, then getdata MSG_CMPCT_BLOCK. Short ID: SHA256(header ‖ nonce) gives SipHash-2-4 keys; SipHash(txid, or wtxid in v2) is truncated to 6 bytes. Coinbase is prefilled. At most 3 high-bandwidth peers. — [BIP152](https://github.com/bitcoin/bips/blob/master/bip-0152.mediawiki)
- mempool.space REST (base `https://mempool.space`): `GET /api/v1/fees/recommended`, `/api/v1/fees/precise`, `/api/v1/fees/mempool-blocks` (projected blocks), `/api/mempool`, `/api/mempool/txids`, `/api/mempool/recent`, `/api/v1/replacements`, `/api/v1/fullrbf/replacements`, `/api/tx/:txid[/hex|/raw|/status|/outspends|/merkle-proof]`, `POST /api/tx` (broadcast), `/api/address/:addr[/txs|/utxo]`, `/api/blocks/tip/height`, `/api/v1/blocks/:height`, and more. "We enforce rate limits. If you exceed these limits, you will get an HTTP 429 error". No numbers are given, and repeat abuse may lead to a ban. — [mempool.space REST docs](https://mempool.space/docs/api/rest)
- WebSocket `wss://mempool.space/api/v1/ws`: `{"action":"want","data":["blocks","stats","mempool-blocks","live-2h-chart"]}`, `{"track-address": "..."}`, `{"track-addresses": [...]}`, `{"track-tx": "<txid>"}`, `{"track-mempool-block": 0}` (full set, then deltas). "Usage limits apply." — [mempool.space WebSocket docs](https://mempool.space/docs/api/websocket)
- **[verified locally]** A `curl -I` with an `Origin:` header against `/api/v1/fees/recommended` returned `access-control-allow-origin: *`, `access-control-allow-methods: GET, POST, PUT, DELETE, OPTIONS`. Sample response on 2026-12-12: `{"fastestFee":2,"halfHourFee":1,"hourFee":1,"economyFee":1,"minimumFee":1}`. — [mempool.space API](https://mempool.space/api/v1/fees/recommended)
- Core fee estimation: the 31.0 notes say the fee estimator's minimum bucket is now 0.1 sat/vB, matching minrelaytxfee (this is `estimatesmartfee`, historically based on confirmation times). — [Core 31.0 notes](https://bitcoincore.org/en/releases/31.0/). Optech lists PR #34075, which uses chunk feerates for mempool-based fee estimation (newsletter 2026-08-28). Its release version is unconfirmed. — [Optech](https://bitcoinops.org/en/topics/cluster-mempool/)

### Inferences

- Normal tx relay (background knowledge, not re-fetched): a node sends `inv` (MSG_WTX since BIP339 wtxidrelay), the peer replies `getdata`, the node sends `tx`. Core batches and randomizes announcements per peer (trickling) for privacy. 0.1 sat/vB transactions may not propagate if many nodes keep older defaults. The 30.0 notes give this warning.
- mempool.space's "projected blocks" are its own simulation of block templates over its mempool. `fees/recommended` derives from them, so the lab can use `/api/v1/fees/mempool-blocks` (blockSize, blockVSize, nTx, totalFees, medianFee, feeRange) to draw real projected-block stacks. A static GitHub Pages site can poll REST or open one WebSocket; it should cache and back off on 429.
- A simulator can model the mempool as a priority structure of chunks. Fill 4M-WU blocks (minus 8000 reserved WU) greedily by chunk feerate. When over 300 MB, evict the lowest chunk and raise the dynamic min fee by the incremental relay fee.

### Gaps

- The mempool.space projected-block algorithm and the exact fields of `mempool-blocks` were not fetched. The field names above are from memory; verify with a live call.
- No published numeric rate limits for mempool.space were found.
- BIP339/BIP133 (feefilter) and Core's trickle intervals were not fetched.

---

## 7. Confirmations, finality, double spends, locktime/sequence

### Takeaway

Confirmation count = tip height − inclusion height + 1. Finality is probabilistic. Since Core 28/29 (full-RBF) an unconfirmed tx can be replaced by a higher-fee conflicting tx whether or not it signals, so zero-conf is unsafe. nLockTime gives absolute locks and nSequence (BIP68) gives relative locks; CLTV/CSV enforce them in script.

### Cited Findings

- Full RBF is the default and, since 29.0, cannot be turned off. — [Core 28.0](https://bitcoincore.org/en/releases/28.0/); [Core 29.0](https://bitcoincore.org/en/releases/29.0/)
- BIP125 rationale: recipients of signaling transactions "may choose not to treat it as payment until it has been confirmed". — [BIP125](https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki)
- BIP68: if bit 31 of nSequence is set, there is no relative-lock meaning. If bit 22 (TYPE_FLAG) is set, the units are 512 seconds (from MTP); otherwise blocks. Mask `0x0000ffff`. Applies only to tx version ≥ 2. — [BIP68](https://github.com/bitcoin/bips/blob/master/bip-0068.mediawiki)
- CLTV = OP_NOP2 (BIP65). CSV = OP_NOP3 (BIP112). — [BIP65](https://github.com/bitcoin/bips/blob/master/bip-0065.mediawiki); [BIP112](https://github.com/bitcoin/bips/blob/master/bip-0112.mediawiki)
- tx `/status` on mempool.space gives `confirmed`, `block_height`, `block_hash`, `block_time`. Example: block 170, time 1231731025. — [mempool.space API](https://mempool.space/api/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16)

### Inferences

- nLockTime semantics (background): < 500,000,000 means a block height, otherwise a UNIX time (compared against MTP per BIP113). It is enforced only if some input has nSequence ≠ 0xffffffff. BIP143's vector uses nLockTime 17 with one input at `0xffffffee`, so it is a good example.
- Wallets commonly use nSequence 0xfffffffd (RBF signal + locktime enabled) as background practice. Under full-RBF the signal is mostly informative.
- The whitepaper's attacker-success probability (section 11) is a standard way to show "6 confirmations"; it is covered by the blocks/mining notes, not here.

### Gaps

- BIP113 (MTP) and the whitepaper's double-spend probability formula were not fetched in this session.

---

## 8. Libraries for a browser lab

### Takeaway

@noble/curves (secp256k1 ECDSA with RFC6979 + low-S, and BIP340 schnorr) plus @scure/btc-signer (PSBT, all script types, taproot) form the lightest audited pure-JS stack. bitcoinjs-lib v7 is smaller minified but needs an injected ECC library for signing.

### Cited Findings (Bundlephobia API and npm registry, queried 2026-12-12)

- @scure/btc-signer 2.5.0: 174,315 B minified / 52,812 B gzip. Dependencies are @noble/curves, @noble/hashes, etc. — [bundlephobia](https://bundlephobia.com/package/@scure/btc-signer)
- bitcoinjs-lib 7.0.5: 135,301 B min / 38,293 B gzip, 7 dependencies (including valibot and uint8array-tools). — [bundlephobia](https://bundlephobia.com/package/bitcoinjs-lib)
- @noble/curves 2.5.0: Bundlephobia measures only the 253 B root entry, which is meaningless because the package uses subpath exports. Its approximate size as a btc-signer dependency is 123,326 B (not gzipped). — [bundlephobia](https://bundlephobia.com/package/@noble/curves)
- @noble/secp256k1 3.3.0: 13,217 B min / 5,624 B gzip, 0 dependencies, described as "compliant with RFC6979". — [bundlephobia](https://bundlephobia.com/package/@noble/secp256k1)
- tiny-secp256k1 2.2.5 (WASM, commonly paired with bitcoinjs-lib): the Bundlephobia query timed out. npm unpackedSize is 1,306,180 B. — [npm](https://www.npmjs.com/package/tiny-secp256k1)

### Inferences

- For a teaching lab, implement sighash and serialization by hand so each byte can be shown. Use @noble/curves (or the tiny @noble/secp256k1) only for curve math, and cross-check against @scure/btc-signer.
- Self-tests to ship: BIP143 native P2WPKH sighash + signature, the BIP341 keyPathSpending vectors (sigMsg, sigHash, tweak), all 19 BIP340 CSV rows, the RFC6979 k for (1, "Satoshi Nakamoto"), and the block-170 txid. There is already a `verify_vectors.mjs` in this research_notes folder that could host these.
- noble's secp256k1 ECDSA uses RFC6979 with low-S normalization by default (background knowledge of the noble API; confirm in README for the installed version).

### Gaps

- No tree-shaken size was measured for an app that imports only `@noble/curves/secp256k1`. Measure with the project's bundler (likely 40–60 KB min, unverified).
- I did not check whether bitcoinjs-lib v7 still requires `initEccLib(tiny-secp256k1)` for taproot.
