#!/bin/sh
# Uruchom po każdej zmianie w docs/, przed publikacją: ./wersja.sh
# Podbija numer ?v=N przy skryptach, stylach i obrazkach, żeby przeglądarka nie mieszała nowych plików ze starymi z pamięci
# (GitHub Pages każe trzymać pliki w pamięci przez 10 minut).
set -e
cd "$(dirname "$0")/docs"
stara=$(grep -o "WERSJA = '[0-9]*'" wspolne/zasoby.js | grep -o '[0-9]*')
nowa=$((stara + 1))
sed -i "s/WERSJA = '$stara'/WERSJA = '$nowa'/" wspolne/zasoby.js
sed -i "s/?v=$stara\b/?v=$nowa/g" index.html */index.html
echo "wersja $nowa"
