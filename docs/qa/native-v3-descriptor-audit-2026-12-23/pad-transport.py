"""Equal-length local review artifact; preserves both input files. Never routes any asset."""
import argparse, hashlib, json, struct
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
parser=argparse.ArgumentParser();parser.add_argument('original',type=Path);parser.add_argument('candidate',type=Path);parser.add_argument('output',type=Path);parser.add_argument('--verify-existing',action='store_true');a=parser.parse_args()
assert a.output.name=='native-scene-v3-descriptor-dedup-equal-length-review.glb'
assert a.output.resolve() not in (a.original.resolve(),a.candidate.resolve())
o=a.original.read_bytes();c=a.candidate.read_bytes()
assert sha(o)=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
assert sha(c)=='4ca6cd7d389d8ffa2faed92285d09df450a1bfdada6f09082a44082bfbe72ef3'
def decode(b):
    assert struct.unpack_from('<4sII',b,0)==(b'glTF',2,len(b))
    n,k=struct.unpack_from('<I4s',b,12);assert n%4==0 and k==b'JSON'
    m,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\x00' and m%4==0 and 28+n+m==len(b)
    return n,json.loads(b[20:20+n]),b[20+n:]
on,od,ot=decode(o);cn,cd,ct=decode(c)
assert ot==ct
padding=len(o)-len(c);assert padding==2820 and padding%4==0 and on==cn+padding
# Extra trailing JSON whitespace is part of the JSON text, not an additional GLB chunk.
# ASCII spaces are valid JSON trailing whitespace; chunk still aligned on four-byte boundary.
padded=c[:8]+struct.pack('<I',len(o))+struct.pack('<I',cn+padding)+c[16:20+cn]+b' '*padding+ct
pn,pd,pt=decode(padded)
assert len(padded)==len(o)==22511836 and pn==on==190540 and pd==cd and pt==ot==ct
assert padded[20:20+cn]==c[20:20+cn] and padded[20+cn:20+pn]==b' '*padding
assert 20+pn+8<=196608
if a.verify_existing:assert a.output.read_bytes()==padded
else:
    with a.output.open('xb') as f:f.write(padded)
print(json.dumps({'originalSha256':sha(o),'unpaddedSha256':sha(c),'equalLengthSha256':sha(padded),'bytes':len(padded),'paddingSpaces':padding,'jsonChunk':pn,'binHeaderOffset':20+pn,'binPayloadOffset':28+pn,'prefixBytes':196608,'prefixBytesAfterBinHeader':196608-(28+pn),'binChunkAndHeaderSha256':sha(pt),'sameParsedCandidateDocument':True,'sameBinaryChunkAsBothInputs':True,'originalAndUnpaddedInputUnmodified':True},indent=2))
