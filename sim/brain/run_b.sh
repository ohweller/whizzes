i=0
while read a; do i=$((i+1)); [ -f fb.$i.net ] && continue; [ $i = 1 ] && cp all.net fb.net || cp fb.$((i-1)).net fb.net
timeout 178 nice -n 19 build/learn2 fb.net fb.net 160 $a .5 hhmmxs 1123444mmm 44444432 .25 1 && cp fb.net fb.$i.net; done <<X
.0008 .0008
.0008 .0008
.0008 .0007
.0007 .0006
.0006 .0005
.0005 .0004
.0004 .0003
.0003 .0002
.0002 .0001
.0001 .00004
X
echo FIN
