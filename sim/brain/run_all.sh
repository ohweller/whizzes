# resumable: each finished stage leaves all.N.net
i=0
while read a b l p m; do i=$((i+1)); [ -f all.$i.net ] && continue; [ $i = 1 ] && cp s2.net all.net || cp all.$((i-1)).net all.net
timeout 178 nice -n 19 build/learn2 all.net all.net 160 $a $b $l $m 1234mmmm 44444332 .3 $p && cp all.net all.$i.net; done <<X
.002 .002 1 0 hmxs
.002 .002 .8 0 hmxs
.002 .0015 .6 0 hmxs
.0015 .001 .5 0 hmxs
.001 .001 .5 0 hmxs
.001 .001 .6 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .001 .5 1 hhmmxs
.001 .0009 .5 1 hhmmxs
.0009 .0008 .5 1 hhmmxs
.0008 .0007 .5 1 hhmmxs
.0007 .0006 .5 1 hhmmxs
.0006 .0005 .5 1 hhmmxs
.0005 .0004 .5 1 hhmmxs
.0004 .0003 .5 1 hhmmxs
.0003 .0002 .5 1 hhmmxs
.0002 .0001 .5 1 hhmmxs
.0001 .00005 .5 1 hhmmxs
X
echo FIN
