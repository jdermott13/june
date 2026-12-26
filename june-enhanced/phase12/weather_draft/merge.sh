# merge.sh <live copy> <out>: my build onto a live copy. Ancestor: snow v1 where Christmas took it, else the version before Christmas
set -u; L=/mnt/project-files/june-enhanced; V=$L/phase12/weather_draft; B=$L/phase12/christmas_backup; M=/home/user/enh/game
rm -rf $2; cp -r $1 $2; bad=0
for f in game.js light.js index.html sw.js weather.js; do git merge-file -L live -L base -L weather $2/$f $V/$f $M/$f || { echo "CONFLICT $f"; bad=1; }; done
for f in clothes.js moves.js; do git merge-file -L live -L base -L weather $2/$f $B/$f $M/$f || { echo "CONFLICT $f"; bad=1; }; done
cmp -s $1/audio.js /home/user/m/live/audio.js && cp $M/audio.js $2/ || echo "audio changed live"
cp $M/assets/{sheet_weather.png,weather.json,date_*_{spring,autumn,winter,snow}.png} $2/assets/ 2>/dev/null; cp $M/assets/dates.json $2/assets/
