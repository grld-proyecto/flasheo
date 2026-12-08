#!/bin/bash
# Arma Flasheo (Windows x64): copia código, estampa versión, genera integridad.json y HUELLAS, y comprime.
# Uso: build.sh <version> [fuente]   p.ej. build.sh 2.8 g  (GitHub)  |  build.sh 2.8 e  (Economizando)
set -e; V=${1:-1.2}; SRC=${2:-}; VER="$V.0$SRC"; B=/home/claude/ligbuild/MontajeLigero; S=/home/claude/ligero
rm -f $B/app/*.js $B/app/web/*.js $B/app/web/*.css $B/app/web/*.html $B/app/web/*.png   # limpiar fuentes viejas: ningún archivo muerto se cuela en integridad
cp $S/{server.js,render.js,cifrado.js,plan.js,frontera.js} $B/app/; cp $S/web/{index.html,app.js,bridge.js,exporter.js,i18n.js,splash.js,fonts.css,icon.png,qr-kofi.png,qr-paypal.png,qr-cripto.png} $B/app/web/; cp $S/web/fonts/* $B/app/web/fonts/
mkdir -p $B/app/whisper; [ -f $B/app/whisper/LEEME-whisper.txt ] || cp $S/whisper/LEEME-whisper.txt $B/app/whisper/ 2>/dev/null
cp $S/LICENSE $S/ES-GRATIS-LEEME.txt $S/LEEME.txt $B/   # software libre GPL-3.0 + aviso de que es gratis + guía
# estampar versión (con sufijo de fuente) ANTES de calcular la integridad
sed -i "s/const VERSION = '[^']*';/const VERSION = '$VER';/" $B/app/server.js
sed -i "s/const VERSION='[^']*'/const VERSION='$VER'/" $B/app/web/app.js
cd $B/app && python3 -c "
import hashlib,json,os
def tri(b):return {'sha3-512':hashlib.sha3_512(b).hexdigest(),'blake2b512':hashlib.blake2b(b).hexdigest(),'sha512':hashlib.sha512(b).hexdigest()}
m={}
for root,_,fs in os.walk('.'):
  for f in fs:
    p=os.path.relpath(os.path.join(root,f),'.').replace(os.sep,'/')
    if (p.startswith('ffmpeg/') and not p.endswith('.exe')) or p=='integridad.json': continue
    m[p]=tri(open(p,'rb').read())
json.dump(m,open('integridad.json','w'),indent=1,sort_keys=True)"
cd $B && find . -type f ! -name HUELLAS-SHA256.txt | sort | xargs -d '\n' sha256sum | sed 's#  \./#  #' > HUELLAS-SHA256.txt
cd .. && rm -f /home/claude/Flasheo-$V$SRC-Windows-x64.zip && zip -qr -9 /home/claude/Flasheo-$V$SRC-Windows-x64.zip MontajeLigero
echo "listo: /home/claude/Flasheo-$V$SRC-Windows-x64.zip (version $VER)"
