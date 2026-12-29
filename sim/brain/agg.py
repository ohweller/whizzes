import collections,math
t=collections.OrderedDict()
for l in open('/home/claude/solver/raw.txt'):
    a=l.split();k=(a[0],a[1]);v=[float(x) for x in a[2:]];o=t.setdefault(k,[0]*7)
    for i,x in enumerate(v):o[i]+=x
for (tb,n),(N,W,D,D2,S,G,GG) in sorted(t.items(),key=lambda q:q[0][0]):
    d=D/N;print(f"{tb} {n:42s} n={int(N):6d} win {100*W/N:.2f} ({100*d:+.2f} +-{196*math.sqrt(max(0,D2/N-d*d)/N):.2f}) points {S/N:.2f} gap {G/N:.2f} sd {math.sqrt(GG/N-(G/N)**2):.2f}")
