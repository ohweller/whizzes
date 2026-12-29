cp a.net s1.net
T="s1.net s1.net 160"
while read a b l p m; do timeout 175 nice -n 19 build/learn2 $T $a $b $l $m 1 44443322 .35 $p; cp s1.net s1.$((i=i+1)).net; done <<X
.002 .0015 .8 0 hmxs
.0015 .001 .5 0 hmxs
.001 .001 .6 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .0008 .5 1 hhmmxs
.0008 .0006 .5 1 hhmmxs
.0006 .0005 .4 1 hhmmxs
.0005 .0003 .4 1 hhmmxs
.0003 .0002 .4 1 hhmmxs
.0002 .0001 .4 1 hhmmxs
.0001 .00005 .4 1 hhmmxs
X
echo FIN
