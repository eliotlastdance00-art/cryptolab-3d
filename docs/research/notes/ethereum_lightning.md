# Ethereum and Lightning: how value moves (contrast material for CryptoLab 3D)

Research date: 2026-12-12. Primary sources were downloaded as raw markdown from the canonical spec repos: ethereum/EIPs, ethereum/ERCs, ethereum/consensus-specs and lightning/bolts. The eips.ethereum.org and github.com HTML pages were blocked for WebFetch, so the raw repo files were used. They hold the same text.
**Locally verified** marks values recomputed in this session with a from-scratch pure-Python Keccak-f[1600] and secp256k1 implementation. Script: `/private/tmp/claude-501/s/448210605470/scratchpad/scripts/k.py` and `addr.py`. Every check matched the spec values.

---

## 1. Account model vs UTXO; state trie (MPT; Verkle/binary status 2026)

### Takeaway

Ethereum keeps a global map from address to account {nonce, balance, storageRoot, codeHash}. A transfer debits one balance and credits another. Nothing is "spent" and no change output is created. The nonce, not a UTXO reference, prevents replay and orders transactions. Verkle trees (EIP-6800) have been set aside. The proposed replacement for the hexary Merkle-Patricia trie is a unified binary tree (EIP-7864), still Draft and not scheduled as of late 2026.

### Cited Findings

