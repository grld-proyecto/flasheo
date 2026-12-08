/*! Flasheo — editor de video libre y gratuito · © 2026 Grld (GRLD Proyect).
 *  Software libre bajo licencia GNU GPL-3.0: puedes usarlo, estudiarlo, compartirlo y
 *  modificarlo libremente, manteniéndolo libre y con sus créditos. Ver LICENSE.
 *  Obra MTJ-34763688E3DE · Flasheo es GRATIS: si pagaste por él, te estafaron. */
/* Flasheo — interfaz (sin scripts en línea: la CSP prohíbe 'unsafe-inline') */
{
'use strict';
/* =================== utilidades =================== */
const VERSION='2.8.0';const OBRA='MTJ-34763688E3DE',AUTOR='Grld';
/* Marca de autoría (canary). Flasheo es libre (GPL-3.0) pero esta huella prueba el origen: si aparece en
   otro producto "distinto", es una copia de Flasheo. No borrar — forma parte de los créditos. FLSHO-CANARY-7Q2X9K */
const LIBRE='Flasheo es software libre y gratuito (GPL-3.0). Si pagaste por él, te estafaron: descárgalo gratis buscando "Flasheo". © 2026 '+AUTOR+' · obra '+OBRA;
const DONA={kofi:'https://ko-fi.com/flasheog',paypal:'https://paypal.me/grldProyecto',cripto:'TG4tdN41KfhGwmzBhDBm9aoXTisTjwT1fY',criptoRed:'USDT · solo red TRON (TRC20)'};
function openDonate(){
  const card=(titulo,sub,href,btn,qr,extra='')=>`<div class="dona-card"><h3>${titulo}</h3><p class="note" style="margin:.2em 0 .6em">${sub}</p>${qr?`<img src="${qr}" alt="Código QR" width="150" height="150" style="border-radius:8px;background:#fff;padding:6px">`:''}${extra}${href?`<a class="btn pri" href="${href}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;margin-top:.5em">${btn}</a>`:''}</div>`;
  const cripto=DONA.cripto?`<div class="dona-card"><h3>Cripto (USDT)</h3><p class="note" style="margin:.2em 0 .5em">${esc(DONA.criptoRed||'')}</p><img src="qr-cripto.png" alt="Código QR de la dirección" width="150" height="150" style="border-radius:8px;background:#fff;padding:6px"><code class="dona-dir">${esc(DONA.cripto)}</code><button class="btn" data-copy="${esc(DONA.cripto)}">${ic('cmd')} Copiar dirección</button></div>`:'';
  const d=modal(`<header><h2>💚 Apoya a Flasheo</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header>
  <div class="bd"><p style="margin:0 0 1em">Flasheo es <b>gratis, libre y sin anuncios — y siempre lo será.</b> Si alguien te lo cobró, te estafaron. Si te sirve, tu aporte voluntario me ayuda a mantenerlo. ¡Gracias! 🙌</p>
  <div class="dona-grid">${card('Ko-fi','Tarjeta, Apple/Google Pay o PayPal — sin necesidad de cuenta',DONA.kofi,'Abrir Ko-fi','qr-kofi.png')}${card('PayPal','Directo, a nombre de GRLD Proyect',DONA.paypal,'Abrir PayPal','qr-paypal.png')}${cripto}</div></div>
  <footer><button class="btn pri" data-a="x">Cerrar</button></footer>`);
  d.addEventListener('click',e=>{const c=e.target.closest('[data-copy]');if(c){navigator.clipboard&&navigator.clipboard.writeText(c.dataset.copy);toast('Dirección copiada');return}if(e.target.closest('[data-a=x]'))closeModal()});
}const LIGERO=!!(window.montajeDesktop&&window.montajeDesktop.ligero);   /* Montaje Ligero: interfaz en el navegador, render en el servidor local */
const D=window.montajeDesktop||null;   /* presente solo en la app de Windows */
let PROJ_PATH=null,projDirty=false;
let dq=[],dqT=0;
function dlogQ(e){if(!D)return;dq.push(`${e.t} [${e.level.toUpperCase()}] ${e.msg}${e.data?' | '+e.data:''}`);clearTimeout(dqT);const fl=()=>{if(dq.length)D.appendLog(dq.splice(0))};if(e.level==='error'||e.level==='warn')fl();else dqT=setTimeout(fl,400)}
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const uid=p=>p+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const pad=n=>String(n).padStart(2,'0');
const rnd=(v,d=2)=>Math.round(v*10**d)/10**d;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ic=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
const clone=o=>JSON.parse(JSON.stringify(o));
const getP=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setP=(o,p,v)=>{const ks=p.split('.');const last=ks.pop();const t=ks.reduce((a,k)=>a[k],o);t[last]=v};
const fmtDur=s=>{if(!isFinite(s))return'—';s=Math.max(0,s);const m=Math.floor(s/60),x=Math.floor(s%60);return m>=60?`${Math.floor(m/60)}:${pad(m%60)}:${pad(x)}`:`${m}:${pad(x)}`};
const fmtMB=b=>b>1e9?(b/1e9).toFixed(2)+' GB':(b/1e6).toFixed(1)+' MB';
function once(el,ev,ms){return new Promise((res,rej)=>{const to=setTimeout(()=>{cl();rej(new Error('tiempo de espera agotado ('+ev+')'))},ms);const ok=()=>{cl();res()};const bad=()=>{cl();rej(new Error(el.error?('código de error '+el.error.code+(el.error.message?': '+el.error.message:'')):'error al cargar'))};function cl(){clearTimeout(to);el.removeEventListener(ev,ok);el.removeEventListener('error',bad)}el.addEventListener(ev,ok);el.addEventListener('error',bad)})}

/* =================== registro (log) =================== */
const LOG=[];const LOGKEY='montaje.log.v1';const LV={info:'•',action:'▸',warn:'!',error:'✕'};
try{const old=JSON.parse(localStorage.getItem(LOGKEY)||'[]');if(Array.isArray(old))LOG.push(...old.slice(-700).map(e=>({...e,prev:true})))}catch(e){}
let logT=0,errCount=0;
function log(level,msg,data){
  const e={t:new Date().toISOString(),level,msg:String(msg)};
  if(data!==undefined&&data!==null&&data!==''){try{e.data=(typeof data==='string'?data:JSON.stringify(data)).slice(0,500)}catch(_){}}
  LOG.push(e);if(LOG.length>1500)LOG.splice(0,LOG.length-1500);try{dlogQ(e)}catch(_){}
  clearTimeout(logT);if(level==='error')flushLog();else logT=setTimeout(flushLog,600);
  try{(level==='error'?console.error:level==='warn'?console.warn:console.log)('[Flasheo]',level,e.msg,e.data||'')}catch(_){}
  try{setStatus(e);if(level==='error'){errCount++;const b=$('#errBadge');b.hidden=false;b.textContent=errCount;toast(e.msg,'error',true)}if(UI&&UI.tab==='log')renderLogSoon()}catch(_){}
}
function flushLog(){try{localStorage.setItem(LOGKEY,JSON.stringify(LOG.slice(-1000).map(({prev,...r})=>r)))}catch(_){}}
function safe(fn,label){try{return fn()}catch(err){log('error',`Falló "${label}": ${err.message}`,(err.stack||'').split('\n').slice(0,3).join(' | '))}}
async function safeA(fn,label){try{return await fn()}catch(err){log('error',`Falló "${label}": ${err.message}`,(err.stack||'').split('\n').slice(0,3).join(' | '))}}
window.addEventListener('error',e=>log('error','Error inesperado: '+e.message,`${(e.filename||'').split('/').pop()}:${e.lineno}:${e.colno}`));
window.addEventListener('unhandledrejection',e=>log('error','Operación fallida: '+(e.reason&&e.reason.message||e.reason)));

/* =================== modelo =================== */
const RATIOS={'16:9':[1920,1080,'16:9 Horizontal (YouTube)'],'9:16':[1080,1920,'9:16 Vertical (TikTok, Reels, Shorts)'],'1:1':[1080,1080,'1:1 Cuadrado'],'4:5':[1080,1350,'4:5 Retrato (Instagram)'],'4:3':[1440,1080,'4:3 Clásico'],'21:9':[2520,1080,'21:9 Cine']};
const F0={bright:1,contrast:1,sat:1,hue:0,gray:0,sepia:0,blur:0,vig:0};
const TX0={text:'Escribe aquí',font:'Figtree',size:80,weight:700,italic:false,align:'center',color:'#ffffff',stroke:0,strokeColor:'#000000',shadow:true,bg:false,bgColor:'#000000',bgA:.55};
const FONTS=['Figtree','Montserrat','Anton','Bebas Neue','Playfair Display','Permanent Marker','Arial','Georgia','Courier New'];
const AN_PV={fade:'a-fade',left:'a-left',right:'a-right',up:'a-up',down:'a-down',zoomIn:'a-zoom',zoomOut:'a-zoomout',pop:'a-pop',type:'a-type'};
const anName=k=>k==='type'?'Máquina de escribir':((ANIMS.find(x=>x[0]===k)||[,'Ninguna'])[1]);
const ANIMS=[['none','Ninguna'],['fade','Fundido'],['left','Deslizar ←'],['right','Deslizar →'],['up','Deslizar ↑'],['down','Deslizar ↓'],['zoomIn','Zoom acercar'],['zoomOut','Zoom alejar'],['pop','Rebote']];
const FP={none:['Original',{}],vivid:['Vívido',{sat:1.45,contrast:1.1}],warm:['Cálido',{sepia:.25,sat:1.15,hue:-8,bright:1.03}],cool:['Frío',{hue:12,sat:.9,bright:1.03,contrast:1.05}],bw:['B/N',{gray:1,contrast:1.15}],vintage:['Vintage',{sepia:.45,contrast:.9,bright:1.05,sat:.8,vig:.35}],cine:['Cine',{contrast:1.2,sat:.85,bright:.95,vig:.45}],noir:['Noir',{gray:1,contrast:1.5,bright:.9,vig:.6}],fade:['Desvaído',{contrast:.8,bright:1.08,sat:.75}],dream:['Sueño',{blur:2,bright:1.1,sat:1.1}]};
const TP=[['fade','Fundido','fade','fade','a-fade'],['fadein','Solo entrada','fade','none','a-fade'],['slide','Deslizar','left','left','a-left'],['up','Subir','up','up','a-up'],['zoom','Zoom','zoomIn','zoomOut','a-zoom'],['pop','Rebote','pop','fade','a-pop'],['type','Máquina de escribir (texto)','type','fade','a-type'],['none','Quitar animación','none','none','']];
const TXP={basic:['Texto básico',{},{}],title:['Título',{text:'TÍTULO',font:'Anton',size:170,weight:400},{y:-.05}],sub:['Subtítulo',{text:'Subtítulo del video',size:56,weight:600,bg:true,bgA:.6,shadow:false},{y:.36}],lower:['Rótulo inferior',{text:'Nombre Apellido\nCargo o descripción',size:48,align:'left',bg:true,bgColor:'#ff5b4f',bgA:.95,shadow:false},{x:-.22,y:.32,animIn:'left'}],pop:['Impacto',{text:'¡WOW!',font:'Bebas Neue',size:190,weight:400,stroke:8,color:'#ffe14d'},{animIn:'pop'}],elegant:['Elegante',{text:'Capítulo uno',font:'Playfair Display',size:100,italic:true},{animIn:'fade',animOut:'fade'}],hand:['Manuscrito',{text:'hecho a mano',font:'Permanent Marker',size:96,weight:400},{animIn:'fade'}],credits:['Créditos',{text:'Dirección\nTu nombre',font:'Montserrat',size:56,weight:400},{animIn:'up',animOut:'fade'}]};

function defaultProject(){return{v:1,name:'Mi proyecto',ratio:'16:9',bg:'#000000',bgMode:'color',fps:30,tracks:[
  {id:uid('t'),kind:'text',name:'Texto 1'},{id:uid('t'),kind:'video',name:'Superposición'},{id:uid('t'),kind:'video',name:'Principal',main:true},{id:uid('t'),kind:'audio',name:'Música'}],clips:[]}}
function clipDefaults(kind){const b={id:uid('c'),trackId:null,start:0,kind,in:0,out:5,speed:1,volume:1,opacity:1,x:0,y:0,scale:1,rot:0,fit:'contain',flip:false,f:{...F0},animIn:'none',animInDur:.5,animOut:'none',animOutDur:.5,afIn:0,afOut:0};if(kind==='text')b.txt={...TX0};return b}
/* ===== validación estricta (seguridad): todo proyecto/autoguardado/biblioteca pasa por aquí =====
   Solo se aceptan claves conocidas, tipos correctos, números en rango, colores #RRGGBB, imágenes data: en base64.
   Cualquier otra cosa se descarta: así un archivo .montaje manipulado no puede inyectar HTML ni código. */
const LIM={clips:5000,tracks:16,text:2000,name:255};
const RX_ID=/^[A-Za-z0-9_-]{1,64}$/,RX_HEX=/^#[0-9a-fA-F]{6}$/,RX_IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;
const sNum=(v,a,b,def)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):def};
const sStr=(v,max,def='')=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').slice(0,max):def;
const sHex=(v,def)=>typeof v==='string'&&RX_HEX.test(v)?v.toLowerCase():def;
const sOne=(v,list,def)=>list.includes(v)?v:def;
const sImg=v=>typeof v==='string'&&v.length<3e6&&RX_IMG.test(v)?v:null;
const sId=(v,pre)=>typeof v==='string'&&RX_ID.test(v)?v:uid(pre);
const ANIM_KEYS=['none','fade','left','right','up','down','zoomIn','zoomOut','pop','type'];
function sanClip(c,trackIds){
  if(!c||typeof c!=='object'||!['video','audio','image','text'].includes(c.kind)||!trackIds.has(c.trackId))return null;
  const b=clipDefaults(c.kind),f=c.f&&typeof c.f==='object'?c.f:{};
  const r={...b,id:sId(c.id,'c'),trackId:c.trackId,kind:c.kind,
    start:sNum(c.start,0,86400,0),in:sNum(c.in,0,86400,0),out:sNum(c.out,0,86400,5),speed:sNum(c.speed,.1,8,1),volume:sNum(c.volume,0,2,1),opacity:sNum(c.opacity,0,1,1),
    x:sNum(c.x,-5,5,0),y:sNum(c.y,-5,5,0),scale:sNum(c.scale,.01,20,1),rot:sNum(c.rot,-360,360,0),fit:sOne(c.fit,['contain','cover'],'contain'),flip:c.flip===true,
    f:{bright:sNum(f.bright,0,3,1),contrast:sNum(f.contrast,0,3,1),sat:sNum(f.sat,0,3,1),hue:sNum(f.hue,-180,180,0),gray:sNum(f.gray,0,1,0),sepia:sNum(f.sepia,0,1,0),blur:sNum(f.blur,0,50,0),vig:sNum(f.vig,0,1,0),vdenoise:sNum(f.vdenoise,0,1,0),sharp:sNum(f.sharp,0,1,0),smooth:sNum(f.smooth,0,1,0)},
    animIn:sOne(c.animIn,ANIM_KEYS,'none'),animInDur:sNum(c.animInDur,0,10,.5),animOut:sOne(c.animOut,ANIM_KEYS.filter(a=>a!=='type'),'none'),animOutDur:sNum(c.animOutDur,0,10,.5),
    afIn:sNum(c.afIn,0,30,0),afOut:sNum(c.afOut,0,30,0),aDenoise:sNum(c.aDenoise,0,1,0),aDeclip:!!c.aDeclip};
  if(c.kind!=='text'){r.mediaId=typeof c.mediaId==='string'&&RX_ID.test(c.mediaId)?c.mediaId:'x';r.mediaName=sStr(c.mediaName,LIM.name)}
  else{const t=c.txt&&typeof c.txt==='object'?c.txt:{};r.txt={text:sStr(t.text,LIM.text,'Texto'),font:sOne(t.font,FONTS,'Figtree'),size:sNum(t.size,4,600,80),weight:sOne(+t.weight,[400,600,700,900],700),italic:t.italic===true,
    align:sOne(t.align,['left','center','right'],'center'),color:sHex(t.color,'#ffffff'),stroke:sNum(t.stroke,0,40,0),strokeColor:sHex(t.strokeColor,'#000000'),shadow:t.shadow!==false,bg:t.bg===true,bgColor:sHex(t.bgColor,'#000000'),bgA:sNum(t.bgA,0,1,.55)}}
  if(r.out<=r.in)r.out=r.in+.5;return r}
function validate(p){
  if(!p||typeof p!=='object'||!Array.isArray(p.tracks)||!Array.isArray(p.clips))throw new Error('el archivo no es un proyecto de Flasheo válido');
  if(p.clips.length>LIM.clips)throw new Error(`el proyecto tiene demasiados clips (${p.clips.length}; máximo ${LIM.clips})`);
  const d=defaultProject();
  const out={v:1,name:sStr(p.name,120,'Mi proyecto')||'Mi proyecto',ratio:RATIOS[p.ratio]?p.ratio:'16:9',bg:sHex(p.bg,'#000000'),bgMode:sOne(p.bgMode,['color','blur'],'color'),fps:sOne(+p.fps,[24,25,30,60],30)};
  const seen=new Set();
  out.tracks=p.tracks.slice(0,LIM.tracks).filter(t=>t&&typeof t==='object'&&['video','audio','text'].includes(t.kind)).map(t=>{let id=sId(t.id,'t');if(seen.has(id))id=uid('t');seen.add(id);return{id,kind:t.kind,name:sStr(t.name,40,'Pista')||'Pista',main:t.main===true,hidden:t.hidden===true,muted:t.muted===true,locked:t.locked===true}});
  if(!out.tracks.length)out.tracks=d.tracks;
  const ids=new Set(out.tracks.map(t=>t.id)),cids=new Set();
  out.clips=p.clips.map(c=>sanClip(c,ids)).filter(c=>{if(!c)return false;if(cids.has(c.id))c.id=uid('c');cids.add(c.id);return true});
  return out}
function sanLib(e){if(!e||typeof e!=='object')return null;const kind=sOne(e.kind,['video','audio','image'],null);if(!kind)return null;
  const path=sStr(e.path,1024);if(!path||/[\r\n]/.test(path))return null;
  if(/^(\\\\|\/\/)/.test(path)){log('warn',`Ruta de red ignorada por seguridad: "${sStr(e.name,80)}". Si es tuya, impórtala de nuevo desde el diálogo.`);return null}
  return{id:typeof e.id==='string'&&RX_ID.test(e.id)?e.id:uid('m'),name:sStr(e.name,LIM.name,'medio')||'medio',kind,path,duration:sNum(e.duration,0,86400,0),w:Math.round(sNum(e.w,0,16384,0)),h:Math.round(sNum(e.h,0,16384,0)),
    hasAudio:e.hasAudio===true,size:sNum(e.size,0,1e13,0),thumb:sImg(e.thumb),wave:sImg(e.wave),proxy:typeof e.proxy==='string'&&e.proxy.length<1024&&/[\\/]proxies[\\/][0-9a-f]{16,64}\.mp4$/.test(e.proxy)?e.proxy:null}}

let P=defaultProject();
const M=new Map();
const UI={t:0,playing:false,pps:60,snap:true,sel:null,quality:.5,exporting:false,clip:null,tab:'media',col:new Set(),pro:false,logF:'all',guide:{x:false,y:false}};
let dirty=true;

/* historial */
let past=[],future=[],snap=JSON.stringify(P);
function commit(label){const now=JSON.stringify(P);if(now===snap){renderAll();return}past.push(snap);if(past.length>100)past.shift();future=[];snap=now;log('action',label);afterChange()}
function undo(){if(!past.length){toast('No hay nada que deshacer');return}future.push(snap);snap=past.pop();P=JSON.parse(snap);fixSel();log('action','Deshacer');afterChange()}
function redo(){if(!future.length){toast('No hay nada que rehacer');return}past.push(snap);snap=future.pop();P=JSON.parse(snap);fixSel();log('action','Rehacer');afterChange()}
function fixSel(){if(UI.sel&&!clipById(UI.sel))UI.sel=null}
function afterChange(){renderAll();scheduleSave()}

const trackOf=id=>P.tracks.find(t=>t.id===id);
const clipById=id=>P.clips.find(c=>c.id===id);
const len=c=>Math.max(.01,(c.out-c.in)/(c.speed||1));
const endOf=c=>c.start+len(c);
const projDur=()=>P.clips.reduce((m,c)=>Math.max(m,endOf(c)),0);
const accepts=(tr,kind)=>tr&&(tr.kind==='video'?(kind==='video'||kind==='image'):tr.kind===kind);
const trackKindFor=k=>k==='image'||k==='video'?'video':k;
const mediaDur=c=>{const m=M.get(c.mediaId);return m&&(m.kind==='video'||m.kind==='audio')?m.duration:Infinity};
function overlaps(tid,s,e,ex){return P.clips.some(c=>c.trackId===tid&&c.id!==ex&&s<endOf(c)-1e-4&&e>c.start+1e-4)}
function trackEnd(tid){return P.clips.filter(c=>c.trackId===tid).reduce((m,c)=>Math.max(m,endOf(c)),0)}
function addTrack(kind,silent){
  const n=P.tracks.filter(t=>t.kind===kind).length+1;
  const t={id:uid('t'),kind,name:(kind==='video'?'Video ':kind==='audio'?'Audio ':'Texto ')+n,hidden:false,muted:false,locked:false};
  if(kind==='audio')P.tracks.push(t);else if(kind==='text')P.tracks.unshift(t);else{const i=P.tracks.findIndex(x=>x.kind==='video');P.tracks.splice(i<0?P.tracks.length:i,0,t)}
  if(!silent)commit('Pista añadida: '+t.name);return t}
function findTrack(c,pref){
  const order=pref?[pref,...P.tracks.filter(t=>t!==pref)]:P.tracks.slice();
  for(const t of order)if(accepts(t,c.kind)&&!t.locked&&!overlaps(t.id,c.start,endOf(c),c.id))return t.id;
  if(P.tracks.length<16)return addTrack(trackKindFor(c.kind),true).id;
  const t=P.tracks.find(x=>accepts(x,c.kind)&&!x.locked)||P.tracks.find(x=>accepts(x,c.kind));c.start=trackEnd(t.id);log('warn','Límite de 16 pistas: el clip se colocó al final de '+t.name);return t.id}
function resolve(c){const tr=trackOf(c.trackId);if(!accepts(tr,c.kind)||overlaps(c.trackId,c.start,endOf(c),c.id)){const nt=findTrack(c,accepts(tr,c.kind)?tr:null);if(nt!==c.trackId){c.trackId=nt;return true}}return false}

/* =================== almacenamiento (IndexedDB) =================== */
let DB=null;
function idbOpen(){return new Promise((res,rej)=>{try{const r=indexedDB.open('montaje-editor',1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('media'))d.createObjectStore('media',{keyPath:'id'});if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('IndexedDB no disponible'));r.onblocked=()=>rej(new Error('base de datos bloqueada por otra pestaña'))}catch(e){rej(e)}})}
function dbReq(store,mode,fn){return new Promise((res,rej)=>{try{const t=DB.transaction(store,mode);const q=fn(t.objectStore(store));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('transacción abortada'))}catch(e){rej(e)}})}
async function dbPut(store,val,key){if(!DB)return false;try{await dbReq(store,'readwrite',s=>key!==undefined?s.put(val,key):s.put(val));return true}catch(e){log('warn',e&&e.name==='QuotaExceededError'?'Espacio del navegador lleno: este medio no se recordará en la próxima sesión':'No se pudo guardar en el navegador: '+(e&&e.message));return false}}
async function dbDel(store,key){if(!DB)return;try{await dbReq(store,'readwrite',s=>s.delete(key))}catch(e){log('warn','No se pudo borrar del navegador',e&&e.message)}}
let saveT=0,lastSaved=null;
function scheduleSave(){clearTimeout(saveT);$('#stSave').textContent=(DB||D)?'Guardando…':'Sin autoguardado';saveT=setTimeout(saveNow,700);if(D&&!projDirty){projDirty=true;updTitle()}}
function updTitle(){const tt=`${P.name}${projDirty?' •':''} — Flasheo`;try{document.title=tt}catch(_){}if(D)D.setTitle(`${P.name}${projDirty?' •':''} — Flasheo${PROJ_PATH?'  ('+PROJ_PATH+')':''}`)}
async function saveNow(){if(D){const ok=await D.autosaveWrite(JSON.stringify({app:'Montaje',v:2,savedAt:new Date().toISOString(),projectPath:PROJ_PATH,project:P,library:libList()}));if(ok){lastSaved=new Date();$('#stSave').textContent='Autoguardado '+pad(lastSaved.getHours())+':'+pad(lastSaved.getMinutes())}else{$('#stSave').textContent='¡Autoguardado falló!';log('error','No se pudo autoguardar en el disco')}return}
  if(!DB){$('#stSave').textContent='Sin autoguardado';return}const ok=await dbPut('kv',JSON.stringify(P),'project');if(ok){lastSaved=new Date();$('#stSave').textContent='Autoguardado '+pad(lastSaved.getHours())+':'+pad(lastSaved.getMinutes())}}

/* =================== medios =================== */
const KIND_IC={video:'film',image:'image',audio:'music',text:'text'};
function kindOf(f){const t=f.type||'';if(t.startsWith('video'))return'video';if(t.startsWith('audio'))return'audio';if(t.startsWith('image'))return'image';const x=(f.name.split('.').pop()||'').toLowerCase();if(['mp4','webm','mov','mkv','m4v','ogv'].includes(x))return'video';if(['mp3','wav','m4a','aac','ogg','oga','flac','opus'].includes(x))return'audio';if(['png','jpg','jpeg','webp','gif','bmp','avif'].includes(x))return'image';return null}
async function grabThumb(el,t){try{el.currentTime=t;await once(el,'seeked',8000);const c=document.createElement('canvas');c.width=192;c.height=108;const x=c.getContext('2d');const k=Math.max(192/el.videoWidth,108/el.videoHeight);const w=el.videoWidth*k,h=el.videoHeight*k;x.drawImage(el,(192-w)/2,(108-h)/2,w,h);return c.toDataURL('image/jpeg',.72)}catch(e){log('warn','No se pudo crear miniatura',e.message);return null}}
function imgThumb(img){const c=document.createElement('canvas');c.width=192;c.height=108;const x=c.getContext('2d');const k=Math.max(192/img.naturalWidth,108/img.naturalHeight);const w=img.naturalWidth*k,h=img.naturalHeight*k;x.drawImage(img,(192-w)/2,(108-h)/2,w,h);return c.toDataURL('image/jpeg',.75)}
async function makeWave(blob){
  if(blob.size>150e6)return null;
  const buf=await blob.arrayBuffer();const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OAC)return null;
  const ab=await new OAC(1,1,44100).decodeAudioData(buf);const ch=ab.getChannelData(0);const N=1200,step=Math.max(1,Math.floor(ch.length/N));
  const c=document.createElement('canvas');c.width=N;c.height=60;const x=c.getContext('2d');x.fillStyle='rgba(210,255,240,.85)';
  let max=0;const peaks=new Float32Array(N);for(let i=0;i<N;i++){let m=0;for(let j=i*step,e=Math.min(ch.length,j+step);j<e;j+=4){const v=Math.abs(ch[j]);if(v>m)m=v}peaks[i]=m;if(m>max)max=m}
  for(let i=0;i<N;i++){const h=Math.max(1,peaks[i]/(max||1)*56);x.fillRect(i,30-h/2,1,h)}return c.toDataURL('image/png')}
