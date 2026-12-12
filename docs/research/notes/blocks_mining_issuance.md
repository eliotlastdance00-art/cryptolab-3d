# Bitcoin Blocks, Mining and Issuance (for CryptoLab 3D: header miner, chain explorer, halving chart, retarget sim, pool sim)

Research date: 2026-12-12. Current-network figures are dated to that day. Items marked **[LOCAL-VERIFIED]** were recomputed with Python `hashlib` in this session (script logic shown inline), so they are byte-exact. Items marked **[canonical, not re-fetched]** cite the standard primary document but were not opened in this session because of the tool budget. The report writer should treat those as high-confidence background, not as freshly verified quotes.

---

## 1. The 80-byte header: fields, endianness, double-SHA256, genesis and modern worked examples

### Takeaway

A header is 6 fields concatenated little-endian (4+32+32+4+4+4 = 80 bytes). Hash it with SHA256(SHA256(header)), then reverse the 32 output bytes to get the hash explorers display. I reproduced this byte for byte for the genesis block and for mainnet block 979,845 (mined 2026-12-12). A browser lab can use both as unit-test vectors.

### Cited Findings

- Field table from the bitcoin.it wiki: Version 4 bytes ("Block version number"), hashPrevBlock 32 bytes ("256-bit hash of the previous block header"), hashMerkleRoot 32 bytes, Time 4 bytes ("seconds since 1970-01-01T00:00 UTC"), Bits 4 bytes ("Current target in compact format"), Nonce 4 bytes ("32-bit number (starts at 0)"). The fields are "concatenated together as little-endian values", and the hash is "SHA256(SHA256(Block_Header)) but you have to be careful about byte-order". The hash "has lots of leading zero bytes when stored or printed as a big-endian hexadecimal constant" but "trailing zero bytes when stored or printed in little-endian". Explorers show the big-endian form. — [bitcoin.it: Block hashing algorithm](https://en.bitcoin.it/wiki/Block_hashing_algorithm)
- "Whenever Nonce overflows (which it does frequently), the extraNonce portion of the generation transaction is incremented, which changes the Merkle root." — [bitcoin.it: Block hashing algorithm](https://en.bitcoin.it/wiki/Block_hashing_algorithm)
- Proof-of-work check in Bitcoin Core: `auto bnTarget{DeriveTarget(nBits, params.powLimit)}; ... if (UintToArith256(hash) > bnTarget) return false;`. The hash is read as a 256-bit little-endian integer and must be ≤ target. — [Bitcoin Core src/pow.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/pow.cpp)

#### Genesis block worked example [LOCAL-VERIFIED]

Inputs (display/big-endian unless noted):

| Field                 | Value                                                              | Serialized bytes (hex, as hashed)                                             |
| --------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| version               | 1                                                                  | `01000000`                                                                    |
| prev block            | 0x00…00 (32 zero bytes)                                            | `00`×32                                                                       |
| merkle root (display) | `4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b` | `3ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a` (reversed) |
| time                  | 1231006505 (2009-01-03 18:15:05 UTC)                               | `29ab5f49`                                                                    |
| nBits                 | 0x1d00ffff                                                         | `ffff001d`                                                                    |
| nonce                 | 2083236893 (0x7c2bac1d)                                            | `1dac2b7c`                                                                    |

Full 80-byte header (hex):

```
01000000 0000000000000000000000000000000000000000000000000000000000000000
3ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a
29ab5f49 ffff001d 1dac2b7c
```

- First SHA-256 (intermediate, useful for a step-by-step UI): `af42031e805ff493a07341e2f74ff58149d22ab9ba19f61343e2c86c71c5d66d`
- SHA-256 of that 32-byte digest, bytes reversed: **`000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f`**. This matches the known genesis hash.
- Genesis has one transaction, the coinbase. Its txid equals the merkle root. I double-SHA'd the raw genesis coinbase tx (the one with the "The Times 03/Jan/2009 Chancellor on brink of second bailout for banks" scriptSig and a 50 BTC output) and got `4a5e1e4b…eda33b` [LOCAL-VERIFIED]. The lab can show that a 1-tx merkle root is just the txid.
- Genesis hash against target 0x00000000ffff0000…: the hash starts with 43 zero bits (`000000000019d6…`), more than the 32 required.

#### Modern block worked example, height 979,845 [LOCAL-VERIFIED, fields from mempool.space API]

- From [mempool.space /api/blocks](https://mempool.space/api/blocks) (fetched 2026-12-12): id `00000000000000000001a4f75ca6f7f2dec27ba6c7da25acdad716086d86f128`, height 979845, version 671088640 (= 0x28000000), timestamp 1797093164 (2026-12-12 16:32:44 UTC), bits 386012937 (= 0x17021709), nonce 755055325, difficulty 134676186573113.92, merkle_root `4504ed9c8ec17fb3acaf91e27ab36e469325c2ab12888d3c2c8b0969113bf6af`, previousblockhash `00000000000000000001f5fadef59709228c1ba72a2cc675270b4e61e0e7efdb`, tx_count 8522.
- Serialized header [LOCAL-VERIFIED]:
  `00000028` `dbefe7e0614e0b2775c62c2aa71b8c220997f5defaf501000000000000000000` `aff63b1169098b2c3c8d8812abc22593466eb37ae291afacb37fc18e9ced0445` `2c771d6b` `09170217` `dd3a012d` → double-SHA256 reversed = `00000000000000000001a4f75ca6f7f2dec27ba6c7da25acdad716086d86f128` (matches the id).
- Target from 0x17021709 = `0000000000000000000217090000000000000000000000000000000000000000`. Difficulty = 0xffff·2^208 / target = 134,676,186,573,113.92, which matches the API [LOCAL-VERIFIED].
- Version 0x28000000 has the top bits `001` (the BIP9 prefix 0x20000000) plus bit 27 set, which falls inside the BIP320 general-purpose range 0x1fffe000. This is the trace of version rolling (ASICBoost).

### Inferences

- Two test vectors for a JS/WASM hasher: (a) the genesis header above; (b) block 979,845. Asserting both exact hashes catches every endianness bug (field packing, merkle reversal, output reversal).
- The UI should label three representations clearly: the "display" hash (big-endian hex), the "internal" bytes (little-endian, as hashed and as stored in prev-hash), and the integer compared against the target.

### Gaps

- I did not fetch a BIP9 document in this session. Background [canonical, not re-fetched] from [BIP9](https://github.com/bitcoin/bips/blob/master/bip-0009.mediawiki): version top 3 bits = 001 (0x20000000 base), bits 0–28 available for deployment signalling, 2016-block windows, 95% mainnet threshold (BIP9 original). Not re-verified here.

---

## 2. nBits compact target, target ↔ difficulty, "leading zeros" vs real target

### Takeaway

nBits = 1-byte exponent E + 3-byte mantissa M; target = M · 256^(E−3). Difficulty = target(0x1d00ffff) / current_target. Validity is an integer comparison hash ≤ target, not a count of leading zero hex digits. Leading zeros only approximate the target.

### Cited Findings

- "The compact format of target is a special kind of floating-point encoding" that uses "3 bytes mantissa, the leading byte as exponent". — [bitcoin.it: Block hashing algorithm](https://en.bitcoin.it/wiki/Block_hashing_algorithm)
- Core decodes nBits with `DeriveTarget(nBits, params.powLimit)`, which rejects negative, overflowing or above-powLimit targets, then requires `hash <= target`. — [Bitcoin Core pow.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/pow.cpp)
- Worked conversions [LOCAL-VERIFIED]:
  - 0x1d00ffff → E=0x1d=29, M=0x00ffff → target = 0xffff·256^26 = `0x00000000ffff0000000000000000000000000000000000000000000000000000` (difficulty 1, the mainnet powLimit in compact form; testnet4 also uses 0x1d00ffff as its minimum, per [BIP94](https://github.com/bitcoin/bips/blob/master/bip-0094.mediawiki)).
  - 0x17021709 → target `0000000000000000000217090000000000000000000000000000000000000000`, difficulty 134,676,186,573,113.92 (current as of 2026-12-12; see section 3).
- Sign-bit quirk: the mantissa's 0x00800000 bit is a sign flag, so encoders shift the mantissa down and bump the exponent if the top bit would be set. That is why 0x1d00ffff has a leading 00 byte. [canonical: arith_uint256::SetCompact/GetCompact in Bitcoin Core; not re-fetched]

### Inferences

- Expected hashes per block = difficulty · 2^32 (the 0xffff/0x10000 factor is negligible). At D = 1.3468e14 this is ≈ 5.78e23 hashes. Divided by 600 s, that implies ≈ 964 EH/s [LOCAL-VERIFIED arithmetic], consistent with mempool.space's 969 EH/s estimate (section 7).
- For the lab: a "leading zeros" mode is a good intro. A real-target mode should then show cases where a hash with the same number of leading zeros passes or fails depending on the next digits (e.g. target `…00217 09…`: a hash `…00218…` fails, `…00216…` passes).
- In regtest, Core's powLimit is `7fffff…` (compact 0x207fffff), so about every second hash is valid. That gives a "regtest-like" low-difficulty mode. [canonical: chainparams.cpp regtest; not re-fetched]

### Gaps

- I did not quote chainparams.cpp powLimit values directly in this session.

---

## 3. Difficulty retarget: formula, 4× clamp, off-by-one, testnet rules, timewarp, BIP94 / BIP54 status

### Takeaway

Every 2016 blocks: new_target = old_target × actual_timespan / 1,209,600 s, with actual_timespan clamped to [302,400 s, 4,838,400 s] (¼× to 4×). actual_timespan is measured over only 2015 block intervals (first to last block of the period). That off-by-one is what makes the timewarp attack possible on mainnet. Testnet4 (BIP94, deployed) fixes timewarp with a 600 s rule. The mainnet fix, BIP54 Consensus Cleanup (7200 s rule), was marked "Complete" in May 2026 but has no activation as of 2026-12-12.

### Cited Findings

- Core code: retarget only when `(pindexLast->nHeight+1) % params.DifficultyAdjustmentInterval() != 0` is false. `// Go back by what we want to be 14 days worth of blocks`, `int nHeightFirst = pindexLast->nHeight - (params.DifficultyAdjustmentInterval()-1);`. Then `CalculateNextWorkRequired(pindexLast, pindexFirst->GetBlockTime(), params)`. — [pow.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/pow.cpp)
  - This is the off-by-one. pindexFirst is 2015 blocks before pindexLast, so the timespan covers 2015 intervals but is compared with 2016×600 s. The periods also don't overlap, which lets the last timestamp of one period and the first of the next diverge (timewarp).
- Clamp and math: `if (nActualTimespan < params.nPowTargetTimespan/4) nActualTimespan = params.nPowTargetTimespan/4;`, `if (nActualTimespan > params.nPowTargetTimespan*4) nActualTimespan = params.nPowTargetTimespan*4;`, `bnNew *= nActualTimespan; bnNew /= params.nPowTargetTimespan;` (result capped at powLimit). Default path uses `bnNew.SetCompact(pindexLast->nBits)`. The BIP94 path (`// Special difficulty rule for Testnet4`, `if (params.enforce_BIP94)`) uses `pindexFirst->nBits`. — [pow.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/pow.cpp)
- `PermittedDifficultyTransition`: returns true if `fPowAllowMinDifficultyBlocks` (testnets). Otherwise, at retarget heights the new target must lie within the clamp bounds, and at other heights `old_nbits != new_nbits` → false. — [pow.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/pow.cpp)
- BIP94 (Testnet 4), Status "Deployed", Fabian Jahr, assigned 2024-05-27:
  - 20-minute exception kept: a block >20 min after its predecessor "MUST use the minimum difficulty value (nBits = 0x1d00ffff)", but "The first block of each difficulty period MUST use the actual network difficulty."
  - Block-storm fix: retarget base = first block of the period, not the last (which might have been a difficulty-1 block).
  - Timewarp fix: at heights divisible by 2016, "The block's nTime field MUST be greater than or equal to the nTime field of the immediately prior block minus 600 seconds."
  - Genesis `00000000da84f2bafbbc53dee25a72ae507ff4914b867c565be350b0da8bf043`, time 1714777860, nonce 393743547, bits 0x1d00ffff, port 48333. Reference implementation Core PR #29775. — [BIP94](https://github.com/bitcoin/bips/blob/master/bip-0094.mediawiki)
- BIP54 Consensus Cleanup, Status "Complete", v1.0.0 dated 2026-05-22, layer "Consensus (soft fork)". No activation height or signalling method is listed. Reference implementation Bitcoin Core PR #35793. Rules:
  - Timewarp: if N % 2016 = 0, T_N ≥ T_{N−1} − 7200 s. If N % 2016 = 2015, T_N ≥ T_{N−2015}, so a period's timespan can't be negative.
  - Transactions whose witness-stripped size is exactly 64 bytes are invalid. This closes the merkle leaf/inner-node ambiguity.
  - Per-tx legacy sigop limit of 2500.
  - Coinbase nLockTime must equal height − 1 and nSequence ≠ 0xffffffff.
  - Core 29.0+ already won't build templates violating the timestamp rules. — [BIP54](https://github.com/bitcoin/bips/blob/master/bip-0054.md)
- Retarget history (fetched 2026-12-12, [mempool.space hashrate API](https://mempool.space/api/v1/mining/hashrate/3m)): height 975,744 → D 134,823,837,323,272.7 (adj ×0.9087). Height 977,760 → 145,088,938,867,954.3 (×1.0761). Height 979,776 (2026-12-12 07:16 UTC) → 134,676,186,573,113.9 (×0.9282).

### Inferences

- Retarget sim formula: `T_new = min(powLimit, T_old × clamp(t[last] − t[first], 302400, 4838400) / 1209600)`, where first = height − 2015. Show a toggle that "fixes" the off-by-one (use 2016 intervals) to demonstrate the ~0.05% bias (2016/2015) toward faster blocks.
- Timewarp demo: an attacker sets the last block of each period at real time and all other timestamps at the median-time-past minimum. Each period then looks like it took longer, so difficulty falls ×¼ per period under the clamp. The demo can show this being blocked by the BIP94 600 s rule or the BIP54 7200 s rule.
- The block-storm demo (testnet3 bug) is a good second scenario: a difficulty-1 block at the end of a period, combined with the "last nBits" base, collapses difficulty.

### Gaps

- I did not verify whether any BIP54 activation client or signalling has started after May 2026. As far as these sources show, it is not activated.
- The 2-hour future-timestamp limit and the median-time-past (11 blocks) rule were not re-fetched [canonical: validation.cpp `MAX_FUTURE_BLOCK_TIME = 2*60*60`, MTP of last 11 blocks].

---

## 4. Merkle root: pairing, odd duplication, CVE-2012-2459, witness commitment

### Takeaway

Leaves are txids in internal byte order. Each level double-SHA256s concatenated pairs, and an odd last element is paired with itself, up to a single root. The duplication creates a mutation bug (CVE-2012-2459): different tx lists can share a root. Since SegWit, a second witness merkle tree is committed in a coinbase OP_RETURN output.

### Cited Findings

- The Merkle root is "256-bit hash based on all of the transactions in the block"; changing the extraNonce in the coinbase "changes the Merkle root". — [bitcoin.it: Block hashing algorithm](https://en.bitcoin.it/wiki/Block_hashing_algorithm)
- Genesis: single tx → merkle root = coinbase txid `4a5e1e4b…eda33b` [LOCAL-VERIFIED].
- BIP54 bans 64-byte transactions so that an inner merkle node (64 bytes = two 32-byte hashes) can't be passed off as a transaction. — [BIP54](https://github.com/bitcoin/bips/blob/master/bip-0054.md)
- [canonical, not re-fetched] CVE-2012-2459: because the last odd element is duplicated, a tx list [..., X] and [..., X, X] yield the same root. Core marks such blocks as "mutated" without permanently marking the hash invalid. Ref: [NVD CVE-2012-2459](https://nvd.nist.gov/vuln/detail/CVE-2012-2459) and the comment in Core [src/consensus/merkle.cpp](https://github.com/bitcoin/bitcoin/blob/master/src/consensus/merkle.cpp).
- [canonical, not re-fetched] BIP141 witness commitment: wtxid tree with the coinbase wtxid set to 0x00…00. Commitment = SHA256d(witness_root ‖ witness_reserved_value), placed in a coinbase output whose scriptPubKey starts `6a24aa21a9ed` (OP_RETURN, push 36, header 0xaa21a9ed). The 32-byte reserved value sits in the coinbase input witness. If several outputs match, the highest-index one counts. — [BIP141](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki)

### Inferences

- Explorer feature: let users click a tx to see its merkle branch (log2(n) hashes) and verify inclusion against the header. Block 979,845 has 8522 txs, so 14 levels.
- Showing the duplicate-last mutation in the sim is cheap and educational.

### Gaps

- BIP141 and CVE details were not re-fetched this session; verify the exact commitment header bytes against BIP141 before shipping code.

---

## 5. Coinbase and issuance: subsidy, halvings, maturity, BIP34, supply

### Takeaway

Subsidy = (50·10^8 sat) >> floor(height/210,000), and 0 once halvings ≥ 64. The coinbase may claim subsidy + fees, no more. Coinbase outputs are spendable only after 100 confirmations. BIP34 puts the height in the coinbase scriptSig. The theoretical maximum is exactly 2,099,999,997,690,000 sat = 20,999,999.9769 BTC. The 20,000,000 BTC milestone was crossed around block 940,000 (~March 2026). About 20.12 M BTC had been issued by 2026-12-12.

### Cited Findings

- Bitcoin Core verbatim:
  ```cpp
  int halvings = nHeight / consensusParams.nSubsidyHalvingInterval;
  // Force block reward to zero when right shift is undefined.
  if (halvings >= 64) return 0;
  CAmount nSubsidy = 50 * COIN;
  // Subsidy is cut in half every 210,000 blocks which will occur approximately every 4 years.
  nSubsidy >>= halvings;
  ```
  — [Bitcoin Core validation.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/validation.cpp)
- The mempool code tests coinbase maturity as `mempool_spend_height - coin.nHeight < COINBASE_MATURITY`. — [validation.cpp](https://raw.githubusercontent.com/bitcoin/bitcoin/master/src/validation.cpp). COINBASE_MATURITY = 100 is defined in consensus/consensus.h [canonical, not re-fetched].
- BIP54 additionally requires coinbase nLockTime = height − 1 (proposed, not active). — [BIP54](https://github.com/bitcoin/bips/blob/master/bip-0054.md)
- Supply math [LOCAL-VERIFIED]: Σ_{i=0..63} 210000·(5,000,000,000 >> i) = **2,099,999,997,690,000 sat**. The shift makes the subsidy 1 sat in era 32 (blocks 6,720,000–6,929,999) and 0 from block 6,930,000 (≈ year 2140), because 5e9>>32 = 1 and 5e9>>33 = 0.
- Halving schedule (height → new subsidy): 210,000 → 25 BTC; 420,000 → 12.5; 630,000 → 6.25; 840,000 → 3.125; 1,050,000 → 1.5625. Calendar dates [canonical, widely recorded, not re-fetched]: 2012-11-28, 2016-07-09, 2020-05-11, 2024-04-20.
- Issued by height [LOCAL-VERIFIED arithmetic, blocks 0..H]: through block 839,999 = 19,687,500 BTC. Through 979,845 (tip on 2026-12-12) = 19,687,500 + 139,846 × 3.125 = **20,124,518.75 BTC** (theoretical). 20 M is reached at block 939,999.
- Next halving estimate: 1,050,000 − 979,845 = 70,155 blocks; × 600 s ≈ **2028-04-12** (inference, ±weeks depending on hashrate). [LOCAL-VERIFIED arithmetic]

### Inferences

- The real spendable supply is slightly lower than the formula. The genesis 50 BTC output is not in the UTXO set, some early miners under-claimed (block 124,724), and two duplicate-coinbase cases (blocks 91,842/91,880, the BIP30 era) overwrote outputs. The halving chart should label its curve "protocol maximum issuance" [canonical facts, not re-fetched].
- The extranonce lives in the coinbase scriptSig after the BIP34 height push. Changing it changes the coinbase txid, hence the merkle root, which gives a fresh 2^32 nonce space.
- BIP34 [canonical, not re-fetched; [BIP34](https://github.com/bitcoin/bips/blob/master/bip-0034.mediawiki)]: block version 2+, and the first scriptSig item is the height as minimally-encoded CScriptNum. It was enforced from mainnet height 227,931.

### Gaps

- I did not fetch the halving dates from an explorer, and did not fetch the "real" circulating supply (UTXO-set total) from an explorer as of 2026-12. Use the theoretical figure with a caveat.

---

## 6. Mining in practice: nonce exhaustion, extranonce/ntime/version rolling, Stratum v1 vs V2, payouts, shares

### Takeaway

A 32-bit nonce gives only 4.29 billion tries, which a modern ASIC (~200–1,160 TH/s) exhausts in microseconds. Miners therefore roll the version bits (BIP320, 16 bits), ntime, and the extranonce in the coinbase. Pools hand out jobs over Stratum v1 (JSON, the pool picks the txs) or Stratum V2 (binary, encrypted, optionally miner-chosen templates).

### Cited Findings

- BIP320 reserves version bits "starting from 13 and ending at 28 inclusive (0x1fffe000)" for general use. Nodes mask them with 0xe0001fff when looking for soft-fork signals. "Version-rolling AsicBoost requires two bits from the nVersion field to calculate 4-way collisions". Miners negotiate the bits through the Stratum version-rolling extension. Rolling "can reduce how often mining hardware needs new work". Status: Draft (2018-03-01), with BIP323 proposed as replacement. — [BIP320](https://github.com/bitcoin/bips/blob/master/bip-0320.mediawiki)
- Live evidence: block 979,845 has version 0x28000000, with bit 27 set inside the 0x1fffe000 mask. — [mempool.space](https://mempool.space/api/blocks) [LOCAL-VERIFIED decode]
- Stratum V2: v1 "was never intended nor designed to be an industry standard"; V2 targets "more efficient data transfers ... as well as increased security" and "includes support for transaction selection by the miners themselves", whereas in v1 "only the pool operators can determine a new block's transaction set". Spec sections: Mining Protocol, Job Declaration Protocol, Template Distribution Protocol. — [Stratum V2 spec](https://stratumprotocol.org/specification/)
- ASIC hardware: Antminer S23 Hydro is rated 580 TH/s, 5,510 W, 9.5 J/TH. The 3U variant does 1,160 TH/s at 11,020 W, shipping 2026. These figures come from retailer/review sources, not a Bitmain datasheet. — [millionminer review](https://millionminer.com/news/antminer-s23-hydro-review-580th-9-5-jth), [forklog](https://forklog.com/en/bitmain-unveils-bitcoin-miner-with-9-5-j-th-energy-efficiency/)
- Nonce-sweep time [LOCAL-VERIFIED arithmetic]: 2^32 / rate → 4,295 s at 1 MH/s, 43 s at 100 MH/s, 4.3 s at 1 GH/s, ~7 µs at 580 TH/s.

### Inferences

- Stratum v1 mechanics [canonical, not re-fetched; see [Braiins Stratum V1 docs](https://braiins.com/stratum-v1/docs)]: JSON-RPC over TCP. mining.subscribe returns extranonce1 and the extranonce2 size. mining.notify sends job_id, prevhash, coinb1, coinb2, merkle_branch, version, nbits, ntime, clean_jobs. The miner builds coinbase = coinb1‖extranonce1‖extranonce2‖coinb2, folds the merkle branch, and calls mining.submit with (worker, job_id, extranonce2, ntime, nonce [, version_bits]). Pools set share difficulty with mining.set_difficulty. A share is a header hash ≤ target/share_diff, so each share proves ~share_diff·2^32 hashes of work.
- Stratum V2 specifics [canonical, not re-fetched]: Noise-protocol encryption (Noise NX handshake), binary framing. Standard channels give header-only mining (the miner rolls only nonce/version/ntime, with no coinbase in the device). Extended channels give extranonce control. Job Declaration lets miners propose their own templates, which come from their node via the Template Distribution Protocol.
- Payout schemes [canonical definitions, not re-fetched]: PPS pays a fixed expected value per share from subsidy only, and the pool carries the variance. FPPS = PPS plus an expected-fee component. PPLNS pays only when the pool finds a block, split over the last N shares, so the miner carries the luck. The pool sim can show these as three payout curves over the same Poisson block-finding process.
- Energy context [LOCAL-VERIFIED arithmetic, inference]: ~965 EH/s × an assumed fleet average of ~15–20 J/TH ≈ 14–19 GW. At 9.5 J/TH (best-in-class) it would be ~9 GW. Both are order-of-magnitude illustrations, not measurements.

### Gaps

- The Cambridge CBECI page fetch returned no figures (JS-rendered). I have no primary current GW/TWh estimate for 2026; the lab should link CBECI rather than hard-code a number.
- I did not fetch a primary pool-payout spec, so the PPS/FPPS/PPLNS definitions above are standard but unsourced in this session.

---

## 7. Hashrate, expected time and variance (Poisson)

### Takeaway

As of 2026-12-12 the network is ≈ 0.97 ZH/s (969 EH/s) at difficulty 1.3468e14. Block discovery is memoryless: inter-block times are ~Exponential(mean 600 s at equilibrium), so a solo miner's or pool's expected time to a block is D·2^32 / own_hashrate, with full Poisson variance.

### Cited Findings

- mempool.space, fetched 2026-12-12: currentHashrate 969,059,792,181,619,000,000 H/s (≈ 969 EH/s); currentDifficulty 134,676,186,573,113.9. — [mempool.space hashrate API](https://mempool.space/api/v1/mining/hashrate/3m)
- Implied from difficulty: D·2^32/600 ≈ 964 EH/s [LOCAL-VERIFIED arithmetic].
- Hashrate rose through the 2025 range and is now near 1 ZH/s. Prior retargets ranged from D 1.348e14 to 1.451e14 within weeks. — [mempool.space hashrate API](https://mempool.space/api/v1/mining/hashrate/3m)

### Inferences

- Poisson facts the lab can show: P(no block in 10 min) = e^−1 ≈ 36.8%, and P(≥1 block in 60 min) ≈ 99.75% [LOCAL-VERIFIED arithmetic]. Retargets keep the mean near 600 s, but hashrate growth during a period makes realized times shorter.
- Solo-mining reality check: a single 580 TH/s S23 has an expected time of 5.78e23 / 5.8e14 ≈ 1.0e9 s ≈ 32 years per block. A browser at 10 MH/s has ~1.8 billion years per block, so a mainnet-difficulty browser miner should be presented as a lottery demo.

### Gaps

- No second independent hashrate source was fetched (e.g. Luxor Hashrate Index). mempool.space's estimate is a moving average and can differ from others by ±5–10%.

---

## 8. Chain selection, stales, reorgs, selfish mining, confirmations

### Takeaway

Nodes follow the valid chain with the most cumulative work (Σ 2^256/(target+1) per block), not the most blocks. Stale blocks come from propagation races, and reorgs swap tips. Eyal–Sirer showed selfish mining is profitable above a hashrate share of (1−γ)/(3−2γ): 1/3 with no propagation advantage, 1/4 with γ = ½.

### Cited Findings

- Per-block work and chain selection [canonical, not re-fetched]: Core's `GetBlockProof` = ~target/(target+1) + 1 ≈ 2^256/(target+1), summed as nChainWork. The tip is the valid chain with the greatest nChainWork. — [Bitcoin Core src/chain.cpp / pow.cpp](https://github.com/bitcoin/bitcoin/blob/master/src/chain.cpp)
- Eyal & Sirer, "Majority is not Enough: Bitcoin Mining is Vulnerable" (FC 2014): selfish mining is profitable for pools above a threshold that depends on γ (the fraction of honest miners who mine on the attacker's block during a tie). It is 1/3 at γ=0 and 1/4 under their proposed fix, with threshold (1−γ)/(3−2γ). [canonical, not re-fetched] — [arXiv:1311.0243](https://arxiv.org/abs/1311.0243)
- The Bitcoin whitepaper's attacker-catch-up probability (section 11) is the basis for "6 confirmations". [canonical] — [bitcoin.pdf](https://bitcoin.org/bitcoin.pdf)

### Inferences

- The explorer sim should compute chainwork per block and pick the tip by cumulative work. A good demo is a shorter chain winning after it crosses a retarget with a higher difficulty (more work, fewer blocks).
- "Orphan" is commonly misused. In modern terms, a block with a valid parent that lost the race is "stale"; a true orphan has an unknown parent.
- The selfish-mining sim can reproduce the Eyal–Sirer state machine (lead 0, 0', 1, 2, ...) and plot relative revenue against α for γ ∈ {0, 0.5, 1}.

### Gaps

- No current (2026) stale-block rate from a primary source was fetched.

---

## 9. What a browser lab can faithfully do (JS/WASM/WebGPU speeds, Workers, regtest-like difficulty)

### Takeaway

A browser can compute real SHA-256d over real headers, which verifies genuine blocks exactly. Hash rates run from roughly 10^5–10^6 H/s per JS thread up to roughly 10^8–10^9 H/s on WebGPU. That is enough to "mine" at regtest/low difficulty (e.g. 16–32 leading zero bits) live, and about 15 orders of magnitude short of mainnet. I found no authoritative published SHA-256d browser benchmark. Speeds must be measured in-app.

### Cited Findings

- A Firefox bug thread reports one WebGPU hashing workload at 159,067/s (Firefox Nightly, M1) vs 6,301,538/s (Chrome Beta). The hash function is not confirmed as SHA-256 from the snippet, so treat it only as evidence of large cross-browser variance. — [Mozilla bug 1941980](https://bugzilla.mozilla.org/show_bug.cgi?id=1941980)
- zeldhash-miner-gpu is a Rust/WebGPU compute shader that does full double-SHA256 over prefix‖nonce‖suffix, showing the approach is practical (no figures published). — [docs.rs zeldhash-miner-gpu](https://docs.rs/zeldhash-miner-gpu)
- The regtest powLimit gives difficulty ≈ 4.66e-10 (compact 0x207fffff) [canonical, not re-fetched; chainparams.cpp].

### Inferences

- Architecture: build a midstate optimization, since the first 64 header bytes are constant per job. Then only the last 16 bytes (merkle tail, time, bits, nonce) need the second compression, plus the outer hash: 2 compressions per nonce instead of 3. Partition nonce ranges across `navigator.hardwareConcurrency` Web Workers. Use WebGPU with one nonce per invocation, workgroup size 64–256, early-exit on a hash ≤ target. WebCrypto `crypto.subtle.digest` is async and per-call, too slow for nonce loops; use hand-written JS/WASM SHA-256.
- Teaching difficulty: pick a target with 20–28 leading zero bits. At 1–10 MH/s that solves in about 0.1–60 s. Show the expected time D·2^32/rate next to the live counter, so learners see the Poisson variance.
- The real-block "verify" mode needs only 1 hash, so it's instant. Ship the genesis and 979,845 vectors as built-in tests.

### Gaps

- No primary benchmark of SHA-256d H/s for JS, WASM-SIMD or WebGPU in 2025–2026 browsers was found. The ranges above are engineering estimates; the lab should benchmark on load and display the measured rate.
