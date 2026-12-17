<p align="center">
  <img src="docs/logo.svg" alt="CryptoLab 3D logo" width="120" />
</p>

<h1 align="center">CryptoLab 3D</h1>

<p align="center">
  <b>An interactive 3D lab that teaches the mathematics behind blockchains,</b><br/>
  from modular arithmetic and SHA-256 to elliptic curves, zero-knowledge proofs and post-quantum lattices.
</p>

<p align="center">
  <a href="https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/ci.yml"><img src="https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/deploy.yml"><img src="https://github.com/eliotlastdance00-art/cryptolab-3d/actions/workflows/deploy.yml/badge.svg" alt="Deploy" /></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript strict" />
  <img src="https://img.shields.io/badge/React%20Three%20Fiber-Three.js-000000?logo=threedotjs&logoColor=white" alt="React Three Fiber" />
  <img src="https://img.shields.io/badge/tested%20with-Vitest%20%C2%B7%20Playwright-6E9F18?logo=vitest&logoColor=white" alt="Vitest and Playwright" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://eliotlastdance00-art.github.io/cryptolab-3d/"><b>🚀 Live demo</b></a> •
  <a href="https://eliotlastdance00-art.github.io/cryptolab-3d/slides/">📊 Slides</a> •
  <a href="#-labs">Labs</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-run-locally">Run locally</a>
</p>

<p align="center">
  <img src="docs/images/lab-01-reduce.png" alt="Modular arithmetic: integers wind around a helix and their remainders land on a clock ring" width="860" />
</p>

## 💡 Why

Most blockchain demos only show "blocks linking together". They never explain the mathematics underneath: hashes, elliptic curves or lattices. CryptoLab 3D turns each concept into a **hands-on 3D lab** you can rotate, drag and experiment with. It also covers the quantum threat and post-quantum (lattice) cryptography, one of today's newest topics.

## 🧪 Labs

Each section is a short course: the home page says what you can do at the end and where to start, and every lab links to the labs it builds on and to the next lesson. Nothing is locked.

### Logic and proof

| Lab                                                                                                      | Mathematics                       | Status      |
| -------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------- |
| [Counterexample hunter](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/counterexample-hunter) | conjecture, counterexample, proof | ✅ **Live** |

Five claims that look true. Predict, try to break them, let the computer search, then decide: proved, or only checked? One of them survives every number below 12,055,735,790,331,359,447,442,538,767.

### Numbers

| Lab                                                                                                          | Mathematics                       | Builds on          | Status      |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------- | ------------------ | ----------- |
| [How do we compute the digits of π?](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/digits-of-pi) | polygons, infinite sums, rounding | Why is π constant? | ✅ **Live** |

Squeeze π between two polygons as Archimedes did, watch rounding turn a correct formula into 0, compute up to 100,000 decimals in a Web Worker, then check them with a second formula. Leave one term out and the digits go wrong at the 528th place, where William Shanks went wrong. The digits are tested against OEIS A000796 and SymPy.

### Shapes and space

| Lab                                                                                                | Mathematics                                              | Status      |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------- |
| [Why is π constant?](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/why-pi-is-constant) | similarity, length of a curve, proof, spherical geometry | ✅ **Live** |

Measure circles of any size, find a shape that is not a circle but still gives π, put the steps of the proof in order, then draw the circle on a sphere and watch π disappear.

### Cryptography