async function loadMedia(file,id,meta){
  if(D)return loadMediaDesk(file,id,meta);
  const kind=meta?meta.kind:kindOf(file);if(!kind)throw new Error('tipo de archivo no soportado (usa MP4, WebM, MOV, MP3, WAV, M4A, PNG, JPG o WebP)');
  const url=URL.createObjectURL(file);const m={id:id||uid('m'),name:file.name||meta?.name||'medio',kind,blob:file,url,size:file.size,duration:5,w:0,h:0,thumb:meta?.thumb||null,wave:meta?.wave||null};
  try{
    if(kind==='image'){const img=new Image();img.src=url;await once(img,'load',15000);m.img=img;m.w=img.naturalWidth;m.h=img.naturalHeight;if(!m.thumb)m.thumb=imgThumb(img)}
    else{const el=document.createElement(kind==='video'?'video':'audio');el.preload='metadata';el.muted=true;el.src=url;await once(el,'loadedmetadata',20000);let d=el.duration;
      if(!isFinite(d)){el.currentTime=1e7;await once(el,'seeked',6000).catch(()=>{});d=el.duration;}
      if(!isFinite(d)||d<=0)throw new Error('no se pudo leer la duración (¿códec no soportado por el navegador?)');
      m.duration=d;if(kind==='video'){m.w=el.videoWidth;m.h=el.videoHeight;if(!m.w)log('warn',`"${m.name}" no tiene imagen de video legible; solo se usará su audio`);if(!m.thumb&&m.w)m.thumb=await grabThumb(el,Math.min(1,d/3))}
      else if(!m.wave)m.wave=await makeWave(file).catch(e=>{log('warn',`Sin forma de onda para "${m.name}"`,e.message);return null});
      el.removeAttribute('src');el.load()}
  }catch(e){URL.revokeObjectURL(url);throw e}
  M.set(m.id,m);
  if(!meta&&file.size>1.5e9){log('warn',`"${m.name}" pesa ${fmtMB(file.size)}: no se guarda en el navegador para no llenar la memoria. Si recargas, impórtalo otra vez y se reconecta solo.`)}
  else if(!meta){const ok=await dbPut('media',{id:m.id,name:m.name,kind,blob:file,duration:m.duration,w:m.w,h:m.h,thumb:m.thumb,wave:m.wave});log('action',`Importado "${m.name}" (${kind}${kind!=='image'?', '+fmtDur(m.duration):''}, ${fmtMB(m.size)})`+(ok||!DB?'':' — no guardado en el navegador'))}
  return m}
function canPlay(url,kind){return new Promise(res=>{const el=document.createElement(kind==='audio'?'audio':'video');el.muted=true;el.preload='auto';let done=false;const fin=v=>{if(done)return;done=true;clearTimeout(to);el.removeAttribute('src');el.load();res(v)};const to=setTimeout(()=>fin(false),10000);el.addEventListener('loadeddata',()=>fin(kind==='audio'||el.videoWidth>0));el.addEventListener('error',()=>fin(false));el.src=url})}
async function loadMediaDesk(file,id,meta){
  const path=(meta&&meta.path)||(file?D.pathForFile(file):'');
  if(!path)throw new Error('no se pudo obtener la ruta del archivo');
  const name=(meta&&meta.name)||(file?file.name:path.split(/[\\/]/).pop());
  const pr=await D.probe(path);if(!pr.ok)throw new Error(pr.error+(pr.detail?' — '+pr.detail:''));
  let kind=(meta&&meta.kind)||kindOf(file||{name,type:''});
  if(!kind)kind=pr.hasVideo?'video':(pr.hasAudio?'audio':null);
  if(!kind)throw new Error('tipo de archivo no soportado');
  if(kind==='video'&&!pr.hasVideo&&pr.hasAudio)kind='audio';
  const url=D.fileUrl(path);
  const m={id:id||(meta&&meta.id)||uid('m'),name,kind,path,url,size:pr.size,duration:kind==='image'?5:(pr.duration||(meta&&meta.duration)||0),w:pr.w,h:pr.h,hasAudio:pr.hasAudio,codec:pr.codec,thumb:(meta&&meta.thumb)||null,wave:(meta&&meta.wave)||null,proxy:(meta&&meta.proxy)||null};
  if(kind!=='image'&&!(m.duration>0))throw new Error('FFmpeg no pudo leer la duración');
  if(kind==='image'){const img=new Image();img.src=url;await once(img,'load',15000);m.img=img;m.w=img.naturalWidth;m.h=img.naturalHeight;if(!m.thumb)m.thumb=await D.thumb(path,0)}
  else if(kind==='video'){if(!m.thumb)m.thumb=await D.thumb(path,Math.min(1,m.duration/3));
    if(m.proxy&&!(await D.exists(m.proxy)))m.proxy=null;
    if(!m.proxy&&!(await canPlay(url,'video')))makeProxy(m)}
  else if(!m.wave&&LIGERO)m.wave=await D.wave(path);
  else if(!m.wave&&file&&file.size<150e6)m.wave=await makeWave(file).catch(e=>{log('warn',`Sin forma de onda para "${m.name}"`,e.message);return null});
  M.set(m.id,m);
  if(!meta||meta.fresh){log('action',`Importado "${m.name}" (${kind}${kind!=='image'?', '+fmtDur(m.duration):''}${m.w?`, ${m.w}×${m.h}`:''}${m.codec?', '+m.codec:''}, ${fmtMB(m.size)}${m.hasAudio?', con audio':''})`,path);scheduleSave()}
  return m}
async function makeProxy(m){log('info',`"${m.name}" usa un formato (${m.codec||'?'}) que la vista previa no reproduce: creando una copia de vista previa. La exportación usará el original.`);toast(`Preparando vista previa de "${m.name}"…`);
  const r=await D.proxy(m.path);if(r.ok){m.proxy=r.path;dropElsFor(m.id);dirty=true;scheduleSave();log('action',`Vista previa lista para "${m.name}"`);toast(`Vista previa lista: ${m.name}`)}else log('error',`No se pudo preparar la vista previa de "${m.name}": ${r.error}`)}
function libList(){return[...M.values()].map(m=>({id:m.id,name:m.name,kind:m.kind,path:m.path,duration:m.duration,w:m.w,h:m.h,hasAudio:m.hasAudio,size:m.size,thumb:m.thumb,wave:m.wave,proxy:m.proxy}))}
async function importPaths(){const ps=await D.pickMedia();if(!ps.length)return;toast(`Importando ${ps.length} archivo${ps.length>1?'s':''}…`);const ms=[];
  for(const p of ps){const name=p.split(/[\\/]/).pop();try{const ex=[...M.values()].find(m=>m.path===p);ms.push(ex||await loadMediaDesk(null,null,{path:p,name,fresh:true}))}catch(e){log('error',`No se pudo importar "${name}": ${e.message}`)}}
  relink(ms);renderPanel();renderTimeline();if(ms.length&&!P.clips.length&&!UI.pro){for(const m of ms)addMedia(m,{},true);commit(`Añadidos ${ms.length} medio(s) a la línea de tiempo`);toast('Listo: tus medios ya están en la línea de tiempo')}return ms}
/* Ligero: arrastrar o pegar → se valida aquí (tipo y tamaño), se copia al servidor con progreso y se importa */
const OKEXT=/\.(mp4|mov|m4v|mkv|webm|avi|wmv|mts|m2ts|3gp|mpg|mpeg|ts|mp3|wav|m4a|aac|ogg|oga|flac|opus|wma|png|jpe?g|webp|gif|bmp|avif)$/i;
async function uploadImport(files){
  const list=[...(files||[])];if(!list.length)return[];
  const bad=list.filter(f=>!OKEXT.test(f.name)||!f.size),good=list.filter(f=>!bad.includes(f));
  if(bad.length){toast(`No se importa${bad.length>1?'n':''}: ${bad.slice(0,3).map(f=>f.name||'imagen sin nombre').join(', ')} (tipo no soportado o vacío)`);for(const f of bad)log('warn',`Arrastrar/pegar: "${f.name}" no es un video, audio o imagen compatible`)}
  if(!good.length)return[];
  const box=document.createElement('div');box.className='upbox';box.setAttribute('role','status');document.body.appendChild(box);
  const out=[];let i=0;
  for(const f of good){i++;const nm=esc(f.name);
    box.innerHTML=`<b>Copiando ${i} de ${good.length}</b><span>${nm} · ${fmtMB(f.size)}</span><div class="bar"><i style="width:0%"></i></div>`;
    try{const p=await D.upload(f,v=>{const b=box.querySelector('.bar i');if(b)b.style.width=Math.round(v*100)+'%'});
      const ex=[...M.values()].find(m=>m.path===p);out.push(ex||await loadMediaDesk(null,null,{path:p,name:p.split(/[\\/]/).pop(),fresh:true}))}
    catch(e){log('error',`No se pudo importar "${f.name}": ${e.message}`);toast(`No se pudo importar "${f.name}": ${e.message}`)}}
  box.remove();relink(out);renderPanel();renderTimeline();
  if(out.length)toast(`Importado${out.length>1?'s':''} ${out.length} archivo${out.length>1?'s':''} (copia en Videos\\Montaje\\Importados)`);
  return out}
/* pegar archivos o capturas de pantalla (Ctrl+V) */
document.addEventListener('paste',e=>{const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA)$/.test(t.tagName)))return;
  const fs=[...(e.clipboardData&&e.clipboardData.files||[])];if(!fs.length)return;e.preventDefault();
  const named=fs.map((f,k)=>f.name&&f.name!=='image.png'?f:new File([f],`captura-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}${k?'-'+k:''}.png`,{type:f.type}));
  safeA(()=>importFiles(named))});
async function importFiles(files){
  if(LIGERO)return uploadImport(files);
  const list=[...files];if(!list.length)return[];const out=[];toast(`Importando ${list.length} archivo${list.length>1?'s':''}…`);
  for(const f of list){try{if(f.size>4e9)log('warn',`"${f.name}" pesa ${fmtMB(f.size)}; puede ir lento`);out.push(await loadMedia(f))}catch(e){log('error',`No se pudo importar "${f.name}": ${e.message}`)}}
  relink(out);renderPanel();renderTimeline();return out}
function relink(ms){let n=0;for(const m of ms)for(const c of P.clips)if(c.kind!=='text'&&!M.has(c.mediaId)&&c.mediaName===m.name){c.mediaId=m.id;n++}if(n)commit(`Reconectados ${n} clip(s) con sus medios`)}
async function removeMedia(id){const m=M.get(id);if(!m)return;const used=P.clips.filter(c=>c.mediaId===id);
  if(used.length&&!await ask('Quitar medio',`"${m.name}" se usa en ${used.length} clip(s). Si lo quitas, esos clips se eliminarán de la línea de tiempo.`,'Quitar y eliminar clips',true))return;
  P.clips=P.clips.filter(c=>c.mediaId!==id);M.delete(id);dropElsFor(id);URL.revokeObjectURL(m.url);await dbDel('media',id);fixSel();commit(`Medio quitado: "${m.name}"`)}

/* =================== motor de reproducción =================== */
const EL=new Map();let AC=null,master=null,spk=null,expDest=null;
function ensureAC(){if(AC)return AC;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('sin Web Audio');AC=new C();master=AC.createGain();spk=AC.createGain();master.connect(spk);spk.connect(AC.destination);for(const o of EL.values())wire(o);log('info','Motor de audio iniciado')}catch(e){log('warn','Audio avanzado no disponible: volumen limitado a 100% y la exportación saldrá sin audio',e.message)}return AC}
function wire(o){if(!AC||o.src)return;try{o.src=AC.createMediaElementSource(o.el);o.gain=AC.createGain();o.src.connect(o.gain);o.gain.connect(master)}catch(e){log('warn','No se pudo conectar el audio de un clip',e.message)}}
function getEl(c){let o=EL.get(c.id);const m=M.get(c.mediaId);if(!m)return null;if(o&&o.mediaId===m.id&&o.kind===c.kind)return o;if(o)dropEl(c.id);
  const el=document.createElement(c.kind==='audio'?'audio':'video');el.preload='auto';el.playsInline=true;el.src=(D&&m.proxy)?D.fileUrl(m.proxy):m.url;try{el.preservesPitch=true}catch(_){}
  el.addEventListener('error',()=>log('error',`No se puede reproducir "${m.name}"`,el.error?('código '+el.error.code+' '+(el.error.message||'')):''));
  el.addEventListener('seeked',()=>{dirty=true});el.addEventListener('loadeddata',()=>{dirty=true});
  $('#pool').appendChild(el);o={el,mediaId:m.id,kind:c.kind};EL.set(c.id,o);wire(o);return o}
function dropEl(id){const o=EL.get(id);if(!o)return;try{o.el.pause();o.src&&o.src.disconnect();o.gain&&o.gain.disconnect();o.el.removeAttribute('src');o.el.load();o.el.remove()}catch(_){}EL.delete(id)}
function dropElsFor(mid){for(const [id,o] of EL)if(o.mediaId===mid)dropEl(id)}
/* Pool de reproductores: solo viven los del clip activo y el siguiente. Los demás se liberan
   (cada <video> 1080p ocupa un decodificador y cientos de MB; acumularlos tumbaba Chrome). */
const POOL_IDLE_MAX=3;let poolPeak=0;
function sync(t,playing){
  const keep=new Set(),now=performance.now();
  for(const c of P.clips){
    if(c.kind!=='video'&&c.kind!=='audio')continue;if(!M.has(c.mediaId)){continue}
    const L=len(c),active=t>=c.start&&t<c.start+L,soon=playing&&t<c.start&&c.start-t<2.5;
    if(!active&&!soon){const o=EL.get(c.id);if(o&&!o.el.paused)o.el.pause();continue}
    const o=getEl(c);if(!o)continue;const el=o.el;keep.add(c.id);o.last=now;
    if(soon){if(!el.paused)el.pause();if(!el.seeking&&Math.abs(el.currentTime-c.in)>.12)el.currentTime=c.in;continue}
    const tr=trackOf(c.trackId);const target=c.in+(t-c.start)*c.speed;
    if(Math.abs(el.playbackRate-c.speed)>.001)el.playbackRate=c.speed;
    const lt=t-c.start;let g=c.volume;if(c.afIn>0)g*=clamp(lt/c.afIn,0,1);if(c.afOut>0)g*=clamp((L-lt)/c.afOut,0,1);if(tr&&tr.muted)g=0;
    if(o.gain)o.gain.gain.value=g;else el.volume=clamp(g,0,1);
    if(playing){if(el.paused){el.currentTime=target;const pr=el.play();pr&&pr.catch(err=>{if(err.name!=='AbortError')log('warn',`El navegador bloqueó la reproducción de "${M.get(c.mediaId).name}"`,err.message)})}else if(Math.abs(el.currentTime-target)>.3/Math.min(1,1/c.speed)*1)el.currentTime=target}
    else{if(!el.paused)el.pause();if(!el.seeking&&Math.abs(el.currentTime-target)>.025)el.currentTime=target}
  }
  /* liberar: al reproducir/exportar, todo lo que no se usa ya; en pausa se guardan los 3 más recientes unos segundos para que el scrub sea fluido */
  const idle=[];for(const [id,o] of EL){if(keep.has(id))continue;if(!clipById(id)||playing||UI.exporting||now-(o.last||0)>6000)dropEl(id);else idle.push([o.last||0,id])}
  if(idle.length>POOL_IDLE_MAX){idle.sort((a,b)=>a[0]-b[0]);for(const [,id] of idle.slice(0,idle.length-POOL_IDLE_MAX))dropEl(id)}
  if(EL.size>poolPeak)poolPeak=EL.size}
let t0=0,p0=0;
function play(){if(UI.playing)return;const d=projDur();if(d<=0){toast('Agrega clips a la línea de tiempo para reproducir');return}ensureAC();AC&&AC.resume&&AC.resume().catch(()=>{});if(UI.t>=d-.02)UI.t=0;UI.playing=true;t0=UI.t;p0=performance.now();updPlay()}
function pause(){if(!UI.playing)return;UI.playing=false;sync(UI.t,false);updPlay();dirty=true}
function toggle(){UI.playing?pause():play()}
function seek(t){UI.t=clamp(t,0,Math.max(projDur(),0));if(UI.playing){t0=UI.t;p0=performance.now()}dirty=true;updPlayhead()}
function updPlay(){$('#bPlay').innerHTML=ic(UI.playing?'pause':'play')}

/* =================== render =================== */
const cv=$('#cv'),cx=cv.getContext('2d');const BB=new Map();
const HAS_FILTER='filter' in cx;
function srcOf(c){const m=M.get(c.mediaId);if(!m)return null;if(m.kind==='image')return m.img&&m.img.naturalWidth?{img:m.img,w:m.img.naturalWidth,h:m.img.naturalHeight}:null;const o=EL.get(c.id)||getEl(c);const v=o&&o.el;if(v&&v.readyState>=2&&v.videoWidth)return{img:v,w:v.videoWidth,h:v.videoHeight};return null}
function filt(f,base){const p=[];if(f.bright!==1)p.push(`brightness(${f.bright})`);if(f.contrast!==1)p.push(`contrast(${f.contrast})`);if(f.sat!==1)p.push(`saturate(${f.sat})`);if(f.hue)p.push(`hue-rotate(${f.hue}deg)`);if(f.gray)p.push(`grayscale(${f.gray})`);if(f.sepia)p.push(`sepia(${f.sepia})`);if(f.smooth)p.push(`blur(${(f.smooth*1.1).toFixed(2)}px)`);if(f.blur)p.push(`blur(${(f.blur*base/1080).toFixed(2)}px)`);if(f.sharp)p.push(`contrast(${(1+f.sharp*0.25).toFixed(2)})`);return p.join(' ')||'none'}
function anim(c,lt,L){let a=1,dx=0,dy=0,s=1;
  const ap=(type,p,out)=>{p=clamp(p,0,1);const e=1-Math.pow(1-p,3),sg=out?-1:1;
    switch(type){case'fade':a*=p;break;case'left':dx+=sg*(1-e);a*=Math.min(1,p*3);break;case'right':dx-=sg*(1-e);a*=Math.min(1,p*3);break;case'up':dy+=sg*.3*(1-e);a*=p;break;case'down':dy-=sg*.3*(1-e);a*=p;break;
    case'zoomIn':s*=out?(1+.5*(1-e)):(.5+.5*e);a*=p;break;case'zoomOut':s*=out?(.5+.5*e):(1.5-.5*e);a*=p;break;case'pop':s*=p<1?(.6+.4*e+Math.sin(p*Math.PI)*.15):1;a*=Math.min(1,p*2.5);break}};
  if(c.animIn!=='none'&&c.animIn!=='type'&&c.animInDur>0&&lt<c.animInDur)ap(c.animIn,lt/c.animInDur,false);
  if(c.animOut!=='none'&&c.animOutDur>0&&L-lt<c.animOutDur)ap(c.animOut,(L-lt)/c.animOutDur,true);
  return{a,dx,dy,s}}
function render(ctx,W,H,t,preview){
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;if(HAS_FILTER)ctx.filter='none';ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,H);if(preview)BB.clear();
  const layers=[];for(let i=P.tracks.length-1;i>=0;i--){const tr=P.tracks[i];if(tr.kind==='audio'||tr.hidden)continue;for(const c of P.clips)if(c.trackId===tr.id&&t>=c.start&&t<endOf(c))layers.push(c)}
  if(P.bgMode==='blur'){const c=layers.find(x=>x.kind!=='text');const s=c&&srcOf(c);if(s){ctx.save();if(HAS_FILTER)ctx.filter=`blur(${Math.round(Math.min(W,H)*.035)}px) brightness(.7)`;const k=Math.max(W/s.w,H/s.h)*1.12;ctx.drawImage(s.img,(W-s.w*k)/2,(H-s.h*k)/2,s.w*k,s.h*k);ctx.restore()}}
  for(const c of layers){try{drawClip(ctx,W,H,t,c,preview)}catch(e){reportOnce('render:'+e.message,`Error al dibujar un clip: ${e.message}`)}}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;if(HAS_FILTER)ctx.filter='none';
  if(preview){const b=BB.get(UI.sel);if(b){const lw=Math.max(1.5,W/700);ctx.save();ctx.translate(b.cx,b.cy);ctx.rotate(b.r);ctx.strokeStyle='#ff5b4f';ctx.lineWidth=lw;ctx.setLineDash([lw*4,lw*3]);ctx.strokeRect(-b.w/2,-b.h/2,b.w,b.h);ctx.setLineDash([]);ctx.fillStyle='#fff';const hs=lw*5;for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.fillRect(sx*b.w/2-hs/2,sy*b.h/2-hs/2,hs,hs);ctx.strokeRect(sx*b.w/2-hs/2,sy*b.h/2-hs/2,hs,hs)}ctx.restore()}
    if(UI.guide.x||UI.guide.y){ctx.strokeStyle='#ffd84d';ctx.lineWidth=Math.max(1,W/1000);ctx.beginPath();if(UI.guide.x){ctx.moveTo(W/2,0);ctx.lineTo(W/2,H)}if(UI.guide.y){ctx.moveTo(0,H/2);ctx.lineTo(W,H/2)}ctx.stroke()}}}
function drawClip(ctx,W,H,t,c,preview){
  const L=len(c),lt=t-c.start,A=anim(c,lt,L);ctx.save();ctx.globalAlpha=clamp(c.opacity*A.a,0,1);
  const px=W/2+(c.x+A.dx)*W,py=H/2+(c.y+A.dy)*H;ctx.translate(px,py);const r=(c.rot||0)*Math.PI/180;if(r)ctx.rotate(r);const sc=c.scale*A.s;
  if(c.kind==='text'){const p=c.animIn==='type'&&c.animInDur>0?clamp(lt/c.animInDur,0,1):1;const sz=drawText(ctx,W,H,c,sc,p);if(preview)BB.set(c.id,{cx:px,cy:py,w:sz[0],h:sz[1],r});ctx.restore();return}
  const s=srcOf(c);
  if(!s){if(!M.has(c.mediaId)){ctx.fillStyle='#5a1d1d';ctx.fillRect(-W*.3,-H*.08,W*.6,H*.16);ctx.fillStyle='#fff';ctx.font=`700 ${Math.round(Math.min(W,H)*.035)}px Figtree,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Falta el medio: '+(c.mediaName||''),0,0)}ctx.restore();return}
  const k=(c.fit==='cover'?Math.max:Math.min)(W/s.w,H/s.h)*sc,dw=s.w*k,dh=s.h*k;
  if(preview)BB.set(c.id,{cx:px,cy:py,w:dw,h:dh,r});
  if(c.flip)ctx.scale(-1,1);
  if(HAS_FILTER)ctx.filter=filt(c.f,Math.min(W,H));ctx.drawImage(s.img,-dw/2,-dh/2,dw,dh);if(HAS_FILTER)ctx.filter='none';
  if(c.f.vig>0){const g=ctx.createRadialGradient(0,0,Math.min(dw,dh)*.25,0,0,Math.hypot(dw,dh)/2);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${c.f.vig})`);ctx.fillStyle=g;ctx.fillRect(-dw/2,-dh/2,dw,dh)}
  ctx.restore()}
function drawText(ctx,W,H,c,sc,prog){
  const x=c.txt,k=Math.min(W,H)/1080*sc,fs=Math.max(1,x.size*k);
  ctx.font=`${x.italic?'italic ':''}${x.weight} ${fs}px "${x.font}", Figtree, system-ui, sans-serif`;ctx.textAlign=x.align;ctx.textBaseline='middle';
  let txt=String(x.text||' ');if(prog<1){const n=Math.floor(txt.length*prog);txt=txt.slice(0,n)}
  const all=String(x.text||' ').split('\n'),lines=txt.split('\n'),lh=fs*1.18,bw=Math.max(...all.map(l=>ctx.measureText(l).width),fs*.3),th=lh*all.length;
  const ax=x.align==='left'?-bw/2:x.align==='right'?bw/2:0;const pad=fs*.32;
  if(x.bg){ctx.save();ctx.globalAlpha*=x.bgA;ctx.fillStyle=x.bgColor;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-bw/2-pad,-th/2-pad*.55,bw+pad*2,th+pad*1.1,fs*.18);else ctx.rect(-bw/2-pad,-th/2-pad*.55,bw+pad*2,th+pad*1.1);ctx.fill();ctx.restore()}
  lines.forEach((l,i)=>{const y=-th/2+lh*(i+.5);
    if(x.shadow){ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=fs*.14;ctx.shadowOffsetY=fs*.04}
    if(x.stroke>0){ctx.lineJoin='round';ctx.lineWidth=x.stroke*k*2;ctx.strokeStyle=x.strokeColor;ctx.strokeText(l,ax,y);ctx.shadowColor='transparent'}
    ctx.fillStyle=x.color;ctx.fillText(l,ax,y);ctx.shadowColor='transparent'});
  return[bw+(x.bg?pad*2:0),th+(x.bg?pad*1.1:0)]}
const reported=new Set();function reportOnce(key,msg){if(reported.has(key))return;reported.add(key);log('error',msg)}

