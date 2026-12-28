#!/usr/bin/env bash
set -euo pipefail
scene=$1
dest=$2
for n in human suit;do
    ./runbl "$scene" study.py "$dest/measurements/native/$n" "$n" stance 32 --clay
done
for n in human suit liner;do
    samples=22
    if [[ "$n" == liner ]];then samples=13;fi
    ./runbl "$scene" study.py "$dest/clay/$n" "$n" pose 3 "$samples" NE E SE SW W NW --clay
done
./runbl "$scene" study.py "$dest/clay/human" human face --clay