| #   | Lab                                                                                                     | Mathematics                             | Builds on                   | Status      |
| --- | ------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------- | ----------- |
| 1   | [Modular arithmetic](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/modular-arithmetic)      | mod n, modular exponentiation, inverses | –                           | ✅ **Live** |
| 2   | [SHA-256 avalanche effect](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/hashing)           | bit operations, diffusion               | –                           | ✅ **Live** |
| 3   | [Merkle tree](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/merkle-tree)                    | binary trees, inclusion proofs          | SHA-256                     | ✅ **Live** |
| 4   | [Proof-of-Work](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/proof-of-work)                | probability, geometric distribution     | SHA-256                     | ✅ **Live** |
| 5   | [Consensus / 51% attack](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/consensus)           | random walks, gambler's ruin            | Proof-of-Work               | ✅ **Live** |
| 6   | [Elliptic curves on a torus](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/elliptic-curves) | finite fields, group law, ECDSA         | Modular arithmetic, SHA-256 | ✅ **Live** |
| 7   | [Zero-knowledge proof](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/zero-knowledge)        | interactive proofs, Schnorr             | Modular arithmetic          | ✅ **Live** |
| 8   | [Post-quantum cryptography](https://eliotlastdance00-art.github.io/cryptolab-3d/#/lab/post-quantum)     | lattices, LLL, LWE                      | Modular arithmetic          | ✅ **Live** |

**Modular arithmetic** has three modes: reduction on a 3D clock and helix, modular exponentiation, and modular inverses drawn as arcs.
**SHA-256 avalanche effect** flips one input bit and shows how about half of SHA-256's 256 output bits change, on a 3D bit grid with a diffusion chart.
**Merkle tree** builds an RFC 6962 Merkle tree in 3D: edit a transaction and the path to the root lights up; click a leaf to verify its inclusion proof step by step.
**Proof-of-Work** mines blocks live in the browser: every attempt lands on a 3D hash pyramid by its leading zero bits; break a 4-block chain and re-mine it; run 300 mining trials and compare the histogram with the geometric distribution.
**Consensus / 51% attack** races an attacker's secret chain against the honest chain in 3D. It reproduces every table in §11 of the Bitcoin whitepaper and compares Nakamoto's Poisson estimate with the exact negative-binomial formula and a Monte Carlo run.
**Elliptic curves on a torus** maps 𝔽ₚ × 𝔽ₚ onto a torus (with an animated flat ↔ torus morph): add points along a line that wraps around the torus, walk k·G, and sign with toy ECDSA. The secp256k1 implementation is cross-checked against OpenSSL.
**Zero-knowledge proof** walks through Ali Baba's cave in 3D, with an honest prover and a cheater. Watch 1024 cheaters drop by half each round (soundness error 2⁻ⁿ), then run Schnorr identification: the simulator shows why it is zero-knowledge, and reusing a nonce leaks the secret.
**Post-quantum cryptography** shows that one 3D lattice can have a good basis and a bad one. Babai rounding succeeds with the good basis and fails with the bad one, and LLL repairs the bad basis. It then encrypts bits with toy Regev LWE, shows the decrypted value on a ℤ₉₇ clock, and shows Gaussian elimination recovering the key only when there is no noise.

<p align="center">
  <img src="docs/images/lab-02-avalanche.png" alt="SHA-256 avalanche effect on a 256-bit grid with a diffusion chart" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-04-torus.png" alt="Elliptic curves on a torus: elliptic curve points on a torus; the line through P and Q wraps around it and meets −R" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-05-mining.png" alt="Proof-of-Work: proof-of-work hash pyramid; each attempt sits on a ring by its leading zero bits, the target ring glows at the top" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-06-race.png" alt="Consensus / 51% attack: a double-spend race; the attacker's secret chain catches up with the honest chain after three confirmations" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-07-cave.png" alt="Zero-knowledge proof: Ali Baba's cave; the prover walks through the magic door to come out on the side the verifier asked for" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-08-bad.png" alt="Post-quantum cryptography: a bad basis of a 3D lattice; Babai rounding lands far from the target" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-03-proof.png" alt="Merkle tree: Merkle inclusion proof with the path and sibling hashes highlighted" width="860" />
</p>

<p align="center">
  <img src="docs/images/lab-01-power.png" alt="Modular arithmetic: modular exponentiation" width="425" />
  <img src="docs/images/lab-01-inverse.png" alt="Modular arithmetic: modular inverses as arcs" width="425" />
</p>

## 🏗 Architecture

Clean Architecture with dependencies pointing inwards. The maths in `domain` is pure TypeScript with no React or Three.js, so it is tested in milliseconds. **Architecture tests** fail the build if a layer imports something it should not.

```mermaid
flowchart LR
    P[presentation<br/>React · R3F scenes · pages] --> A[application<br/>use cases · ports · lab catalog]
    I[infrastructure<br/>localStorage · WebCrypto] --> A
    A --> D[domain<br/>pure math]
```

Key decisions are recorded as ADRs: [Clean Architecture](docs/adr/0001-clean-architecture.md) · [web first, Capacitor later](docs/adr/0002-web-first-capacitor.md) · [React Three Fiber](docs/adr/0003-react-three-fiber.md). Full write-up: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 🛠 Tech stack

React 19 · TypeScript (strict) · Three.js / React Three Fiber · Vite · Vitest · Playwright · Marp (slides) · GitHub Actions · GitHub Pages · _(planned, Phase 4: Capacitor → Android APK)_

## 💻 Run locally

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # unit + architecture tests
npm run test:e2e     # Playwright end-to-end tests
npm run slides:serve # Marp presentations
```

## 🔄 Workflow and CI/CD

Every change follows **issue → branch → pull request → CI → production**:

1. Work starts from an **issue**, on a `feat/<issue>-<name>` branch.
2. A **pull request** must pass both required checks: _Lint · Typecheck · Unit tests_ and _Build · E2E (Playwright)_.
3. `main` is protected (squash merges, linear history). After merge, **GitHub Pages deploys automatically**, together with the slides.

Details: [CONTRIBUTING.md](CONTRIBUTING.md). Each phase is presented with a Marp deck in [docs/presentations/](docs/presentations/) (in Turkmen).

**Next — Phase 3 (advanced web):** a research-backed plan to follow one coin from mining to confirmation (keys & addresses, HD wallets, transaction builder, real header mining, mempool) plus guided learning (step-through debuggers, predict-then-reveal, quizzes, Turkmen/English). See [docs/PHASE-3-PLAN.md](docs/PHASE-3-PLAN.md), the [research report](docs/research/phase-3-research.md) and the epic #31. The Android APK moves to Phase 4.

## 📜 License

[MIT](LICENSE)

---

<p align="center"><sub>Built by <a href="https://github.com/eliotlastdance00-art">Osman</a> · Need an interactive web app? <a href="https://www.fiverr.com/s/zAzbLoe">Hire me on Fiverr</a></sub></p>