/* bucle principal */
let XC=null,XX=null;
function loop(now){requestAnimationFrame(loop);
  try{
    if(UI.exporting){if(UI.playing&&!clockW)exportStep(now);return}
    if(UI.playing){UI.t=t0+(now-p0)/1000;const d=projDur();if(UI.t>=d){UI.t=d;pause()}}
    sync(UI.t,UI.playing);
    if(UI.playing||dirty){dirty=false;
      render(cx,cv.width,cv.height,UI.t,true);
      updPlayhead(true)}
  }catch(e){reportOnce('loop:'+e.message,'Error en la reproducción: '+e.message)}}

/* =================== timeline UI =================== */
const tls=$('#tls'),tli=$('#tli');const HW=200;
let tlQueued=false;function scheduleTL(){if(tlQueued)return;tlQueued=true;requestAnimationFrame(()=>{tlQueued=false;renderTimeline()})}
function tickStep(){const st=[.1,.25,.5,1,2,5,10,15,30,60,120,300,600];return st.find(s=>s*UI.pps>=80)||600}
function renderTimeline(){
  const d=projDur(),vis=Math.max(200,tls.clientWidth-HW),total=Math.max(d+30,vis/UI.pps+2),W=Math.ceil(total*UI.pps);
  tli.style.width=(W+HW)+'px';tli.style.setProperty('--pps',UI.pps>=20?UI.pps:UI.pps*5);
  const st=tickStep(),minor=st/5;let ticks='';
  for(let s=0;s<=total;s+=minor){const maj=Math.abs(s/st-Math.round(s/st))<1e-6;ticks+=`<i class="tick${maj?' maj':''}" style="left:${(s*UI.pps).toFixed(1)}px">${maj?`<span>${rulerLbl(s)}</span>`:''}</i>`}
  const rows=P.tracks.map(tr=>{
    const cl=P.clips.filter(c=>c.trackId===tr.id).map(clipHTML).join('');
    const empty=!P.clips.some(c=>c.trackId===tr.id)?`<span class="ehint">${tr.main?'Arrastra aquí tus videos e imágenes':tr.kind==='audio'?'Música y sonidos':tr.kind==='text'?'Textos y títulos':'Superposiciones (imagen sobre imagen)'}</span>`:'';
    const kc=tr.kind==='video'?'k-video':tr.kind==='audio'?'k-audio':'k-text';
    return`<div class="row r-${tr.kind}${tr.main?' main':''}${tr.hidden?' hid':''}${tr.locked?' lk':''}" data-track="${tr.id}">
      <div class="th"><span class="tk ${kc}">${ic(tr.kind==='video'?'film':tr.kind==='audio'?'music':'text')}</span><span class="tn" data-rename="${tr.id}" title="Doble clic para renombrar">${esc(tr.name)}</span>
      ${tr.kind!=='audio'?`<button class="tbn${tr.hidden?' on':''}" data-tact="hide" title="${tr.hidden?'Mostrar':'Ocultar'} pista">${ic(tr.hidden?'eyeoff':'eye')}</button>`:''}
      ${tr.kind!=='text'?`<button class="tbn${tr.muted?' on':''}" data-tact="mute" title="${tr.muted?'Activar':'Silenciar'} audio de la pista">${ic(tr.muted?'mute':'vol')}</button>`:''}
      <button class="tbn${tr.locked?' on':''}" data-tact="lock" title="${tr.locked?'Desbloquear':'Bloquear'} pista">${ic(tr.locked?'lock':'unlock')}</button>
      <button class="tbn tdel" data-tact="del" title="Eliminar pista">${ic('x')}</button></div>
      <div class="lane" data-track="${tr.id}" style="width:${W}px">${empty}${cl}</div></div>`}).join('');
  tli.innerHTML=`<div class="ruler"><div class="rc" id="rcTc"></div><div class="rt" style="width:${W}px">${ticks}</div></div>${rows}<div class="ph-line" id="phl"></div><div class="snapl" id="snapl" hidden></div>`;
  updPlayhead();renderHint();$('#stInfo').textContent=`${P.clips.length} clips · ${RATIOS[P.ratio][0]}×${RATIOS[P.ratio][1]} · ${P.fps} fps`;
  $('#stEmpty').hidden=P.clips.length>0}
function rulerLbl(s){const m=Math.floor(s/60),x=s%60;return UI.pps>=200&&x%1?`${m}:${pad(Math.floor(x))}.${Math.round((x%1)*10)}`:`${m}:${pad(Math.floor(x))}`}
function clipHTML(c){
  const m=M.get(c.mediaId),L=len(c),w=Math.max(4,L*UI.pps);let bg='';
  if((c.kind==='video'||c.kind==='image')&&m&&m.thumb)bg=`background-image:url('${esc(m.thumb)}');`;
  if(c.kind==='audio'&&m&&m.wave){const full=m.duration/c.speed*UI.pps;bg=`background-image:url('${esc(m.wave)}');background-size:${full.toFixed(1)}px 70%;background-position:${(-c.in/c.speed*UI.pps).toFixed(1)}px 80%;`}
  const label=c.kind==='text'?(c.txt.text||'').replace(/\n/g,' · '):(m?m.name:c.mediaName||'Medio');
  const b=[];if(c.speed!==1)b.push(`${rnd(c.speed)}x`);if((c.kind==='video'||c.kind==='audio')&&c.volume===0)b.push('mudo');if(c.kind!=='text'&&c.kind!=='audio'&&Object.keys(F0).some(k=>c.f[k]!==F0[k]))b.push('fx');if(c.animIn!=='none'||c.animOut!=='none')b.push('anim');
  return`<div class="clip ck-${c.kind}${c.id===UI.sel?' sel':''}${!m&&c.kind!=='text'?' missing':''}" data-clip="${c.id}" style="left:${(c.start*UI.pps).toFixed(1)}px;width:${w.toFixed(1)}px;${bg}" title="${esc(label)} · ${fmtDur(L)}"><i class="h h-l"></i><span class="cl-b">${b.map(x=>`<em>${x}</em>`).join('')}</span><span class="cl-l">${esc(label)}</span><i class="h h-r"></i></div>`}
function updPlayhead(follow){const ph=$('#phl');if(ph)ph.style.transform=`translateX(${HW+UI.t*UI.pps}px)`;const d=projDur();$('#tc').innerHTML=`${tc(UI.t)} <span>/ ${tc(d)}</span>`;const r=$('#rcTc');if(r)r.textContent=tc(UI.t);
  if(follow&&UI.playing){const x=UI.t*UI.pps,vl=tls.scrollLeft,vw=tls.clientWidth-HW;if(x>vl+vw-40||x<vl)tls.scrollLeft=x-60}}
function tc(t){t=Math.max(0,t||0);const s=Math.floor(t+1e-6);if(UI.pro){const f=Math.min(P.fps-1,Math.floor((t-s)*P.fps+1e-6));return`${pad(Math.floor(s/3600))}:${pad(Math.floor(s/60)%60)}:${pad(s%60)}:${pad(f)}`}return`${pad(Math.floor(s/60))}:${pad(s%60)}.${Math.floor((t-s)*10+1e-6)}`}
function renderHint(){const h=$('#hint');if(UI.pro){h.textContent='';return}let s;
  if(!M.size)s='Paso 1: pulsa <b>Importar</b> o arrastra archivos a la ventana.';
  else if(!P.clips.length)s='Paso 2: arrastra un medio a la pista <b>Principal</b> o pulsa su botón <b>+</b>.';
  else if(!UI.sel)s='Haz clic en un clip para editarlo. Arrastra sus bordes para recortar.';
  else s='Mueve el cursor rojo y pulsa <b>Dividir</b> (S). Ajusta el clip en el panel derecho.';h.innerHTML=s}

/* interacción timeline */
let drag=null;
function laneTime(e){return(e.clientX-tli.getBoundingClientRect().left-HW)/UI.pps}
function snapCands(ex){const a=[0,UI.t];for(const c of P.clips)if(c.id!==ex){a.push(c.start,endOf(c))}return a}
function snapTo(v,cands){if(!UI.snap)return[v,null];const th=8/UI.pps;let best=null,bd=th;for(const x of cands){const d=Math.abs(x-v);if(d<bd){bd=d;best=x}}return best==null?[v,null]:[best,best]}
tli.addEventListener('pointerdown',e=>safe(()=>{
  if(e.button!==0||UI.exporting)return;if(e.target.closest('.th'))return;
  const ce=e.target.closest('.clip');
  if(ce){const c=clipById(ce.dataset.clip);if(!c)return;select(c.id,true);const tr=trackOf(c.trackId);if(tr&&tr.locked){toast('Esa pista está bloqueada');return}
    const mode=e.target.classList.contains('h-l')?'l':e.target.classList.contains('h-r')?'r':'m';
    drag={mode,id:c.id,x0:e.clientX,orig:clone(c),moved:false,cands:snapCands(c.id)};tli.setPointerCapture(e.pointerId);return}
  if(!e.target.closest('.ruler')&&UI.sel)select(null);
  drag={mode:'seek'};seek(laneTime(e));tli.setPointerCapture(e.pointerId)},'timeline'));
tli.addEventListener('pointermove',e=>safe(()=>{
  if(!drag)return;if(drag.mode==='seek'){seek(laneTime(e));return}
  const c=clipById(drag.id);if(!c)return;const px=e.clientX-drag.x0;if(!drag.moved&&Math.abs(px)<3)return;drag.moved=true;const dt=px/UI.pps,o=drag.orig,L=len(o);let sn=null;
  if(drag.mode==='m'){let s=Math.max(0,o.start+dt);const[a,sa]=snapTo(s,drag.cands),[b,sb]=snapTo(s+L,drag.cands);if(sa!=null&&(sb==null||Math.abs(a-s)<=Math.abs(b-s-L))){s=a;sn=sa}else if(sb!=null){s=b-L;sn=sb}c.start=Math.max(0,s);
    const ln=document.elementFromPoint(e.clientX,e.clientY);const lane=ln&&ln.closest('.lane');if(lane){const tr=trackOf(lane.dataset.track);if(tr&&accepts(tr,c.kind)&&!tr.locked)c.trackId=tr.id}}
  else if(drag.mode==='l'){const md=mediaDur(c);let ns=o.start+dt;const[a,sa]=snapTo(ns,drag.cands);if(sa!=null){ns=a;sn=sa}
    const prevEnd=P.clips.filter(x=>x.trackId===c.trackId&&x.id!==c.id&&endOf(x)<=o.start+1e-4).reduce((m,x)=>Math.max(m,endOf(x)),0);
    ns=clamp(ns,Math.max(prevEnd,0,o.start-(isFinite(md)?o.in/o.speed:1e9)),endOf(o)-.1);c.start=ns;c.in=o.in+(ns-o.start)*o.speed;if(!isFinite(md)&&c.in<0){c.out=o.out-c.in;c.in=0}}
  else{const md=mediaDur(c);let ne=endOf(o)+dt;const[a,sa]=snapTo(ne,drag.cands);if(sa!=null){ne=a;sn=sa}
    const nextS=P.clips.filter(x=>x.trackId===c.trackId&&x.id!==c.id&&x.start>=endOf(o)-1e-4).reduce((m,x)=>Math.min(m,x.start),Infinity);
    ne=clamp(ne,o.start+.1,Math.min(nextS,o.start+(md-o.in)/o.speed));c.out=o.in+(ne-o.start)*o.speed}
  const sl=$('#snapl');if(sl){sl.hidden=sn==null;if(sn!=null)sl.style.left=(HW+sn*UI.pps)+'px'}
  renderTimelineDrag(c)},'arrastrar clip'));
function renderTimelineDrag(c){const el=tli.querySelector(`.clip[data-clip="${c.id}"]`);const lane=tli.querySelector(`.lane[data-track="${c.trackId}"]`);if(!el||!lane){scheduleTL();return}
  if(el.parentElement!==lane)lane.appendChild(el);el.style.left=(c.start*UI.pps)+'px';el.style.width=Math.max(4,len(c)*UI.pps)+'px';el.classList.add('drag');el.classList.toggle('bad',overlaps(c.trackId,c.start,endOf(c),c.id));
  if(c.kind==='audio'){const m=M.get(c.mediaId);if(m&&m.wave)el.style.backgroundPosition=`${-c.in/c.speed*UI.pps}px 80%`}dirty=true}
function endDrag(){if(!drag)return;const d=drag;drag=null;const sl=$('#snapl');if(sl)sl.hidden=true;if(d.mode==='seek')return;const c=clipById(d.id);if(!c||!d.moved){scheduleTL();return}
  let moved='';if(d.mode==='m'){if(resolve(c))moved=' (sin espacio: se movió a '+trackOf(c.trackId).name+')';commit(`Clip movido a ${tc(c.start)} en ${trackOf(c.trackId).name}${moved}`)}
  else commit(`Clip recortado: ${fmtDur(len(c))} (${d.mode==='l'?'inicio':'final'})`)}
tli.addEventListener('pointerup',()=>safe(endDrag,'soltar'));tli.addEventListener('pointercancel',()=>safe(endDrag,'cancelar arrastre'));
tli.addEventListener('click',e=>safe(()=>{const b=e.target.closest('[data-tact]');if(!b)return;const tr=trackOf(b.closest('.row').dataset.track);if(!tr)return;const a=b.dataset.tact;
  if(a==='hide'){tr.hidden=!tr.hidden;commit(`${tr.hidden?'Ocultada':'Mostrada'} pista ${tr.name}`)}
  else if(a==='mute'){tr.muted=!tr.muted;commit(`${tr.muted?'Silenciada':'Con sonido'} pista ${tr.name}`)}
  else if(a==='lock'){tr.locked=!tr.locked;commit(`${tr.locked?'Bloqueada':'Desbloqueada'} pista ${tr.name}`)}
  else if(a==='del')delTrack(tr)},'botón de pista'));
async function delTrack(tr){const n=P.clips.filter(c=>c.trackId===tr.id).length;if(P.tracks.length<=1){toast('Debe quedar al menos una pista');return}
  if(n&&!await ask('Eliminar pista',`La pista "${tr.name}" tiene ${n} clip(s). Se eliminarán también.`,'Eliminar',true))return;
  P.clips=P.clips.filter(c=>c.trackId!==tr.id);P.tracks=P.tracks.filter(t=>t!==tr);if(tr.main){const v=P.tracks.find(t=>t.kind==='video');if(v)v.main=true}fixSel();commit('Pista eliminada: '+tr.name)}
tli.addEventListener('dblclick',e=>{const n=e.target.closest('[data-rename]');if(n){n.contentEditable='true';n.focus();document.getSelection().selectAllChildren(n);const done=()=>{n.removeEventListener('blur',done);const tr=trackOf(n.dataset.rename);const v=n.textContent.trim().slice(0,40);n.contentEditable='false';if(tr&&v&&v!==tr.name){tr.name=v;commit('Pista renombrada: '+v)}else renderTimeline()};n.addEventListener('blur',done);n.addEventListener('keydown',k=>{if(k.key==='Enter'){k.preventDefault();n.blur()}if(k.key==='Escape'){n.textContent=trackOf(n.dataset.rename).name;n.blur()}});return}
  const ce=e.target.closest('.clip');if(ce&&UI.tab!=='filters'&&window.innerWidth<900)document.body.classList.add('show-insp')});
tli.addEventListener('contextmenu',e=>{const ce=e.target.closest('.clip');if(!ce)return;e.preventDefault();select(ce.dataset.clip);const c=clipById(ce.dataset.clip);
  menu(e.clientX,e.clientY,[['split','split','Dividir en el cursor','S'],['dup','dup','Duplicar','Ctrl+D'],['copy','copy','Copiar','Ctrl+C'],['paste','paste','Pegar en el cursor','Ctrl+V'],c.kind==='video'?['detach','wave','Separar audio','']:null,['del','trash','Eliminar','Supr']])});
tls.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoomBy(e.deltaY<0?1.15:1/1.15)}},{passive:false});
/* soltar en la línea de tiempo */
tli.addEventListener('dragover',e=>{const lane=e.target.closest('.lane');if(!lane)return;e.preventDefault();e.stopPropagation();$$('.lane.dropok').forEach(l=>l!==lane&&l.classList.remove('dropok'));lane.classList.add('dropok')});
tli.addEventListener('dragleave',e=>{const lane=e.target.closest('.lane');if(lane&&!lane.contains(e.relatedTarget))lane.classList.remove('dropok')});
tli.addEventListener('drop',e=>safeA(async()=>{const lane=e.target.closest('.lane');$$('.lane.dropok').forEach(l=>l.classList.remove('dropok'));document.body.classList.remove('over-all');if(!lane)return;e.preventDefault();e.stopPropagation();
  const t=Math.max(0,laneTime(e)),tid=lane.dataset.track,dt=e.dataTransfer;const mid=dt.getData('text/x-montaje-media'),tp=dt.getData('text/x-montaje-text');
  if(mid){const m=M.get(mid);if(m)addMedia(m,{trackId:tid,start:t})}else if(tp){addText(tp,{trackId:tid,start:t})}
  else if(dt.files&&dt.files.length){const ms=await importFiles(dt.files);let s=t;for(const m of ms){const c=addMedia(m,{trackId:tid,start:s},true);if(c)s=endOf(c)}if(ms.length)commit(`Añadidos ${ms.length} medio(s) a la línea de tiempo`)}},'soltar en línea de tiempo'));

/* =================== acciones de edición =================== */
function select(id,keepTab){if(UI.sel===id)return;UI.sel=id;renderTimelineSel();renderInspector();renderHint();if(UI.tab==='filters'||UI.tab==='trans')renderPanel();dirty=true}
function renderTimelineSel(){$$('.clip.sel',tli).forEach(e=>e.classList.remove('sel'));if(UI.sel){const el=tli.querySelector(`.clip[data-clip="${UI.sel}"]`);el&&el.classList.add('sel')}}
function addMedia(m,opt={},silent){
  const c=clipDefaults(m.kind);c.mediaId=m.id;c.mediaName=m.name;c.out=m.kind==='image'?5:m.duration;
  if(opt.trackId){c.trackId=opt.trackId;c.start=opt.start||0;resolve(c)}
  else if(m.kind==='audio'){c.start=UI.t;c.trackId=findTrack(c)}
  else{const main=P.tracks.find(t=>t.main&&t.kind==='video')||P.tracks.find(t=>t.kind==='video');if(main){c.trackId=main.id;c.start=trackEnd(main.id);resolve(c)}else c.trackId=findTrack(c)}
  P.clips.push(c);UI.sel=c.id;if(!silent)commit(`Añadido "${m.name}" en ${tc(c.start)} (${trackOf(c.trackId).name})`);return c}
function parseSubs(txt){const cues=[];const blocks=String(txt).replace(/\r/g,'').replace(/^\uFEFF?WEBVTT.*?(\n\n|$)/s,'').split(/\n\n+/);
  const toS=(h,m,sec,ms)=>(+h)*3600+(+m)*60+(+sec)+(+(ms||0))/1000;
  for(const b of blocks){const lines=b.split('\n').filter(l=>l.trim()!=='');if(!lines.length)continue;let i=/^\d+$/.test(lines[0].trim())?1:0;
    const tm=/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/.exec(lines[i]||'')||/(\d{1,2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2})[,.](\d{1,3})/.exec(lines[i]||'');
    if(!tm){continue}let start,end;if(tm.length===9){start=toS(tm[1],tm[2],tm[3],tm[4]);end=toS(tm[5],tm[6],tm[7],tm[8])}else{start=toS(0,tm[1],tm[2],tm[3]);end=toS(0,tm[4],tm[5],tm[6])}
    const text=lines.slice(i+1).join('\n').replace(/<[^>]+>/g,'').replace(/\{[^}]*\}/g,'').trim();
    if(text&&end>start)cues.push({start,end,text})}
  cues.sort((a,b)=>a.start-b.start);return cues}
function importCues(cues,msg){
  if(!cues||!cues.length){toast('No encontré subtítulos con tiempos');return 0}
  if(cues.length>3000){toast('Demasiados subtítulos (máx. 3000)');return 0}
  const tr=addTrack('text',true);tr.name='Subtítulos';
  let n=0;for(let j=0;j<cues.length;j++){const q=cues[j],nxt=cues[j+1];let end=q.end;if(nxt&&end>nxt.start)end=nxt.start;const dur=Math.max(0.3,end-q.start);
    const c=clipDefaults('text');Object.assign(c.txt,{...TXP.sub[1],text:String(q.text).slice(0,500)});Object.assign(c,TXP.sub[2]);c.trackId=tr.id;c.start=Math.max(0,q.start);c.in=0;c.out=dur;c.animIn='none';c.animOut='none';P.clips.push(c);n++}
  commit(`Subtítulos: ${n} línea(s) en una pista nueva`);UI.sel=null;renderPanel();toast(msg||`Listo: ${n} subtítulos añadidos. Puedes editarlos o moverlos como cualquier texto.`);return n}
function importSubs(txt){const cues=parseSubs(txt);
  if(!cues.length){toast('No encontré subtítulos con tiempos (formato .srt o .vtt). Revisa que tenga las marcas de tiempo 00:00:00,000 --> 00:00:02,000');return 0}
  return importCues(cues)}
/* subtítulos automáticos del audio (Whisper offline, en esta PC) */
async function autoSubs(){
  const info=await D.subsInfo();
  if(!info.instalado){subsInstallHelp(info);return}
  const vids=P.clips.filter(c=>(c.kind==='video'||c.kind==='audio')&&M.get(c.mediaId)&&M.get(c.mediaId).hasAudio);
  if(!vids.length){toast('No hay ningún video o audio con sonido en la línea de tiempo');return}
  let c=clipById(UI.sel);if(!c||!vids.includes(c))c=vids.slice().sort((a,b)=>(b.out-b.in)-(a.out-a.in))[0];
  const m=M.get(c.mediaId);const box=document.createElement('div');box.className='upbox';box.setAttribute('role','status');
  box.innerHTML=`<b>Generando subtítulos…</b><span id="subn">Preparando…</span><div class="bar"><i style="width:0%"></i></div><button class="btn sm" id="subx2" style="margin-top:6px">Cancelar</button>`;
  document.body.appendChild(box);let done=false;
  const off=D.onSubProgress(d=>{if(done)return;if(d.nota)box.querySelector('#subn').textContent=d.nota;if(d.pct!=null){const b=box.querySelector('.bar i');if(b)b.style.width=d.pct+'%';box.querySelector('#subn').textContent=`Transcribiendo… ${d.pct}%`}});
  box.querySelector('#subx2').onclick=()=>{done=true;off();box.remove();toast('Cancelado (la transcripción puede seguir un momento en segundo plano)')};
  log('action',`Subtítulos automáticos de "${m.name}" (${info.modelo})`);
  const r=await D.subsAuto({path:m.path,in:c.in,dur:(c.out-c.in),speed:c.speed||1,lang:'es'});
  done=true;off();box.remove();
  if(!r||!r.ok){toast('No se pudieron generar: '+((r&&r.error)||'error'));return}
  const cues=parseSubs(r.srt);const sp=c.speed||1;for(const q of cues){q.start=c.start+q.start/sp;q.end=c.start+q.end/sp}
  importCues(cues,`Listo: ${cues.length} subtítulos de "${m.name}". Revísalos: el motor puede equivocarse en nombres o palabras poco claras.`)}
function subsInstallHelp(info){modal(`<header><h2>Activar subtítulos automáticos</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header>
  <div class="bd"><p style="margin:0 0 10px">Flasheo puede generar subtítulos del audio <b>en esta misma computadora, sin subir nada a internet</b>. Solo hay que instalar el motor una vez (son 2 archivos).</p>
  <ol style="margin:0 0 10px;padding-left:20px;line-height:1.7">
    <li>Abre la carpeta del programa y entra a la carpeta <b>whisper</b>.</li>
    <li>Descarga el programa <b>whisper-cli.exe</b> (de whisper.cpp, en GitHub) y ponlo ahí.</li>
    <li>Descarga un <b>modelo</b> en español, por ejemplo <b>ggml-small.bin</b> (~466 MB) o <b>ggml-base.bin</b> (~142 MB), y ponlo en la misma carpeta.</li>
    <li>Vuelve aquí y pulsa otra vez "Generar subtítulos automáticos".</li>
  </ol>
  <p class="note" style="margin:0">Si la PC del tribunal no deja descargar, baja los 2 archivos en otra computadora y pásalos por USB. El LÉEME del programa trae los enlaces exactos.</p></div>
  <footer><button class="btn pri" data-a="x">Entendido</button></footer>`).addEventListener('click',e=>{if(e.target.closest('[data-a=x]'))closeModal()})}
function openSubs(){const d=modal(`<header><h2>Importar subtítulos</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header>
  <div class="bd"><p style="margin:0 0 8px">Pega aquí el contenido de un archivo <b>.srt</b> o <b>.vtt</b>. Cada línea con su tiempo se convierte en un subtítulo en una pista nueva.</p>
  <textarea id="subx" class="lgi" style="width:100%;height:220px;resize:vertical;font-family:monospace;font-size:12.5px" placeholder="1&#10;00:00:01,000 --> 00:00:03,500&#10;Hola, bienvenidos al video&#10;&#10;2&#10;00:00:03,600 --> 00:00:06,000&#10;Hoy vamos a aprender..."></textarea>
  <p class="note" style="margin:8px 0 0">¿De dónde sacar el .srt? En YouTube Studio puedes descargar los subtítulos automáticos; o usa una web gratis de transcripción y pega el resultado.</p></div>
  <footer><button class="btn" data-a="x">Cancelar</button><button class="btn pri" data-a="go">Importar</button></footer>`);
  const ta=d.querySelector('#subx');setTimeout(()=>ta.focus(),30);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='x'){closeModal();return}
    if(b.dataset.a==='go'){const v=ta.value.trim();if(!v){toast('Pega el texto de los subtítulos');return}if(importSubs(v)>0)closeModal()}})}
function addText(key,opt={}){const p=TXP[key]||TXP.basic;const c=clipDefaults('text');Object.assign(c.txt,p[1]);Object.assign(c,p[2]);c.out=4;c.start=opt.start??UI.t;
  if(opt.trackId){c.trackId=opt.trackId;resolve(c)}else c.trackId=findTrack(c);P.clips.push(c);UI.sel=c.id;commit(`Texto añadido: "${p[0]}" en ${tc(c.start)}`);
  if(!UI.pro&&!M.size)toast('Escribe tu texto en el panel derecho')}
