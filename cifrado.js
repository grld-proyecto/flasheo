/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0: puedes usarlo, estudiarlo, compartirlo y
 *  modificarlo libremente, manteniéndolo libre y con sus créditos. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
'use strict';
/* Candado de Montaje Ligero (Opción B, variante "solo al activar"):
   - La PRIMERA vez el usuario crea una contraseña; el programa se ata a ESTA computadora.
   - Después abre solo en esta PC, SIN pedir la contraseña (la llave queda envuelta con la huella del equipo).
   - La contraseña se vuelve a pedir solo para DESACTIVAR/borrar los datos de esta PC.
   - En otra computadora NO abre y los proyectos no se pueden descifrar (la huella cambia), aunque tengan la contraseña.
   Nota honesta: protege contra usar el programa o leer los proyectos en OTRA PC; en esta misma PC quien use
   la sesión de Windows puede abrirlo. No puede borrarse solo en una máquina ajena. */
const crypto = require('crypto'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');

const MAGIC = Buffer.from('MTJ1');
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function fingerprint() {
  if (process.env.MONTAJE_FP) return crypto.createHash('sha256').update('env|' + process.env.MONTAJE_FP).digest();
  const parts = [process.platform, process.arch, os.hostname(), (os.cpus()[0] || {}).model || ''];
  try {
    if (process.platform === 'win32') {
      const g = execFileSync('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'], { windowsHide: true, timeout: 8000 }).toString();
      const m = /MachineGuid\s+REG_SZ\s+([0-9a-fA-F-]+)/.exec(g); if (m) parts.push('guid:' + m[1].trim());
      try { const v = execFileSync('cmd', ['/c', 'vol', 'C:'], { windowsHide: true, timeout: 8000 }).toString(); const s = /([0-9A-Fa-f]{4}-[0-9A-Fa-f]{4})/.exec(v); if (s) parts.push('vol:' + s[1]); } catch (_) {}
    } else {
      try { parts.push('mid:' + fs.readFileSync('/etc/machine-id', 'utf8').trim()); } catch (_) {}
    }
  } catch (_) {}
  return crypto.createHash('sha256').update(parts.join('|')).digest();
}
const scrypt = (pass, saltBuf) => crypto.scryptSync(Buffer.isBuffer(pass) ? pass : Buffer.from(String(pass), 'utf8'), saltBuf, 32, SCRYPT);
const gcmEnc = (buf, k) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv); const ct = Buffer.concat([c.update(buf), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]); };
const gcmDec = (buf, k) => { const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), ct = buf.subarray(28); const d = crypto.createDecipheriv('aes-256-gcm', k, iv); d.setAuthTag(tag); return Buffer.concat([d.update(ct), d.final()]); };

function Lock(dataDir) {
  const licPath = path.join(dataDir, 'licencia.dat');
  let key = null, lic = null;
  try { lic = JSON.parse(fs.readFileSync(licPath, 'utf8')); } catch (_) { lic = null; }
  const S = () => Buffer.from(lic.salt, 'base64'), FP = () => fingerprint();
  // v3 usa SHA-512 (margen extra, incluso frente a Grover); v2 siguió con SHA-256 y se abre igual
  const HA = () => (lic && lic.v >= 3) ? 'sha512' : 'sha256';
  const fpKey = (salt, fp, a) => scrypt(fp, crypto.createHash(a).update(Buffer.concat([Buffer.from('fp'), salt])).digest());
  const pwKey = (password, salt, fp, a) => scrypt(Buffer.from(String(password), 'utf8'), crypto.createHash(a).update(Buffer.concat([salt, fp, Buffer.from('pw')])).digest());
  const sameMachine = () => lic && crypto.createHash(HA()).update(FP()).digest('base64') === lic.fp;

  const api = {
    get locked() { return !key; },
    get configured() { return !!lic; },
    state() { return !lic ? 'setup' : (key ? 'open' : (sameMachine() ? 'locked' : 'otra_pc')); },

    /* primera vez: crea la contraseña, genera la llave de datos y la ata a esta PC */
    setup(password) {
      if (lic) throw new Error('Ya hay una contraseña configurada en esta computadora');
      if (typeof password !== 'string' || password.length < 4 || password.length > 256) throw new Error('La contraseña debe tener al menos 4 caracteres');
      const salt = crypto.randomBytes(16), fp = FP(), K = crypto.randomBytes(32);
      lic = { v: 3, obra: 'MTJ-34763688E3DE', salt: salt.toString('base64'), fp: crypto.createHash('sha512').update(fp).digest('base64'),
        wrap: gcmEnc(K, fpKey(salt, fp, 'sha512')).toString('base64'),                    // la llave de datos, envuelta con la huella de la PC
        verify: crypto.createHmac('sha512', pwKey(password, salt, fp, 'sha512')).update('verificar').digest('base64'),   // para desactivar
        creado: new Date().toISOString() };
      const tmp = licPath + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(lic), { mode: 0o600 }); fs.renameSync(tmp, licPath);
      key = K; return true;
    },

    /* al abrir: si es esta misma PC, se abre solo (sin contraseña) */
    autoOpen() {
      if (!lic || !sameMachine()) return false;
      try { key = gcmDec(Buffer.from(lic.wrap, 'base64'), fpKey(S(), FP(), HA())); return true; } catch (_) { return false; }
    },

    /* desactivar / borrar: exige la contraseña y la computadora correcta */
    verifyPassword(password) {
      if (!lic) throw new Error('No hay nada configurado');
      if (!sameMachine()) { const e = new Error('Este Montaje se activó en otra computadora'); e.code = 'OTRA_PC'; throw e; }
      const want = Buffer.from(lic.verify, 'base64'), got = crypto.createHmac(HA(), pwKey(password, S(), FP(), HA())).update('verificar').digest();
      if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) { const e = new Error('Contraseña incorrecta'); e.code = 'CLAVE'; throw e; }
      return true;
    },
    forget() { key = null; lic = null; try { fs.unlinkSync(licPath); } catch (_) {} },

    enc(buf) { if (!key) throw new Error('bloqueado'); return Buffer.concat([MAGIC, gcmEnc(buf, key)]); },
    isEnc(buf) { return Buffer.isBuffer(buf) && buf.length > 32 && buf.subarray(0, 4).equals(MAGIC); },
    dec(buf) {
      if (!key) throw new Error('bloqueado');
      if (!api.isEnc(buf)) return buf;   // archivo viejo sin cifrar: se lee igual y se cifra al guardar
      try { return gcmDec(buf.subarray(4), key); } catch (_) { throw new Error('No se pudo descifrar (contraseña o computadora distinta)'); }
    },
    encText(s) { return api.enc(Buffer.from(String(s), 'utf8')); },
    decText(buf) { return api.dec(buf).toString('utf8'); }
  };
  return api;
}
module.exports = { Lock, fingerprint };
