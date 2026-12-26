# two at a time, two cores each
one(){ R_T=2 v/bin/python s_$1.py > out/$1.log 2>&1; grep -A12 "Trace\|Error" out/$1.log; true; }; export -f one
printf "%s\n" "$@" | xargs -P 2 -I{} bash -c 'one {}'