function selClip(msg){const c=clipById(UI.sel);if(!c&&msg)toast(msg);return c}
function splitAt(){let c=clipById(UI.sel);const t=UI.t;
  if(!c||!(t>c.start+.02&&t<endOf(c)-.02)){const under=P.clips.filter(x=>t>x.start+.02&&t<endOf(x)-.02&&!trackOf(x.trackId).locked);c=under.length===1?under[0]:(under.find(x=>trackOf(x.trackId).main)||null);if(!c){toast(under.length?'Selecciona qué clip dividir':'Coloca el cursor rojo sobre un clip para dividirlo');return}}
  if(trackOf(c.trackId).locked){toast('Esa pista está bloqueada');return}
  const cut=c.in+(t-c.start)*c.speed;const b=clone(c);b.id=uid('c');b.in=cut;b.start=t;b.animIn='none';b.afIn=0;c.out=cut;c.animOut='none';c.afOut=0;P.clips.push(b);UI.sel=b.id;commit(`Clip dividido en ${tc(t)}`)}
function delSel(){const c=selClip('Selecciona un clip para eliminarlo');if(!c)return;if(trackOf(c.trackId).locked){toast('Esa pista está bloqueada');return}const tr=trackOf(c.trackId),a=c.start,d=endOf(c)-c.start;P.clips=P.clips.filter(x=>x!==c);UI.sel=null;
  /* pista principal magnética: al borrar, lo que sigue se corre y no queda un hueco negro */
  if(tr&&tr.main&&d>0){const after=P.clips.filter(x=>x.trackId===tr.id&&x.start>=a-0.001);if(after.length){for(const x of after)x.start=Math.max(0,x.start-d);commit('Clip eliminado · hueco cerrado en la pista principal');return}}
  commit('Clip eliminado')}
function dupSel(){const c=selClip('Selecciona un clip para duplicarlo');if(!c)return;const d=clone(c);d.id=uid('c');d.start=endOf(c);resolve(d);P.clips.push(d);UI.sel=d.id;commit('Clip duplicado')}
function copySel(){const c=selClip('Selecciona un clip para copiarlo');if(!c)return;UI.clip=clone(c);toast('Clip copiado');log('action','Clip copiado')}
function paste(){if(!UI.clip){toast('No hay nada copiado');return}const d=clone(UI.clip);d.id=uid('c');d.start=UI.t;if(!trackOf(d.trackId))d.trackId=findTrack(d);else resolve(d);P.clips.push(d);UI.sel=d.id;commit(`Clip pegado en ${tc(UI.t)}`)}
function detach(){const c=selClip('Selecciona un clip de video');if(!c)return;if(c.kind!=='video'){toast('Solo los clips de video tienen audio que separar');return}if(c.volume===0){toast('Este clip ya no tiene audio activo');return}
  const a=clipDefaults('audio');Object.assign(a,{mediaId:c.mediaId,mediaName:c.mediaName,in:c.in,out:c.out,speed:c.speed,start:c.start,volume:c.volume,afIn:c.afIn,afOut:c.afOut});a.trackId=findTrack(a);c.volume=0;P.clips.push(a);commit(`Audio separado de "${c.mediaName}"`)}
/* Q / W: borrar a la izquierda / derecha del cursor en el clip seleccionado */
function trimTo(side){const c=selClip('Selecciona un clip');if(!c)return;const t=UI.t;if(!(t>c.start+.02&&t<endOf(c)-.02)){toast('Coloca el cursor dentro del clip');return}if(trackOf(c.trackId).locked){toast('Esa pista está bloqueada');return}
  const cut=c.in+(t-c.start)*c.speed;if(side==='l'){c.in=cut;c.start=t;commit(`Borrado a la izquierda del cursor (${tc(t)})`)}else{c.out=cut;commit(`Borrado a la derecha del cursor (${tc(t)})`)}}
function setZoom(pps,anchorT){const old=UI.pps;UI.pps=clamp(pps,4,500);const at=anchorT??UI.t;const sx=at*old-tls.scrollLeft;renderTimeline();tls.scrollLeft=at*UI.pps-sx;$('#zoom').value=Math.round(Math.log(UI.pps/4)/Math.log(500/4)*100)}
function zoomBy(f){setZoom(UI.pps*f)}
function fitZoom(){const d=Math.max(projDur(),5);setZoom((tls.clientWidth-HW-40)/d);tls.scrollLeft=0}
async function newProject(){if(P.clips.length&&!await ask('Proyecto nuevo','Se cerrará el proyecto actual. Los medios importados se quedan en la biblioteca. Guarda antes si lo necesitas (botón Guardar).','Crear nuevo'))return;pause();P=defaultProject();past=[];future=[];snap=JSON.stringify(P);UI.sel=null;UI.t=0;log('action','Proyecto nuevo creado');afterChange()}
async function openProject(file){try{const txt=await file.text();const p=validate(JSON.parse(txt));pause();P=p;past=[];future=[];snap=JSON.stringify(P);UI.sel=null;UI.t=0;
  const miss=new Set();for(const c of P.clips)if(c.kind!=='text'&&!M.has(c.mediaId)){const m=[...M.values()].find(x=>x.name===c.mediaName);if(m)c.mediaId=m.id;else miss.add(c.mediaName)}
  snap=JSON.stringify(P);log('action',`Proyecto abierto: "${P.name}" (${P.clips.length} clips)`);if(miss.size){log('warn',`Faltan ${miss.size} medio(s): ${[...miss].join(', ')}`);toast(`Faltan ${miss.size} medio(s). Impórtalos con el mismo nombre y se reconectan solos.`)}afterChange()}
  catch(e){log('error','No se pudo abrir el proyecto: '+e.message)}}
const slug=s=>(s||'proyecto').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'proyecto';
async function saveFile(name,data,label){
  try{if(window.claude&&typeof window.claude.use==='function'){const dl=await window.claude.use('downloads');if(dl){await dl.save({filename:name,data});log('action',`${label} guardado: ${name}`);return true}}}
  catch(e){if(e&&e.code==='declined'){log('warn',`${label}: descarga cancelada`);return false}if(e&&e.code==='rate_limited'){toast('Espera un momento y vuelve a intentarlo');return false}log('warn',`Descarga por la plataforma no disponible (${e&&(e.code||e.message)}); probando descarga directa`)}
  try{const blob=data instanceof Blob?data:new Blob([data],{type:'text/plain'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);log('action',`${label} descargado: ${name}`);return true}
  catch(e){log('error',`No se pudo descargar ${name}: ${e.message}`);return false}}
async function saveProjectDesk(saveAs){const json=JSON.stringify({app:'Montaje',version:VERSION,savedAt:new Date().toISOString(),project:P,library:libList()},null,1);
  try{const p=await D.projectSave({json,path:PROJ_PATH,name:P.name,saveAs:!!saveAs});if(p){PROJ_PATH=p;projDirty=false;updTitle();saveNow();toast('Proyecto guardado');log('action','Proyecto guardado: '+p)}}catch(e){log('error','No se pudo guardar el proyecto: '+e.message)}}
async function openProjectDesk(path){
  if(projDirty&&P.clips.length&&!await ask('Abrir proyecto','El proyecto actual tiene cambios sin guardar en archivo (el autoguardado sí los tiene). ¿Abrir otro de todos modos?','Abrir'))return;
  let r;try{r=await D.projectOpen(path);}catch(e){log('error','No se pudo leer el proyecto: '+e.message);return}if(!r)return;
  try{const j=JSON.parse(r.json);const proj=j.project||j;const lib=(Array.isArray(j.library)?j.library:[]).slice(0,2000).map(sanLib).filter(Boolean);const np=validate(proj);let miss=0,loaded=0;
    for(const e of lib){if(M.has(e.id))continue;const byPath=[...M.values()].find(m=>m.path===e.path);if(byPath){for(const c of np.clips)if(c.mediaId===e.id)c.mediaId=byPath.id;continue}
      if(e.path&&await D.exists(e.path)){try{await loadMediaDesk(null,e.id,e);loaded++}catch(err){miss++;log('warn',`No se pudo cargar "${e.name}": ${err.message}`)}}else{miss++;log('warn',`Falta el archivo "${e.name}" (${e.path||'sin ruta'})`)}}
    for(const c of np.clips)if(c.kind!=='text'&&!M.has(c.mediaId)){const m=[...M.values()].find(x=>x.name===c.mediaName);if(m)c.mediaId=m.id}
    pause();P=np;past=[];future=[];snap=JSON.stringify(P);UI.sel=null;UI.t=0;PROJ_PATH=/\.montaje$/i.test(r.path)?r.path:null;projDirty=false;
    log('action',`Proyecto abierto: "${P.name}" (${P.clips.length} clips, ${loaded} medios cargados)`,r.path);
    if(miss)toast(`Faltan ${miss} archivo(s). Impórtalos (mismo nombre) y se reconectan solos.`);afterChange();projDirty=false;updTitle()}
  catch(e){log('error','El archivo no es un proyecto válido: '+e.message)}}
function saveProject(){if(D)return saveProjectDesk(false);saveNow();const data=JSON.stringify({app:'Montaje',version:VERSION,savedAt:new Date().toISOString(),...P,media:[...M.values()].map(m=>({id:m.id,name:m.name,kind:m.kind}))},null,1);saveFile(slug(P.name)+'.montaje.json',data,'Proyecto')}
function logText(){return[`Flasheo ${VERSION} — registro de eventos`,`Exportado: ${new Date().toISOString()}`,`Navegador: ${navigator.userAgent}`,`Proyecto: "${P.name}" · ${P.ratio} · ${P.fps} fps · ${P.clips.length} clips · ${M.size} medios · duración ${fmtDur(projDur())}`,'—'.repeat(40),...LOG.map(e=>`${e.t} [${e.level.toUpperCase()}]${e.prev?' (sesión anterior)':''} ${e.msg}${e.data?' | '+e.data:''}`)].join('\n')}

/* temas */
const TEMAS=[['montaje','Flasheo','Azul pizarra con rosa y azul. El diseño oficial.',['#0F172A','#192134','#EC4899']],
  ['oscuro','Grafito','Gris neutro. El más fiel para juzgar colores.',['#0f1012','#1f2024','#ff5b4f']],
  ['medianoche','Medianoche','Azul profundo con acento cian.',['#0b1020','#161f3d','#4cc9f0']],
  ['neon','Neón','Negro violeta con brillo magenta.',['#09090f','#171723','#c86bfa']],
  ['aurora','Aurora','Verde bosque con acento menta.',['#0b1411','#162420','#2ee6a6']],
  ['atardecer','Atardecer','Cálido, acento naranja.',['#141012','#231b1f','#ff9f43']],
  ['contraste','Alto contraste','Negro y blanco puros, acento amarillo. Para ver mejor.',['#000','#0b0b0b','#ffd400']],
  ['claro','Claro','Para oficinas muy iluminadas.',['#e9e9ec','#ffffff','#ff5b4f']],
  ['sistema','Como Windows','Sigue el modo claro/oscuro del sistema.',['#e9e9ec','#17181b','#ff5b4f']]];
function applyTheme(t){if(!TEMAS.some(x=>x[0]===t))t='montaje';const r=document.documentElement;if(t==='sistema')delete r.dataset.tema;else r.dataset.tema=t;try{localStorage.setItem('montaje.tema',t)}catch(_){}return t}
let TEMA=(()=>{try{if(!localStorage.getItem('montaje.tema.v2')){localStorage.setItem('montaje.tema.v2','1');if(localStorage.getItem('montaje.tema')==='oscuro')return'montaje'}return localStorage.getItem('montaje.tema')||'montaje'}catch(_){return'montaje'}})();TEMA=applyTheme(TEMA);
function themePicker(){const d=modal(`<header><h2>Tema</h2><button class="tb ic" data-a="x" aria-label="Cerrar">${ic('x')}</button></header><div class="bd"><div class="themes">${TEMAS.map(([k,n,dsc,[a,b,c]])=>`<button class="theme${TEMA===k?' on':''}" data-tema="${k}" aria-pressed="${TEMA===k}"><div class="pv" style="background:${a}"><i style="background:${b}"></i><div><i style="background:${b}"></i><i style="background:${c}"></i></div></div><b>${n}</b><small>${dsc}</small></button>`).join('')}</div><p class="note" style="margin:0">El tema solo cambia la interfaz; no afecta al video exportado.</p></div><footer><button class="btn pri" data-a="x">Listo</button></footer>`);
  d.addEventListener('click',e=>{const b=e.target.closest('.theme[data-tema]');if(b){TEMA=applyTheme(b.dataset.tema);d.querySelectorAll('.theme').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});log('action',`Tema: ${b.querySelector('b').textContent}`);sizeCanvas()}else if(e.target.closest('[data-a=x]'))closeModal()})}
const ACT={theme:()=>themePicker(),
  play:toggle,home:()=>seek(0),end:()=>seek(projDur()),prevf:()=>seek(UI.t-1/P.fps),nextf:()=>seek(UI.t+1/P.fps),
  split:splitAt,del:delSel,dup:dupSel,copy:copySel,paste,detach,undo,redo,
  snap:()=>{UI.snap=!UI.snap;$('#bSnap').classList.toggle('on',UI.snap);log('info','Imán '+(UI.snap?'activado':'desactivado'))},
  zin:()=>zoomBy(1.3),zout:()=>zoomBy(1/1.3),fit:fitZoom,
  addtrack:()=>{const b=$('[data-act=addtrack]').getBoundingClientRect();menu(b.left,b.top-140,[['tv','film','Pista de video',''],['tt','text','Pista de texto',''],['ta','music','Pista de audio','']])},
  tv:()=>addTrack('video'),tt:()=>addTrack('text'),ta:()=>addTrack('audio'),
  new:newProject,open:()=>D?openProjectDesk():$('#projIn').click(),saveproj:saveProject,saveas:()=>D?saveProjectDesk(true):saveProject(),trimL:()=>trimTo('l'),clearprox:async()=>{if(!await ask('Borrar copias de vista previa','Se borran las copias que la app creó para ver videos HEVC/ProRes. Tus archivos originales no se tocan. Se volverán a crear si hacen falta.','Borrar'))return;const n=await D.clearProxies();for(const m of M.values())if(m.proxy){m.proxy=null;dropElsFor(m.id)}scheduleSave();log('action',`Copias de vista previa borradas (${n})`);toast(`${n} copia(s) borradas`)},trimR:()=>trimTo('r'),import:()=>LIGERO?importPaths():$('#fileIn').click(),
  export:openExport,help:openHelp,donar:openDonate,
  fs:()=>{const s=$('#stage');(document.fullscreenElement?document.exitFullscreen():s.requestFullscreen()).catch(e=>log('warn','Pantalla completa no disponible aquí',e.message))},
  panel:()=>{document.body.classList.toggle('show-panel');document.body.classList.remove('show-insp')},insp:()=>{document.body.classList.toggle('show-insp');document.body.classList.remove('show-panel')}};
function act(n){if(UI.exporting&&n!=='play')return;const f=ACT[n];if(f)safe(()=>{const r=f();r&&r.catch&&r.catch(e=>log('error',`Falló "${n}": ${e.message}`))},n)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.closest('#ov'))act(b.dataset.act);const mb=e.target.closest('[data-mode]');if(mb)setMode(mb.dataset.mode==='pro');if(!e.target.closest('#menu'))hideMenu()});

/* =================== vista previa: mover/escalar =================== */
let pd=null;
function cvPt(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*cv.width,(e.clientY-r.top)/r.height*cv.height,r]}
function inBB(b,x,y){const dx=x-b.cx,dy=y-b.cy,c=Math.cos(-b.r),s=Math.sin(-b.r),lx=dx*c-dy*s,ly=dx*s+dy*c;return Math.abs(lx)<=b.w/2&&Math.abs(ly)<=b.h/2}
function nearCorner(b,x,y){const th=cv.width/60;for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const c=Math.cos(b.r),s=Math.sin(b.r),hx=sx*b.w/2,hy=sy*b.h/2;const X=b.cx+hx*c-hy*s,Y=b.cy+hx*s+hy*c;if(Math.hypot(X-x,Y-y)<th)return true}return false}
cv.addEventListener('pointerdown',e=>safe(()=>{if(UI.exporting||e.button!==0)return;const[x,y,r]=cvPt(e);let c=clipById(UI.sel),b=c&&BB.get(c.id);
  if(!(b&&(inBB(b,x,y)||nearCorner(b,x,y)))){const order=[...BB.entries()].reverse();const hit=order.find(([,bb])=>inBB(bb,x,y));if(!hit){if(UI.sel)select(null);return}select(hit[0]);c=clipById(hit[0]);b=hit[1]}
  if(trackOf(c.trackId).locked){toast('Esa pista está bloqueada');return}
  pd={id:c.id,mode:nearCorner(b,x,y)?'s':'m',x0:e.clientX,y0:e.clientY,ox:c.x,oy:c.y,os:c.scale,d0:Math.hypot(x-b.cx,y-b.cy),cx:b.cx,cy:b.cy,rw:r.width,rh:r.height,moved:false};cv.setPointerCapture(e.pointerId)},'vista previa'));
cv.addEventListener('pointermove',e=>{if(!pd){const[x,y]=cvPt(e);const b=BB.get(UI.sel);cv.classList.toggle('grab',!!(b&&inBB(b,x,y)));cv.style.cursor=b&&nearCorner(b,x,y)?'nwse-resize':'';return}
  const c=clipById(pd.id);if(!c)return;pd.moved=true;
  if(pd.mode==='m'){let nx=pd.ox+(e.clientX-pd.x0)/pd.rw,ny=pd.oy+(e.clientY-pd.y0)/pd.rh;UI.guide.x=Math.abs(nx)<.012;UI.guide.y=Math.abs(ny)<.012;if(UI.guide.x)nx=0;if(UI.guide.y)ny=0;c.x=rnd(nx,4);c.y=rnd(ny,4)}
  else{const[x,y]=cvPt(e);c.scale=rnd(clamp(pd.os*Math.hypot(x-pd.cx,y-pd.cy)/Math.max(1,pd.d0),.05,10),3)}dirty=true;syncInspVals()});
cv.addEventListener('pointerup',()=>{if(!pd)return;const d=pd;pd=null;UI.guide.x=UI.guide.y=false;dirty=true;if(d.moved){const c=clipById(d.id);commit(d.mode==='m'?`Posición ajustada (${Math.round(c.x*100)}%, ${Math.round(c.y*100)}%)`:`Escala ajustada a ${Math.round(c.scale*100)}%`)}});
let wheelT=0;cv.addEventListener('wheel',e=>{const c=clipById(UI.sel);if(!c||!BB.has(c.id))return;e.preventDefault();c.scale=rnd(clamp(c.scale*(e.deltaY<0?1.05:1/1.05),.05,10),3);dirty=true;syncInspVals();clearTimeout(wheelT);wheelT=setTimeout(()=>commit(`Escala ajustada a ${Math.round(c.scale*100)}%`),450)},{passive:false});
function sizeCanvas(){const[bw,bh]=RATIOS[P.ratio];const cw=Math.round(bw*UI.quality),ch=Math.round(bh*UI.quality);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}const box=$('#stage').getBoundingClientRect();const s=Math.max(.05,Math.min((box.width-28)/bw,(box.height-28)/bh));cv.style.width=Math.floor(bw*s)+'px';cv.style.height=Math.floor(bh*s)+'px';dirty=true}
new ResizeObserver(()=>{sizeCanvas();scheduleTL()}).observe($('#stage'));

/* =================== panel izquierdo =================== */
const panel=$('#panel');
function renderPanel(){const t=UI.tab;$$('.rail [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));let h='';
  if(t==='media'||t==='audio'){const list=[...M.values()].filter(m=>t==='audio'?m.kind==='audio':m.kind!=='audio');
    h=`<div class="ph"><h2>${t==='audio'?'Audio':'Medios'}</h2><span class="note" style="margin:0">${list.length}</span></div><div class="pb"><button class="imp" data-act="import">${ic('import')}Importar ${t==='audio'?'audio':'medios'}</button>
    ${list.length?'':`<div class="drop" id="drop"><b>Arrastra archivos aquí</b>${t==='audio'?'MP3, WAV, M4A, OGG':'Videos MP4, WebM, MOV · Fotos JPG, PNG, WebP · Audio'}<br>Tus archivos no salen de tu computadora.</div>`}
    <div class="mgrid">${list.map(mediaCard).join('')}</div>${list.length?`<p class="note">Arrastra a una pista, pulsa <b>+</b> o haz doble clic para añadir.</p>`:''}</div>`}
  else if(t==='text'){h=`<div class="ph"><h2>Texto</h2></div><div class="pb"><div class="cards">${Object.entries(TXP).map(([k,[n,s]])=>{const x={...TX0,...s};return`<button class="card" data-txp="${k}" draggable="true" title="Clic para añadir en el cursor, o arrastra a una pista"><div class="cv" style="font-family:'${x.font}',sans-serif;font-weight:${x.weight};${x.italic?'font-style:italic;':''}color:${x.color};font-size:${clamp(x.size/5,12,26)}px;${x.stroke?`-webkit-text-stroke:1px ${x.strokeColor};`:''}"><span style="${x.bg?`background:${x.bgColor};padding:2px 6px;border-radius:3px;`:''}white-space:pre-line;text-align:${x.align};line-height:1.1">${esc(x.text.split('\n')[0])}</span></div><div class="cn">${n}</div></button>`}).join('')}</div><button class="wide pri" data-act="autosubs" style="margin-top:4px">${ic('cmd')}Generar subtítulos automáticos (del audio)</button><button class="wide" data-act="subs" style="margin-top:4px">${ic('text')}Importar subtítulos (.srt / .vtt)</button><p class="note">El texto se añade en la posición del cursor rojo. Los subtítulos los puedes sacar gratis de YouTube o de una web de subtítulos y pegarlos aquí.</p></div>`}
  else if(t==='filters'){const c=clipById(UI.sel);const ok=c&&(c.kind==='video'||c.kind==='image');const th=ok&&M.get(c.mediaId)?.thumb;
    h=`<div class="ph"><h2>Filtros</h2></div><div class="pb">${ok?'':`<div class="sel-note">Selecciona un clip de video o imagen para aplicar un filtro.</div>`}<div class="cards">${Object.entries(FP).map(([k,[n,f]])=>{const ff={...F0,...f};const on=ok&&Object.keys(F0).every(x=>c.f[x]===ff[x]);return`<button class="card" data-fp="${k}" ${ok?'':'disabled'} style="${on?'border-color:var(--acc)':''}"><div class="cv fcv" style="${th?`background-image:url('${esc(th)}');`:'background:linear-gradient(135deg,#d9785f,#3e6e8e);'}filter:${filt(ff,120)}"></div><div class="cn">${n}${on?` <svg class="i" style="width:13px;height:13px;vertical-align:-2px"><use href="#i-check"/></svg>`:''}</div></button>`}).join('')}</div><p class="note">Afina brillo, contraste, color y viñeta en el panel derecho.</p></div>`}
  else if(t==='trans'){const c=clipById(UI.sel);const side=UI.animSide||'in';
    const cur=c?(side==='in'?c.animIn:side==='out'?c.animOut:null):null;
    const list=side==='both'?TP.filter(x=>x[0]!=='fadein').map(([k,n,ai,ao,a])=>({k,n,a,on:c&&c.animIn===ai&&c.animOut===ao&&k!=='none'})):[['none','Ninguna'],...ANIMS.filter(x=>x[0]!=='none'),...(side==='in'&&c&&c.kind==='text'?[['type','Máquina de escribir']]:[])].map(([k,n])=>({k,n:n.replace(/ [←→↑↓]$/,''),dir:(n.match(/[←→↑↓]$/)||[''])[0],a:AN_PV[k]||'',on:cur===k}));
    h=`<div class="ph"><h2>Animar</h2></div><div class="pb">${c?`<div class="anstate"><span>Entrada: <b>${esc(anName(c.animIn))}</b></span><span>Salida: <b>${esc(anName(c.animOut))}</b></span></div>`:`<div class="sel-note">Selecciona un clip para darle entrada o salida.</div>`}
    <div class="aseg" role="tablist" aria-label="Qué animar">${[['in','Entrada'],['out','Salida'],['both','Ambas']].map(([k,n])=>`<button role="tab" data-aside="${k}" class="${side===k?'on':''}" aria-selected="${side===k}">${n}</button>`).join('')}</div>
    <div class="cards">${list.map(x=>`<button class="card${x.on?' on':''}" data-an="${side}|${x.k}" ${c?'':'disabled'} aria-pressed="${!!x.on}"><div class="cv">${x.k==='none'?ic('x'):`<span class="tp${side==='out'?' rev':''}" style="animation-name:${x.a}"></span>`}</div><div class="cn">${esc(x.n)}${x.dir?' '+x.dir:''}</div></button>`).join('')}</div>
    <p class="note">${side==='in'?'Solo cambia cómo <b>aparece</b> el clip; la salida queda igual.':side==='out'?'Solo cambia cómo <b>desaparece</b> el clip; la entrada queda igual.':'Aplica una entrada y una salida que combinan.'} La duración se ajusta en el panel derecho.</p></div>`}
  else if(t==='log'){h=`<div class="ph"><h2>Registro</h2></div><div class="pb"><div class="lgbar">${[['all','Todo'],['action','Acciones'],['problems','Problemas'],['error','Errores']].map(([k,n])=>`<button class="chip${UI.logF===k?' on':''}" data-lf="${k}">${n}</button>`).join('')}</div>
    <div class="lgbar"><button class="chip" data-lg="dl">${'Descargar .txt'}</button><button class="chip" data-lg="copy">Copiar</button><button class="chip" data-lg="clear">Limpiar</button>${D?'<button class="chip" data-lg="folder">Abrir carpeta de registros</button>':''}</div><ul class="lglist" id="lglist"></ul><p class="note">Se guardan los últimos 1000 eventos en este navegador, incluso si la página se cierra o falla. Si algo sale mal, descarga el registro y compártelo.</p></div>`}
  panel.innerHTML=h;if(t==='log')renderLog()}
function mediaCard(m){const used=P.clips.some(c=>c.mediaId===m.id);return`<div class="mcard" draggable="true" data-media="${esc(m.id)}" title="${esc(m.name)}${m.w?` · ${m.w}×${m.h}`:''}"><div class="mthumb${m.kind==='audio'?' aud':''}" style="${m.kind==='audio'?(m.wave?`background-image:url('${esc(m.wave)}')`:''):(m.thumb?`background-image:url('${esc(m.thumb)}')`:'')}">${used?'<span class="mused">En uso</span>':''}<span class="mdur">${m.kind==='image'?'Foto':fmtDur(m.duration)}</span><button class="madd" data-add="${esc(m.id)}" title="Añadir a la línea de tiempo">${ic('plus')}</button></div><div class="mname">${ic(KIND_IC[m.kind])}<span>${esc(m.name)}</span></div><button class="mdel" data-delm="${esc(m.id)}" title="Quitar de la biblioteca">${ic('x')}</button></div>`}
let logQ=false;function renderLogSoon(){if(logQ)return;logQ=true;requestAnimationFrame(()=>{logQ=false;renderLog()})}
function renderLog(){const l=$('#lglist');if(!l)return;const f=UI.logF;const rows=LOG.filter(e=>f==='all'||e.level===f||(f==='problems'&&(e.level==='warn'||e.level==='error'))).slice(-400);let lastPrev=null,h='';
  for(const e of rows){if(lastPrev===true&&!e.prev)h+='<li class="lgsep">— sesión actual —</li>';lastPrev=!!e.prev;h+=`<li class="lg-${e.level}${e.prev?' prev':''}"><time>${e.t.slice(11,19)}</time><b>${LV[e.level]||'•'}</b><span>${esc(e.msg)}${e.data?`<small>${esc(e.data)}</small>`:''}</span></li>`}
  l.innerHTML=h||'<li class="lgsep">Sin eventos</li>';const pb=l.closest('.pb');if(pb)pb.scrollTop=pb.scrollHeight}
$('.rail').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;UI.tab=b.dataset.tab;if(UI.tab==='log'){errCount=0;$('#errBadge').hidden=true}renderPanel();if(window.innerWidth<900)document.body.classList.add('show-panel')});
panel.addEventListener('click',e=>safeA(async()=>{const t=e.target;
  const add=t.closest('[data-add]');if(add){const m=M.get(add.dataset.add);if(m)addMedia(m);return}
  const dm=t.closest('[data-delm]');if(dm){await removeMedia(dm.dataset.delm);return}
  const tx=t.closest('[data-txp]');if(tx){addText(tx.dataset.txp);return}
  const fp=t.closest('[data-fp]');if(fp){const c=clipById(UI.sel);if(!c)return;c.f={...F0,...FP[fp.dataset.fp][1]};commit(`Filtro "${FP[fp.dataset.fp][0]}" aplicado`);return}
  const as=t.closest('[data-aside]');if(as){UI.animSide=as.dataset.aside;renderPanel();return}
  const an=t.closest('[data-an]');if(an){const c=clipById(UI.sel);if(!c)return;const[side,k]=an.dataset.an.split('|');const L=len(c);
    if(side==='both'){const p=TP.find(x=>x[0]===k);if(!p)return;if(p[2]==='type'&&c.kind!=='text'){toast('"Máquina de escribir" solo funciona con textos');return}c.animIn=p[2];c.animOut=p[3];c.animInDur=Math.min(c.animInDur||.5,L/2);c.animOutDur=Math.min(c.animOutDur||.5,L/2);if(p[2]==='type')c.animInDur=Math.min(1.5,L*.6);commit(`Animación "${p[1]}" aplicada`);renderPanel();return}
    if(k==='type'&&c.kind!=='text'){toast('"Máquina de escribir" solo funciona con textos');return}
    if(side==='in'){c.animIn=k;c.animInDur=k==='type'?Math.min(1.5,L*.6):Math.min(c.animInDur||.5,L/2)}else{c.animOut=k;c.animOutDur=Math.min(c.animOutDur||.5,L/2)}
    commit(`${side==='in'?'Entrada':'Salida'}: ${anName(k)}`);renderPanel();return}
  const tp=t.closest('[data-tp]');if(tp){const c=clipById(UI.sel);if(!c)return;const p=TP.find(x=>x[0]===tp.dataset.tp);if(p[2]==='type'&&c.kind!=='text'){toast('"Máquina de escribir" solo funciona con textos');return}c.animIn=p[2];c.animOut=p[3];const L=len(c);c.animInDur=Math.min(c.animInDur||.5,L/2);c.animOutDur=Math.min(c.animOutDur||.5,L/2);if(p[2]==='type')c.animInDur=Math.min(1.5,L*.6);commit(`Animación "${p[1]}" aplicada`);return}
  const lf=t.closest('[data-lf]');if(lf){UI.logF=lf.dataset.lf;renderPanel();return}
  const lg=t.closest('[data-lg]');if(lg){const a=lg.dataset.lg;if(a==='folder'){D.openLogFolder();return}if(a==='dl')await saveFile(`montaje-registro-${new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')}.txt`,logText(),'Registro');else if(a==='copy'){try{await navigator.clipboard.writeText(logText());toast('Registro copiado')}catch(err){log('warn','No se pudo copiar al portapapeles',err.message)}}else if(a==='clear'){if(await ask('Limpiar registro','Se borrarán todos los eventos guardados.','Limpiar',true)){LOG.length=0;try{localStorage.removeItem(LOGKEY)}catch(_){}log('info','Registro limpiado');renderLog()}}}},'panel'));
