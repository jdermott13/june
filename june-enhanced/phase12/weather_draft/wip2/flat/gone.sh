# the dishes with a bite (or her fork, her spoon) gone:  bash gone.sh diner 2 1 ; bash gone.sh picnic 12 3      (place, moments in its loop, how many versions)
seq 0 $3 | xargs -P 4 -I{} bash -c "GONE={} R_N=$2 R_PH=\$(({}*$2)) R_T=1 v/bin/python s_$1.py > out/$1_g{}.log 2>&1; grep -A6 Error out/$1_g{}.log; true"
