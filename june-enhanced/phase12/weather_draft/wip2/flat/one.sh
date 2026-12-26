# one still of a place in a season:  bash one.sh walk snow   -> out_snow/walk.png
export JUNE_DIR=/home/user/flat/june SEAS=$2 R_OUT=/home/user/flat/out_$2; mkdir -p $R_OUT /tmp/w; R_T=2 v/bin/python s_$1.py > $R_OUT/$1.log 2>&1; grep -A8 Error $R_OUT/$1.log; v/bin/python - $1 <<'P'
import sys; from mk import *; n=sys.argv[1]; face(n, one(n)).save(f"{OUT}/{n}.png")
P
