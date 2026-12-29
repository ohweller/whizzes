# export.py in.net out.js quantised.net sets   turns a trained net into src/brainnet.js (8-bit numbers) and the same net back for the C player
import sys,numpy as np,base64,re
PB,VX,H1,H2,NH=47,72,64,16,18;NI=4*PB+2*VX+4
w=np.fromfile(sys.argv[1],np.float32);sets=sys.argv[4].split(',')
a=w[:NI*H1].reshape(NI,H1);ab=w[NI*H1:(NI+1)*H1];o=(NI+1)*H1;hs=[];sz=H1*H2+H2+H2+H1+1
for h in range(NH):hs.append(w[o:o+sz]);o+=sz
assert o==len(w)
vers={k:sorted({int(s[i]) for s in sets}) for i,k in enumerate('gbryp')} if sets!=['all'] else {k:[1,2,3,4] for k in 'gbryp'}
kinds=['b','b','b','g','g','g','p','r','r','r','y','y','y'];used=set(range(4*PB))|set(range(4*PB+2*VX,NI))
for blk in (4*PB,4*PB+VX):
    for i,k in enumerate(kinds):
        for v in vers[k]:used.add(blk+i*4+v-1)
    for v in vers['g']:used|={blk+51+v,blk+55+v}
    for v in vers['p']:used|={blk+59+(v-1)*3+j for j in(1,2,3)}
heads=[h for h in range(NH) if h!=17]
data=[];scales=[];q=np.zeros_like(w)
def put(x,at):
    s=float(np.abs(x).max())/127 or 1e-9;s=float(np.float32(s));b=np.clip(np.round(x/s),-127,127).astype(np.int8);data.append(b.tobytes());scales.append(float('%.6g'%s));q[at:at+x.size]=b*np.float32(scales[-1])
for i in sorted(used):put(a[i],i*H1)
put(ab,NI*H1)
for h in heads:
    at=(NI+1)*H1+h*sz;x=hs[h]
    for n in(H1*H2,H2,H2,H1):put(x[:n],at);x=x[n:];at+=n
    scales.append(float('%.6g'%x[0]));q[at]=scales[-1]
raw=b''.join(data);q.astype(np.float32).tofile(sys.argv[3])
rng=lambda l:'['+','.join(map(str,l))+']'
open(sys.argv[2],'w').write("// Expert's value net, learned by playing (sim/learn2.c) and packed by sim/export.py. Do not edit.\n// "+str(len(raw))+" weights of 8 bits. sets: the versions of green, blue, red, yellow and purple it has practiced.\nexport const NET={sets:"+str(sets).replace(' ','')+",inputs:"+rng(sorted(used))+",heads:"+rng(heads)+",\nscales:"+rng([('%g'%s) for s in scales])+",\ndata:'"+base64.b64encode(raw).decode()+"'};\n")
print(len(raw),'weights')