panel.addEventListener('dblclick',e=>{const mc=e.target.closest('[data-media]');if(mc&&!e.target.closest('button')){const m=M.get(mc.dataset.media);m&&addMedia(m)}});
panel.addEventListener('dragstart',e=>{const mc=e.target.closest('[data-media]');const tx=e.target.closest('[data-txp]');if(mc){e.dataTransfer.setData('text/x-montaje-media',mc.dataset.media);e.dataTransfer.effectAllowed='copy'}else if(tx){e.dataTransfer.setData('text/x-montaje-text',tx.dataset.txp);e.dataTransfer.effectAllowed='copy'}});

/* =================== inspector =================== */
const insp=$('#insp');
function tgt(){return clipById(UI.sel)||P}
function sec(id,title,icon,body,pro){const col=UI.col.has(id);return`<section class="sec${col?' col':''}${pro?' pro-only':''}" data-sec="${id}"><button class="sec-h" data-tog="${id}">${ic(icon)}<span>${title}</span>${ic('chev')}</button><div class="sec-b">${body}</div></section>`}
function R(label,p,min,max,step,mul=1,unit='',def,pro){const v=(+getP(tgt(),p)||0)*mul;return`<div class="ctl${pro?' pro-only':''}"><label for="r-${p}">${label}</label><div class="ctl-r"><input id="r-${p}" type="range" data-p="${p}" data-mul="${mul}" data-l="${label}" min="${min}" max="${max}" step="${step}" value="${v}"><input class="num" type="number" data-p="${p}" data-mul="${mul}" data-l="${label}" step="${step}" value="${rnd(v,2)}" aria-label="${label}"><span class="unit">${unit}</span>${def!==undefined?`<button class="rst" data-rst="${p}" data-def="${def}" title="Restablecer">${ic('reset')}</button>`:'<span style="width:24px"></span>'}</div></div>`}
function SEL(label,p,opts,pro){const v=getP(tgt(),p);return`<div class="ctl${pro?' pro-only':''}"><label>${label}</label><select class="inp" data-p="${p}" data-l="${label}">${opts.map(([k,n])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${n}</option>`).join('')}</select></div>`}
function COL(label,p){return`<div class="ctl"><label>${label}</label><input type="color" data-p="${p}" data-l="${label}" value="${esc(getP(tgt(),p))}"></div>`}
function CHK(label,p,pro){return`<label class="chk${pro?' pro-only':''}"><input type="checkbox" data-p="${p}" data-l="${label}"${getP(tgt(),p)?' checked':''}>${label}</label>`}
function renderInspector(){const c=clipById(UI.sel);let h;
  if(!c){const d=projDur();
    h=`<div class="ih"><h2>Proyecto</h2><span class="kind k-proj">Ajustes</span></div>
    ${sec('p-fmt','Formato','film',`<div class="chips">${Object.entries(RATIOS).map(([k,v])=>`<button data-ratio="${k}" class="${P.ratio===k?'on':''}" title="${v[2]}">${k}</button>`).join('')}</div><p class="note" style="margin:0">${RATIOS[P.ratio][2]} · ${RATIOS[P.ratio][0]}×${RATIOS[P.ratio][1]}</p>
      ${SEL('Fondo','bgMode',[['color','Color sólido'],['blur','Desenfocado']])}${COL('Color de fondo','bg')}${SEL('Cuadros por segundo','fps',[[24,'24 fps (cine)'],[25,'25 fps'],[30,'30 fps (redes)'],[60,'60 fps (fluido)']],true)}`)}
    ${sec('p-prev','Vista previa','eye',`<div class="chips">${[[.33,'Rápida'],[.5,'Media'],[1,'Completa']].map(([q,n])=>`<button data-q="${q}" class="${UI.quality===q?'on':''}">${n}</button>`).join('')}</div><p class="note" style="margin:0">Baja la calidad si la reproducción va lenta. No afecta la exportación.</p>`)}
    ${D?sec('p-priv','Privacidad','lock',`<p class="note" style="margin:0">La app no envía nada a internet. Las copias de vista previa (videos HEVC/ProRes) se guardan en tu PC.</p><button class="wide" data-act="clearprox">${ic('trash')}Borrar copias de vista previa</button>`):''}
    ${sec('p-info','Resumen','info',`<dl class="kv"><dt>Duración</dt><dd>${fmtDur(d)}</dd><dt>Clips</dt><dd>${P.clips.length}</dd><dt>Pistas</dt><dd>${P.tracks.length}</dd><dt>Medios</dt><dd>${M.size}</dd><dt>Autoguardado</dt><dd>${DB?'activo en este navegador':'no disponible'}</dd></dl>`)}
    <div style="padding:14px" class="guided-tip"><div class="tip"><b>Consejo:</b> selecciona un clip en la línea de tiempo para ver sus propiedades: tamaño, posición, color, velocidad, volumen y animación. ${UI.pro?'':'Cambia a <b>Pro</b> arriba para ver todos los controles.'}</div></div>`}
  else{const m=M.get(c.mediaId);const kn={video:'Video',image:'Imagen',text:'Texto',audio:'Audio'}[c.kind];const vis=c.kind!=='audio';
    h=`<div class="ih"><h2 title="${esc(m?m.name:'')}">${esc(c.kind==='text'?(c.txt.text||'Texto').split('\n')[0]:(m?m.name:c.mediaName||'Falta el medio'))}</h2><span class="kind k-${c.kind}">${kn}</span></div>`;
    if(c.kind==='text')h+=sec('c-txt','Texto','text',`<textarea class="inp" data-p="txt.text" data-l="Texto" spellcheck="true">${esc(c.txt.text)}</textarea>
      <div class="row2">${SEL('Fuente','txt.font',FONTS.map(f=>[f,f]))}${SEL('Grosor','txt.weight',[[400,'Normal'],[600,'Semi'],[700,'Negrita'],[900,'Extra']])}</div>
      ${R('Tamaño','txt.size',12,400,1,1,'',80)}
      <div class="ctl"><span class="lbl">Alineación</span><div class="chips">${[['left','Izquierda'],['center','Centro'],['right','Derecha']].map(([k,n])=>`<button data-align="${k}" class="${c.txt.align===k?'on':''}">${n}</button>`).join('')}</div></div>
      <div class="chips swatches">${['#ffffff','#000000','#ff5b4f','#ffd84d','#2fbf71','#3a86ff','#8338ec','#ff006e','#d4a24c','#0d2340'].map(col=>`<button data-tcol="${col}" style="background:${col}" title="Color ${col}" aria-label="Color ${col}"></button>`).join('')}</div>
      <div class="row2">${COL('Color','txt.color')}${COL('Contorno','txt.strokeColor')}</div>${R('Grosor del contorno','txt.stroke',0,20,.5,1,'',0)}
      ${CHK('Cursiva','txt.italic')}${CHK('Sombra','txt.shadow')}${CHK('Caja de fondo','txt.bg')}
      ${c.txt.bg?`<div class="row2">${COL('Color de caja','txt.bgColor')}<div></div></div>${R('Opacidad de caja','txt.bgA',0,100,1,100,'%',55)}`:''}`);
    if(vis)h+=sec('c-basic','Básico','move',`<div class="ctl"><span class="lbl">Colocar en el lienzo</span><div class="pos9">${[-1,0,1].flatMap(r=>[-1,0,1].map(q=>`<button data-pos="${q},${r}" title="${['Arriba','Centro','Abajo'][r+1]} ${['izquierda','centro','derecha'][q+1]}"></button>`)).join('')}</div></div>${R('Escala','scale',5,400,1,100,'%',100)}${R('Posición X','x',-100,100,.5,100,'%',0)}${R('Posición Y','y',-100,100,.5,100,'%',0)}${R('Opacidad','opacity',0,100,1,100,'%',100)}${R('Rotación','rot',-180,180,1,1,'°',0,true)}
      ${c.kind!=='text'?`${SEL('Encuadre','fit',[['contain','Encajar (ver todo)'],['cover','Rellenar (recortar bordes)']])}${CHK('Voltear horizontal','flip',true)}`:''}<p class="note" style="margin:0">También puedes arrastrar el elemento en la vista previa, usar la rueda del ratón para escalar o tirar de las esquinas.</p>`);
    if(c.kind==='video'||c.kind==='image')h+=sec('c-color','Ajustes de color','color',`${R('Brillo','f.bright',0,200,1,100,'%',100)}${R('Contraste','f.contrast',0,200,1,100,'%',100)}${R('Saturación','f.sat',0,300,1,100,'%',100)}${R('Tono','f.hue',-180,180,1,1,'°',0,true)}${R('Blanco y negro','f.gray',0,100,1,100,'%',0)}${R('Sepia','f.sepia',0,100,1,100,'%',0,true)}${R('Desenfoque','f.blur',0,30,.5,1,'',0)}${R('Viñeta','f.vig',0,100,1,100,'%',0)}<div class="subh">Mejorar imagen</div>${R('Reducir ruido (grano)','f.vdenoise',0,100,1,100,'%',0)}${R('Nitidez / subir calidad','f.sharp',0,100,1,100,'%',0)}${R('Suavizar rostro','f.smooth',0,100,1,100,'%',0)}${HAS_FILTER?'':'<p class="note">Tu navegador no aplica filtros de color en la vista previa. Usa Chrome o Edge.</p>'}`);
    if(c.kind==='video'||c.kind==='audio')h+=sec('c-speed','Velocidad','speed',`<div class="chips">${[.25,.5,.75,1,1.5,2,3,4].map(s=>`<button data-speed="${s}" class="${c.speed===s?'on':''}">${s}x</button>`).join('')}</div>${R('Velocidad exacta','speed',.1,8,.05,1,'x',1,true)}<p class="note" style="margin:0">El tono de la voz se conserva al cambiar la velocidad.</p>`);
    if(c.kind==='video'||c.kind==='audio')h+=sec('c-audio','Audio','vol',`${R('Volumen','volume',0,200,1,100,'%',100)}${R('Subir al inicio','afIn',0,10,.1,1,'s',0)}${R('Bajar al final','afOut',0,10,.1,1,'s',0)}<div class="subh">Limpiar audio</div>${R('Reducir ruido de fondo','aDenoise',0,100,1,100,'%',0)}${CHK('Quitar saturación (audio recortado)','aDeclip',true)}${c.kind==='video'?`<button class="wide" data-act="detach">${ic('wave')}Separar audio a su propia pista</button>`:''}`);
    if(vis)h+=sec('c-anim','Animación','trans',`${SEL('Entrada','animIn',c.kind==='text'?[...ANIMS,['type','Máquina de escribir']]:ANIMS)}${R('Duración de entrada','animInDur',0,5,.05,1,'s',.5)}${SEL('Salida','animOut',ANIMS)}${R('Duración de salida','animOutDur',0,5,.05,1,'s',.5)}`);
    h+=sec('c-time','Tiempo','info',`<dl class="kv"><dt>Inicio</dt><dd>${tc(c.start)}</dd><dt>Duración</dt><dd>${tc(len(c))}</dd><dt>Fin</dt><dd>${tc(endOf(c))}</dd>${m&&m.kind!=='image'?`<dt>Recorte del original</dt><dd>${fmtDur(c.in)} – ${fmtDur(c.out)} de ${fmtDur(m.duration)}</dd>`:''}${m&&m.w?`<dt>Resolución</dt><dd>${m.w}×${m.h}</dd>`:''}<dt>Pista</dt><dd>${esc(trackOf(c.trackId)?.name)}</dd></dl>
      ${c.kind==='text'||c.kind==='image'?`<div class="chips">${[1,2,3,5,10,15,30].map(v=>`<button data-dur="${v}" class="${Math.abs(len(c)-v)<.01?'on':''}">${v}s</button>`).join('')}</div><div class="ctl"><label>Duración (segundos)</label><input class="inp" type="number" min="0.1" step="0.1" data-p="out" data-mul="1" data-l="Duración" value="${rnd(c.out-c.in,2)}"></div>`:''}
      <div class="ctl pro-only"><label>Inicio exacto (segundos)</label><input class="inp" type="number" min="0" step="${rnd(1/P.fps,4)}" data-p="start" data-mul="1" data-l="Inicio" value="${rnd(c.start,3)}"></div>
      <div class="row2"><button class="wide" data-act="dup">${ic('dup')}Duplicar</button><button class="wide" data-act="del">${ic('trash')}Eliminar</button></div>`)}
  insp.innerHTML=h}
function syncInspVals(){const c=tgt();$$('[data-p]',insp).forEach(el=>{if(el===document.activeElement)return;const v=getP(c,el.dataset.p);if(el.type==='range'||el.type==='number'){const mul=+el.dataset.mul||1;el.value=el.type==='number'?rnd(v*mul,2):v*mul}})}
insp.addEventListener('input',e=>safe(()=>{const el=e.target,p=el.dataset.p;if(!p)return;const T=tgt();let v;
  if(el.type==='checkbox')v=el.checked;else if(el.type==='range'||el.type==='number'){v=parseFloat(el.value);if(!isFinite(v))return;v=v/(+el.dataset.mul||1)}else if(el.tagName==='SELECT'&&/^\d+(\.\d+)?$/.test(el.value))v=+el.value;else v=el.value;
  if(p==='out'&&T!==P){if(v<.1)return;v=T.in+v}if(p==='speed')v=clamp(v,.1,8);if(p==='start')v=Math.max(0,v);if(p==='txt.size')v=clamp(v,4,600);
  setP(T,p,v);$$(`[data-p="${p}"]`,insp).forEach(o=>{if(o!==el&&(o.type==='range'||o.type==='number')){const mul=+o.dataset.mul||1;o.value=o.type==='number'?rnd(v*mul,2):v*mul}});
  if(T===P&&(p==='ratio'))sizeCanvas();if(['speed','out','start','txt.text','volume'].includes(p))scheduleTL();dirty=true},'ajuste'));
insp.addEventListener('change',e=>safe(()=>{const el=e.target,p=el.dataset.p;if(!p)return;const T=tgt();let note='';
  if(T!==P&&['speed','out','start'].includes(p)){if(p==='speed'){const md=mediaDur(T);if(isFinite(md)&&T.out>md)T.out=md}if(resolve(T))note=` (se movió a ${trackOf(T.trackId).name} por falta de espacio)`}
  const val=getP(T,p);const disp=typeof val==='number'?rnd(val*(+el.dataset.mul||1),2)+(el.nextElementSibling&&el.nextElementSibling.classList.contains('unit')?el.nextElementSibling.textContent:''):typeof val==='boolean'?(val?'sí':'no'):String(val).slice(0,30);
  commit(`${T===P?'Proyecto':'Clip'}: ${el.dataset.l||p} = ${disp}${note}`);if(p==='fps'||p==='bgMode')renderInspector()},'ajuste'));
insp.addEventListener('click',e=>safe(()=>{const t=e.target;const T=tgt();
  const tg=t.closest('[data-tog]');if(tg){const id=tg.dataset.tog;UI.col.has(id)?UI.col.delete(id):UI.col.add(id);tg.parentElement.classList.toggle('col');return}
  const r=t.closest('[data-rst]');if(r){setP(T,r.dataset.rst,+r.dataset.def);commit(`Restablecido: ${r.dataset.rst}`);return}
  const ra=t.closest('[data-ratio]');if(ra){P.ratio=ra.dataset.ratio;sizeCanvas();$('#ratioSel').value=P.ratio;commit('Formato cambiado a '+P.ratio);return}
  const q=t.closest('[data-q]');if(q){UI.quality=+q.dataset.q;try{localStorage.setItem('montaje.q',UI.quality)}catch(_){}sizeCanvas();renderInspector();log('info','Calidad de vista previa: '+q.textContent);return}
  const sp=t.closest('[data-speed]');if(sp&&T!==P){T.speed=+sp.dataset.speed;const md=mediaDur(T);if(isFinite(md)&&T.out>md)T.out=md;const n=resolve(T);commit(`Velocidad ${T.speed}x`+(n?` (se movió a ${trackOf(T.trackId).name})`:''));return}
  const ps=t.closest('[data-pos]');if(ps&&T!==P){const[q,r]=ps.dataset.pos.split(',').map(Number);const b=BB.get(T.id);const cw=cv.width,chh=cv.height,mg=Math.min(cw,chh)*.05;const bw=b?b.w:cw*.5,bh=b?b.h:chh*.5;
    const cx=q<0?mg+bw/2:q>0?cw-mg-bw/2:cw/2,cy=r<0?mg+bh/2:r>0?chh-mg-bh/2:chh/2;T.x=rnd((cx-cw/2)/cw,4);T.y=rnd((cy-chh/2)/chh,4);commit('Colocado: '+ps.title.toLowerCase());return}
  const tc2=t.closest('[data-tcol]');if(tc2&&T!==P&&T.txt){T.txt.color=tc2.dataset.tcol;commit('Color del texto: '+tc2.dataset.tcol);return}
  const du=t.closest('[data-dur]');if(du&&T!==P){T.out=T.in+(+du.dataset.dur);const n2=resolve(T);commit(`Duración: ${du.dataset.dur} s`+(n2?` (se movió a ${trackOf(T.trackId).name})`:''));return}
  const al=t.closest('[data-align]');if(al&&T!==P){T.txt.align=al.dataset.align;commit('Alineación: '+al.textContent);return}},'inspector'));

/* =================== diálogos, menú, avisos =================== */
const ov=$('#ov');let ovClose=null;
function modal(html,onClose){ov.innerHTML=`<div class="dlg" role="dialog" aria-modal="true">${html}</div>`;ov.hidden=false;ovClose=onClose||null;const f=ov.querySelector('[autofocus],.btn.pri');f&&f.focus();return ov.firstElementChild}
function closeModal(){if(UI.exporting)return;ov.hidden=true;ov.innerHTML='';const f=ovClose;ovClose=null;f&&f()}
ov.addEventListener('click',e=>{if(e.target===ov)closeModal()});
function ask(title,msg,ok='Aceptar',danger){return new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;res(v)};const d=modal(`<header><h2>${esc(title)}</h2></header><div class="bd"><p style="margin:0">${esc(msg)}</p></div><footer><button class="btn" data-a="no">Cancelar</button><button class="btn ${danger?'dan':'pri'}" data-a="ok" autofocus>${esc(ok)}</button></footer>`,()=>fin(false));
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const v=b.dataset.a==='ok';ovClose=null;ov.hidden=true;ov.innerHTML='';fin(v)})})}
const mn=$('#menu');
function menu(x,y,items){mn.innerHTML=items.filter(Boolean).map(([a,i,n,k])=>`<button data-m="${a}">${ic(i)}<span>${n}</span>${k?`<kbd>${k}</kbd>`:''}</button>`).join('');mn.hidden=false;const r=mn.getBoundingClientRect();mn.style.left=clamp(x,4,innerWidth-r.width-4)+'px';mn.style.top=clamp(y,4,innerHeight-r.height-4)+'px'}
function hideMenu(){mn.hidden=true}
mn.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;hideMenu();act(b.dataset.m);e.stopPropagation()});
function toast(msg,kind,withLog){const t=document.createElement('div');t.className='toast'+(kind?' '+kind:'');t.innerHTML=`<span>${esc(msg)}</span>${withLog?'<button>Ver registro</button>':''}`;$('#toasts').appendChild(t);const b=t.querySelector('button');b&&b.addEventListener('click',()=>{UI.tab='log';renderPanel();t.remove()});setTimeout(()=>t.remove(),kind==='error'?7000:3200);const all=$$('#toasts .toast');if(all.length>4)all[0].remove()}
function setStatus(e){const s=$('#status');if(!s)return;if(e.level==='info'&&e.msg.startsWith('Calidad'))return;s.className='status st-'+e.level;$('#stMsg').textContent=e.msg}
$('#stMsg').addEventListener('click',()=>{UI.tab='log';renderPanel();if(innerWidth<900)document.body.classList.add('show-panel')});
/* mover el clip elegido con el teclado (alternativa a arrastrar) */
let nudgeT=null;
function nudgeClip(d){const c=selClip('Elige un clip para moverlo');if(!c)return;const tr=trackOf(c.trackId);if(tr&&tr.locked){toast('Esa pista está bloqueada');return}
  const ns=Math.max(0,Math.round((c.start+d)*P.fps)/P.fps);if(overlaps(c.trackId,ns,ns+(endOf(c)-c.start),c.id)){toast('Ahí hay otro clip');return}
  c.start=ns;renderTimeline();renderInspector();clearTimeout(nudgeT);nudgeT=setTimeout(()=>commit(`Clip movido a ${fmtDur(ns)}`),400)}
/* «Guardado hace 5 s» en la barra superior */
const savedEl=(()=>{const pn=$('#pname');if(!pn)return null;const e=document.createElement('span');e.className='saved';e.id='savedInd';e.setAttribute('role','status');e.innerHTML='<i></i><span>Sin cambios</span>';pn.after(e);return e})();
function updSaved(){if(!savedEl)return;const sp=savedEl.lastChild,dirty=/Guardando/.test($('#stSave').textContent);savedEl.classList.toggle('dirty',dirty);
  if(dirty){sp.textContent='Guardando…';return}if(typeof lastSaved==='undefined'||!lastSaved){sp.textContent='Sin cambios';return}
  const s=Math.round((Date.now()-lastSaved)/1000);sp.textContent=s<5?'Guardado':s<60?`Guardado hace ${s} s`:s<3600?`Guardado hace ${Math.floor(s/60)} min`:`Guardado a las ${pad(lastSaved.getHours())}:${pad(lastSaved.getMinutes())}`}
setInterval(updSaved,1000);
/* información emergente con atajo de teclado, y nombre accesible para los botones de solo ícono */
const tipEl=document.createElement('div');tipEl.className='tipf';tipEl.setAttribute('role','tooltip');document.body.appendChild(tipEl);
let tipT=null,tipFor=null;
function labelIcons(root){for(const b of (root||document).querySelectorAll('button[title]:not([aria-label])'))if(!b.textContent.trim())b.setAttribute('aria-label',b.title.replace(/\s*\([^)]*\)\s*$/,''))}
function tipHTML(t){const m=/^(.*?)\s*\(([^()]+)\)\s*$/.exec(t);if(!m||!/(Ctrl|Shift|Alt|Supr|Esp|Inicio|Fin|^[A-Z?+−\-←→]$|^[A-Z] )/.test(m[2]))return esc(t);
  return `<span>${esc(m[1])}</span><span>${m[2].split(/\s*\/\s*|\s+o\s+/).map(k=>k.split('+').map(x=>`<kbd>${esc(x.trim())}</kbd>`).join('+')).join(' / ')}</span>`}
function hideTip(){clearTimeout(tipT);tipEl.classList.remove('on');tipFor=null}
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[title],[data-tip]');if(!el||el===tipFor)return;hideTip();
  if(el.title){el.dataset.tip=el.title;if(el.tagName==='BUTTON'&&!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title.replace(/\s*\([^)]*\)\s*$/,''));el.removeAttribute('title')}
  tipFor=el;tipT=setTimeout(()=>{if(tipFor!==el||!el.isConnected)return;tipEl.innerHTML=tipHTML(el.dataset.tip);const r=el.getBoundingClientRect();tipEl.style.left='0px';tipEl.style.top='0px';tipEl.classList.add('on');
    const w=tipEl.offsetWidth,h=tipEl.offsetHeight;let x=r.left+r.width/2-w/2,y=r.bottom+8;if(y+h>innerHeight-4)y=r.top-h-8;tipEl.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';tipEl.style.top=y+'px'},380)});
document.addEventListener('mouseout',e=>{if(tipFor&&(!e.relatedTarget||!tipFor.contains(e.relatedTarget)))hideTip()});
for(const ev of ['mousedown','keydown','wheel','scroll'])document.addEventListener(ev,hideTip,true);
labelIcons();new MutationObserver(()=>{cancelAnimationFrame(labelIcons._r);labelIcons._r=requestAnimationFrame(()=>labelIcons())}).observe(document.body,{childList:true,subtree:true});
/* ═════ ATAJOS CONFIGURABLES ═════
   Cada acción puede tener varias teclas. Los cambios del usuario se guardan en este equipo (localStorage). */
const CMDS=[
 ['Reproducción',[['play','Reproducir / pausar','play',['Space','K']],['prevf','Cuadro anterior','back',['ArrowLeft']],['nextf','Cuadro siguiente','fwd',['ArrowRight']],['back1','Retroceder 1 s','back',['J','Shift+ArrowLeft']],['fwd1','Avanzar 1 s','fwd',['L','Shift+ArrowRight']],['back5','Retroceder 5 s','back',['Shift+J']],['fwd5','Avanzar 5 s','fwd',['Shift+L']],['home','Ir al inicio','start',['Home']],['end','Ir al final','end',['End']],['fs','Vista previa a pantalla completa','full',['F']]]],
 ['Edición',[['split','Dividir en el cursor','split',['S','Ctrl+B']],['del','Eliminar clip','trash',['Delete','Backspace']],['trimL','Borrar a la izquierda del cursor','split',['Q']],['trimR','Borrar a la derecha del cursor','split',['W']],['dup','Duplicar','dup',['Ctrl+D']],['copy','Copiar clip','copy',['Ctrl+C']],['paste','Pegar clip / archivo','paste',['Ctrl+V']],['undo','Deshacer','undo',['Ctrl+Z']],['redo','Rehacer','redo',['Ctrl+Shift+Z','Ctrl+Y']],['nudgeL','Mover clip 1 cuadro a la izquierda','move',['Alt+ArrowLeft']],['nudgeR','Mover clip 1 cuadro a la derecha','move',['Alt+ArrowRight']],['nudgeL1','Mover clip 1 s a la izquierda','move',['Alt+Shift+ArrowLeft']],['nudgeR1','Mover clip 1 s a la derecha','move',['Alt+Shift+ArrowRight']]]],
 ['Proyecto',[['import','Importar medios','import',['Ctrl+I']],['autosubs','Generar subtítulos automáticos (del audio)','cmd',[]],['subs','Importar subtítulos (.srt/.vtt)','text',[]],['open','Abrir proyecto','folder',['Ctrl+O']],['saveproj','Guardar proyecto','save',['Ctrl+S']],['saveas','Guardar como…','save',['Ctrl+Shift+S']],['export','Exportar video','down',['Ctrl+E']]]],
 ['Vista',[['togL','Mostrar / ocultar panel de medios','pl',['Alt+1']],['togR','Mostrar / ocultar propiedades','pr',['Alt+2']],['togT','Mostrar / ocultar línea de tiempo','pb',['Alt+3']],['autohide','Ocultar paneles automáticamente (como Word)','layout',['Alt+4']],['focus','Modo enfoque','focus',['Alt+0']],['appfull','Pantalla completa','full',['Ctrl+Shift+F']],['zin','Acercar línea de tiempo','zin',['+','=']],['zout','Alejar línea de tiempo','zout',['-']],['zfit','Ajustar línea de tiempo','fit',['Shift+Z']],
   ['tabMedia','Ir a Medios','film',['1']],['tabAudio','Ir a Audio','music',['2']],['tabText','Ir a Texto','text',['3']],['tabFilters','Ir a Filtros','fx',['4']],['tabTrans','Ir a Animar','trans',['5']],['tabLog','Ir a Registro','log',['6']]]],
 ['Ayuda',[['ws_edit','Espacio: Editar','film',['Alt+Shift+1']],['ws_color','Espacio: Color','color',['Alt+Shift+2']],['ws_audio','Espacio: Audio','vol',['Alt+Shift+3']],['ws_titles','Espacio: Títulos','text',['Alt+Shift+4']],['cmdk','Buscar un comando','cmd',['Ctrl+K','Ctrl+Shift+P']],['keys','Personalizar atajos','kbd',['Ctrl+Alt+K']],['theme','Cambiar tema','palette',['Ctrl+Alt+T']],['help','Ver atajos y ayuda','help',['?','F1']]]]];
const CMD=new Map();for(const[,list]of CMDS)for(const[a,n,i,k]of list)CMD.set(a,{a,n,i,def:k});
const RESERVED=new Set(['Ctrl+W','Ctrl+T','Ctrl+N','Ctrl+Shift+N','Ctrl+Shift+T','Ctrl+Tab','Ctrl+Shift+W','Ctrl+R','F5','Ctrl+F5','Ctrl+L','Alt+F4','Ctrl+Shift+I','F12','Ctrl+Shift+Q']);   // el navegador o Windows no las ceden
let KEYS={},KEYIDX=new Map(),capKey=false;
function loadKeys(){let o={};try{o=JSON.parse(localStorage.getItem('montaje.atajos')||'{}')}catch(_){}KEYS={};for(const[a,c]of CMD){const v=o[a];KEYS[a]=Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.length<30&&!RESERVED.has(x)).slice(0,3):c.def.slice()}idxKeys()}
function idxKeys(){KEYIDX=new Map();for(const[a,ks]of Object.entries(KEYS))for(const k of ks)if(!KEYIDX.has(k))KEYIDX.set(k,a);refreshTitles()}
function saveKeys(){const o={};for(const[a,c]of CMD)if(JSON.stringify(KEYS[a])!==JSON.stringify(c.def))o[a]=KEYS[a];try{localStorage.setItem('montaje.atajos',JSON.stringify(o))}catch(_){}idxKeys()}
function comboOf(e){let k=e.key;if(!k||['Control','Shift','Alt','Meta','AltGraph','Dead'].includes(k))return'';if(k===' ')k='Space';
  const sym=k.length===1&&!/[a-z0-9]/i.test(k);if(k.length===1)k=k.toUpperCase();if(/^Digit\d$/.test(e.code)&&e.altKey)k=e.code.slice(5);
  return[(e.ctrlKey||e.metaKey)?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey&&!sym?'Shift':'',k].filter(Boolean).join('+')}
const KN={Space:'Espacio',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Delete:'Supr',Backspace:'Retroceso',Home:'Inicio',End:'Fin',Escape:'Esc',Enter:'Intro',PageUp:'RePág',PageDown:'AvPág'};
const kbdHTML=k=>k.split('+').map(x=>`<kbd>${esc(KN[x]||x)}</kbd>`).join('<i class="kp">+</i>');
const keyTxt=a=>(KEYS[a]||[]).map(k=>k.split('+').map(x=>KN[x]||x).join('+')).join(' / ');
function refreshTitles(){for(const b of document.querySelectorAll('[data-act]')){const a=b.dataset.act;if(!CMD.has(a))continue;const t=b.dataset.tip||b.title;if(!t)continue;const base=t.replace(/\s*\([^)]*\)\s*$/,''),kt=keyTxt(a);const nt=kt?`${base} (${kt})`:base;if(b.dataset.tip)b.dataset.tip=nt;else b.title=nt}}
loadKeys();
/* acciones nuevas */
Object.assign(ACT,{back1:()=>seek(UI.t-1),fwd1:()=>seek(UI.t+1),back5:()=>seek(UI.t-5),fwd5:()=>seek(UI.t+5),
  nudgeL:()=>nudgeClip(-1/P.fps),nudgeR:()=>nudgeClip(1/P.fps),nudgeL1:()=>nudgeClip(-1),nudgeR1:()=>nudgeClip(1),
  togL:()=>setView({l:!VIEW.l}),togR:()=>setView({r:!VIEW.r}),togT:()=>setView({t:!VIEW.t}),autohide:()=>setView({auto:!VIEW.auto,focus:false}),focus:()=>setView({focus:!VIEW.focus}),
  appfull:()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(e=>toast('No se pudo cambiar a pantalla completa: '+e.message))},
  cmdk:()=>openPalette(),keys:()=>openKeys(),view:()=>viewMenu(),subs:()=>openSubs(),autosubs:()=>autoSubs(),
  tabMedia:()=>goTab('media'),tabAudio:()=>goTab('audio'),tabText:()=>goTab('text'),tabFilters:()=>goTab('filters'),tabTrans:()=>goTab('trans'),tabLog:()=>goTab('log')});
if(!ACT.zfit&&typeof fitZoom==='function')ACT.zfit=()=>fitZoom();
/* ═════ ESPACIOS DE TRABAJO (edición · color · audio · títulos) ═════
   Cada uno ordena la pantalla para una tarea; nada se pierde, solo cambia qué está a la vista. */
const WS={edit:{n:'Editar',tab:'media',tlh:300,open:null},color:{n:'Color',tab:'filters',tlh:200,open:'c-color'},audio:{n:'Audio',tab:'audio',tlh:380,open:'c-audio'},titles:{n:'Títulos',tab:'text',tlh:260,open:'c-txt'}};
let WSCUR=(()=>{try{return localStorage.getItem('montaje.ws')||'edit'}catch(_){return'edit'}})();
function setWS(k,quiet){const w=WS[k];if(!w)return;WSCUR=k;try{localStorage.setItem('montaje.ws',k);localStorage.setItem('montaje.tlh',w.tlh+'px')}catch(_){}
  document.documentElement.style.setProperty('--tlh',w.tlh+'px');
  if(!quiet){VIEW={...VIEW,l:true,r:true,t:true,focus:false};applyView()}
  UI.tab=w.tab;if(w.open){for(const id of ['c-basic','c-color','c-speed','c-audio','c-anim','c-txt','c-time'])if(id===w.open)UI.col.delete(id);else UI.col.add(id)}else UI.col.clear();
  document.querySelectorAll('[data-ws]').forEach(b=>{const on=b.dataset.ws===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  renderPanel();renderInspector();if(!quiet){log('action','Espacio de trabajo: '+w.n);toast(`Espacio «${w.n}»`)}}
document.querySelector('.ws').addEventListener('click',e=>{const b=e.target.closest('[data-ws]');if(b)setWS(b.dataset.ws)});
Object.assign(ACT,{ws_edit:()=>setWS('edit'),ws_color:()=>setWS('color'),ws_audio:()=>setWS('audio'),ws_titles:()=>setWS('titles')});
document.querySelectorAll('[data-ws]').forEach(b=>{const on=b.dataset.ws===WSCUR;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});

/* ═════ BARRA FLOTANTE DEL CLIP ═════ */
const ctxb=$('#ctxbar');let ctxFor=undefined;
function renderCtx(){const c=UI.sel?clipById(UI.sel):null;const key=c?c.id+'|'+c.kind+'|'+UI.exporting:'';if(key===ctxFor)return;ctxFor=key;
  if(!c||UI.exporting){ctxb.hidden=true;return}
  const vis=c.kind!=='audio',B=(a,i,n,extra='')=>`<button class="tb" ${a} title="${n}">${ic(i)}<span>${n}</span>${extra}</button>`;
  ctxb.hidden=false;ctxb.innerHTML=`<span class="nm">${esc(c.kind==='text'?(c.txt&&c.txt.text||'Texto').split('\n')[0]:(M.get(c.mediaId)||{}).name||'Clip')}</span><span class="vsep"></span>`+
    B('data-act="split"','split','Dividir')+B('data-act="dup"','dup','Duplicar')+B('data-act="del"','trash','Eliminar')+'<span class="vsep"></span>'+
    (vis&&c.kind!=='text'?B('data-ctx="filters"','fx','Filtros'):'')+(vis?B('data-ctx="trans"','trans','Animar'):'')+(c.kind==='text'?B('data-ctx="text"','text','Estilo'):'')+(c.kind!=='text'?B('data-ctx="speed"','speed','Velocidad'):'')+(c.kind==='video'?B('data-act="detach"','wave','Separar audio'):'')+
    '<span class="vsep"></span>'+`<button class="tb ic" data-ctx="props" title="Todas las propiedades">${ic('sliders')}</button>`;refreshTitles()}
ctxb.addEventListener('click',e=>{const b=e.target.closest('[data-ctx]');if(!b)return;const k=b.dataset.ctx;
  if(k==='filters'||k==='trans'){goTab(k);return}
  if(k==='text'||k==='speed'||k==='props'){if(VIEW.auto)peek('r',true);else if(!VIEW.r)setView({r:true});const id={text:'c-txt',speed:'c-speed',props:null}[k];if(id){UI.col.delete(id);renderInspector();const el=document.querySelector(`[data-sec="${id}"]`);el&&el.scrollIntoView({block:'start',behavior:'smooth'})}}});
setInterval(renderCtx,200);

/* ═════ RECORRIDO (skimming): dónde caería el cabezal ═════ */
const skim=document.createElement('div');skim.className='skim';skim.innerHTML='<b></b>';
(()=>{const host=$('#tli');if(!host)return;new MutationObserver(()=>{if(!skim.isConnected)host.appendChild(skim)}).observe(host,{childList:true});host.appendChild(skim);
  host.addEventListener('mousemove',e=>{if(e.buttons)return(skim.style.display='none');const x=e.clientX-host.getBoundingClientRect().left;
    const t=laneTime(e);if(t<0||t>projDur()+30){skim.style.display='none';return}skim.style.left=x+'px';skim.style.display='block';skim.firstChild.textContent=UI.pro?tc(t):fmtDur(t)});
  host.addEventListener('mouseleave',()=>skim.style.display='none')})();

function goTab(t){UI.tab=t;if(t==='log'){errCount=0;$('#errBadge').hidden=true}if(!VIEW.l&&!VIEW.auto)setView({l:true});if(VIEW.auto)peek('l',true);renderPanel()}

/* ═════ VISTA: paneles que se ocultan (como la cinta de Word), enfoque y pantalla completa ═════ */
let VIEW={l:true,r:true,t:true,auto:false,focus:false};
try{VIEW={...VIEW,...JSON.parse(localStorage.getItem('montaje.vista')||'{}')}}catch(_){}
const edgeR=document.createElement('div');edgeR.className='edge-r';edgeR.innerHTML=`<span>${ic('chev')}Propiedades</span>`;document.body.appendChild(edgeR);
function applyView(){const b=document.body.classList;b.toggle('hide-l',!VIEW.l);b.toggle('hide-r',!VIEW.r);b.toggle('hide-t',!VIEW.t);b.toggle('auto',!!VIEW.auto&&!VIEW.focus);b.toggle('focus',!!VIEW.focus);
  if(!VIEW.auto){b.remove('peek-l','peek-r')}
  for(const[a,on]of[['togL',VIEW.l&&!VIEW.focus],['togR',VIEW.r&&!VIEW.focus],['togT',VIEW.t],['autohide',VIEW.auto],['focus',VIEW.focus]])document.querySelectorAll(`[data-act=${a}]`).forEach(x=>{x.classList.toggle('on',!!on);x.setAttribute('aria-pressed',!!on)});
  try{localStorage.setItem('montaje.vista',JSON.stringify(VIEW))}catch(_){}}
function setView(ch){VIEW={...VIEW,...ch};if(ch.l||ch.r)VIEW.focus=false;applyView();
  const msg=ch.focus!==undefined?(VIEW.focus?'Modo enfoque: solo vista previa y línea de tiempo (Alt+0 para salir)':'Modo enfoque desactivado'):ch.auto!==undefined?(VIEW.auto?'Los paneles se esconden solos: acerca el mouse al borde para verlos':'Paneles fijos'):'';
  if(msg)toast(msg);log('action','Vista: '+(VIEW.focus?'modo enfoque':[VIEW.auto?'paneles automáticos':'paneles fijos',!VIEW.l&&'sin medios',!VIEW.r&&'sin propiedades',!VIEW.t&&'sin línea de tiempo'].filter(Boolean).join(', ')))}
let peekT={l:0,r:0};
function peek(side,on){clearTimeout(peekT[side]);document.body.classList.toggle('peek-'+side,on)}
function unpeekSoon(side,ms){clearTimeout(peekT[side]);peekT[side]=setTimeout(()=>{const pnl=side==='l'?$('#panel'):$('#insp');if(pnl.contains(document.activeElement)&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))return;if(side==='r'&&UI.sel&&!VIEW.focus)return;document.body.classList.remove('peek-'+side)},ms)}
let mmE=null,mmR=0;   /* se procesa una vez por cuadro y siempre con la última posición */
document.addEventListener('mousemove',ev=>{if(!VIEW.auto||VIEW.focus||ev.buttons)return;mmE=ev;if(!mmR)mmR=requestAnimationFrame(()=>{mmR=0;autoPeek(mmE)})});
function autoPeek(e){
  const over=(el)=>{const r=el.getBoundingClientRect();return e.clientX>=r.left-4&&e.clientX<=r.right+4&&e.clientY>=r.top&&e.clientY<=r.bottom};
  const rail=$('.rail'),pn=$('#panel'),ins=$('#insp'),tl=$('.tl').getBoundingClientRect(),top=52;
  if(over(rail)||(document.body.classList.contains('peek-l')&&over(pn)))peek('l',true);else if(document.body.classList.contains('peek-l'))unpeekSoon('l',450);
  const nearR=e.clientX>innerWidth-14&&e.clientY>top&&e.clientY<tl.top;
  if(nearR||(document.body.classList.contains('peek-r')&&over(ins)))peek('r',true);else if(document.body.classList.contains('peek-r'))unpeekSoon('r',600)}
/* contextual, como las pestañas de Word: al elegir un clip aparecen sus propiedades; al soltarlo se esconden */
const _select=select;select=function(id,k){_select(id,k);if(VIEW.auto&&!VIEW.focus){if(id)peek('r',true);else unpeekSoon('r',250)}};
$('.rail').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;
  if(VIEW.auto){peek('l',true);return}
  if(b.dataset.tab===UI._lastTab&&VIEW.l&&e.detail===2){setView({l:false});return}   /* doble clic en la pestaña activa: plegar, como en Word */
  if(!VIEW.l)setView({l:true});UI._lastTab=b.dataset.tab},true);
function viewMenu(){const r=document.querySelector('[data-act=view]').getBoundingClientRect();const ck=on=>on?'check':'x';
  setTimeout(()=>menu(r.left,r.bottom+6,[['togL',ck(VIEW.l&&!VIEW.focus),'Panel de medios',keyTxt('togL')],['togR',ck(VIEW.r&&!VIEW.focus),'Propiedades',keyTxt('togR')],['togT',ck(VIEW.t),'Línea de tiempo',keyTxt('togT')],
    ['autohide',ck(VIEW.auto),'Ocultar paneles automáticamente',keyTxt('autohide')],['focus',ck(VIEW.focus),'Modo enfoque',keyTxt('focus')],['appfull','full',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa',keyTxt('appfull')],['keys','kbd','Personalizar atajos…',keyTxt('keys')]]),0)}
document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('isfull',!!document.fullscreenElement&&document.fullscreenElement===document.documentElement)});
applyView();

/* ═════ PALETA DE COMANDOS (Ctrl+K) ═════ */
const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function openPalette(){if(!ov.hidden)return;const items=[];for(const[g,list]of CMDS)for(const[a,n,i]of list)if(a!=='cmdk')items.push({a,n,i,g});
  for(const[k,n]of TEMAS)items.push({n:'Tema: '+n,i:'palette',g:'Tema',run:()=>{TEMA=applyTheme(k)}});
  const d=modal(`<div class="pal"><div class="pal-in">${ic('cmd')}<input id="palq" placeholder="Escribe un comando… (p. ej. «dividir», «tema», «enfoque»)" autocomplete="off" spellcheck="false" aria-label="Buscar comando"></div><div class="pal-l" id="pall" role="listbox"></div><div class="pal-f"><span>${kbdHTML('ArrowUp')} ${kbdHTML('ArrowDown')} elegir</span><span>${kbdHTML('Enter')} ejecutar</span><span>${kbdHTML('Escape')} cerrar</span></div></div>`);
  d.classList.add('dlg-pal');const q=d.querySelector('#palq'),L=d.querySelector('#pall');let sel=0,cur=[];
  const draw=()=>{const t=fold(q.value.trim());cur=items.filter(x=>!t||t.split(/\s+/).every(w=>fold(x.n+' '+x.g).includes(w))).slice(0,40);sel=Math.min(sel,Math.max(0,cur.length-1));
    L.innerHTML=cur.map((x,k)=>`<button class="pal-it${k===sel?' on':''}" data-k="${k}" role="option" aria-selected="${k===sel}">${ic(x.i)}<span>${esc(x.n)}</span><small>${esc(x.g)}</small>${x.a&&KEYS[x.a]&&KEYS[x.a][0]?`<em>${kbdHTML(KEYS[x.a][0])}</em>`:''}</button>`).join('')||'<p class="note" style="padding:12px">Nada coincide.</p>';
    const on=L.querySelector('.on');on&&on.scrollIntoView({block:'nearest'})};
  const run=k=>{const x=cur[k];if(!x)return;closeModal();log('action','Paleta: '+x.n);setTimeout(()=>x.run?x.run():act(x.a),30)};
  q.addEventListener('input',()=>{sel=0;draw()});
  q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(cur.length-1,sel+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);draw();e.preventDefault()}else if(e.key==='Enter'){run(sel);e.preventDefault()}});
  L.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)run(+b.dataset.k)});draw();setTimeout(()=>q.focus(),20)}

/* ═════ PERSONALIZAR ATAJOS ═════ */
function openKeys(){const d=modal(`<header><h2>Atajos de teclado</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header>
  <div class="bd"><input class="kq" id="kq" placeholder="Buscar acción o tecla…" aria-label="Buscar atajo"><div class="klist" id="klist"></div>
  <p class="note" style="margin:0">Haz clic en <b>Cambiar</b> y pulsa la nueva combinación. <kbd>Esc</kbd> cancela. Se guardan en esta PC.</p></div>
  <footer><button class="btn" data-a="reset">Restablecer todo</button><button class="btn pri" data-a="x">Listo</button></footer>`);
  d.classList.add('dlg-wide');const L=d.querySelector('#klist'),q=d.querySelector('#kq');
  const draw=()=>{const t=fold(q.value.trim());L.innerHTML=CMDS.map(([g,list])=>{const rows=list.filter(([a,n])=>!t||fold(n+' '+keyTxt(a)).includes(t));if(!rows.length)return'';
    return`<h3>${g}</h3>`+rows.map(([a,n,i])=>`<div class="krow" data-a-row="${a}">${ic(i)}<span class="kn">${esc(n)}</span><span class="kk">${(KEYS[a]||[]).map(k=>`<span class="kchip">${kbdHTML(k)}<button data-rm="${a}|${esc(k)}" title="Quitar">${ic('x')}</button></span>`).join('')||'<span class="note">sin atajo</span>'}</span><button class="btn sm" data-chg="${a}">Cambiar</button>${JSON.stringify(KEYS[a])!==JSON.stringify(CMD.get(a).def)?`<button class="tb ic sm" data-def="${a}" title="Volver al original">${ic('reset')}</button>`:''}</div>`).join('')}).join('')};
  q.addEventListener('input',draw);
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.rm){const[a,k]=b.dataset.rm.split('|');KEYS[a]=KEYS[a].filter(x=>x!==k);saveKeys();draw();return}
    if(b.dataset.def){KEYS[b.dataset.def]=CMD.get(b.dataset.def).def.slice();saveKeys();draw();return}
    if(b.dataset.a==='x'){closeModal();return}
    if(b.dataset.a==='reset'){for(const[a,c]of CMD)KEYS[a]=c.def.slice();saveKeys();draw();toast('Atajos restablecidos');return}
    if(b.dataset.chg){const a=b.dataset.chg;b.textContent='Pulsa las teclas…';b.classList.add('rec');capKey=true;
      const h=ev=>{if(['Control','Shift','Alt','Meta','AltGraph'].includes(ev.key))return;ev.preventDefault();ev.stopPropagation();document.removeEventListener('keydown',h,true);capKey=false;
        if(ev.key==='Escape'){draw();return}const k=comboOf(ev);
        if(!k||RESERVED.has(k)){toast(`${k||'Esa tecla'} la usa el navegador o Windows; elige otra`);draw();return}
        const other=KEYIDX.get(k);if(other&&other!==a){KEYS[other]=KEYS[other].filter(x=>x!==k);toast(`${k} ahora es «${CMD.get(a).n}» (se quitó de «${CMD.get(other).n}»)`)}
        KEYS[a]=[k,...KEYS[a].filter(x=>x!==k)].slice(0,3);saveKeys();log('action',`Atajo: ${CMD.get(a).n} = ${k}`);draw()};
      document.addEventListener('keydown',h,true)}});
  draw()}

function openUninstall(){const d=modal(`<header><h2>Desactivar Flasheo en esta PC</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header>
  <div class="bd"><p style="margin:0 0 10px">Esto <b>borra los proyectos guardados</b> en esta computadora y quita la activación. Los videos ya exportados (MP4) no se tocan. No se puede deshacer.</p>
  <input class="lgi" id="offp" type="password" placeholder="Escribe tu contraseña para confirmar" aria-label="Contraseña"><p class="gate-err" id="offe" role="alert" style="min-height:16px;color:#F87171;font-size:13px;margin:8px 0 0"></p></div>
  <footer><button class="btn" data-a="x">Cancelar</button><button class="btn" data-a="go" style="background:#DC2626;color:#fff">Borrar y desactivar</button></footer>`);
  const inp=d.querySelector('#offp'),er=d.querySelector('#offe');setTimeout(()=>inp.focus(),30);
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='x'){closeModal();return}
    if(b.dataset.a==='go'){if(inp.value.length<4){er.textContent='Escribe tu contraseña';return}b.disabled=true;b.textContent='Borrando…';
      const r=await D.desactivar(inp.value);
      if(r&&r.ok){toast('Datos borrados. Flasheo se reiniciará.');setTimeout(()=>location.reload(),1200)}
      else{er.textContent=(r&&r.error)||'No se pudo';b.disabled=false;b.textContent='Borrar y desactivar'}}});}
function splashMode(){try{if(localStorage.getItem('montaje.splash.off')==='1')return'off';if(localStorage.getItem('montaje.splash.susto')==='0')return'logo'}catch(_){}return'susto'}
function splashLabel(m){return m==='off'?'Intro: apagada':m==='logo'?'Intro: solo logo':'Intro: con susto 😄'}
function splashCycle(){const next={susto:'logo',logo:'off',off:'susto'}[splashMode()];try{if(next==='off'){localStorage.setItem('montaje.splash.off','1')}else{localStorage.removeItem('montaje.splash.off');if(next==='logo')localStorage.setItem('montaje.splash.susto','0');else localStorage.removeItem('montaje.splash.susto')}}catch(_){}toast(splashLabel(next)+' · se ve la próxima vez que abras');}
function openHelp(){const K=[['Espacio','Reproducir / pausar'],['S  o  Ctrl+B','Dividir en el cursor'],['Supr / Retroceso','Eliminar clip'],['Q / W','Borrar a la izquierda / derecha del cursor'],['Ctrl+O','Abrir proyecto'],['Ctrl+Shift+S','Guardar como…'],['Ctrl+D','Duplicar'],['Ctrl+C / Ctrl+V','Copiar / pegar en el cursor'],['Ctrl+Z','Deshacer'],['Ctrl+Shift+Z / Ctrl+Y','Rehacer'],['← / →','Cuadro anterior / siguiente'],['J / K / L','Retroceder 1 s · Reproducir/pausar · Avanzar 1 s (con Shift: 5 s)'],['Alt + ← / →','Mover el clip elegido un cuadro (con Shift: 1 s), sin arrastrar'],['Ctrl+V (archivo)','Pegar un video, audio, foto o captura copiada'],['Shift + ← / →','Retroceder / avanzar 1 s'],['Inicio / Fin','Ir al principio / final'],['+ / −','Acercar / alejar la línea de tiempo'],['Ctrl + rueda','Zoom en la línea de tiempo'],['Ctrl+S','Guardar proyecto (.json)'],['Ctrl+E','Exportar video'],['Esc','Quitar selección'],['?','Esta ayuda']];
  const d=modal(`<header><h2>Atajos y ayuda</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header><div class="bd"><div class="keys">${CMDS.flatMap(([,l])=>l).filter(([a])=>KEYS[a]&&KEYS[a].length).map(([a,n])=>`<span>${KEYS[a].map(kbdHTML).join(' / ')}</span><span>${esc(n)}</span>`).join('')}<span><kbd>Ctrl</kbd>+rueda</span><span>Zoom en la línea de tiempo</span><span><kbd>Esc</kbd></span><span>Quitar selección</span></div><p class="note" style="margin:0"><b>Flasheo es software libre y GRATIS</b> (GNU GPL-3.0). Descárgalo gratis buscando "Flasheo" en GitHub o Economizando. <b>Si alguien te lo vendió, te estafaron.</b> © 2026 ${AUTOR} · obra ${OBRA}</p><p style="margin:0"><b>Idioma</b> · <button class="btn" data-a="lang-es">Español</button> <button class="btn" data-a="lang-en">English</button> <button class="btn" data-a="lang-pt">Português</button></p><p style="margin:0"><button class="btn" data-a="kk">${ic('kbd')} Personalizar atajos</button> <button class="btn" data-a="pp">${ic('cmd')} Buscar comando</button> <button class="btn" data-a="donar">💚 Apoyar a Flasheo</button> <button class="btn" data-a="spl">${ic('film')} ${splashLabel(splashMode())}</button>${LIGERO?` <button class="btn" data-a="off" style="color:#F87171">${ic('trash')} Desactivar/borrar en esta PC</button>`:''}</p>
  <div class="tip"><b>Cómo funciona:</b> importa medios → arrástralos a las pistas → recorta tirando de los bordes o divide con S → ajusta en el panel derecho → Exportar. La pista con borde rojo es la <b>Principal</b>. Las pistas de arriba se dibujan encima.</div>
  <div class="tip"><b>Si algo falla:</b> abre <b>Registro</b> (riel izquierdo) y descarga el .txt. Ahí queda cada acción y cada error con su hora, aunque recargues la página.</div></div><footer><button class="btn" data-a="welcome">Ver bienvenida</button><button class="btn pri" data-a="x">Entendido</button></footer>`);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;closeModal();if(b.dataset.a==='welcome')welcome(true);if(b.dataset.a==='kk')setTimeout(openKeys,30);if(b.dataset.a==='pp')setTimeout(openPalette,30);if(b.dataset.a==='donar')setTimeout(openDonate,30);if(b.dataset.a==='spl'){splashCycle();setTimeout(openHelp,30)}if(b.dataset.a==='off')setTimeout(openUninstall,30);if(b.dataset.a&&b.dataset.a.indexOf('lang-')===0){window.FL_I18N&&window.FL_I18N.setLang(b.dataset.a.slice(5));setTimeout(openHelp,30)}})}
function welcome(force){let seen=false;try{seen=localStorage.getItem('montaje.welcome')==='1'}catch(_){}if(seen&&!force)return;
  const d=modal(`<header><h2>Bienvenido a Flasheo</h2></header><div class="bd"><ol class="steps"><li><b>Importa</b> tus videos, fotos y música (o arrástralos a la ventana).</li><li><b>Arrástralos</b> a la línea de tiempo o pulsa el botón <b>+</b> de cada medio.</li><li><b>Recorta</b> tirando de los bordes del clip o <b>divide</b> con la tecla S.</li><li><b>Ajusta</b> color, texto, velocidad y animación en el panel derecho.</li><li><b>Exporta</b> tu video en ${LIGERO?'MP4 o solo audio MP3':'MP4 o WebM'}.</li></ol><div class="tip" style="margin-bottom:.6em"><b>Flasheo es gratis y de código abierto.</b> Si pagaste por él, te estafaron: descárgalo gratis buscando "Flasheo".</div><div class="tip">${D?(LIGERO?'Con «Importar» tus archivos se usan desde donde están; si los arrastras o pegas, se copian a Videos\\Montaje\\Importados. ':'Tus archivos se usan desde donde están, sin copiarlos. ')+'El proyecto se autoguarda en tu PC y puedes guardarlo como archivo .montaje (Ctrl+S). La exportación la hace FFmpeg: rápida y sin límite de duración.':'Todo funciona en tu navegador: tus archivos no se suben a ningún servidor. El proyecto se guarda solo en este navegador.'}</div><p class="lbl" style="margin:0">¿Cómo prefieres empezar?</p></div><footer><button class="btn" data-a="pro">Soy editor (modo Pro)</button><button class="btn pri" data-a="guided" autofocus>Soy nuevo (modo Guiado)</button></footer>`);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;try{localStorage.setItem('montaje.welcome','1')}catch(_){}setMode(b.dataset.a==='pro');closeModal()})}
function setMode(pro){UI.pro=pro;document.body.classList.toggle('pro',pro);$$('[data-mode]').forEach(b=>b.classList.toggle('on',(b.dataset.mode==='pro')===pro));try{localStorage.setItem('montaje.mode',pro?'pro':'guided')}catch(_){}renderInspector();renderTimeline();log('info','Modo '+(pro?'Pro':'Guiado'))}

/* =================== exportación =================== */
/* Diseño anti-caídas:
   1) Si el navegador lo permite (Chrome/Edge con el archivo abierto directamente), se graba DIRECTO AL DISCO:
      cada segundo de video se escribe en el archivo y la memoria no crece.
   2) Si no (dentro de claude.ai), el video se exporta POR PARTES para que ninguna parte supere ~600 MB en RAM.
   3) El reloj de exportación corre en un Worker para no congelarse si la ventana queda tapada.
   4) Se deja una marca en localStorage al empezar; si el navegador se cae, al volver se registra qué pasó. */
const RAM_SAFE=600e6;
function chromeVer(){const m=navigator.userAgent.match(/Chrom(?:e|ium)\/(\d+)/);return m?+m[1]:0}
function browserTxt(){const v=chromeVer(),edge=/Edg\//.test(navigator.userAgent);return v?`${edge?'Edge':'Chrome'} ${v}`:navigator.userAgent.slice(0,60)}
const BUGGY=v=>v===149;   /* Chromium 149: captureStream + MediaRecorder cierra la pestaña (STATUS_BREAKPOINT); corregido en 150 */
function safeMode(){try{return localStorage.getItem('montaje.safe')==='1'}catch(_){return false}}              // bytes máximos por parte cuando todo vive en memoria
let gen=null,gw=null,capMode='',rec=null,chunks=[],expMime='',expOpts=null,expStart=0,expFrom=0,expTo=0,writer=null,writeQ=Promise.resolve(),written=0,writeErr=null,lastExport=null,clockW=null;
const EXPKEY='montaje.export.inflight';
function mimes(){if(!window.MediaRecorder)return{};const pick=l=>l.find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch(_){return false}});return{mp4:pick(['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4D401F,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4']),webm:pick(['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'])}}
function canStream(){try{return typeof window.showSaveFilePicker==='function'&&window.self===window.top}catch(_){return false}}
const estBytes=(secs,br)=>secs*(br+192000)/8*1.05;
function planParts(d,br){const per=Math.max(60,Math.floor(RAM_SAFE/((br+192000)/8*1.05)));const n=Math.ceil(d/per);const len=d/n;return Array.from({length:n},(_,i)=>[i*len,i===n-1?d:(i+1)*len])}
function openExport(){if(D)return openExportDesk();const d=projDur();if(d<=0){toast('No hay nada que exportar todavía');return}pause();const mm=mimes();
  if(!mm.mp4&&!mm.webm||!cv.captureStream){log('error','Este navegador no puede exportar video (faltan MediaRecorder o captureStream). Usa Chrome o Edge actualizado.');return}
  const miss=P.clips.filter(c=>c.kind!=='text'&&!M.has(c.mediaId)).length,long=d>20*60,stream=canStream();
  const sm=safeMode();const sel={res:long?720:1080,fps:Math.min(P.fps,30)===P.fps?P.fps:30,br:long?4e6:8e6,fmt:mm.mp4&&/avc1/.test(mm.mp4)?'mp4':(mm.webm?'webm':'mp4')};if(!mm[sel.fmt])sel.fmt=mm.mp4?'mp4':'webm';if(sm&&mm.webm)sel.fmt='webm';
  const dlg=modal(`<header><h2>Exportar video</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header><div class="bd" id="xb">
    <div class="ctl"><span class="lbl">Resolución</span><div class="chips" data-g="res">${[[480,'480p'],[720,'720p'],[1080,'1080p'],[1440,'1440p']].map(([v,n])=>`<button data-v="${v}" class="${v===sel.res?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ctl"><span class="lbl">Cuadros por segundo</span><div class="chips" data-g="fps">${[24,25,30,60].map(v=>`<button data-v="${v}" class="${v===sel.fps?'on':''}">${v}</button>`).join('')}</div></div>
    <div class="ctl"><span class="lbl">Calidad</span><div class="chips" data-g="br">${[[2e6,'Muy ligera'],[4e6,'Ligera'],[8e6,'Estándar'],[16e6,'Alta']].map(([v,n])=>`<button data-v="${v}" class="${v===sel.br?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ctl"><span class="lbl">Formato</span><div class="chips" data-g="fmt">${mm.mp4?`<button data-v="mp4" class="${sel.fmt==='mp4'?'on':''}">MP4${/avc1/.test(mm.mp4)?'':' (VP9)'}</button>`:''}${mm.webm?`<button data-v="webm" class="${sel.fmt==='webm'?'on':''}">WebM</button>`:''}</div></div>
    <label class="chk"><input type="checkbox" id="xMute" checked>Silenciar los altavoces mientras exporta</label>
    ${BUGGY(chromeVer())?`<div class="tip" style="border-color:var(--acc)"><b style="color:var(--acc)">Tu ${browserTxt()} tiene un fallo conocido</b> que puede cerrar la pestaña al grabar video (error STATUS_BREAKPOINT). Actualízalo: menú ⋮ → Ayuda → Información de Google Chrome → Reiniciar. Mientras tanto el editor usa un método de grabación alternativo.</div>`:''}
    ${safeMode()?`<div class="tip"><b>Modo seguro activo:</b> la última exportación se cerró al empezar, así que ahora se propone WebM. <button class="chip" data-a="unsafe">Quitar modo seguro</button></div>`:''}
    <div class="tip" id="xplan"></div></div>
    <footer id="xf"><button class="btn" data-a="x">Cancelar</button><button class="btn pri" data-a="go">${ic('down')}Exportar</button></footer>`);
  const plan=()=>{const est=estBytes(d,sel.br),parts=stream?1:planParts(d,sel.br).length;
    $('#xplan').innerHTML=`Duración <b>${fmtDur(d)}</b> · tamaño aproximado <b>${fmtMB(est)}</b>. La exportación va en tiempo real: tardará unos <b>${fmtDur(d+3)}</b>.<br>`+
      (stream?`Se grabará <b>directo a tu disco</b> mientras avanza (te pedirá dónde guardarlo), así no se llena la memoria.`:
       parts>1?`Para que el navegador no se quede sin memoria, se exportará en <b>${parts} partes</b> de ~${fmtDur(d/parts)}. Al terminar cada parte la descargas y sigue la siguiente. Puedes unirlas luego con cualquier editor o con <b>ffmpeg</b>.`:`El video cabe en memoria sin problema.`)+
      `<br>Deja esta pestaña abierta y, mejor, visible.${miss?`<br><b style="color:var(--acc)">Atención:</b> faltan ${miss} medio(s); saldrán como recuadros rojos.`:''}`};plan();
  dlg.addEventListener('click',e=>safeA(async()=>{const ch=e.target.closest('[data-g] button');if(ch){const g=ch.parentElement.dataset.g;$$('button',ch.parentElement).forEach(b=>b.classList.toggle('on',b===ch));sel[g]=g==='fmt'?ch.dataset.v:+ch.dataset.v;plan();return}
    const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='x')closeModal();
    else if(a==='unsafe'){try{localStorage.removeItem('montaje.safe')}catch(_){}b.parentElement.remove();log('info','Modo seguro de exportación desactivado')}
    else if(a==='go'){sel.mute=$('#xMute').checked;sel.mime=mm[sel.fmt];sel.stream=stream;sel.parts=stream?[[0,d]]:planParts(d,sel.br);sel.part=0;await startExport(sel)}
    else if(a==='cancel')finishExport(true);
    else if(a==='dl'){const ok=await saveFile(b.dataset.name,lastExport,'Video');if(ok){lastExport=null;const o=expOpts;if(o&&o.part<o.parts.length-1){o.part++;await startExport(o,true)}else{$('#xf').innerHTML=`<button class="btn pri" data-a="close">Cerrar</button>`}}}
    else if(a==='close'){UI.exporting=false;lastExport=null;closeModal()}},'exportar'))}
function partName(o){const base=`${slug(P.name)}-${o.H<o.W?o.H:o.W}p`;return o.parts.length>1?`${base}-parte${o.part+1}de${o.parts.length}.${o.fmt}`:`${base}.${o.fmt}`}
async function startExport(o,cont){
  const[bw,bh]=RATIOS[P.ratio];const sc=o.res/Math.min(bw,bh);o.W=Math.round(bw*sc/2)*2;o.H=Math.round(bh*sc/2)*2;
  writer=null;written=0;writeErr=null;writeQ=Promise.resolve();
  if(o.stream){/* debe ser lo primero tras el clic: el navegador exige el gesto del usuario */
    try{const ext=o.fmt;const h=await window.showSaveFilePicker({suggestedName:partName(o),types:[{description:'Video '+ext.toUpperCase(),accept:{[`video/${ext}`]:['.'+ext]}}]});writer=await h.createWritable()}
    catch(e){if(e&&e.name==='AbortError'){log('info','Exportación cancelada al elegir dónde guardar');return}
      log('warn','No se pudo grabar directo al disco; se exportará por partes en memoria',e&&e.message);o.stream=false;o.parts=planParts(projDur(),o.br);o.part=0}}
  [expFrom,expTo]=o.parts[o.part];
  XC=document.createElement('canvas');XC.width=o.W;XC.height=o.H;XX=XC.getContext('2d',{alpha:false});
  ensureAC();if(AC)await AC.resume().catch(()=>{});
  let stream=null;gw=null;gen=null;capMode='';
  if(o.capture!=='legacy'&&window.MediaStreamTrackGenerator&&window.VideoFrame){try{gen=new MediaStreamTrackGenerator({kind:'video'});gw=gen.writable.getWriter();stream=new MediaStream([gen]);capMode='generador de cuadros'}catch(e){gen=null;gw=null;log('warn','Generador de cuadros no disponible; se usa captureStream',e.message)}}
  if(!stream){stream=XC.captureStream(o.fps);capMode='captureStream'}let audio=false;
  if(AC){try{expDest=AC.createMediaStreamDestination();master.connect(expDest);const at=expDest.stream.getAudioTracks()[0];if(at){stream.addTrack(at);audio=true}if(o.mute)spk.gain.value=0}catch(e){log('warn','La exportación saldrá sin audio',e.message)}}
  try{rec=new MediaRecorder(stream,{mimeType:o.mime,videoBitsPerSecond:o.br,audioBitsPerSecond:192000})}catch(e){log('error','No se pudo iniciar el grabador: '+e.message);cleanupExport();if(writer)writer.abort().catch(()=>{});return}
  chunks=[];expMime=o.mime;expOpts=o;
  rec.ondataavailable=e=>{if(!e.data||!e.data.size)return;
    if(writer){const blob=e.data;written+=blob.size;writeQ=writeQ.then(()=>writer.write(blob)).catch(err=>{if(!writeErr){writeErr=err;log('error','Error al escribir en el disco: '+err.message+'. ¿Disco lleno?');finishExport(true)}})}
    else{chunks.push(e.data);written+=e.data.size;if(written>RAM_SAFE*1.6){log('error',`La parte superó ${fmtMB(written)} en memoria; se detiene para evitar que el navegador se cierre. Baja la calidad o la resolución.`);finishExport(true)}}};
  rec.onerror=e=>log('error','Error del grabador durante la exportación',e.error&&e.error.message);rec.onstop=()=>safeA(onRecStop,'terminar exportación');
  const pl=o.parts.length>1?` · parte ${o.part+1} de ${o.parts.length}`:'';
  $('#xb').innerHTML=`<p style="margin:0">${o.W}×${o.H} · ${o.fps} fps · ${o.fmt.toUpperCase()}${audio?' con audio':' sin audio'}${pl}${writer?' · directo al disco':''}</p><div class="bar"><i id="xbar"></i></div><p class="note" id="xinfo" style="margin:0">Preparando medios…</p>`;
  $('#xf').innerHTML=`<button class="btn dan" data-a="cancel">Cancelar exportación</button>`;
  UI.exporting=true;UI.sel=null;renderTimelineSel();UI.t=expFrom;sync(expFrom,false);const st=performance.now();while(performance.now()-st<3000){if(![...EL.values()].some(x=>x.el.seeking||x.el.readyState<2))break;await sleep(60)}
  if(!UI.exporting)return;
  try{localStorage.setItem(EXPKEY,JSON.stringify({t:new Date().toISOString(),dur:projDur(),from:expFrom,to:expTo,res:o.res,br:o.br,fmt:o.fmt,disk:!!writer,part:o.part+1,parts:o.parts.length,mime:o.mime,cap:capMode,ver:chromeVer(),written:0}))}catch(_){}
  log('action',`Exportación iniciada${pl}: ${tc(expFrom)}–${tc(expTo)}, ${o.W}×${o.H}, ${o.fps} fps, ${o.br/1e6} Mbps, ${o.mime}${audio?'':' (sin audio)'}${writer?', directo al disco':', en memoria'}, captura: ${capMode}, ${browserTxt()}`);flushLog();
  poolPeak=0;lastCk=fT0=performance.now();fCount=0;rec.start(1000);expStart=performance.now();UI.playing=true;t0=expFrom;p0=performance.now();updPlay();startClock(o.fps)}
/* reloj en Worker: no se congela si la ventana queda tapada (requestAnimationFrame sí) */
function startClock(fps){try{if(!clockW){const src='let id;onmessage=e=>{clearInterval(id);if(e.data>0)id=setInterval(()=>postMessage(0),1000/e.data)}';clockW=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));clockW.onmessage=()=>{try{exportStep(performance.now())}catch(e){reportOnce('xstep:'+e.message,'Error durante la exportación: '+e.message)}}}clockW.postMessage(fps)}catch(e){clockW=null;log('warn','Reloj en segundo plano no disponible; mantén la pestaña visible',e.message)}}
function stopClock(){try{clockW&&clockW.postMessage(0)}catch(_){}}
let lastPrev=0,fCount=0,fT0=0,fpsLow=0;
function exportStep(now){if(!UI.exporting||!UI.playing||!XX)return;UI.t=t0+(now-p0)/1000;if(UI.t>=expTo){UI.t=expTo;finishExport(false);return}
  sync(UI.t,true);render(XX,XC.width,XC.height,UI.t,false);fCount++;
  if(gw){if(gw.desiredSize===null||gw.desiredSize>0){try{const vf=new VideoFrame(XC,{timestamp:Math.round((now-expStart)*1000)});gw.write(vf).catch(()=>{try{vf.close()}catch(_){}})}catch(e){reportOnce('vf:'+e.message,'No se pudo enviar un cuadro al grabador: '+e.message)}}}
  if(now-lastCk>2000)try{const x=JSON.parse(localStorage.getItem(EXPKEY)||'null');if(x){x.written=written;x.at=UI.t;localStorage.setItem(EXPKEY,JSON.stringify(x))}}catch(_){}
  if(now-lastCk>15000){const fps=fCount/((now-fT0)/1000);fCount=0;fT0=now;lastCk=now;const tgt=expOpts?expOpts.fps:30;
    log(fps<tgt*.7?'warn':'info',`Exportando ${tc(UI.t)} · ${fmtMB(written)} ${writer?'en disco':'en memoria'} · ${fps.toFixed(0)} de ${tgt} cuadros/s · reproductores ${EL.size}${memTxt()}`+(fps<tgt*.7?' — el equipo no alcanza: el video puede verse entrecortado; baja a 720p o cierra otras pestañas':''));flushLog()}
  if(!document.hidden&&now-lastPrev>100){lastPrev=now;cx.setTransform(1,0,0,1,0,0);cx.drawImage(XC,0,0,cv.width,cv.height);expProgress();updPlayhead()}}
let lastCk=0;
function memTxt(){try{const m=performance.memory;return m?` · memoria JS ${fmtMB(m.usedJSHeapSize)} de ${fmtMB(m.jsHeapSizeLimit)}`:''}catch(_){return''}}
function expProgress(){const d=projDur(),o=expOpts;const p=clamp(UI.t/d,0,1);const b=$('#xbar');if(b)b.style.width=(p*100).toFixed(1)+'%';const i=$('#xinfo');if(i)i.textContent=`${Math.round(p*100)}% · ${tc(UI.t)} de ${tc(d)} · faltan ~${fmtDur(expTo-UI.t)}${o&&o.parts.length>1?` de esta parte`:''} · ${fmtMB(written)} ${writer?'escritos en disco':'en memoria'}`}
function finishExport(cancel){if(!UI.exporting&&!rec)return;stopClock();UI.playing=false;updPlay();sync(UI.t,false);if(rec&&rec.state!=='inactive'){rec._cancel=cancel;try{rec.stop()}catch(e){log('error','No se pudo detener el grabador',e.message);cleanupExport()}}else cleanupExport();if(cancel&&!writeErr)log('warn','Exportación cancelada')}
async function onRecStop(){const cancel=rec&&rec._cancel;const o=expOpts;rec=null;cleanupExport(true);try{localStorage.removeItem(EXPKEY)}catch(_){}
  const secs=((performance.now()-expStart)/1000).toFixed(0),name=partName(o);
  if(writer){const w=writer;writer=null;try{await writeQ;if(cancel)await w.abort();else await w.close()}catch(e){log('error','No se pudo cerrar el archivo: '+e.message)}
    if(cancel){UI.exporting=false;closeModal();return}
    log('action',`Exportación terminada directo al disco: ${name} (${fmtMB(written)}, ${secs} s, máx. ${poolPeak} reproductores${memTxt()})`);
    $('#xb').innerHTML=`<div class="tip"><b>¡Listo!</b> ${esc(name)} · ${fmtMB(written)} · ${o.W}×${o.H}<br>Ya está guardado en la carpeta que elegiste.</div>`;$('#xf').innerHTML=`<button class="btn pri" data-a="close">Cerrar</button>`;UI.exporting=false;return}
  if(cancel){chunks=[];UI.exporting=false;closeModal();return}
  const blob=new Blob(chunks,{type:expMime.split(';')[0]});chunks=[];lastExport=blob;
  if(!blob.size){log('error','La exportación salió vacía. Prueba otro formato o una resolución menor.');UI.exporting=false;closeModal();return}
  const more=o.part<o.parts.length-1;
  log('action',`Exportación terminada: ${name} (${fmtMB(blob.size)}, ${secs} s, máx. ${poolPeak} reproductores${memTxt()})`);
  $('#xb').innerHTML=`<div class="tip"><b>${more?`Parte ${o.part+1} de ${o.parts.length} lista`:'¡Listo!'}</b> ${esc(name)} · ${fmtMB(blob.size)} · ${o.W}×${o.H}</div><p class="note" style="margin:0">${more?'Descárgala y la siguiente parte empezará sola. Así la memoria se libera entre partes.':'Pulsa Descargar para guardarlo.'}${o.fmt==='webm'?' WebM se reproduce en Chrome, Edge y VLC, y YouTube lo acepta.':''}</p>`;
  $('#xf').innerHTML=`<button class="btn" data-a="close">${more?'Detener aquí':'Cerrar'}</button><button class="btn pri" data-a="dl" data-name="${esc(name)}">${ic('down')}${more?`Descargar parte ${o.part+1} y continuar`:'Descargar video'}</button>`;UI.exporting=true;UI.playing=false}
function cleanupExport(keepModal){stopClock();try{gw&&gw.close().catch(()=>{})}catch(_){}gw=null;try{gen&&gen.stop()}catch(_){}gen=null;try{if(expDest&&master)master.disconnect(expDest)}catch(_){}expDest=null;if(spk)spk.gain.value=1;XC=null;XX=null;if(!keepModal){UI.exporting=false}dirty=true}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&UI.exporting&&UI.playing)log('warn','La pestaña pasó a segundo plano durante la exportación: si el video sale con saltos, repítela con la pestaña visible')});
window.addEventListener('beforeunload',e=>{if(UI.exporting&&UI.playing){e.preventDefault();e.returnValue=''}});

/* ---------- exportación de escritorio (FFmpeg) ---------- */
async function textPng(c,W,H){const x=c.txt;try{await document.fonts.load(`${x.italic?'italic ':''}${x.weight} 40px "${x.font}"`)}catch(_){}
  const sc=c.scale||1,k=Math.min(W,H)/1080*sc,fs=x.size*k,mg=Math.ceil(fs*.5+(x.stroke||0)*k*2+4);
  const t=document.createElement('canvas');t.width=t.height=4;const sz=drawText(t.getContext('2d'),W,H,c,sc,1);
  const cw=Math.max(2,Math.ceil((sz[0]+2*mg)/2)*2),ch=Math.max(2,Math.ceil((sz[1]+2*mg)/2)*2);
  const v=document.createElement('canvas');v.width=cw;v.height=ch;const g=v.getContext('2d');g.translate(cw/2,ch/2);drawText(g,W,H,c,sc,1);return{dataUrl:v.toDataURL('image/png'),w:cw,h:ch}}
function marcaPng(W){const s=Math.max(1,W/1280),fs=Math.round(32*s),pad=Math.round(12*s),txt='⚡ Flasheo';
  const c=document.createElement('canvas'),x=c.getContext('2d');x.font=`700 ${fs}px Inter,system-ui,sans-serif`;
  const tw=Math.ceil(x.measureText(txt).width);c.width=Math.max(2,Math.ceil((tw+pad*2)/2)*2);c.height=Math.max(2,Math.ceil((fs*1.4+pad)/2)*2);
  x.font=`700 ${fs}px Inter,system-ui,sans-serif`;x.textBaseline='middle';x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=Math.round(6*s);x.shadowOffsetY=Math.round(2*s);x.globalAlpha=.9;x.fillStyle='#fff';x.fillText(txt,pad,c.height/2);
  return{dataUrl:c.toDataURL('image/png'),w:c.width,h:c.height}}
const QUAL={draft:[28,'ultrafast','Borrador','rápido, para revisar'],std:[21,'veryfast','Estándar','buen equilibrio'],high:[18,'medium','Alta','más lento, más nítido'],max:[16,'slow','Máxima','el más lento']};
function openExportDesk(){const d=projDur();if(d<=0){toast('No hay nada que exportar todavía');return}pause();
  const miss=P.clips.filter(c=>c.kind!=='text'&&!M.has(c.mediaId)).length;const sel={res:1080,fps:P.fps,q:'std',codec:'h264',fmt:'mp4',mode:'auto',prio:LIG_PRIO,accel:'auto',marca:'breve'};
  const dlg=modal(`<header><h2>Exportar video</h2><button class="tb ic" data-a="x" title="Cerrar">${ic('x')}</button></header><div class="bd" id="xb">
    <div class="ctl"><span class="lbl">Formato</span><div class="chips" data-g="fmt"><button data-v="mp4" class="on">Video MP4</button><button data-v="mp3">Solo audio MP3</button></div></div>
    <div class="ctl xv"><span class="lbl">Resolución</span><div class="chips" data-g="res">${[[480,'480p · borradores'],[720,'720p · HD, archivo pequeño'],[1080,'1080p · Full HD'],[1440,'1440p · 2K'],[2160,'2160p · 4K']].map(([v,n])=>`<button data-v="${v}" class="${v===1080?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="ctl xv"><span class="lbl">Cuadros por segundo</span><div class="chips" data-g="fps">${[24,25,30,60].map(v=>`<button data-v="${v}" class="${v===P.fps?'on':''}">${v}</button>`).join('')}</div></div>
    <div class="ctl xv"><span class="lbl">Calidad</span><div class="chips" data-g="q">${Object.entries(QUAL).map(([k,[,,n,h]])=>`<button data-v="${k}" class="${k==='std'?'on':''}" title="${h}">${n}</button>`).join('')}</div></div>
    <div class="ctl xv"><span class="lbl">Marca Flasheo</span><div class="chips" data-g="marca"><button data-v="breve" class="on" title="Un logo chiquito en la esquina, solo al inicio (~1,5 s)">Breve · al inicio</button><button data-v="siempre" title="Logo chiquito en la esquina, todo el video">Siempre</button><button data-v="no" title="Exportar sin la marca">Sin marca</button></div></div>
    <div class="ctl xv"><span class="lbl">Códec</span><div class="chips" data-g="codec"><button data-v="h264" class="on" title="Se abre en todo: WhatsApp, Windows, celulares, YouTube">H.264 · compatible con todo</button><button data-v="h265" title="Mismo aspecto con menos peso; algunos equipos viejos no lo abren">H.265 · archivo más pequeño</button></div></div>
    ${LIGERO?`<div class="ctl"><span class="lbl">Velocidad</span><div class="chips" data-g="mode"><button data-v="auto" class="on" title="Si solo hay cortes, copia sin recodificar (segundos). Si no, divide el video en tramos y los procesa a la vez.">Lo más rápido · automático</button><button data-v="normal" title="Un solo proceso, de principio a fin">Normal</button></div></div>
    <div class="ctl"><span class="lbl">Prioridad del render</span><div class="chips" data-g="prio"><button data-v="baja" class="${LIG_PRIO==='baja'?'on':''}" title="La PC sigue fluida para otras cosas">Baja · sigo usando la PC</button><button data-v="normal" class="${LIG_PRIO==='normal'?'on':''}">Normal</button><button data-v="alta" class="${LIG_PRIO==='alta'?'on':''}" title="PC dedicada a renderizar">Alta · PC dedicada</button></div></div>
    <div class="ctl xv"><span class="lbl">Aceleración</span><div class="chips" data-g="accel"><button data-v="auto" class="on" title="Si tu equipo tiene GPU compatible (NVIDIA, AMD o Intel) la usa: mucho más rápido y sin agotar la RAM. Si no, usa el CPU.">Automática · GPU si hay</button><button data-v="cpu" title="Solo CPU (libx264/libx265): un poco más lento, pero la mejor calidad por tamaño de archivo">CPU · máxima calidad</button></div></div>`:''}
    <div class="tip" id="xplan"></div></div>
    <footer id="xf"><button class="btn" data-a="x">Cancelar</button><button class="btn pri" data-a="go">${ic('down')}Exportar…</button></footer>`);
  const plan=()=>{const isA=sel.fmt==='mp3';$$('.xv',dlg).forEach(e=>e.hidden=isA);const[bw,bh]=RATIOS[P.ratio];const sc=sel.res/Math.min(bw,bh);
    $('#xplan').innerHTML=isA?`Se exporta solo el audio mezclado de <b>${fmtDur(d)}</b> en MP3 (256 kbps).`:`Video de <b>${fmtDur(d)}</b> a <b>${Math.round(bw*sc/2)*2}×${Math.round(bh*sc/2)*2}</b>, ${sel.fps} cps, calidad ${QUAL[sel.q][2].toLowerCase()} (${QUAL[sel.q][3]}). Lo procesa FFmpeg directamente desde tus archivos: normalmente <b>más rápido que la duración del video</b> y sin límite de memoria. Puedes seguir usando la PC.${miss?`<br><b style="color:var(--acc)">Atención:</b> faltan ${miss} medio(s); se omitirán.`:''}`};plan();
  dlg.addEventListener('click',e=>safeA(async()=>{const ch=e.target.closest('[data-g] button');if(ch){const g=ch.parentElement.dataset.g;$$('button',ch.parentElement).forEach(b=>b.classList.toggle('on',b===ch));sel[g]=['res','fps'].includes(g)?+ch.dataset.v:ch.dataset.v;plan();return}
    const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='x'||a==='close'){UI.exporting=false;closeModal()}else if(a==='go')await runExportDesk(sel);else if(a==='cancel'){D.exportCancel();log('warn','Cancelando exportación…')}
    else if(a==='show')D.showItem(b.dataset.p);else if(a==='open')D.openPath(b.dataset.p);else if(a==='logs')D.openLogFolder()},'exportar'))}
let LIG_PRIO='normal';
async function runExportDesk(sel){
  const isA=sel.fmt==='mp3',[bw,bh]=RATIOS[P.ratio],sc=sel.res/Math.min(bw,bh),W=Math.round(bw*sc/2)*2,H=Math.round(bh*sc/2)*2;
  const out=await D.exportTarget({name:`${slug(P.name)}${isA?'':'-'+sel.res+'p'}`,ext:isA?'mp3':'mp4'});if(!out)return;
  $('#xb').innerHTML=`<p style="margin:0" id="xhead">Preparando…</p><div class="bar"><i id="xbar"></i></div><p class="note" id="xinfo" style="margin:0">Dibujando textos…</p>`;
  $('#xf').innerHTML=`<button class="btn dan" data-a="cancel">Cancelar exportación</button>`;UI.exporting=true;
  const texts=[],textPngs={};
  if(!isA)for(const c of P.clips.filter(c=>c.kind==='text')){const tr=trackOf(c.trackId);if(tr&&tr.hidden)continue;const r=await textPng(c,W,H);const file=`t_${c.id}.png`;texts.push({file,dataUrl:r.dataUrl});textPngs[c.id]={path:'@TXT@'+file,w:r.w,h:r.h}}
  let marca;if(!isA&&sel.marca!=='no'){const wm=marcaPng(W);texts.push({file:'t_marca.png',dataUrl:wm.dataUrl});marca={modo:sel.marca,w:wm.w,h:wm.h}}
  const media={};for(const m of M.values())media[m.id]={path:m.path,kind:m.kind,w:m.w,h:m.h,duration:m.duration,hasAudio:m.hasAudio};
  const [crf,preset]=QUAL[sel.q];
  let job;try{job=MontajeExport.build(P,media,{W,H,fps:sel.fps,crf,preset,codec:sel.codec,audioOnly:isA,out,scriptPath:'@SCRIPT@'},textPngs)}catch(e){log('error','No se pudo preparar la exportación: '+e.message);UI.exporting=false;closeModal();return}
  job.warnings.forEach(w=>log('warn',w));
  $('#xhead').textContent=isA?`MP3 · ${fmtDur(job.duration)}`:`${W}×${H} · ${sel.fps} cps · ${sel.codec==='h265'?'H.265':'H.264'} · calidad ${QUAL[sel.q][2]}`;
  log('action',`Exportación iniciada: ${out} · ${isA?'MP3':`${W}×${H}, ${sel.fps} cps, ${sel.codec}, CRF ${crf} ${preset}`} · ${job.inputs} entradas`);
  const t0=performance.now();const off=D.onExportProgress(pg=>{const p=clamp(pg.t/job.duration,0,1);const el=(performance.now()-t0)/1000;const eta=p>.02?el/p-el:0;
    const b=$('#xbar');if(b)b.style.width=(p*100).toFixed(1)+'%';const i=$('#xinfo');if(i)i.textContent=`${Math.round(p*100)}% · ${fmtDur(pg.t)} de ${fmtDur(job.duration)} · velocidad ${pg.speed||'—'}${eta?` · faltan ~${fmtDur(eta)}`:''}${pg.size?` · ${fmtMB(pg.size)}`:''}`});
  let r;try{r=LIGERO?await D.exportRun({P,media:Object.fromEntries([...M.values()].map(m=>[m.id,{path:m.path}])),texts,textPngs:Object.fromEntries(Object.entries(textPngs).map(([k,v])=>[k,{file:v.path.slice(5),w:v.w,h:v.h}])),o:{W,H,fps:sel.fps,crf,preset,codec:sel.codec,audioOnly:isA},out,mode:sel.mode,prio:sel.prio,accel:sel.accel,marca})
    :await D.exportRun({args:job.args,script:job.script,texts,out,duration:job.duration,inputs:job.inputs})}finally{off();UI.exporting=false}
  const secs=(performance.now()-t0)/1000;
  if(r.code===0){log('action',`Exportación terminada${r.via?' vía '+r.via:''}: ${out} (${fmtMB(r.size)}, ${fmtDur(secs)}, ${(job.duration/secs).toFixed(1)}× tiempo real)`);
    $('#xb').innerHTML=`<div class="tip"><b>¡Listo!</b> ${esc(out.split(/[\\/]/).pop())} · ${fmtMB(r.size)} · en ${fmtDur(secs)} (${(job.duration/secs).toFixed(1)}× más rápido que el video)${r.via?`<br><span class="note">Vía: ${r.via==='copia'?'corte sin recodificar (calidad original intacta)':r.via==='paralelo'?`en paralelo, ${r.parts} tramos a la vez`:'render normal'}${r.venc&&r.venc!=='cpu'?` · GPU ${r.venc.toUpperCase()}`:r.via!=='copia'?' · CPU':''}${r.why&&r.via!=='copia'&&sel.mode==='auto'?` · no se pudo cortar sin recodificar porque ${esc(r.why)}`:''}</span>`:''}</div>`;
    $('#xf').innerHTML=`<button class="btn" data-a="close">Cerrar</button><button class="btn" data-a="show" data-p="${esc(out)}">Mostrar en carpeta</button><button class="btn pri" data-a="open" data-p="${esc(out)}">${ic('play')}Ver video</button>`}
  else if(r.canceled){log('warn','Exportación cancelada');UI.exporting=false;closeModal()}
  else{log('error',`La exportación falló (código ${r.code}). ${(r.error||'')}`,(r.tail||'').split('\n').slice(-5).join(' | '));
    $('#xb').innerHTML=`<div class="tip" style="border-color:var(--acc)"><b style="color:var(--acc)">La exportación falló.</b> El detalle quedó en el registro (filtro, argumentos y el mensaje de FFmpeg). Abre la carpeta de registros y envíame el archivo de hoy.</div><pre style="font-size:11px;white-space:pre-wrap;max-height:140px;overflow:auto;user-select:text">${esc((r.tail||r.error||'').split('\n').slice(-8).join('\n'))}</pre>`;
    $('#xf').innerHTML=`<button class="btn" data-a="logs">Abrir carpeta de registros</button><button class="btn pri" data-a="close">Cerrar</button>`}}

/* =================== teclado, archivos, arrastre global =================== */
document.addEventListener('keydown',e=>{const tag=(e.target.tagName||'').toLowerCase();if(tag==='input'&&!['range','checkbox'].includes(e.target.type)||tag==='textarea'||tag==='select'||e.target.isContentEditable)return;
  if(!ov.hidden){if(e.key==='Escape')closeModal();return}if(capKey)return;
  if(e.key==='Escape'){hideMenu();select(null);return}
  const a=KEYIDX.get(comboOf(e));if(a){e.preventDefault();act(a)}});
$('#fileIn').addEventListener('change',e=>safeA(async()=>{const fs=[...e.target.files];e.target.value='';const ms=await importFiles(fs);if(ms.length&&!P.clips.length&&!UI.pro){for(const m of ms)addMedia(m,{},true);commit(`Añadidos ${ms.length} medio(s) a la línea de tiempo`);toast('Listo: tus medios ya están en la línea de tiempo')}},'importar'));
$('#projIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)openProject(f)});
let dragDepth=0;const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
window.addEventListener('dragenter',e=>{if(!hasFiles(e))return;dragDepth++;if(!e.target.closest||!e.target.closest('.tls'))document.body.classList.add('over-all')});
window.addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)document.body.classList.remove('over-all')});
window.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();document.body.classList.toggle('over-all',!e.target.closest('.tls'))}});
window.addEventListener('drop',e=>{dragDepth=0;document.body.classList.remove('over-all');if(!hasFiles(e))return;e.preventDefault();importFiles(e.dataTransfer.files)});
/* nombre, formato, zoom, divisor */
const pn=$('#pname');pn.addEventListener('change',()=>{P.name=pn.value.trim().slice(0,80)||'Mi proyecto';commit('Proyecto renombrado: '+P.name)});pn.addEventListener('keydown',e=>{if(e.key==='Enter')pn.blur()});
const rs=$('#ratioSel');rs.innerHTML=Object.entries(RATIOS).map(([k,v])=>`<option value="${k}">${v[2]}</option>`).join('');rs.addEventListener('change',()=>{P.ratio=rs.value;sizeCanvas();commit('Formato cambiado a '+P.ratio)});
$('#zoom').addEventListener('input',e=>setZoom(4*Math.pow(500/4,e.target.value/100)));
{const sp=$('#split');let y0=0,h0=0,on=false;sp.addEventListener('pointerdown',e=>{on=true;y0=e.clientY;h0=$('.tl').getBoundingClientRect().height;sp.setPointerCapture(e.pointerId)});sp.addEventListener('pointermove',e=>{if(!on)return;const h=clamp(h0-(e.clientY-y0),150,innerHeight-280);document.documentElement.style.setProperty('--tlh',h+'px')});sp.addEventListener('pointerup',()=>{on=false;try{localStorage.setItem('montaje.tlh',getComputedStyle(document.documentElement).getPropertyValue('--tlh'))}catch(_){}})}

