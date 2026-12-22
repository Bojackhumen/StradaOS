#!/bin/bash
# Capturas para la ficha de Google Play (dic. 2026), en Android 14: horizontales a 2048x1200 y verticales a 1200x2048,
# en español e inglés. Medellín de ejemplo, sin nombre de marca del carro. Lo llama capturas.sh con MODO=play.
PKG=com.stradaos.launcher.debug; ACT=$PKG/com.stradaos.launcher.Main; OUT=capturas; mkdir -p $OUT
espera() { adb wait-for-device; for i in $(seq 1 100); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break; sleep 3; done; sleep 12; }
shot() { adb shell screencap -p /data/local/tmp/s.png && adb pull /data/local/tmp/s.png "$OUT/$1.png" >/dev/null; echo "captura $1"; }
go() { adb shell am start -n $ACT --es prueba "$1" >/dev/null; sleep "${2:-5}"; }
espera
adb shell settings put secure immersive_mode_confirmations confirmed
adb root; sleep 4; adb wait-for-device
adb shell sysctl -w net.ipv6.conf.all.disable_ipv6=1 >/dev/null 2>&1; adb shell sysctl -w net.ipv6.conf.default.disable_ipv6=1 >/dev/null 2>&1
adb shell wm size 2048x1200; adb shell wm density 320; sleep 6
adb install -r -g prueba.apk | tail -1
adb shell input keyevent 82
( while true; do adb emu geo fix -75.5680 6.2442 1495 8 26 >/dev/null 2>&1; sleep 2; done ) & GEO=$!
adb shell am start -n $ACT --es prueba saltar >/dev/null; sleep 20
if [ -s colombia.map ]; then adb push colombia.map /sdcard/Download/colombia.map | tail -1; go mapa-archivo:/sdcard/Download/colombia.map 8; fi
go idioma:es 8; go unidad:kmh 4; go tema:oscuro 6; go pref:hide_navbar=true 4; go pref:nav_app=internal 4; go demo-aceite 4; go demo-mant 4
go pref:nav_alternatives=false 3
song() { go pista-demo:Night_Drive 3; }
modos() { # nombre: el mismo tema en oscuro y claro
  go tema:oscuro 7; go inicio 3; song; go vel:62 2; go arco-vel:62 1; sleep 10; shot $1-oscuro
  go tema:claro 8; song; go vel:62 2; go arco-vel:62 1; sleep 9; shot $1-claro; go tema:oscuro 6
}
for L in es en; do
  adb shell wm size 2048x1200; sleep 8
  go idioma:$L 9
  go tema-premium:arco 8; modos $L-h-arco
  go arco:1 5; song; go arco-vel:62 2; sleep 8; shot $L-h-arco-mapa-oscuro; go arco:0 4
  go tema-premium:cristal 10; go cristal:music 2; go cristal:izq 3; modos $L-h-cristal
  go cristal:maint 4; go vel:62 2; shot $L-h-cristal-mant; go cristal:music 2
  go tema-premium:mirage 9; modos $L-h-mirage
  go tema-premium:faro 8; modos $L-h-faro
  # guía paso a paso
  go tema-premium:cristal 9; go inicio 3; song
  go 'nav-ir:6.2702,-75.5660,Parque\ Explora' 25; go vel:42 3; sleep 5; shot $L-h-nav-cristal
  go tema-premium:aurora 8; go solo-mapa:1 6; song; go vel:42 3; sleep 10; shot $L-h-nav-aurora; go solo-mapa:0 4
  go nav-salir 4
  # escáner OBD-II simulado
  go tema-premium:arco 7; go inicio 3; song; go obd-demo 10; sleep 25; go obd-panel 6; shot $L-h-obd; adb shell input keyevent 4; sleep 3; go obd-off 4
  # verticales
  adb shell wm size 1200x2048; sleep 10
  go tema-premium:cristal 10; go cristal:music 3; modos $L-v-cristal
  go tema-premium:arco 9; modos $L-v-arco
  go tema-premium:mirage 9; modos $L-v-mirage
  go tema-premium:cards 9; modos $L-v-cards
done
kill $GEO; adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -40 > $OUT/registro.txt; ls $OUT; exit 0
