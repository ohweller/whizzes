cp s1.net s2.net; i=0
while read a b l; do timeout 175 nice -n 19 build/learn2 s2.net s2.net 160 $a $b $l hhmmxs 1 44444432 .3 1; cp s2.net s2.$((i=i+1)).net; done <<X
.001 .001 .6
.001 .001 .5
.001 .001 .5
.001 .0008 .5
.0008 .0006 .5
.0006 .0004 .5
.0004 .0003 .5
.0003 .0002 .5
.0002 .0001 .5
.0001 .00004 .5
X
echo FIN