function renderAll(){updTitle();$('#pname').value=P.name;$('#ratioSel').value=P.ratio;sizeCanvas();renderTimeline();renderInspector();renderPanel();$('#bUndo').disabled=!past.length;$('#bRedo').disabled=!future.length;dirty=true}

/* =================== arranque =================== */
function checkSupport(){if(D)return;const miss=[];if(!window.MediaRecorder)miss.push('MediaRecorder (exportar)');if(!cv.captureStream)miss.push('captureStream (exportar)');if(!HAS_FILTER)miss.push('filtros de color en lienzo');if(!window.indexedDB)miss.push('IndexedDB (autoguardado)');
  if(miss.length){log('warn','Funciones no disponibles en este navegador: '+miss.join(', ')+'. Recomendado: Chrome o Edge actualizado.');if(!window.MediaRecorder||!cv.captureStream){const b=document.createElement('div');b.className='banner';b.textContent='Este navegador no puede exportar video. Usa Chrome o Edge en tu computadora.';document.body.appendChild(b);setTimeout(()=>b.remove(),9000)}}}
async function bootDesk(){
  try{const inf=await D.info();if(LIGERO){LIG_PRIO=inf.prioridad||'normal';log('info',`Flasheo ${inf.version} · ${inf.platform} · ${inf.cpus} núcleos · ${inf.ramGB} GB RAM · videos en ${inf.salida} · proyectos en ${inf.proyectos}`)}else log('info',`Electron ${inf.electron} · ${inf.platform} · datos en ${inf.data}`);if(!inf.ffmpegOk)log('error','No se encontró FFmpeg ('+inf.ffmpeg+'): la exportación no funcionará. Reinstala Flasheo.')}catch(_){}
  let raw=null;try{raw=await D.autosaveRead()}catch(_){}
  if(raw){try{const j=JSON.parse(raw);let miss=0;
      for(const e of (Array.isArray(j.library)?j.library:[]).slice(0,2000).map(sanLib).filter(Boolean)){if(e.path&&await D.exists(e.path)){try{await loadMediaDesk(null,e.id,e)}catch(err){miss++;log('warn',`No se pudo restaurar "${e.name}": ${err.message}`)}}else{miss++;log('warn',`Falta el archivo "${e.name}" (${e.path}); impórtalo de nuevo y se reconecta`)}}
      P=validate(j.project);snap=JSON.stringify(P);PROJ_PATH=j.projectPath||null;log('info',`Proyecto restaurado: "${P.name}" (${P.clips.length} clips, ${M.size} medios${miss?`, ${miss} faltantes`:''})`)}
    catch(e){log('warn','El autoguardado estaba dañado; se empezó un proyecto nuevo',e.message)}}
  $('#stSave').textContent='Autoguardado activo';updTitle()}
