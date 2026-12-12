import hmac,hashlib
n=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
def k6979(x,msg):
    h=int.from_bytes(hashlib.sha256(msg).digest(),'big')%n
    xb=x.to_bytes(32,'big');hb=h.to_bytes(32,'big')
    V=b'\x01'*32;K=b'\x00'*32
    K=hmac.new(K,V+b'\x00'+xb+hb,hashlib.sha256).digest();V=hmac.new(K,V,hashlib.sha256).digest()
    K=hmac.new(K,V+b'\x01'+xb+hb,hashlib.sha256).digest();V=hmac.new(K,V,hashlib.sha256).digest()
    while True:
        V=hmac.new(K,V,hashlib.sha256).digest();k=int.from_bytes(V,'big')
        if 1<=k<n: return k
        K=hmac.new(K,V+b'\x00',hashlib.sha256).digest();V=hmac.new(K,V,hashlib.sha256).digest()
print(hex(k6979(1,b"Satoshi Nakamoto")))
print(hex(k6979(1,b"All those moments will be lost in time, like tears in rain. Time to die...")))
print(hex(k6979(n-1,b"Satoshi Nakamoto")))
