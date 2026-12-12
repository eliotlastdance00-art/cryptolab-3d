# Interactive Blockchain/Cryptography Education Tools — Landscape for CryptoLab 3D Phase 3

Research date: 2026-12-12. Method note: WebFetch was blocked for github.com, mempool.space and learnmeabitcoin.com in this session, so most findings come from search-result snippets plus one full fetch (paulmillr.com/noble). Claims that rely on the researcher's background knowledge and were NOT verified this session are labeled "(unverified)" and kept in Inferences/Gaps, never in Cited Findings.

## 1. What do the leading tools offer and how do they teach?

### Takeaway

The best tools all teach by "invent it step by step, then let the learner break it": Brownworth's demo (edit data -> block turns red -> re-mine), 3Blue1Brown (re-invent bitcoin from a shared ledger), learnmeabitcoin (two tracks plus calculators that show raw bytes). Few of them are 3D. Few have real assessment. None of the leading ones are localized into small languages such as Turkmen. CryptoLab's open niche is "Brownworth-style break-it interactivity + 3D + structured assessment + Turkmen".

### Cited Findings

**Anders Brownworth — Blockchain Demo**

- Repo anders94/blockchain-demo is MIT-licensed, was created in November 2016, runs locally with npm or Docker (`docker-compose up -d`, localhost:3000), and comes with a YouTube "Blockchain 101 - Demo" video — [ecosyste.ms project page](https://awesome.ecosyste.ms/projects/github.com%2Fanders94%2Fblockchain-demo)
- A companion repo, anders94/public-private-key-demo, covers part 2 (public/private keys and signatures) — [ecosyste.ms](https://awesome.ecosyste.ms/projects/github.com%2Fanders94%2Fblockchain-demo)
- Progression shown in the walkthrough: SHA-256 hash -> block -> mining -> blockchain -> distributed ledger -> tokens — [ethereum.org video listing](https://ethereum.org/videos/blockchain-101-visual-demo/)
- In MIT's hosted copy, SHA-256 runs in the browser. A block turns red when its hash no longer starts with "0000" and turns green again once it is re-mined. This is the canonical "edit and see it break" pattern — [MIT Live Blockchain Demo](https://blockchain.mit.edu/hash/); [MIT how-blockchain-works](https://blockchain.mit.edu/how-blockchain-works/)

**3Blue1Brown — "But how does bitcoin actually work?" (2017)**

- A roughly 25-minute video that walks the viewer through inventing a cryptocurrency: communal ledger -> digital signatures -> hash functions -> proof of work -> "trust the chain with the most work" — [3blue1brown.com lesson](https://www.3blue1brown.com/lessons/bitcoin); [Class Central chapter list](https://classcentral.com/classroom/youtube-but-how-does-bitcoin-actually-work-119604)
- Core framing of proof of work: "immense effort to create but trivial to check" — [publish0x summary](https://www.publish0x.com/blockchain-basics/perspective-on-but-how-does-bitcoin-actually-work-xlgqrve); used as the basis of university slides (Duke ECE560) — [Duke slides](https://people.duke.edu/~tkb13/courses/ece560-2023fa/slides/19-bitcoin.pdf)

**learnmeabitcoin.com (Greg Walker)**

- Four sections: Beginners, Technical, Tools, Explorer. The Explorer lays out raw data "to try and represent the structure of raw transactions and blocks". The author says the explorer is not open source — [learnmeabitcoin about/guide](https://learnmeabitcoin.com/about/); [explorer](https://learnmeabitcoin.com/explorer/block/)
- Tools include a HASH256 (double SHA-256) calculator, a Script decoder/encoder, and ECDSA sign/verify tools — [learnmeabitcoin tools](https://learnmeabitcoin.com/tools/)
- The ECDSA page has a lock/unlock diagram and an animation of elliptic-curve point multiplication. The cryptography page covers Schnorr (added in the 2021 Taproot upgrade) — [ECDSA](https://learnmeabitcoin.com/technical/ecdsa); [cryptography](https://learnmeabitcoin.com/technical/cryptography)

**Similar newer sites**

- TeachMeBitcoin ("Free Interactive Bitcoin Encyclopedia") covers ECDSA math, DER serialization and BIP66 parsing, base58 and header versioning — [TeachMeBitcoin](https://teachmebitcoin.pages.dev/technical-keys/base58-encoding)
- The "Bitcoin Cryptography Explainer" is an interactive teaching aid for hash functions, key derivation and HD wallets, hosted as a GitHub Pages static site — [ordishs.github.io](https://ordishs.github.io/bitcoin-crypto-explainer/bitcoin-crypto-explainer.html)

**mempool.space / bitfeed**

- mempool is an open-source, self-hostable mempool visualizer, block explorer and API service with real-time tx visualization, fee estimation, mining dashboards and Lightning support — [mempool org GitHub](https://github.com/Mempool-Bitcoin-Network-Monitor/.github); [Wikipedia](https://en.wikipedia.org/wiki/Mempool.space)
- Bitfeed (bitfeed.live) is an open-source mempool visualizer and block explorer by Mononaut, self-hostable through Umbrel — [Umbrel app listing](https://apps.umbrel.com/app/bitfeed)
- Bitfeed's tile view, where every waiting tx is a tile coloured by age, fee or type with the last block beside it, was ported into OrangeDeck (MIT, Windows) — [AlternativeTo OrangeDeck](https://alternativeto.net/software/orangedeck/about/)

**CryptoZombies**

- A gamified, code-in-browser Solidity course ("build a zombie game"). The site says it focuses mostly on Ethereum/Solidity — [cryptozombies.io](https://cryptozombies.io/)
- Paths include Solidity, Chainlink and "Beyond Ethereum (zkSync)". Listings mention BSC/TRON expansions. Sources are undated or come from 2018–19 Loom posts, so the current maintenance level is unclear — [community repo list](https://github.com/K1-R1/CryptoZombies); [QuickNode listing](https://www.quicknode.com/builders-guide/tools/cryptozombies-by-cryptozombies)

**Learning Bitcoin from the Command Line (Blockchain Commons)**

- A 3.0 revision is in progress in 2026 on branch `lbtcftcl-v3.0`. It targets Bitcoin Core 28.1 and covers Taproot, Schnorr and descriptor wallets. It is funded by an HRF grant — [learningbitcoin.blockchaincommons.com](https://learningbitcoin.blockchaincommons.com/); [HRF grant news](https://www.blockchaincommons.com/news/Learning-Bitcoin-Grant/)
- Content covers multisigs, PSBTs, locktimes and data, all through bitcoin-cli — [GitHub README](https://github.com/ChristopherA/Learning-Bitcoin-from-the-Command-Line/)

**ethereum.org/learn**

- The Translation Program reports 68 languages live. It is winding down and no longer accepts new Crowdin submissions. Contributors are now pointed to ETHGlossary term review — [translation program](https://ethereum.org/contributing/translation-program/)

**Other cryptography courses**

- Wolfram U "Introduction to Cryptography": free, with video, quizzes and a cloud scratch notebook. Covers hashes, secret-key ciphers, public-key encryption and signatures — [Wolfram blog](https://blog.wolfram.com/2022/03/17/classical-ciphers-to-digital-signatures-wolfram-u-launches-new-cryptography-course/)
- Stanford/Boneh Coursera Cryptography I covers trapdoor-function (RSA) and Diffie-Hellman public-key families — [Coursera](https://www.coursera.org/learn/crypto)
- CodeHS AP Cybersecurity uses an interactive Caesar cipher wheel and Diffie-Hellman objectives — [CodeHS](https://alb.codehs.com/course/9293/explore/module/13772)

**3D/WebGL crypto visualizers**

- Alephium Blockflow Visualizer: a real-time 3D visualizer built with React-Three-Fiber and WebSockets, fully open source. It is the closest stack match to CryptoLab — [GitHub CodeBaristas](https://github.com/CodeBaristas/alephium-visualizer-frontend)
- Blockchain3D: GPL v3, visualizes transactions in 3D/VR — [ethresear.ch thread](https://ethresear.ch/t/open-source-3d-and-vr-blockchain-visualizations/3297)
- Others: Sapling (Three.js voxel blockchain visualizer), EtherTrip (real-time 3D Ethereum with audio synthesis), bitcoin-vr (React-VR, appears stale) — [Sapling](https://awesome.ecosyste.ms/projects/github.com%2Freforest%2Fsapling); [EtherTrip](https://github.com/shayanb/EtherTrip); [bitcoin-vr](https://github.com/flavioespinoza/bitcoin-vr)

### Inferences

- Brownworth's demo is from 2016 and is still the most-cited pattern (MIT hosts it, and ethereum.org lists the video). Its strength is minimal UI plus instant red/green feedback, not visual richness. CryptoLab's SHA-256, Merkle and PoW labs should keep that red/green "tamper detection" signal clear inside 3D.
- 3Blue1Brown's "re-invent it yourself" narrative is a natural spine for a guided tour across CryptoLab's 8 labs: ledger -> signature (ECDSA lab) -> hash (SHA lab) -> PoW -> consensus.
- learnmeabitcoin's "show the raw bytes and colour each field" explorer is a high-value pattern CryptoLab lacks. A "byte inspector" for blocks and transactions is cheap to build.
- The 3D visualizers found are mostly network or transaction-flow art (Alephium, EtherTrip, Bitbonkers), not math pedagogy. That supports CryptoLab's differentiation of 3D-for-math (curves, lattices, Merkle geometry).

### Gaps

- Could not fetch Brownworth's package.json (GitHub fetch blocked). Background knowledge, unverified: Express + Pug/Jade, Bootstrap, jQuery and CryptoJS, with a client-side mining loop.
- No reliable source found on whether Brilliant.org or Khan Academy currently offer cryptography courses. Khan Academy's "Journey into cryptography" is unverified from background knowledge.
- Not researched for lack of budget: Bitcoin Optech topics index, Cryptopals (sets 1–8, last set added years ago, unverified), Mastering Bitcoin 3rd ed. (open CC-BY-SA on GitHub, unverified), Saylor Academy, bitcoin.page, blockstream.info. The Optech topic pages and the open Mastering Bitcoin text could serve as source material for glossary cards.
- The mempool.space UI features (projected-block treemap, fee histogram, "goggles" filters) are from background knowledge only.

## 2. Which interactivity patterns work?

### Takeaway

Evidence favours guided exploration through constrained controls (PhET's "implicit scaffolding"), enhanced simulations over plain ones, and retrieval practice (around g = 0.5). Free play alone shows weak effects. CryptoLab should add structure (challenges, predictions, quizzes) on top of its labs rather than more free sandboxes.

### Cited Findings

- PhET "implicit scaffolding" guides learners through the tool's design (affordances, constraints, cueing, feedback) rather than explicit instructions. It was developed over 10 years of R&D with think-aloud interviews for every new sim — [Podolefsky, Moore & Perkins, arXiv 1306.6544](https://arxiv.org/pdf/1306.6544)
- PhET design guidelines: limit controls to give implicit guidance for productive exploration, and design sims that work across many educational settings — [PhET About](https://phet.colorado.edu/en/about)
- In large chemistry classes, students used implicitly scaffolded sims through exploration without frustration outweighing the value they saw — [Chem. Educ. Res. Pract. 2013](https://pubs.rsc.org/en/content/articlehtml/2013/rp/c3rp20157k)
- SRI meta-analysis of K-12 STEM simulations: positive average effect on achievement. For inquiry/reasoning, simulation vs no simulation was small and non-significant (g+ = 0.26, p = .17). Enhanced simulations (added scaffolds or features) vs the same sim unmodified were moderate and significant (g+ = 0.41, p < .001) — [SRI full report](https://www.sri.com/wp-content/uploads/2021/12/simulations-for-stem-learning-full-report.pdf); [brief](https://www.sri.com/wp-content/uploads/2022/04/simulations-for-stem-learning-brief.pdf)
- Digital game-based STEM learning meta-analysis (33 studies): moderate overall effect, ES = 0.667 — [IJ STEM Ed 2022](https://link.springer.com/10.1186/s40594-022-00344-0)
- Testing effect: Rowland (2014) meta-analysis puts it at Hedges' g = 0.50 over restudy. Roediger & Karpicke (2006) found retrieval practice better for long-term retention — [PMC review 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10229024); [CMU Eberly Center](https://www.cmu.edu/teaching/resources/instructionalstrategies/activelearningstrategies/retrievalpractice/)
- The type of recall task moderates the gains from retrieval practice — [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10409703); recent review: [Karpicke 2025](https://learninglab.psych.purdue.edu/downloads/2025/2025_Karpicke_Retrieval_Based_Learning_Review.pdf)
- Gamified code-along with immediate checks (CryptoZombies) and a scratch notebook plus quizzes (Wolfram U) are the dominant structures in course-style tools — [cryptozombies.io](https://cryptozombies.io/); [Wolfram blog](https://blog.wolfram.com/2022/03/17/classical-ciphers-to-digital-signatures-wolfram-u-launches-new-cryptography-course/)

### Inferences

- The SRI result (enhanced > plain, while sim vs no-sim is weak for reasoning) is the strongest justification for Phase 3. The 8 labs exist, so the gain now comes from adding scaffolds: predict-then-reveal prompts, step-through, guided tasks and embedded checks.
- Mapping patterns to evidence:
  - Step-through debugger (SHA-256 rounds, double-and-add, Merkle path) is a worked example with fading. Cognitive-load support is plausible but was not verified this session.
  - "Edit and see it break" is PhET-style feedback cueing.
  - Constrained sliders (e.g., small primes, small curves over F_p) are PhET's "limit controls".
  - Quizzes and spaced review are retrieval practice (g ~ 0.5).
  - Challenges/CTF ("find a nonce under target X", "forge a Schnorr proof without the secret and see verify fail") are game-based (ES ~ 0.67, with caveats).
- An ELI5/expert toggle and glossary hover cards have no direct evidence found here. Treat them as UX conveniences, not proven learning boosts.

### Gaps

- Did not verify Sweller's worked-example and expertise-reversal effect sizes (search returned nothing for them). The expertise-reversal effect would support the ELI5/expert toggle, but it needs a citation.
- No studies found specifically on blockchain or cryptography simulation learning outcomes.

## 3. What technologies do they use, and how do they handle real network data?

### Takeaway

For a static, client-only React app, the audited, zero-dependency noble/scure suite covers almost every primitive CryptoLab needs: secp256k1 ECDSA/Schnorr, SHA/RIPEMD, BIP32/39, Bitcoin tx/PSBT/Taproot, and even ML-KEM/ML-DSA for the post-quantum lab. Live data can come from mempool.space's public REST and WebSocket API, but its rate limits are unpublished, so it must be used sparingly and with a graceful offline fallback.

### Cited Findings

- `@noble/curves`: secp256k1, ed25519/ed448, NIST, Brainpool, bn254, BLS12-381, Schnorr, hash-to-curve, FROST, Poseidon. `@noble/hashes`: SHA, RIPEMD, BLAKE, HMAC, HKDF, PBKDF, Scrypt. `@noble/ciphers`: AES, ChaCha, Salsa — [paulmillr.com/noble](https://paulmillr.com/noble/)
- `@noble/post-quantum`: ML-KEM, ML-DSA, SLH-DSA, FN-DSA (Kyber, Dilithium, SPHINCS+, Falcon) plus hybrids. Released Feb 2024 — [paulmillr.com/noble](https://paulmillr.com/noble/)
- `@scure/base` (base64, bech32), `@scure/bip32` (HD keys), `@scure/bip39` (mnemonics), `@scure/btc-signer` (SegWit, Taproot, PSBT, multisig) — [paulmillr.com/noble](https://paulmillr.com/noble/)
- `@awasm/noble` offers a WASM build of hashes and ciphers — [paulmillr.com/noble](https://paulmillr.com/noble/)
- Audits: Cure53 (secp256k1 Apr 2021, hashes Jan 2022, ed25519 Feb 2022, ciphers+curves Sep 2024), Trail of Bits (curves Feb 2023, and Aug 2026 with OpenAI), Kudelski (curves Sep 2023). LLM-assisted self-audits began in 2026 — [paulmillr.com/noble](https://paulmillr.com/noble/); [Cure53 2024 report](https://cure53.de/audit-report_noble-crypto-libs.pdf)
- v2 of ciphers, curves and hashes was released Aug 2025. The single-curve secp256k1/ed25519 libraries are about 5 KB — [paulmillr.com/noble](https://paulmillr.com/noble/); [noble-curves README](https://github.com/paulmillr/noble-curves)
- mempool.space public WebSocket: `wss://mempool.space/api/v1/ws`, which needs subscription messages after connecting (blocks, mempool, tracked addresses) — [spark.money API comparison](https://www.spark.money/tools/bitcoin-block-explorer-api-comparison); [pymempool websocket](https://pymempool.readthedocs.io/en/latest/_modules/pymempool/websocket.html); [be-BOP PR replacing polling with WS](https://github.com/be-BOP-io-SA/be-BOP/pull/2323)
- Rate limits are not published. Overuse returns HTTP 429, which may be followed by a ban. A roughly 10 req/s figure is third-party and unconfirmed — [spark.money](https://www.spark.money/tools/bitcoin-api-comparison); [freeapi.watch](https://freeapi.watch/mempool-space/)
- CORS: third-party sources say mempool.space and Blockstream send CORS headers, so browser JS can call them without a proxy. There is no official statement, so verify in a browser — [spark.money](https://www.spark.money/tools/bitcoin-block-explorer-api-comparison)
- Self-hosting: official Docker images are available and need a full node with `txindex=1`. A testnet4 API is also exposed — [mempool docker README](https://github.com/mempool/mempool/blob/master/docker/README.md); [testnet4 API FAQ](https://mempool.space/testnet4/api)
- The Alephium visualizer is a real-world example of R3F + WebSocket live block streaming — [CodeBaristas](https://github.com/CodeBaristas/alephium-visualizer-frontend)

### Inferences

- Recommended stack additions (all tree-shakable ESM, no backend):
  - `@noble/hashes` (SHA-256 reference implementation to check the lab's hand-rolled step-through against)
  - `@noble/curves/secp256k1` (real ECDSA/BIP340 Schnorr alongside the toy-curve visuals)
  - `@noble/post-quantum` (real ML-KEM alongside the toy LWE lab: "toy vs real parameters" side by side)
  - `@scure/bip39` + `@scure/bip32` (new wallet/HD lab)
  - `@scure/btc-signer` (transaction/Taproot lab, signet/testnet only)
- Heavy loops such as PoW nonce search, 51% attack Monte Carlo and LWE brute force belong in Web Workers (e.g., via Comlink) so the R3F render loop stays at 60 fps. This is a standard pattern but was not cited this session.
- Live data policy for GitHub Pages:
  - Opt-in "live mode" toggle, with offline snapshot JSON bundled as the default and fallback.
  - One WebSocket connection, not polling.
  - Cache responses in memory and IndexedDB, with exponential backoff on 429.
  - A user-configurable base URL, so self-hosters or testnet4/signet can be used.
  - Credit the API source in the UI.
- ethers/viem and bitcoinjs-lib are not needed if noble/scure is adopted. bitcoinjs-lib pulls in Buffer polyfills, a known Vite pain point (unverified this session).

### Gaps

- Could not read mempool's REST docs directly, so exact endpoint list and WS `want` payloads are unverified. From background knowledge: `/api/v1/fees/recommended`, `/api/blocks`, `/api/mempool`, `/api/v1/fees/mempool-blocks`, `{"action":"want","data":["blocks","mempool-blocks","stats"]}`. Check these against https://mempool.space/docs/api before implementing.
- Blockstream Esplora API (blockstream.info/api) limits and CORS were not checked.
- Bitfeed's rendering technology (WebGL?) and repo activity were not confirmed.
- libsecp256k1-wasm and rust-bitcoin-wasm adoption in education tools was not researched.

## 4. Accessibility and i18n practices

### Takeaway

Little was found on accessibility in crypto-education tools. ethereum.org's large volunteer translation programme (68 languages) is now winding down in favour of glossary review. That suggests a glossary-first i18n approach suits a small Turkmen-language project.

### Cited Findings

- ethereum.org: 68 languages live through Crowdin. The full-page translation programme is paused or winding down, and contributors are redirected to ETHGlossary (a term-consistency glossary). Languages include Turkish, Russian, Ukrainian, Urdu and others — [ethereum.org translation program](https://ethereum.org/contributing/translation-program/); [content buckets](https://ethereum.org/az/contributing/translation-program/content-buckets)
- PhET's design guidelines emphasise sims that work across many educational situations — [PhET About](https://phet.colorado.edu/en/about)

### Inferences

- A Turkmen technical glossary (term -> Turkmen, English original, short definition, link to the lab) can power both hover cards and i18n consistency. This mirrors the ETHGlossary lesson.
- For 3D accessibility: keyboard controls for camera and step-through, `prefers-reduced-motion` support, an ARIA live region narrating state changes ("Block 3 is now invalid"), colour-blind-safe valid/invalid encoding (icon or shape plus colour, not red/green alone), and a 2D/table fallback view for each 3D scene. PhET is known for screen-reader "interactive description" work (background knowledge, unverified this session).

### Gaps

- No source found on WCAG practices of mempool.space, learnmeabitcoin or Brownworth. No citation obtained for PhET's accessibility (interactive description, sonification) research. No Turkmen-language crypto-education resources found (not searched explicitly).

## 5. Prioritized "smart/advanced" features for CryptoLab 3D Phase 3

### Takeaway

Prioritize features that turn existing labs into enhanced simulations (the g+ = 0.41 evidence) and add retrieval practice (g = 0.50). Real-library verification and live network data come next. Pure visual spectacle comes last.

### Cited Findings

- Enhanced sims beat plain sims (g+ = 0.41) — [SRI](https://www.sri.com/wp-content/uploads/2021/12/simulations-for-stem-learning-full-report.pdf); retrieval practice g = 0.50 — [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10229024); implicit scaffolding through constrained controls and feedback — [arXiv 1306.6544](https://arxiv.org/pdf/1306.6544); noble/scure cover all the required primitives client-side — [paulmillr.com/noble](https://paulmillr.com/noble/); mempool WS for live data — [spark.money](https://www.spark.money/tools/bitcoin-block-explorer-api-comparison)

### Inferences (prioritized list)

**P0: highest learning value, fully static**

1. **Algorithm step-through debugger** (play/pause/step/scrub timeline) for SHA-256 compression rounds, EC double-and-add, Merkle proof verification, Schnorr protocol messages and LWE encrypt/decrypt. The 3D scene and a "state panel" (registers and variables) stay in sync. This is a worked example with fading: the user first watches, then predicts the next step, then executes it.
2. **Predict-then-reveal checkpoints** inside each lab (e.g., "How many bits will flip?", "Will block 4 stay valid?"). This is retrieval practice embedded in the simulation, with instant feedback.
3. **"Break it" challenges / mini-CTF per lab**, auto-checked client-side. Examples: find a nonce under a target, tamper with a leaf and fix the root, forge a Schnorr proof without the secret (and see it fail), run a 51% reorg with X% hashrate, recover the key from a reused ECDSA nonce (k-reuse, a classic Cryptopals-style lesson), break LWE with tiny parameters.
4. **Toy vs real side-by-side**: the toy curve over F_97 next to real secp256k1 (`@noble/curves`), toy LWE next to ML-KEM (`@noble/post-quantum`), the step-through SHA next to `@noble/hashes`. This also serves as a correctness oracle for the lab code.
5. **Spaced-repetition review** stored in localStorage/IndexedDB: Leitner boxes over quiz items, a "review due" badge, export/import of progress as JSON (no backend).

**P1: high value, moderate effort** 6. **Guided tour "Invent bitcoin"** (3Blue1Brown-style narrative) chaining the 8 labs, with a progress map and badges. 7. **Turkmen glossary hover cards** (term, EN original, definition, "open in lab" link). A single source file drives both the UI and i18n consistency. 8. **ELI5/Expert toggle** per lab: hides or shows math notation, raw hex and formulas. Note that evidence for this is indirect. 9. **Live network mode** (opt-in): mempool.space WebSocket feeds real blocks into the PoW/consensus scene ("the real difficulty target right now", real fee tiers, real Merkle root of the latest block, verified client-side with `@noble/hashes`). Snapshot fallback, backoff on 429, configurable base URL, signet/testnet4 option. 10. **Byte inspector**: learnmeabitcoin-style colour-coded raw block header and tx fields, linked to the 3D objects.

**P2: new labs and extras** 11. **New labs** built on scure: BIP39 mnemonic -> seed -> BIP32 tree in 3D (`@scure/bip39`, `@scure/bip32`). Transaction/Script/Taproot builder (`@scure/btc-signer`, test networks only). Optional: a Diffie-Hellman/RSA lab to complete the classic-crypto basics. 12. **In-browser P2P network sandbox**: N simulated nodes in a Web Worker with latency, gossip, forks and selfish mining, visualized as a 3D graph. This extends the consensus lab. 13. **Accessibility pass**: keyboard-operable step-through, ARIA live narration in Turkmen, reduced-motion mode, shape-plus-colour validity cues, a 2D fallback per scene. 14. **Shareable state URLs** (lab parameters encoded in the hash), so teachers can link to exact scenarios. **Teacher mode** offers printable worksheets. 15. Web Workers (with Comlink) for PoW, Monte Carlo and brute force. Optionally `@awasm/noble` for hashing speed in the PoW lab.

### Gaps

- No user-testing data exists for CryptoLab itself. PhET-style think-aloud sessions with Turkmen students would be the evidence-based way to validate P0 features.
