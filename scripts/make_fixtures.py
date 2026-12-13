# Regenerates tests/fixtures from downloaded official vector files.
# Usage: python3 -I scripts/make_fixtures.py <download-dir> tests/fixtures
import csv, hashlib, json, re, sys
from pathlib import Path

DL, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

def write(name, source, verified, vectors, note=None):
    doc = {"source": source, "verified": verified}
    if note: doc["note"] = note
    doc["vectors"] = vectors
    (OUT / f"{name}.json").write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
    print(name, len(vectors))

# ---- BIP340 (CSV, verbatim) ----
rows = list(csv.DictReader(open(DL / "test-vectors.csv")))
write("bip340", "https://github.com/bitcoin/bips/blob/master/bip-0340/test-vectors.csv", "spec", [
    {"index": int(r["index"]), "secretKey": r["secret key"].lower() or None,
     "publicKey": r["public key"].lower(), "auxRand": r["aux_rand"].lower() or None,
     "message": r["message"].lower(), "signature": r["signature"].lower(),
     "valid": r["verification result"] == "TRUE", "comment": r["comment"]} for r in rows])

# ---- BIP341 scriptPubKey section ----
w = json.load(open(DL / "wallet-test-vectors.json"))
write("bip341", "https://github.com/bitcoin/bips/blob/master/bip-0341/wallet-test-vectors.json", "spec", [
    {"internalPubkey": v["given"]["internalPubkey"], "merkleRoot": v["intermediary"]["merkleRoot"],
     "tweak": v["intermediary"]["tweak"], "tweakedPubkey": v["intermediary"]["tweakedPubkey"],
     "scriptPubKey": v["expected"]["scriptPubKey"], "address": v["expected"]["bip350Address"]}
    for v in w["scriptPubKey"]])

# ---- BIP39 (Trezor english, passphrase TREZOR) ----
t = json.load(open(DL / "vectors.json"))
write("bip39", "https://github.com/trezor/python-mnemonic/blob/master/vectors.json", "spec", [
    {"entropy": e, "mnemonic": m, "passphrase": "TREZOR", "seed": s, "rootXprv": x}
    for e, m, s, x in t["english"]],
    note="English wordlist only. BIP39 has no Turkish/Turkmen wordlist.")

# ---- BIP173 / BIP350 (parsed from the mediawiki) ----
def tt_items(path, start, end):
    lines = path.read_text().splitlines()[start - 1:end]
    out = []
    for line in lines:
        m = re.match(r"\* <tt>([^<]+)</tt>(?::\s*(?:<tt>([0-9a-f]+)</tt>|(.*)))?", line)
        if m: out.append((m.group(1), m.group(2), (m.group(3) or "").strip()))
    return out

def segwit_vectors(path, ranges, kind):
    vs = []
    for (a, b), cat in zip(ranges, ["validChecksum", "invalidChecksum", "validAddress", "invalidAddress"]):
        for s, spk, reason in tt_items(path, a, b):
            if s.startswith("?") or s.startswith("de1lg7wt"): continue  # non-ASCII / 0xFF cases
            v = {"kind": cat, "string": s}
            if spk: v["scriptPubKey"] = spk
            if reason and "WARNING" not in reason: v["reason"] = reason
            vs.append(v)
    return vs

b173 = segwit_vectors(DL / "bip-0173.mediawiki", [(277, 283), (294, 302), (306, 306), (315, 324)], "bech32")
# Only the v0 valid address survives BIP350 (v1+ now needs bech32m); keep the rest out of gold.
for v in b173:
    if v["kind"] == "validAddress" and not v["scriptPubKey"].startswith("00"): v["verified"] = "superseded"
b173 += [{"kind": "validAddress", "string": s, "scriptPubKey": spk}
         for s, spk, _ in tt_items(DL / "bip-0173.mediawiki", 307, 311) if spk.startswith("00")]
write("bip173", "https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki#test-vectors", "spec", b173)
write("bip350", "https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki#test-vectors", "spec",
      segwit_vectors(DL / "bip-0350.mediawiki", [(156, 162), (170, 180), (186, 193), (197, 210)], "bech32m"))