async function boot(){
  log('info',`Flasheo ${VERSION} iniciado${LIGERO?' (local)':D?' (app de Windows)':''} · © 2026 ${AUTOR} · ${OBRA}`,navigator.userAgent.slice(0,140));log('info',LIBRE);checkSupport();
  if(!D)try{const x=JSON.parse(localStorage.getItem('montaje.export.inflight')||'null');if(x){localStorage.removeItem('montaje.export.inflight');
    const early=(x.written||0)<2e6;const desc=`${x.t.slice(0,16).replace('T',' ')}, ${fmtDur(x.dur)} de video, ${x.res}p, ${x.br/1e6} Mbps, ${(x.mime||'').split(';')[0]||x.fmt}${x.cap?', captura '+x.cap:''}${x.ver?', Chrome '+x.ver:''}, ${fmtMB(x.written||0)} escritos al caer${x.at!=null?' en '+fmtDur(x.at):''}`;
    if(early){try{localStorage.setItem('montaje.safe','1')}catch(_){}log('error',`La exportación anterior se cerró al EMPEZAR a grabar (${desc}). No fue falta de memoria: es un fallo del navegador al grabar video${BUGGY(x.ver||chromeVer())?' (Chrome 149 tiene este fallo conocido; actualiza a 150 o superior)':''}. Se activó el modo seguro: la próxima exportación usará WebM. Si vuelve a pasar, actualiza Chrome o usa Edge/Firefox.`)}
    else log('error',`La exportación anterior no terminó (${desc}). Probablemente el navegador se quedó sin memoria. Prueba con 720p o calidad Ligera, o el archivo index.html con grabación directa al disco.`)}}catch(_){}
  if(!D&&BUGGY(chromeVer()))log('warn',`Tu ${browserTxt()} tiene un fallo conocido al grabar video (puede cerrar la pestaña al exportar). Actualiza a la versión 150 o superior.`);
  try{const m=localStorage.getItem('montaje.mode');if(m)UI.pro=m==='pro';const q=+localStorage.getItem('montaje.q');if([.33,.5,1].includes(q))UI.quality=q;const h=localStorage.getItem('montaje.tlh');if(h)document.documentElement.style.setProperty('--tlh',h)}catch(_){}
  document.body.classList.toggle('pro',UI.pro);$$('[data-mode]').forEach(b=>b.classList.toggle('on',(b.dataset.mode==='pro')===UI.pro));
  renderAll();requestAnimationFrame(loop);
  if(D){await bootDesk()}else try{DB=await idbOpen();const recs=await new Promise((res,rej)=>{const q=DB.transaction('media').objectStore('media').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
    for(const r of recs){try{await loadMedia(new File([r.blob],r.name,{type:r.blob.type}),r.id,r)}catch(e){log('warn',`No se pudo restaurar "${r.name}": ${e.message}`)}}
    const pj=await new Promise((res,rej)=>{const q=DB.transaction('kv').objectStore('kv').get('project');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
    if(pj){try{P=validate(JSON.parse(pj));snap=JSON.stringify(P);log('info',`Proyecto restaurado: "${P.name}" (${P.clips.length} clips, ${M.size} medios)`)}catch(e){log('warn','El autoguardado estaba dañado; se empezó un proyecto nuevo',e.message)}}
    $('#stSave').textContent='Autoguardado activo'}
  catch(e){DB=null;log('warn','Almacenamiento del navegador no disponible: el proyecto no se autoguardará. Usa "Guardar" para conservarlo.',e&&e.message);$('#stSave').textContent='Sin autoguardado'}
  renderAll();setZoom(UI.pps,0);welcome();konami()}
/* relajito: código Konami (↑↑↓↓←→←→ B A) → confeti. No se traga las teclas del editor. */
function konami(){const seq=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];let i=0;
  addEventListener('keydown',e=>{const k=e.key&&e.key.length===1?e.key.toLowerCase():e.key;i=(k===seq[i])?i+1:(k===seq[0]?1:0);if(i===seq.length){i=0;fiesta()}})}
function fiesta(){toast('🎉 ¡Modo fiesta! Hecho con cariño por Grld 🎬');let reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){}if(reduce)return;
  const wrap=document.createElement('div');wrap.style.cssText='position:fixed;inset:0;z-index:100000;pointer-events:none;overflow:hidden';document.body.appendChild(wrap);
  const cols=['#EC4899','#2563EB','#F59E0B','#10B981','#A855F7','#F8FAFC'];
  for(let n=0;n<90;n++){const p=document.createElement('div'),s=6+Math.random()*8;
    p.style.cssText=`position:absolute;top:-14px;left:${Math.random()*100}%;width:${s}px;height:${s*.6}px;background:${cols[n%cols.length]};border-radius:2px`;
    wrap.appendChild(p);const x=(Math.random()*2-1)*180,rot=Math.random()*720-360,dur=2600+Math.random()*1600;
    p.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${x}px,${innerHeight+40}px) rotate(${rot}deg)`,opacity:.9}],{duration:dur,easing:'cubic-bezier(.3,.6,.5,1)',delay:Math.random()*250,fill:'forwards'})}
  setTimeout(()=>wrap.remove(),4400)}
boot();
}
