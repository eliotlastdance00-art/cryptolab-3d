import hashlib
RC=[0x0000000000000001,0x0000000000008082,0x800000000000808A,0x8000000080008000,0x000000000000808B,0x0000000080000001,0x8000000080008081,0x8000000000008009,0x000000000000008A,0x0000000000000088,0x0000000080008009,0x000000008000000A,0x000000008000808B,0x800000000000008B,0x8000000000008089,0x8000000000008003,0x8000000000008002,0x8000000000000080,0x000000000000800A,0x800000008000000A,0x8000000080008081,0x8000000000008080,0x0000000080000001,0x8000000080008008]
R=[[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]]
M=(1<<64)-1
rot=lambda x,n:((x<<n)|(x>>(64-n)))&M if n else x
def f(A):
  for rc in RC:
    C=[A[x][0]^A[x][1]^A[x][2]^A[x][3]^A[x][4] for x in range(5)]
    D=[C[(x-1)%5]^rot(C[(x+1)%5],1) for x in range(5)]
    A=[[A[x][y]^D[x] for y in range(5)] for x in range(5)]
    B=[[0]*5 for _ in range(5)]
    for x in range(5):
      for y in range(5): B[y][(2*x+3*y)%5]=rot(A[x][y],R[x][y])
    A=[[B[x][y]^((~B[(x+1)%5][y])&B[(x+2)%5][y]) for y in range(5)] for x in range(5)]
    A[0][0]^=rc
  return A
def sponge(msg,suffix,rate=136,out=32):
  p=bytearray(msg)+bytes([suffix]); 
  while len(p)%rate: p.append(0)
  p[-1]|=0x80
  A=[[0]*5 for _ in range(5)]
  for o in range(0,len(p),rate):
    blk=p[o:o+rate]
    for i in range(rate//8):
      A[i%5][i//5]^=int.from_bytes(blk[8*i:8*i+8],'little')
    A=f(A)
  return b''.join(A[i%5][i//5].to_bytes(8,'little') for i in range(4))[:out]
keccak=lambda m:sponge(m,0x01); sha3=lambda m:sponge(m,0x06)
print("keccak256('')",keccak(b'').hex())
print("sha3_256('') ours",sha3(b'').hex(), "hashlib",hashlib.sha3_256(b'').hexdigest()==sha3(b'').hex())
print("keccak256('abc')",keccak(b'abc').hex())
def cs(a):
  a=a.lower().replace('0x',''); h=keccak(a.encode()).hex()
  return '0x'+''.join(c.upper() if int(h[i],16)>=8 else c for i,c in enumerate(a))
for t in ["0x52908400098527886E0F7030069857D2E4169EE7","0x8617E340B3D01FA5F11F306F4090FD50E238070D","0xde709f2102306220921060314715629080e2fb77","0x27b1fdb04752bbc536007a920d24acb045561c26","0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed","0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359","0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB","0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb"]:
  print(t, cs(t)==t)
print("transfer sel", keccak(b"transfer(address,uint256)")[:4].hex(), "Transfer topic", keccak(b"Transfer(address,address,uint256)").hex())
print("approve sel", keccak(b"approve(address,uint256)")[:4].hex(), "balanceOf", keccak(b"balanceOf(address)")[:4].hex(), "transferFrom", keccak(b"transferFrom(address,address,uint256)")[:4].hex())
print("eip155 signing hash", keccak(bytes.fromhex("ec098504a817c800825208943535353535353535353535353535353535353535880de0b6b3a764000080018080")).hex())
# EIP-1559 worked example
def nb(b,used,limit):
  t=limit//2
  if used==t: return b
  if used>t: return b+max(b*(used-t)//t//8,1)
  return b-b*(t-used)//t//8
L=60_000_000
b=10_000_000_000
for used in [L, L//2, 0, 45_000_000]: print("base",b,"used",used,"->",nb(b,used,L))