# ---- BIP32 test vector 1 ----
write("bip32", "https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki#test-vector-1", "spec", [{
    "seed": "000102030405060708090a0b0c0d0e0f",
    "master": {"chainCode": "873dff81c02f525623fd1fe5167eac3a55a049de3d314bb42ee227ffed37d508",
               "privateKey": "e8f32e723decf4051aefac8e2c93c9c5b214313817cdb01a1494b917c8436b35",
               "publicKey": "0339a36013301597daef41fbe593a02cc513d0b55527ec2df1050e2e8ff49c85c2",
               "fingerprint": "3442193e"},
    "chain": [
        {"path": "m", "xprv": "xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi",
         "xpub": "xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8"},
        {"path": "m/0'", "xprv": "xprv9uHRZZhk6KAJC1avXpDAp4MDc3sQKNxDiPvvkX8Br5ngLNv1TxvUxt4cV1rGL5hj6KCesnDYUhd7oWgT11eZG7XnxHrnYeSvkzY7d2bhkJ7",
         "xpub": "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw"},
        {"path": "m/0'/1", "xprv": "xprv9wTYmMFdV23N2TdNG573QoEsfRrWKQgWeibmLntzniatZvR9BmLnvSxqu53Kw1UmYPxLgboyZQaXwTCg8MSY3H2EU4pWcQDnRnrVA1xe8fs"},
        {"path": "m/0'/1/2'", "xprv": "xprv9z4pot5VBttmtdRTWfWQmoH1taj2axGVzFqSb8C9xaxKymcFzXBDptWmT7FwuEzG3ryjH4ktypQSAewRiNMjANTtpgP4mLTj34bhnZX7UiM"},
        {"path": "m/0'/1/2'/2", "xprv": "xprvA2JDeKCSNNZky6uBCviVfJSKyQ1mDYahRjijr5idH2WwLsEd4Hsb2Tyh8RfQMuPh7f7RtyzTtdrbdqqsunu5Mm3wDvUAKRHSC34sJ7in334"},
        {"path": "m/0'/1/2'/2/1000000000", "xprv": "xprvA41z7zogVVwxVSgdKUHDy1SKmdb533PjDz7J6N6mV6uS3ze1ai8FHa8kmHScGpWmj4WggLyQjgPie1rFSruoUihUZREPSL39UNdE3BBDu76",
         "xpub": "xpub6H1LXWLaKsWFhvm6RVpEL9P4KfRZSW7abD2ttkWP3SSQvnyA8FSVqNTEcYFgJS2UaFcxupHiYkro49S8yGasTvXEYBVPamhGW6cFJodrTHy"}]}])

MN = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
write("bip84", "https://github.com/bitcoin/bips/blob/master/bip-0084.mediawiki#test-vectors", "spec", [
    {"mnemonic": MN, "passphrase": "", "path": "m/84'/0'/0'/0/0", "address": "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu"},
    {"mnemonic": MN, "passphrase": "", "path": "m/84'/0'/0'/0/1", "address": "bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g"},
    {"mnemonic": MN, "passphrase": "", "path": "m/84'/0'/0'/1/0", "address": "bc1q8c6fshw2dlwun7ekn9qwf37cu2rn755upcp6el"}])
write("bip86", "https://github.com/bitcoin/bips/blob/master/bip-0086.mediawiki#test-vectors", "spec", [
    {"mnemonic": MN, "passphrase": "", "rootXprv": "xprv9s21ZrQH143K3GJpoapnV8SFfukcVBSfeCficPSGfubmSFDxo1kuHnLisriDvSnRRuL2Qrg5ggqHKNVpxR86QEC8w35uxmGoggxtQTPvfUu",
     "path": "m/86'/0'/0'/0/0", "internalKey": "cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115",
     "outputKey": "a60869f0dbcf1dc659c9cecbaf8050135ea9e8cdc487053f1dc6880949dc684c",
     "address": "bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr"},
    {"mnemonic": MN, "passphrase": "", "path": "m/86'/0'/0'/0/1", "address": "bc1p4qhjn9zdvkux4e44uhx8tc55attvtyu358kutcqkudyccelu0was9fqzwh"},
    {"mnemonic": MN, "passphrase": "", "path": "m/86'/0'/0'/1/0", "address": "bc1p3qkhfews2uk44qtvauqyr2ttdsw7svhkl9nkm9s9c3x4ax5h60wqwruhk7"}])

