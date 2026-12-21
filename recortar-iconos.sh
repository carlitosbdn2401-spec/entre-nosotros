#!/data/data/com.termux/files/usr/bin/bash
set -e

DEST="$HOME/entre-nosotros/www/assets/iconos-43"
ORIG="$HOME/entre-nosotros/www/assets/iconos-realistas"
mkdir -p "$DEST"

while IFS='|' read -r n nombre hoja cx cy; do
  [ -n "$n" ] || continue
  x=$((cx-69))
  y=$((cy-69))
  [ "$x" -ge 0 ] || x=0
  [ "$y" -ge 0 ] || y=0
  magick "$ORIG/$hoja" -crop "138x138+$x+$y" +repage \
    "$DEST/${n}_${nombre}.png"
done <<'LISTA'
01|corazon-entrada|Restoiconos.png|441|903
02|corazon-ornamental|Restoiconos.png|625|122
03|destello|Restoiconos.png|398|768
04|destello-fino|Restoiconos.png|209|1475
05|adorno-floral|Restoiconos.png|453|1072
06|corona-decorativa|Restoiconos.png|500|1333
07|carta-portada|Restoiconos.png|625|387
08|corazon-rosa|Restoiconos.png|215|129
09|tienda|Restoiconos.png|359|696
10|puntos|Restoiconos.png|488|658
11|recompensas|Restoiconos.png|359|114
12|vale-besos|Restoiconos.png|603|935
13|abrazo|Restoiconos.png|506|910
14|masaje|Masiconos.png|80|115
15|cena-especial|Restoiconos.png|218|853
16|noche-pelicula|Restoiconos.png|346|861
17|vale-picante|Restoiconos.png|606|762
18|premio-exclusivo|Restoiconos.png|362|1180
19|pendiente|Restoiconos.png|619|1165
20|mensaje-tierno|Masiconos.png|209|272
21|mensaje-divertido|Restoiconos.png|497|370
22|mensaje-picaro|Restoiconos.png|478|527
23|pasion|Restoiconos.png|68|279
24|libro-recuerdos|Restoiconos.png|202|1204
25|respuesta-reto|Restoiconos.png|74|123
26|abrazo-dos|Masiconos.png|462|272
27|pareja|Masiconos.png|603|422
28|manos|Restoiconos.png|610|1055
29|brindis|Restoiconos.png|96|1009
30|palomitas|Restoiconos.png|212|1038
31|rosa|Restoiconos.png|93|387
32|flor|Masiconos.png|212|923
33|regalo|Restoiconos.png|345|1023
34|corazon-brillante|Restoiconos.png|356|215
35|cama|Masiconos.png|299|761
36|plantas|Masiconos.png|478|748
37|vela|Masiconos.png|610|730
38|flor-tropical|Masiconos.png|121|1104
39|estrellas|Restoiconos.png|199|1312
40|bebida|Restoiconos.png|334|1042
41|cubiertos|Masiconos.png|296|1138
42|destellos-animados|Masiconos.png|578|1149
43|beso|Restoiconos.png|218|382
LISTA

echo "Recortes creados:"
find "$DEST" -maxdepth 1 -type f -name '*.png' | wc -l
