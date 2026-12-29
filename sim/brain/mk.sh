gcc -O3 -mcpu=native -ffast-math -std=gnu11 -Wall -Wno-unused-function -Wno-unused-variable -Wno-misleading-indentation -Wno-unused-but-set-variable $1.c -o build/$1 -lm