# ---- Private key 1: every address type ----
write("keys", "docs/research/notes (cross-checked against learnmeabitcoin and the Bitcoin wiki)", "spec", [{
    "privateKey": "0000000000000000000000000000000000000000000000000000000000000001",
    "publicKeyCompressed": "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    "publicKeyUncompressed": "0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
    "hash160Compressed": "751e76e8199196d454941c45d1b3a323f1433bd6",
    "hash160Uncompressed": "91b24bf9f5288532960ac687abb035127b1d28a5",
    "p2pkhCompressed": "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
    "p2pkhUncompressed": "1EHNa6Q4Jz2uvNExL497mE43ikXhwF6kZm",
    "p2pkhTestnetCompressed": "mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r",
    "wifCompressed": "KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn",
    "wifUncompressed": "5HpHagT65TZzG1PH3CSu63k8DbpvD8s5ip4nEB3kEsreAnchuDf",
    "p2wpkh": "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4",
    "p2wpkhTestnet": "tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx",
    "ethereum": "0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf"},
  {"verified": "computed", "privateKey": "0000000000000000000000000000000000000000000000000000000000000001",
   "p2shP2wpkh": "3JvL6Ymt8MVWiCNHC7oWU6nLeHNJKLZGLN",
   "p2tr": "bc1pmfr3p9j00pfxjh0zmgp99y8zftmd3s5pmedqhyptwy6lm87hf5sspknck9"}],
  note="The compressed key gives 1BgGZ9…; 1EHNa6… is the uncompressed one.")

# ---- Block headers (hash checked here with hashlib) ----
def block_hash(hexhdr):
    return hashlib.sha256(hashlib.sha256(bytes.fromhex(hexhdr)).digest()).digest()[::-1].hex()
genesis = "0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c"
b979845 = "00000028" "dbefe7e0614e0b2775c62c2aa71b8c220997f5defaf501000000000000000000" "aff63b1169098b2c3c8d8812abc22593466eb37ae291afacb37fc18e9ced0445" "2c771d6b" "09170217" "dd3a012d"
blocks = [
  {"name": "genesis", "height": 0, "header": genesis, "hash": "000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f",
   "merkleRoot": "4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b", "time": 1231006505, "bits": "1d00ffff", "nonce": 2083236893,
   "target": "00000000ffff0000000000000000000000000000000000000000000000000000"},
  {"name": "block 979845", "height": 979845, "header": b979845, "hash": "00000000000000000001a4f75ca6f7f2dec27ba6c7da25acdad716086d86f128",
   "bits": "17021709", "target": "0000000000000000000217090000000000000000000000000000000000000000"}]
for b in blocks:
    assert block_hash(b["header"]) == b["hash"], (b["name"], block_hash(b["header"]))
write("blocks", "Bitcoin Core chainparams (genesis); mempool.space API (979845)", "spec", blocks)

# ---- Ethereum: EIP-55 + Keccak-256 ----
write("eip55", "https://eips.ethereum.org/EIPS/eip-55#test-cases", "spec", [{"address": a} for a in [
    "0x52908400098527886E0F7030069857D2E4169EE7", "0x8617E340B3D01FA5F11F306F4090FD50E238070D",
    "0xde709f2102306220921060314715629080e2fb77", "0x27b1fdb04752bbc536007a920d24acb045561c26",
    "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed", "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
    "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB", "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb"]])
write("keccak", "Keccak team / Ethereum yellow paper (empty input)", "spec", [
    {"input": "", "keccak256": "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
     "sha3_256": "a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a"}],
    note="Keccak-256 (Ethereum) differs from FIPS-202 SHA3-256 by one padding byte.")
