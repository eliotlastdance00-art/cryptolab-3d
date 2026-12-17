# Regenerates tests/fixtures/{euler-polynomial,circle-regions,pi-ratios,pi-digits}.json: an
# independent check of src/domain/{numbers,counting,geometry}. SymPy is never part of the app.
# Usage, in a throwaway environment:
#   python3 -m venv /tmp/v && /tmp/v/bin/pip install sympy==1.14.0
#   /tmp/v/bin/python scripts/make_claim_fixtures.py tests/fixtures
import json, sys
from itertools import combinations
from pathlib import Path
import sympy
from sympy import N, Rational, elliptic_e, factorint, isprime, pi, sin, sqrt

OUT = Path(sys.argv[1])

def write(name, source, vectors):
    note = f"spec rows: OEIS. computed rows: SymPy {sympy.__version__}, scripts/make_claim_fixtures.py"
    doc = {"source": source, "verified": "computed", "note": note, "vectors": vectors}
    (OUT / f"{name}.json").write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
    print(name, len(vectors))

# ---- n^2 + n + 41. OEIS A005846 lists the primes of this form, in order. ----
A005846 = [41,43,47,53,61,71,83,97,113,131,151,173,197,223,251,281,313,347,383,421,461,503,547,593,
           641,691,743,797,853,911,971,1033,1097,1163,1231,1301,1373,1447,1523,1601,1847,1933]
rows = []
for n in range(0, 121):
    v = n * n + n + 41
    row = {"n": n, "value": v, "prime": bool(isprime(v)), "smallestFactor": int(min(factorint(v)))}
    if v <= A005846[-1]:
        assert row["prime"] == (v in A005846), n
        row["verified"] = "spec"
    rows.append(row)
write("euler-polynomial", "https://oeis.org/A005846", rows)

# ---- Regions of a disc. Counted from exact geometry, not from a formula: rational points
# on the unit circle, all inner crossings, then Euler's V - E + F = 1 for the pieces. ----
A000127 = [1, 2, 4, 8, 16, 31, 57, 99, 163, 256, 386, 562]

def crossing(p, q, r, s):
    d = (q[0]-p[0])*(s[1]-r[1]) - (q[1]-p[1])*(s[0]-r[0])
    if d == 0: return None
    t = ((r[0]-p[0])*(s[1]-r[1]) - (r[1]-p[1])*(s[0]-r[0])) / d
    u = ((r[0]-p[0])*(q[1]-p[1]) - (r[1]-p[1])*(q[0]-p[0])) / d
    return (p[0]+t*(q[0]-p[0]), p[1]+t*(q[1]-p[1])) if 0 < t < 1 and 0 < u < 1 else None

def regions(n):
    ts = [Rational(k**3 + 2, 7*k + 3) for k in range(n)]
    pts = [((1-t*t)/(1+t*t), 2*t/(1+t*t)) for t in ts]
    assert len(set(pts)) == n
    chords = list(combinations(pts, 2))
    on = {c: set() for c in chords}
    inner = set()
    pairs = 0
    for c, d in combinations(chords, 2):
        x = crossing(*c, *d)
        if x: inner.add(x); on[c].add(x); on[d].add(x); pairs += 1
    assert pairs == len(inner), "three chords meet: the points are not in general position"
    arcs = n  # one point on a circle makes one arc, a loop
    edges = arcs + sum(len(s) + 1 for s in on.values())
    return 1 - (n + len(inner)) + edges

write("circle-regions", "https://oeis.org/A000127", [
    {"points": n, "regions": r, "verified": "spec"}
    for n in range(1, 11) if (r := int(regions(n))) == A000127[n-1] or sys.exit(f"mismatch at {n}: {r}")])

# ---- Length around / greatest width. Exact values in SymPy, then 15 digits. ----
def ratio_row(kind, at, exact): return {"kind": kind, "at": at, "ratio": float(N(exact, 17))}
rows = [ratio_row("circle", 100, pi), ratio_row("square", 100, 2 * sqrt(2)), ratio_row("triangle", 100, 3),
        # three arcs of 60 degrees and radius = width
        ratio_row("reuleaux", 100, 3 * pi / 3)]
# An ellipse with half-axes 1 and b is 4 E(1 - b^2) long and 2 wide.
rows += [ratio_row("ellipse", p, 2 * elliptic_e(1 - Rational(p, 100)**2)) for p in (5, 25, 50, 75, 95)]
rows += [ratio_row("polygon", n, n * sin(pi / n)) for n in (6, 12, 24, 48, 96, 6144)]
rows += [ratio_row("sphere", d, 180 * sin(pi * d / 180) / d) for d in (1, 30, 60, 90, 120, 180)]
A000796 = "3.14159265358979323846"
assert str(N(pi, 30)).startswith(A000796)
rows[0]["verified"] = "spec"
write("pi-ratios", "https://oeis.org/A000796", rows)

# ---- Digits of pi, cut after the last one. The 100,000 are kept as hashes of the text "3.1415...". ----
import hashlib
def digits_of_pi(places):
    text = sympy.N(pi, places + 20, strict=True)
    text = sympy.printing.sstr(text, full_prec=True)
    assert text.startswith(A000796) and len(text) >= places + 10
    return text[:places + 2]
sizes = [100, 1000, 10000, 100000]
PI = {n: digits_of_pi(n) for n in sizes}
write("pi-digits", "https://oeis.org/A000796", [
    {"decimals": 20, "digits": A000796, "verified": "spec"},
    {"decimals": 100, "digits": PI[100]},
] + [{"decimals": n, "sha256": hashlib.sha256(PI[n].encode()).hexdigest(), "tail": PI[n][-20:]} for n in sizes])