- Verkle trees (EIP-6800) are "stagnant" and have been set aside in favour of a unified binary tree (EIP-7864). No network upgrade has been scheduled for it — [ethereum.org Verkle page](https://ethereum.org/roadmap/verkle-trees)
- EIP-7864 is a Draft (Standards Track: Core) proposal to replace the hexary Patricia tries with a binary structure. It depends only on hash functions, which is part of the post-quantum motivation — [EIP-7864](https://eips.ethereum.org/EIPS/eip-7864)
- A third-party source loosely ties EIP-7864 to the "Hegota" upgrade (late 2026 or 2027). That is speculative — [spark.money](https://www.spark.money/research/ethereum-verkle-tree-state-management); [The Block on Vitalik's EL overhaul plan](https://www.theblock.co/post/391681/vitalik-buterin-lays-out-a-two-part-plan-to-overhaul-ethereums-execution-layer-from-the-ground-up)
- Contracts create tokens. ERC-20 says a token contract that creates new tokens SHOULD emit `Transfer` with `_from = 0x0`. Supply is a contract variable (`totalSupply()`), not a consensus rule — [ERC-20](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-20.md)
- EIP-7702 (Pectra) lets an EOA get code. It writes the "delegation indicator" `0xef0100 || address` into the EOA's code field, so the old line "EOA = no code, contract = code" is no longer strict — [EIP-7702](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-7702.md)

### Inferences

- Background knowledge, not re-fetched this session. Check against the Yellow Paper or ethereum.org "accounts" before shipping:
  - EOA: controlled by a secp256k1 key, codeHash = keccak256("").
  - Contract account: has EVM code, controlled only by its code, and has its own storage trie.
  - Account fields: `nonce` (EOA: number of txs sent; contract: number of contracts it created), `balance` in wei (1 ETH = 10^18 wei), `storageRoot`, `codeHash`.
  - World state is a Merkle-Patricia trie keyed by keccak256(address). Each block header commits `stateRoot`, `transactionsRoot` and `receiptsRoot`.
  - MPT has 16-way branch nodes, extension and leaf nodes with hex-prefix nibble encoding, and RLP-encoded nodes hashed with keccak256.
- Teaching contrast with Bitcoin:
  - Bitcoin's state is the UTXO set and a tx consumes whole coins (change goes back to the sender).
  - Ethereum's state is balances, and a tx carries a sequential nonce.
  - A good 3D visual: coins being melted and reminted (UTXO) vs ledger counters ticking (account).
  - Parallelism and privacy trade-offs: UTXOs can be validated independently. Ethereum txs from one sender are strictly ordered by nonce.
- keccak256("") = `c5d24601…5d85a470` (locally verified). This is the codeHash of every EOA without code, so it is a nice tie-in for the hashing lab.

### Gaps

- Did not fetch the Yellow Paper or ethereum.org accounts page, so the MPT node-type specifics above are background knowledge.
- Glamsterdam status: consensus-specs `configs/mainnet.yaml` (master, fetched 2026-12-12) still has `GLOAS_FORK_EPOCH: 18446744073709551615`, i.e. not scheduled. So per the spec repo, Glamsterdam had not activated on mainnet at fetch time — [mainnet.yaml](https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml). I found no primary statement of its planned date.

---

## 2. Address derivation: keccak-256 vs SHA3-256, EIP-55 checksum

### Takeaway

address = last 20 bytes of keccak256(X‖Y), where X‖Y is the 64-byte uncompressed public key without the 0x04 prefix. Ethereum's "keccak256" is the original Keccak submission. Its padding suffix is 0x01, while FIPS-202 SHA3-256 uses 0x06. Same permutation, same rate (136 bytes), different digests. EIP-55 uppercases hex letter i when nibble i of keccak256(lowercase-hex-ASCII) is ≥ 8.

### Cited Findings

- EIP-55 algorithm: hash the lowercase hex address as an ASCII/UTF-8 string with keccak256. For each letter a–f, uppercase it if the corresponding hash nibble is > 7. Digits are unchanged. About 15 check bits per address on average; a mistyped address passes with probability 0.0247% — [ERC-55](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-55.md)
- Official EIP-55 test cases (all 8 locally verified):
  - All caps: `0x52908400098527886E0F7030069857D2E4169EE7`, `0x8617E340B3D01FA5F11F306F4090FD50E238070D`
  - All lower: `0xde709f2102306220921060314715629080e2fb77`, `0x27b1fdb04752bbc536007a920d24acb045561c26`
  - Normal: `0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed`, `0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359`, `0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB`, `0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb`
  - [ERC-55](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-55.md)
- Hash values, computed locally (SHA3 checked against Python `hashlib.sha3_256`):
  - keccak256("") = `c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470`
  - SHA3-256("") = `a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a`
  - keccak256("abc") = `4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45`
  - The only code difference between the two is the domain/padding byte appended before pad10*1 (0x01 vs 0x06) — local verification; the padding rule itself is from FIPS 202 (not fetched).

### Inferences

- Address derivation vectors (locally verified with my secp256k1 + keccak code; cross-check with micro-eth-signer or viem before using as lab assertions):
  - private key 1 → pubkey X = G.x = `79be667e…`, address `0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf`
  - private key `0x46…46` (32 bytes of 0x46; the EIP-155 example key) → address `0x9d8A62f656a8d1615C1294fd71e9CFb3E4855A4F`
- Contrast with Bitcoin:
  - Bitcoin P2PKH address = Base58Check(RIPEMD160(SHA256(compressed pubkey))) with a 4-byte checksum.
  - Ethereum address = raw 20 bytes, with only an optional case-based checksum and no version byte.
- Teaching gotcha: in many JS libraries `sha3_256` ≠ Ethereum keccak. Use `keccak_256` from `@noble/hashes/sha3` (its documented export; the library itself was not fetched this session).

### Gaps

- FIPS 202 text was not fetched. The padding explanation rests on the local reproduction (0x06 matches hashlib SHA3; 0x01 matches the canonical Ethereum keccak256("") value).

---

## 3. Transactions: legacy, EIP-155, EIP-2930, EIP-1559, EIP-4844, EIP-7702; RLP; v/r/s

### Takeaway

Typed transactions follow EIP-2718: `TransactionType || TransactionPayload`.

- 0x01 = access list (EIP-2930)
- 0x02 = dynamic fee (EIP-1559)
- 0x03 = blob (EIP-4844)
- 0x04 = set-code (EIP-7702)

Legacy txs are a bare RLP list. EIP-155 folds chainId into `v`. Typed txs instead carry an explicit `chain_id` and a `y_parity` of 0/1.

### Cited Findings

- **EIP-155 (legacy + replay protection).** Sign the RLP of 9 elements `(nonce, gasprice, startgas, to, value, data, chainid, 0, 0)`, then set `v = {0,1} + CHAIN_ID*2 + 35`. Pre-155 txs use `v = 27/28` — [EIP-155](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-155.md)
- **EIP-155 full test vector.** Inputs: nonce=9, gasprice=20 gwei, startgas=21000, to=0x3535…35, value=10^18, data empty, chainId=1.
  - Signing data: `0xec098504a817c800825208943535353535353535353535353535353535353535880de0b6b3a764000080018080`
  - Signing hash: `0xdaf5a779ae972f972197303d7b574746c7ef83eadac0f2791ad23db92e4c8e53` (locally verified)
  - Private key 0x4646…46 gives v=37, r=18515461264373351373200002665853028612451056578545711640558177340181847433846, s=46948507304638947509940763649030358759909902576025900602547168820602576006531
  - Signed tx: `0xf86c098504a817c800825208943535353535353535353535353535353535353535880de0b6b3a76400008025a028ef61340bd939bc2195fe537567866003e1a15d3c71ff63e1590620aa636276a067cbe9d8997f761aecb703304b3800ccf555c9f3dc64214b297fb1966a3b6d83`
  - [EIP-155](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-155.md)
- **EIP-2930 (type 1).** `0x01 || rlp([chainId, nonce, gasPrice, gasLimit, to, value, data, accessList, signatureYParity, signatureR, signatureS])`. Access-list cost: 2400 gas per address, 1900 per storage key. Base intrinsic gas: `21000 + 4*zero_bytes + 16*nonzero_bytes` of calldata (EIP-2028 rules) — [EIP-2930](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md)
- **EIP-1559 (type 2).** `0x02 || rlp([chain_id, nonce, max_priority_fee_per_gas, max_fee_per_gas, gas_limit, destination, amount, data, access_list, signature_y_parity, signature_r, signature_s])`. The signature is over `keccak256(0x02 || rlp([...first 9 fields]))`. Receipt: `rlp([status, cumulative_transaction_gas_used, logs_bloom, logs])` — [EIP-1559](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1559.md)
- **EIP-4844 (type 3, Dencun, March 2024).**
  - Payload: `[chain_id, nonce, max_priority_fee_per_gas, max_fee_per_gas, gas_limit, to, value, data, access_list, max_fee_per_blob_gas, blob_versioned_hashes, y_parity, r, s]`. `to` MUST NOT be nil, so a blob tx cannot create a contract.
  - Blob = 4096 field elements × 32 bytes = 128 KiB. GAS_PER_BLOB = 2^17.
  - Versioned hash = `0x01 || sha256(KZG commitment)[1:]`.
  - Blob gas has its own fee market. Base fee per blob gas = `fake_exponential(MIN_BASE_FEE_PER_BLOB_GAS=1, excess_blob_gas, BLOB_BASE_FEE_UPDATE_FRACTION=3338477)`.
  - Original target/max: 393216/786432 blob gas (3/6 blobs).
  - [EIP-4844](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-4844.md)
- **Blob limits since then.** Max blobs per block: 6 (Deneb) → 9 (Electra/Pectra) → 15 (BPO fork, epoch 412672, Dec 9 2025) → 21 (BPO, epoch 419072, Jan 7 2026) — [consensus-specs mainnet.yaml](https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml)
- **EIP-7702 (type 4, Pectra, May 7 2025).**
  - Payload: `rlp([chain_id, nonce, max_priority_fee_per_gas, max_fee_per_gas, gas_limit, destination, value, data, access_list, authorization_list, signature_y_parity, signature_r, signature_s])`, with `authorization_list = [[chain_id, address, nonce, y_parity, r, s], ...]`.
  - Each authorization signs `keccak(0x05 || rlp([chain_id, address, nonce]))`. Processing sets the authority's code to `0xef0100 || address`.
  - Costs: PER_AUTH_BASE_COST 12500, PER_EMPTY_ACCOUNT_COST 25000. An empty authorization list is invalid.
  - [EIP-7702](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-7702.md)
- Pectra = Electra fork epoch 364032 (May 7 2025, 10:05:11 UTC). Fusaka = Fulu fork epoch 411392 (Dec 3 2025, 21:49:11 UTC) — [mainnet.yaml](https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml)
- Fusaka added EIP-7825, a per-transaction gas cap of 2^24 = 16,777,216 — [ethereum.org Fusaka](https://ethereum.org/roadmap/fusaka/)

### Inferences

- RLP basics (background knowledge from the Yellow Paper Appendix B, not fetched; good enough for a teaching encoder):
  - A single byte < 0x80 encodes as itself.
  - A string of 0–55 bytes: `0x80+len` then the bytes.
  - A longer string: `0xb7+len(len)`, the big-endian length, then the bytes.
  - A list with 0–55 payload bytes: `0xc0+len`. Longer: `0xf7+len(len)`, then the length.
  - Integers are minimal big-endian; 0 = `0x80`.
- The EIP-155 vector is a ready RLP lesson. Decode it as:
  - `ec` = list of 44 bytes
  - `09` = nonce 9
  - `85 04a817c800` = 20 gwei
  - `82 5208` = 21000
  - `94 …` = 20-byte to-address
  - `88 0de0b6b3a7640000` = 10^18
  - `80` = empty data
  - `01 80 80` = chainId 1, 0, 0
- `r`/`s` are a secp256k1 ECDSA signature, like Bitcoin pre-Taproot. `y_parity`/`v` lets the verifier _recover_ the sender's public key, so Ethereum txs have no "from" field. That contrasts with Bitcoin, where the pubkey travels in the scriptSig/witness. Ethereum has no Schnorr at L1.

### Gaps

- Did not verify a type-2 signed test vector. EIP-1559 has none. Use viem's or ethers' test suites if needed.

---

## 4. Gas and EIP-1559 fee market

### Takeaway

gas_target = gas_limit / 2 (elasticity 2). Each block, the base fee moves by up to ±1/8 (12.5%), in proportion to how far gas used was from target. The base fee is burned. The proposer gets only the priority tip, min(maxPriority, maxFee − baseFee). A plain ETH transfer costs 21000 gas.

### Cited Findings

- Constants: `INITIAL_BASE_FEE = 1000000000` (1 gwei), `BASE_FEE_MAX_CHANGE_DENOMINATOR = 8`, `ELASTICITY_MULTIPLIER = 2`, `parent_gas_target = parent.gas_limit // ELASTICITY_MULTIPLIER` — [EIP-1559](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1559.md)
- Update rule (verbatim logic):
  - if used == target: unchanged
  - if used > target: `base + max(base * (used - target) // target // 8, 1)`
  - if used < target: `base - base * (target - used) // target // 8`
  - [EIP-1559](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1559.md)
- Per-tx: `priority_fee_per_gas = min(max_priority_fee_per_gas, max_fee_per_gas - base_fee)`, `effective_gas_price = priority_fee_per_gas + base_fee`. The sender is charged `gas_limit * effective_gas_price` up front and refunded for unused gas. "Miner only receives the priority fee… the base fee is… burned." The GASPRICE opcode returns effective_gas_price — [EIP-1559](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-1559.md)
- Intrinsic cost 21000 + calldata (4 per zero byte, 16 per nonzero byte) — [EIP-2930](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md) (citing EIP-2028)
- The default gas limit was raised above 45M for Fusaka (EIP-7935 coordinated this). 60M is cited as a devnet target; I found no primary statement of the mainnet value — [ethereum.org Fusaka](https://ethereum.org/roadmap/fusaka/)

### Inferences

- Worked example (computed locally with the spec formula). gas_limit = 60,000,000 (illustrative), target = 30,000,000, parent base fee = 10 gwei:
  - full block (60M used) → 11.25 gwei (+12.5%)
  - exactly target (30M) → 10 gwei
  - empty block (0) → 8.75 gwei (−12.5%)
  - 45M used → 10.625 gwei (+6.25%)
- Tx-level example. A transfer with maxFee 15 gwei and maxPriority 2 gwei, at base fee 11.25 gwei:
  - tip = min(2, 15 − 11.25) = 2 gwei; effective price = 13.25 gwei
  - cost = 21000 × 13.25 gwei = 278,250 gwei = 0.00027825 ETH
  - burned: 21000 × 11.25 = 236,250 gwei; to the proposer: 42,000 gwei
  - Arithmetic is mine from the spec formulas.
- Contrast: Bitcoin fees are a pay-what-you-bid per vbyte auction with nothing burned. Ethereum has a protocol-set base fee that is burned, plus a small tip.

### Gaps

- Exact current mainnet gas limit (Dec 2026) not confirmed from a primary source.

---

## 5. Tokens: ERC-20, ERC-721; minting vs coinbase

### Takeaway

A token is just a smart contract with a `mapping(address => uint256)` of balances. "Creating" a token means deploying the contract (a tx with `to = nil` and init code). "Minting" means the contract increments a balance and totalSupply, under whatever rules its code sets. Native ETH and BTC are the only assets that consensus itself issues. New BTC comes only from the coinbase subsidy.

### Cited Findings

- ERC-20 interface:
  - optional: `name()`, `symbol()`, `decimals()` (uint8; e.g. 8 means divide by 10^8)
  - required: `totalSupply()`, `balanceOf(address)`, `transfer(address,uint256) returns (bool)`, `transferFrom(address,address,uint256) returns (bool)`, `approve(address,uint256) returns (bool)`, `allowance(address,address)`
  - events: `Transfer(address indexed _from, address indexed _to, uint256 _value)`, `Approval(address indexed _owner, address indexed _spender, uint256 _value)`
  - Zero-value transfers MUST fire Transfer. Callers MUST handle `false`. Minting SHOULD emit Transfer from `0x0`.
  - [ERC-20](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-20.md)
- ERC-721 (NFT):
  - `balanceOf`, `ownerOf(uint256 tokenId)`, `safeTransferFrom` (with and without `bytes data`), `transferFrom`, `approve`, `setApprovalForAll`
  - events `Transfer`, `Approval`, `ApprovalForAll` with `tokenId` indexed
  - [ERC-721](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-721.md)
- Function selectors and event topic (locally computed = first 4 bytes of keccak256 of the signature):
  - `transfer(address,uint256)` = `0xa9059cbb`
  - `approve` = `0x095ea7b3`
  - `balanceOf` = `0x70a08231`
  - `transferFrom` = `0x23b872dd`
  - Transfer event topic0 = `0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef`
  - These match widely known values.

### Inferences

- In a token transfer, the tx's `to` is the token contract and `value` = 0 ETH. `data` = `a9059cbb ‖ 32-byte padded recipient ‖ 32-byte amount`. The recipient's "coins" exist only as a storage slot in the contract. This is a vivid contrast to Bitcoin outputs.
- The approve/transferFrom two-step (the allowance pattern) is worth simulating because it explains DEX and "unlimited approval" risks.

### Gaps

- No primary source fetched for ERC-20 deployment gas or OpenZeppelin implementation details (not needed for core teaching).

---

## 6. Consensus: Proof-of-Stake after the Merge

### Takeaway

- The beacon chain runs 12 s slots, with 32 slots per epoch (6.4 min).
- A validator needs 32 ETH to activate. Since Pectra (EIP-7251), max effective balance is 2048 ETH for 0x02 "compounding" credentials.
- Validators attest each epoch. LMD-GHOST picks the head. Casper FFG justifies and then finalizes checkpoints, normally after ~2 epochs (~12.8 min).
- Slashable equivocation burns part of the stake.
- Issuance is small and depends on stake; base-fee burn offsets it. Bitcoin, by contrast, has a fixed halving schedule toward 21M.

### Cited Findings

- `SLOTS_PER_EPOCH = 32`, `MAX_EFFECTIVE_BALANCE = 32 ETH` (phase0), `EJECTION_BALANCE = 16 ETH`, `BASE_REWARD_FACTOR = 64`, `PROPOSER_REWARD_QUOTIENT = 8`, `WHISTLEBLOWER_REWARD_QUOTIENT = 512`, `MIN_SLASHING_PENALTY_QUOTIENT = 128` (phase0) — [consensus-specs phase0 beacon-chain](https://github.com/ethereum/consensus-specs/blob/master/specs/phase0/beacon-chain.md)
- `SLOT_DURATION_MS: 12000` on mainnet. There is also an unscheduled research fork config "EIP8198" with `SLOT_DURATION_MS_EIP8198: 10000` (fork epoch = max uint64, i.e. not scheduled) — [mainnet.yaml](https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml)
- Fork history from mainnet.yaml: Bellatrix (Merge consensus side) epoch 144896 (Sept 6 2022), Capella (withdrawals) Apr 12 2023, Deneb Mar 13 2024, Electra May 7 2025, Fulu Dec 3 2025 — [mainnet.yaml](https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml)
- EIP-7251:
  - keeps `MIN_ACTIVATION_BALANCE = 32 ETH` and adds `MAX_EFFECTIVE_BALANCE_ELECTRA = 2048 ETH` (2^11 gwei×10^9)
  - `COMPOUNDING_WITHDRAWAL_PREFIX = 0x02`, plus consolidation requests (EIP-7685 type 0x02)
  - Rationale: more than 830,000 validators as of Oct 2023
  - [EIP-7251](https://github.com/ethereum/EIPs/blob/master/EIPS/eip-7251.md)
- Electra slashing: `MIN_SLASHING_PENALTY_QUOTIENT_ELECTRA = 4096`, `WHISTLEBLOWER_REWARD_QUOTIENT_ELECTRA = 4096`. Initial penalty = effective_balance // 4096 — [consensus-specs electra](https://github.com/ethereum/consensus-specs/blob/master/specs/electra/beacon-chain.md)
- Issuance (ethereum.org, dated figures):
  - about 1,700 ETH/day with ~14M ETH staked, ≈0.52%/yr, down ~88.7% from ~4.61%/yr pre-Merge
  - an average gas price of ~16 gwei (assumes a 15M gas target) offsets that issuance
  - issuance scales with total stake; base-fee burn and slashing remove ETH
  - [ethereum.org issuance](https://ethereum.org/roadmap/merge/issuance/)
  - Caveat: these numbers predate today's larger stake and higher gas target. Treat them as illustrative.

### Inferences

- Background knowledge, not re-fetched; verify against the consensus-specs fork-choice and gasper paper:
  - Each epoch, every active validator is assigned to one slot's committee and casts one attestation. The attestation holds an LMD-GHOST head vote plus an FFG source→target checkpoint vote.
  - A checkpoint (the epoch-boundary block) is _justified_ when ≥2/3 of total effective stake votes for it. It is _finalized_ when the next checkpoint is justified on top of it.
  - Reverting finality would require ≥1/3 of stake to be slashed.
  - Slashable offences: double proposal, double vote, surround vote.
  - Base reward ∝ effective_balance × BASE_REWARD_FACTOR / sqrt(total active balance), so issuance grows ~ with sqrt(total staked).
- Contrast for the PoW lab: Bitcoin has probabilistic finality (k confirmations; the longest-chainwork rule). Ethereum has economic finality via FFG checkpoints. Block production is a lottery weighted by stake (RANDAO), not hashrate.

### Gaps

- Fork-choice spec and the exact base-reward formula were not fetched this session.
- No primary source found for current total staked or current net issuance (Dec 2026).

---

## 7. Lightning: channels, commitments, revocation, HTLCs, onion routing, invoices, fees, splicing/taproot

### Takeaway

- A channel is a 2-of-2 multisig UTXO (the funding tx). Off-chain, the two parties co-sign a stream of _commitment transactions_ that re-split that UTXO.
- The `to_local` output is CSV-delayed and has a revocation branch. Publishing an old state lets the counterparty sweep everything (the penalty).
- Payments across hops are HTLCs: pay if you show the SHA256 preimage of payment_hash before a CLTV timeout.
- Routes are Sphinx onions (1300-byte hop_payloads). Invoices are bech32 BOLT11 strings (`lnbc…`). Each hop charges `fee_base_msat + amt*fee_proportional_millionths/10^6`.
- Splicing is now in the BOLT spec (option_splice, bits 62/63).
- Simple taproot channels shipped in LND v0.21 (June 2026) and Eclair, but are still mostly unannounced and are not in BOLT 9.

### Cited Findings

- Funding output: P2WSH `2 <pubkey1> <pubkey2> 2 OP_CHECKMULTISIG` — [BOLT 3](https://github.com/lightning/bolts/blob/master/03-transactions.md)
- `to_local` witness script: `OP_IF <revocationpubkey> OP_ELSE to_self_delay OP_CHECKSEQUENCEVERIFY OP_DROP <local_delayedpubkey> OP_ENDIF OP_CHECKSIG`. All outputs paying the commitment's owner are delayed `to_self_delay` blocks so that penalty txs have time to be broadcast — [BOLT 3](https://github.com/lightning/bolts/blob/master/03-transactions.md)
- `revocationpubkey = revocation_basepoint * SHA256(revocation_basepoint || per_commitment_point) + per_commitment_point * SHA256(per_commitment_point || revocation_basepoint)`. When moving to a new state, a party reveals the old per-commitment secret, which lets the other side compute the revocation private key — [BOLT 3](https://github.com/lightning/bolts/blob/master/03-transactions.md)
- HTLC outputs contain `OP_HASH160 <RIPEMD160(payment_hash)> OP_EQUALVERIFY` (success with preimage) and `<cltv_expiry> OP_CHECKLOCKTIMEVERIFY` (timeout), plus a revocation branch. They are settled via second-stage HTLC-success and HTLC-timeout txs — [BOLT 3](https://github.com/lightning/bolts/blob/master/03-transactions.md)
- Peers reject `max_accepted_htlcs > 483` — [BOLT 2](https://github.com/lightning/bolts/blob/master/02-peer-protocol.md)
- Splicing: BOLT 2 now contains a "Channel Splicing" section (`splice_init`, type 80). BOLT 9 lists `option_splice` (bits 62/63), "Allows replacing the funding transaction with a new one". Other listed features: `option_anchors` 22/23, `option_route_blinding` 24/25, `option_dual_fund` 28/29, `option_zeroconf` 50/51 — [BOLT 2](https://github.com/lightning/bolts/blob/master/02-peer-protocol.md); [BOLT 9](https://github.com/lightning/bolts/blob/master/09-features.md)
- Onion routing is based on Sphinx, with ChaCha20 as the pseudo-random stream. The packet carries a fixed 1300-byte `hop_payloads` (the mix-header), incrementally obfuscated at each hop, with per-hop HMACs — [BOLT 4](https://github.com/lightning/bolts/blob/master/04-onion-routing.md)
- Routing fee: `fee_base_msat + ( amount_to_forward * fee_proportional_millionths / 1000000 )` — [BOLT 7](https://github.com/lightning/bolts/blob/master/07-routing-gossip.md)
- BOLT 7 worked example (ideal simulator test case):
  - Fees: A 100+1000 ppm, B 200+2000, C 300+3000, D 400+4000. cltv_expiry_delta: A 10, B 20, C 30, D 40. C's min_final_cltv_expiry_delta = 18, plus a 42-block shadow route.
  - A→B→C paying 4,999,999 msat: B's fee = 200 + 4999999*2000/1e6 = 10199. A sends `amount_msat 5010198`, `cltv_expiry = height + 20 + 18 + 42`. B forwards 4999999 with `height + 18 + 42`.
  - The A→D→C route needs 5020398 msat with `height + 40 + 18 + 42`.
  - [BOLT 7](https://github.com/lightning/bolts/blob/master/07-routing-gossip.md)
- BOLT 11 prefix and amount: `ln` + currency (`lnbc` mainnet, `lntb` testnet, `lntbs` signet, `lnbcrt` regtest). The optional amount is in **bitcoin** with multiplier m=0.001, u=10^-6, n=10^-9, p=10^-12. With `p`, the last digit must be 0. Bech32 is used without the 90-char limit — [BOLT 11](https://github.com/lightning/bolts/blob/master/11-payment-encoding.md)
- BOLT 11 data part:
  - 35-bit timestamp
  - tagged fields, each = type (5 bits), data_length (10 bits), data
  - signature = 64-byte R‖S + 1-byte recovery id. The payee pubkey is recoverable from it.
  - [BOLT 11](https://github.com/lightning/bolts/blob/master/11-payment-encoding.md)
- BOLT 11 tags (all from [BOLT 11](https://github.com/lightning/bolts/blob/master/11-payment-encoding.md)):

  | Tag | Code | Content                                 |
  | --- | ---- | --------------------------------------- |
  | `p` | 1    | 256-bit payment_hash                    |
  | `s` | 16   | payment secret, anti-probing            |
  | `d` | 13   | UTF-8 description                       |
  | `m` | 27   | metadata                                |
  | `n` | 19   | 33-byte payee pubkey                    |
  | `h` | 23   | SHA256 of a long description            |
  | `x` | 6    | expiry, default 3600 s                  |
  | `c` | 24   | min_final_cltv_expiry_delta, default 18 |
  | `f` | 9    | on-chain fallback address               |
  | `r` | 3    | private route hints                     |
  | `9` | 5    | feature bits                            |

- BOLT 11 test invoices, verbatim from the spec — [BOLT 11](https://github.com/lightning/bolts/blob/master/11-payment-encoding.md):
  - Donation, any amount. payment_hash `0001020304050607080900010203040506070809000102030405060708090102`, payment secret `1111…11`, description "Please consider supporting this project", timestamp 1496314658, payee `03e7156ae33b0a208d0744199163177e909e80176e55d97a2f221ede0f934dd9ad`:
    `lnbc1pvjluezsp5zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zygspp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdpl2pkx2ctnv5sxxmmwwd5kgetjypeh2ursdae8g6twvus8g6rfwvs8qun0dfjkxaq9qrsgq357wnc5r2ueh7ck6q93dj32dlqnls087fxdwk8qakdyafkq3yap9us6v52vjjsrvywa6rt52cm9r9zqt8r2t7mlcwspyetp5h2tztugp9lfyql`
  - $3 coffee. 2500u = 0.0025 BTC = 250,000 sat, description "1 cup coffee", expiry 60 s:
    `lnbc2500u1pvjluezsp5zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zygspp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdq5xysxxatsyp3k7enxv4jsxqzpu9qrsgquk0rl77nj30yxdy8j9vdx85fkpmdla2087ne0xh8nhedh8w27kyke0lp53ut353s06fv3qfegext0eh0ymjpf39tuven09sam30g4vgpfna3rh`
  - Nonsense, same amount, description "ナンセンス 1杯" (UTF-8 test):
    `lnbc2500u1pvjluezsp5zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zygspp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqypqdpquwpc4curk03c9wlrswe78q4eyqc7d8d0xqzpu9qrsgqhtjpauu9ur7fw2thcl4y9vfvh4m9wlfyz2gem29g5ghe2aak2pm3ps8fdhtceqsaagty2vph7utlgj48u0ged6a337aewvraedendscp573dxr`
  - The spec also has a pico-BTC example, `9678785340p` = 967,878,534 msat. It also includes invalid invoices (e.g. a bad checksum at line ~763 of the spec) that are useful as negative tests.
- Simple taproot channels:
  - LND v0.21.0-beta (June 2026) declares them production/mainnet-safe (feature bits 80/81) and adds RBF coop close. They still use HTLCs, not PTLCs — [Lightning Labs LND v0.21 post](https://lightning.engineering/posts/2026-06-11-lnd-0.21-launch/); [Bitcoin Optech topic](https://bitcoinops.org/en/topics/simple-taproot-channels/)
  - Eclair enables the official feature bit (Optech: Eclair #3144). Secondary sources disagree on v0.13 vs v0.14 — [Optech](https://bitcoinops.org/en/topics/simple-taproot-channels/); [spark.money](https://www.spark.money/research/lightning-taproot-channel-upgrade)
  - CLN and LDK: reported not shipped yet. Public announcement of taproot channels awaits "gossip 1.75" — secondary sources only ([spark.money](https://www.spark.money/research/lightning-lnd-v021-release-upgrade-analysis))

### Inferences

- Minimal client-side simulator model:
  - Graph: nodes; channels {capacity_sat, balance_A, balance_B (sum = capacity, minus reserve)}.
  - Per direction: {fee_base_msat, fee_ppm, cltv_delta, htlc_min/max}.
  - Payment: the receiver generates a random 32-byte preimage; payment_hash = SHA256(preimage); the invoice encodes the hash and amount.
  - The sender pathfinds (Dijkstra on fee+risk, backwards from the destination, computing the amount and CLTV per hop exactly as in the BOLT 7 example). It "locks" HTLCs hop by hop: the outbound balance moves into an HTLC bucket.
  - The receiver reveals the preimage. Settlement propagates back and each HTLC moves to the other side.
  - Failure (insufficient liquidity at a hop) unwinds the HTLCs. Visualise liquidity as a bead sliding along each channel; capacity is fixed.
- Optional advanced modes:
  - (a) Breach scenario: Alice broadcasts an old commitment. Bob uses the revealed per-commitment secret to sweep `to_local` within `to_self_delay`.
  - (b) Cooperative vs force close.
  - (c) MPP split.
  - (d) Onion visual: the sender wraps layers; each hop peels one and sees only the next hop and amount.
- Contrast with Ethereum: Lightning moves value by re-signing the split of one Bitcoin UTXO off-chain (no global state update until close). Ethereum moves value with on-chain global balance updates every 12 s. Both use hashlocks (Ethereum HTLC contracts exist) but very different trust/timing assumptions.

### Gaps

- _Mastering the Lightning Network_ and _Mastering Ethereum_ were not fetched (time budget). The BOLT primary specs were used instead.
- Taproot-channel and splicing implementation status per implementation relies partly on secondary blogs that disagree. The status in the BOLT spec itself is primary.
- Did not decode the invoices with a library this session. The decoded values above are the spec's own breakdowns.

---

## 8. JS libraries for client-side simulation

### Takeaway

For a browser lab, use `@noble/hashes` (`keccak_256`, `sha256`) and `@noble/curves` (secp256k1) as primitives, viem or micro-eth-signer for RLP/tx encoding and signing, and a small BOLT11 decoder (light-bolt11-decoder) or a hand-rolled bech32 decoder for invoices.

### Cited Findings

- No library docs were fetched this session (the tool budget went to primary specs). The EIP-55 reference JS uses the `keccak` npm package's `createKeccakHash('keccak256')` — [ERC-55](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-55.md)

### Inferences

- From prior knowledge, verify before adopting:
  - `@noble/hashes/sha3` exports both `keccak_256` and `sha3_256`, which lets the lab show the padding difference side by side.
  - viem exposes `keccak256`, `getAddress` (EIP-55), `toRlp`/`fromRlp`, `serializeTransaction`, `parseGwei`.
  - micro-eth-signer (paulmillr) is a small, noble-based, zero-dependency tx signer.
  - light-bolt11-decoder is a small browser-friendly BOLT11 parser that returns sections (amount, payment_hash, description, expiry).
- All the test vectors in this file can be turned into unit assertions:
  - keccak("") and SHA3("")
  - the 8 EIP-55 addresses
  - addresses for priv=1 and priv=0x46…46
  - the EIP-155 signing data, signing hash and signed tx
  - the selector values
  - the EIP-1559 base-fee steps
  - the BOLT 7 fee/CLTV example
  - the 3 BOLT 11 invoices

### Gaps

- Current versions, bundle sizes and maintenance status of viem, ethers v6, micro-eth-signer and light-bolt11-decoder were not checked.
