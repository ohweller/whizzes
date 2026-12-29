i=0
while read a; do i=$((i+1)); [ -f fc.$i.net ] && continue; [ $i = 1 ] && cp c.net fc.net || cp fc.$((i-1)).net fc.net
timeout 178 nice -n 19 build/learn2 fc.net fc.net 160 $a .5 hhmmxs 1112344mmm 44444432 .25 1 && cp fc.net fc.$i.net; done <<X
.0015 .0015
.0015 .0015
.0015 .0012
.0012 .001
.001 .001
.001 .0009
.0009 .0008
.0008 .0007
.0007 .0006
.0006 .0005
.0005 .0004
.0004 .0003
.0003 .0002
.0002 .0001
.0001 .00005
.00005 .00002
X
echo FIN
