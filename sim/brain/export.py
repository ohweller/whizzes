# export.py out.js back.net main.net:bits [set=own.net:bits ...]   bits: first layer,heads as 6,5   packs trained nets into src/brainnet.js and writes back what the page will hold, for the C player.
# main.net plays every mix of versions 1-4; a set with its own net (1=set1.net) uses that instead, and back.net.1 is what it becomes.
# Weights are kept as short codes: each group has a scale, and code k stands for scale*curve[k], finer near zero where most weights are.
import sys,numpy as np,base64
PB,VX,H1,H2,NH=47,72,64,16,18;ZG=4*PB+2*VX;NI=ZG+24;sz=H1*H2+H2+H2+H1+1;Z=(NI+1)*H1
out,back=sys.argv[1:3];MU=6;CV={}
def curve_of(b):
    top=2**(b-1)-1
    if b not in CV:CV[b]=np.array([float('%.5g'%(np.sign(k)*((1+MU)**(abs(k)/top)-1)/MU)) for k in range(-top,top+1)])
    return CV[b]
err=[0,0]
own=dict(a.split('=') for a in sys.argv[4:]);heads=[h for h in range(NH) if h not in(8,17)];vals=[];scales=[] # the last round's endings are counted, not judged
def put(x,part):
    curve=curve_of(BITS[part]);m=max(float(np.abs(x).max()),1e-9);best=None
    for f in(1,.9,.8,.7,.6,.5):
        s=float('%.4g'%(m*f));k=np.abs(x[:,None]/s-curve[None,:]).argmin(1);r=curve[k]*s;e=((r-x)**2).sum()
        if best is None or e<best[0]:best=(e,s,k,r)
    err[0]+=best[0];err[1]+=(x**2).sum();vals.extend((k,BITS[part]) for k in best[2].tolist());scales.append(best[1]);return best[3].astype(np.float32)
def used(s):
    if s is None:return list(range(NI))
    v=int(s);u=set(range(4*PB))|set(range(ZG,ZG+4))
    for b in(4*PB,4*PB+VX):u|={b+i*4+v-1 for i in range(13)}|{b+51+v,b+55+v}|{b+59+(v-1)*3+j for j in(1,2,3)}
    return sorted(u)
def pack(f,s):
    global BITS;f,b=f.split(':');BITS=[int(x) for x in b.split(',')];w=np.fromfile(f,np.float32);assert len(w)==Z+NH*sz;q=np.zeros_like(w);U=used(s)
    if s:
        w=w.copy();ab=w[NI*H1:(NI+1)*H1]
        for i in range(5):ab+=w[(ZG+4+i*4+int(s)-1)*H1:(ZG+5+i*4+int(s)-1)*H1] # the version inputs never change in a set
    for i in U+[NI]:q[i*H1:(i+1)*H1]=put(w[i*H1:(i+1)*H1],0)
    for h in heads:
        at=Z+h*sz;b=w[at:at+H1*H2].reshape(H1,H2)
        for r in range(0,H1,8):q[at+r*H2:at+(r+8)*H2]=put(b[r:r+8].ravel(),1)
        at+=H1*H2
        for n in(H2,H2,H1):q[at:at+n]=put(w[at:at+n],1);at+=n
        scales.append(float('%.5g'%w[at]));q[at]=scales[-1]
    q.tofile(back+('.'+s if s else ''));return U,BITS
NETS=[('all',pack(sys.argv[3],None))]+[('v'+s*5,pack(f,s)) for s,f in own.items()]
raw=bytearray();acc=have=0
for v,b in vals:
    acc|=v<<have;have+=b
    while have>=8:raw.append(acc&255);acc>>=8;have-=8
raw.append(acc);raw=bytes(raw)
def runs(u):
    o=[]
    for i in u:
        if o and o[-1][1]==i:o[-1][1]=i+1
        else:o.append([i,i+1])
    return str(o).replace(' ','')
if out!='-':open(out,'w').write(f"// Expert's value nets, learned by playing (sim/brain/learn2.c) and packed by sim/brain/export.py. Do not edit.\n// {len(vals)} weights, {len(raw)} bytes. 'all' plays every mix of versions 1 to 4; a set listed by its versions has a net of its own.\n// in: which inputs it uses, bits: of a weight in the first layer and in the heads. A weight is a code; curves turn it into a number.\nexport const NET={{curves:{{{','.join(f"{b}:["+','.join('%g'%c for c in q)+']' for b,q in CV.items())}}},heads:[{','.join(map(str,heads))}],\nnets:{{{','.join(repr(k)+':{in:'+runs(u)+',bits:'+str(b).replace(' ','')+'}' for k,(u,b) in NETS)}}},\nscales:[{','.join('%g'%s for s in scales)}],\ndata:'{base64.b64encode(raw).decode()}'}};\n")
print(len(vals),'weights,',len(raw),'bytes, relative error %.4f'%(err[0]/err[1])**.5)
