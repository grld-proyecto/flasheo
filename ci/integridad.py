#!/usr/bin/env python3
# Recalcula integridad.json (triple hash) y HUELLAS-SHA256.txt para un paquete ya ensamblado.
# Uso: python ci/integridad.py <carpeta-del-paquete>   (p.ej. MontajeLigero)
# Debe correr DESPUÉS de firmar los .exe, porque firmar cambia sus bytes.
# Misma lógica que build.sh. FLSHO-CANARY-7Q2X9K
import hashlib, json, os, sys

root = sys.argv[1] if len(sys.argv) > 1 else 'MontajeLigero'
app = os.path.join(root, 'app')

def tri(b):
    return {'sha3-512': hashlib.sha3_512(b).hexdigest(),
            'blake2b512': hashlib.blake2b(b).hexdigest(),
            'sha512': hashlib.sha512(b).hexdigest()}

# 1) integridad.json dentro de app/ (se omiten los no-.exe de ffmpeg y el propio integridad.json)
m = {}
for base, _, files in os.walk(app):
    for f in files:
        p = os.path.relpath(os.path.join(base, f), app).replace(os.sep, '/')
        if (p.startswith('ffmpeg/') and not p.endswith('.exe')) or p == 'integridad.json':
            continue
        with open(os.path.join(app, p), 'rb') as fh:
            m[p] = tri(fh.read())
with open(os.path.join(app, 'integridad.json'), 'w') as fh:
    json.dump(m, fh, indent=1, sort_keys=True)

# 2) HUELLAS-SHA256.txt en la raíz del paquete (todos los archivos salvo el propio HUELLAS)
lines = []
for base, _, files in os.walk(root):
    for f in files:
        full = os.path.join(base, f)
        rel = os.path.relpath(full, root).replace(os.sep, '/')
        if rel == 'HUELLAS-SHA256.txt':
            continue
        with open(full, 'rb') as fh:
            lines.append(hashlib.sha256(fh.read()).hexdigest() + '  ' + rel)
lines.sort(key=lambda L: L.split('  ', 1)[1])
with open(os.path.join(root, 'HUELLAS-SHA256.txt'), 'w') as fh:
    fh.write('\n'.join(lines) + '\n')

print(f'integridad.json: {len(m)} archivos | HUELLAS-SHA256.txt: {len(lines)} archivos')
