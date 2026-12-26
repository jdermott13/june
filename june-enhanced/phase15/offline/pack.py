# all-MiniLM-L6-v2 (Apache 2.0) -> own_sense_*.json: 4-bit weights (blocks of 32 with their own scale; the page widens them to 8-bit rows) it can read by itself. python3 -I pack.py <out dir> [top vocabulary id]
import onnx,re,json,base64,sys,numpy as np
from onnx import numpy_helper as h
out=sys.argv[1];top=int(sys.argv[2]) if len(sys.argv)>2 else 12500
m=onnx.load('/home/user/st/m/onnx/model.onnx');A={i.name:h.to_array(i) for i in m.graph.initializer}
v=[l.rstrip('\n') for l in open('/home/user/st/m/onnx/vocab.txt')]
keep=[i for i,w in enumerate(v) if w in('[CLS]','[SEP]','[UNK]') or (re.fullmatch(r"(##)?[a-z0-9]+|[!-/:-@\[-`{-~]",w) and (i<top or len(w.replace('##',''))<=1))]
buf=[];meta=[];off=0
def q(name,a):      # one scale per row, and in it a step (1/255ths of the row's) for every 32 numbers, chosen for the least error; 4 bits a number
    global off
    a=a.astype(np.float32);R,C=a.shape;rs=np.abs(a).max(1);rs[rs==0]=1
    x=(a/rs[:,None]).reshape(R,C//32,32);mx=np.abs(x).max(2);best=None;be=np.full(mx.shape,1e9)
    st=np.ones(mx.shape,np.uint8)
    for c in np.linspace(.45,1,23):
        t=np.clip(np.round(mx*c/7.5*1020),1,255).astype(np.uint8);z=t[...,None]/1020;e=((np.clip(np.round(x/z),-8,7)*z-x)**2).sum(2);w=e<be;be[w]=e[w];st[w]=t[w]
    n=(np.clip(np.round(x/(st[...,None]/1020)),-8,7)+8).astype(np.uint8).reshape(-1);b=(n[0::2]|(n[1::2]<<4))
    meta.append([name,off,R,C,0]);buf.append(st.tobytes());off+=st.size;buf.append(b.tobytes());off+=b.size
    f(name+'.s',rs/127)
def f(name,a):
    global off
    pad=(-off)%4;buf.append(b'\0'*pad);off+=pad;a=a.astype('<f4').ravel();meta.append([name,off,a.size,1,4]);buf.append(a.tobytes());off+=a.size*4
q('emb',A['embeddings.word_embeddings.weight'][keep]);f('pos',(A['embeddings.position_embeddings.weight'][:48]+A['embeddings.token_type_embeddings.weight'][0]))
f('ln.w',A['embeddings.LayerNorm.weight']);f('ln.b',A['embeddings.LayerNorm.bias'])
mm=sorted((k for k in A if k.startswith('onnx::MatMul')),key=lambda k:int(k.split('_')[1]))
for L in range(6):
    P=f'encoder.layer.{L}.'
    for n,k,b in zip(['q','k','v','o','f1','f2'],mm[L*6:L*6+6],['attention.self.query','attention.self.key','attention.self.value','attention.output.dense','intermediate.dense','output.dense']):
        q(f'{L}{n}',A[k].T);f(f'{L}{n}.b',A[P+b+'.bias'])
    for n,k in (('n1','attention.output.LayerNorm'),('n2','output.LayerNorm')): f(f'{L}{n}.w',A[P+k+'.weight']);f(f'{L}{n}.b',A[P+k+'.bias'])
raw=b''.join(buf);raw+=b'\0'*((-len(raw))%3);N=2;step=(len(raw)//N+3)//3*3
for i in range(N):
    part=raw[i*step:(i+1)*step] if i<N-1 else raw[i*step:]
    o={'n':N,'size':len(raw),'at':i*step,'b':base64.b64encode(part).decode()}
    if i==0:o.update(meta=meta,vocab=' '.join(v[k] for k in keep))
    json.dump(o,open(f'{out}/own_sense_{i}.json','w'),separators=(',',':'))
import os
print(len(keep),len(raw),sum(os.path.getsize(f'{out}/own_sense_{i}.json') for i in range(N)))
