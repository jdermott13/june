# every moment of a place's loop:  bash frames.sh dance 16
seq 0 $(($2-1)) | R_N=$2 xargs -P 4 -I{} bash -c "R_PH={} R_T=1 v/bin/python s_$1.py > out/$1_{}.log 2>&1; grep -A6 Error out/$1_{}.log; true"
