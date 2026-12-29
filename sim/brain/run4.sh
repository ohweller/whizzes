for a in ".0008 .0008" ".0008 .0005" ".0005 .0002"; do timeout 178 nice -n 19 build/learn2 four.net four.net 160 $a .5 hhmmxs 4 4444 0 1;done; 
rm -f raw4.txt; LIM=70 nice -n 19 build/duel2 9000000 900000 h 4 4 0 hard all:n=all.net:d=1:x=1:s=1:pd=0 four:n=four.net:d=1:x=1:s=1:pd=0 fshop:n=four.net:s=1 fdraw:n=four.net:d=1:x=1:pd=0
echo FIN
