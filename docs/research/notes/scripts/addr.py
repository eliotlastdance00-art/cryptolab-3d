import importlib.util,sys
spec=importlib.util.spec_from_file_location("k","k.py")
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
  k=importlib.util.module_from_spec(spec); spec.loader.exec_module(k)
P=2**256-2**32-977; N=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
G=(0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798,0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8)
def add(a,b):
  if a is None: return b
  if b is None: return a
  if a[0]==b[0] and (a[1]+b[1])%P==0: return None
  l=((3*a[0]*a[0])*pow(2*a[1],-1,P) if a==b else (b[1]-a[1])*pow(b[0]-a[0],-1,P))%P
  x=(l*l-a[0]-b[0])%P; return (x,(l*(a[0]-x)-a[1])%P)
def mul(n,p=G):
  r=None
  while n:
    if n&1: r=add(r,p)
    p=add(p,p); n>>=1
  return r
for priv in [1, int("46"*32,16)]:
  X,Y=mul(priv); pub=X.to_bytes(32,'big')+Y.to_bytes(32,'big')
  a=k.keccak(pub)[-20:].hex()
  print(hex(priv)[:12], "pub64", pub.hex()[:16]+"...", "addr", k.cs(a))
