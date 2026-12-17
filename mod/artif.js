// mod:artif – was im Artifact (claude.ai, iframe mit Sandbox/CSP) nicht geht (Christian 17.12.2026).
// 1. C.frage(text,{ok,ab,input,wert,gefahr}) → Promise: eigener kleiner Dialog statt der Browser-Dialoge (im Artifact gesperrt).
//    Rückgabe: ohne input true/false, mit input der Text oder null (Abbrechen).
// 2. C.zip1(name,data) → Blob: ZIP mit einer Datei, ohne Kompression (STORE), ohne Abhängigkeit. dl() im Kern packt
//    damit Dateien, deren Endung der Artifact-Download nicht erlaubt (.dxf, .ifc, .bzcad …).
// 3. C.svgPng(svgText,pxProMm) → Blob PNG: Planblatt als Bild (Export «Bild» auch ausserhalb der 3D-Ansicht).
const C=window.CAD;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Dialog ---------- */
const CSS=`#cfFrage{position:fixed;inset:0;background:rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;z-index:3000}
#cfFrage .fb{background:#fff;border-radius:10px;padding:14px 16px 12px;width:min(380px,92vw);box-shadow:0 10px 30px rgba(0,0,0,.22);font-size:13px}
#cfFrage .ft{margin:0 0 10px;line-height:1.4;white-space:pre-line}#cfFrage input{width:100%;box-sizing:border-box;font:inherit;padding:5px 7px;border:1px solid #cfd6de;border-radius:6px;margin:0 0 10px}
#cfFrage .fk{display:flex;gap:8px;justify-content:flex-end}#cfFrage button{font:inherit;padding:5px 12px;border-radius:6px;border:1px solid #cfd6de;background:#fff;cursor:pointer}
#cfFrage button.pri{background:var(--akzent,#1f4e79);border-color:var(--akzent,#1f4e79);color:#fff}#cfFrage button.weg{background:#b3261e;border-color:#b3261e;color:#fff}`;
document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
let OFFEN=null;
function frage(text,o={}){if(OFFEN)OFFEN(null);if(text&&typeof text==='object'){o=Object.assign({},text);if(o.abbr&&!o.ab)o.ab=o.abbr;text=(o.titel||'')+(o.text?'\n'+o.text:'')||'Bitte bestätigen'}// beide Aufrufformen (mod:fehler)
 const inp=o.input!=null||o.wert!=null;
 return new Promise(res=>{const d=document.createElement('div');d.id='cfFrage';
  d.innerHTML=`<div class="fb" role="dialog" aria-modal="true"><p class="ft">${esc(text)}</p>${inp?`<input type="text" value="${esc(o.wert??'')}" placeholder="${esc(o.input||'')}">`:''}
   <div class="fk">${o.ab===false?'':`<button data-f="ab">${esc(o.ab||'Abbrechen')}</button>`}<button data-f="ok" class="${o.gefahr?'weg':'pri'}">${esc(o.ok||'OK')}</button></div></div>`;
  document.body.appendChild(d);const i=d.querySelector('input');
  const zu=v=>{if(!d.isConnected)return;d.remove();document.removeEventListener('keydown',key,true);OFFEN=null;res(v)};
  const ja=()=>zu(inp?(i.value.trim()||null):true),nein=()=>zu(inp?null:false);
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();nein()}else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();ja()}else e.stopPropagation()};
  document.addEventListener('keydown',key,true);OFFEN=v=>zu(v);
  d.addEventListener('mousedown',e=>e.stopPropagation());
  d.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-f]');if(b)return b.dataset.f==='ok'?ja():nein();if(e.target===d)nein()});
  setTimeout(()=>{if(i){i.focus();i.select()}else d.querySelector('[data-f="ok"]').focus()},0)})}
C.frage=frage;
C.melde=(text)=>frage(text,{ab:false});

/* ---------- ZIP (STORE) ---------- */
let CRCT=null;
function crc32(u){if(!CRCT){CRCT=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRCT[n]=c>>>0}}
 let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function bytes(data){if(data instanceof Uint8Array)return data;if(data instanceof ArrayBuffer)return new Uint8Array(data);
 if(data&&typeof data.arrayBuffer==='function')return new Uint8Array(await data.arrayBuffer());return new TextEncoder().encode(String(data??''))}
async function zip1(name,data){const u=await bytes(data),nm=new TextEncoder().encode(String(name).split(/[\\/]/).pop()),cr=crc32(u),d=new Date();
 const tm=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xffff,dt=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xffff;
 const L=new DataView(new ArrayBuffer(30)),Z=new DataView(new ArrayBuffer(46)),E=new DataView(new ArrayBuffer(22));
 [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,cr,4],[18,u.length,4],[22,u.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?L.setUint32(o,v,true):L.setUint16(o,v,true));
 [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,cr,4],[20,u.length,4],[24,u.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,0,4]].forEach(([o,v,n])=>n===4?Z.setUint32(o,v,true):Z.setUint16(o,v,true));
 const off=30+nm.length+u.length,cs=46+nm.length;
 [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,1,2],[10,1,2],[12,cs,4],[16,off,4],[20,0,2]].forEach(([o,v,n])=>n===4?E.setUint32(o,v,true):E.setUint16(o,v,true));
 return new Blob([L,nm,u,Z,nm,E],{type:'application/zip'})}
C.zip1=zip1;

/* ---------- SVG → PNG ---------- */
async function svgPng(svgText,pxMm=6){const doc=new DOMParser().parseFromString(svgText,'image/svg+xml'),s=doc.documentElement;
 const vb=(s.getAttribute('viewBox')||'0 0 420 297').split(/[\s,]+/).map(Number),mm=v=>{const x=parseFloat(v);return/mm$/.test(String(v))?x:x/3.78};
 let wmm=mm(s.getAttribute('width')||vb[2]),hmm=mm(s.getAttribute('height')||vb[3]);if(!(wmm>0&&hmm>0)){wmm=vb[2];hmm=vb[3]}
 let W=Math.round(wmm*pxMm),H=Math.round(hmm*pxMm);const k=Math.min(1,7000/Math.max(W,H));W=Math.round(W*k);H=Math.round(H*k);
 s.setAttribute('width',W);s.setAttribute('height',H);const txt=new XMLSerializer().serializeToString(s);
 const img=new Image();img.decoding='sync';
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error('Bild aus dem Plan nicht lesbar'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(txt)});
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(img,0,0,W,H);
 return await new Promise((ok,no)=>{try{cv.toBlob(b=>b?ok(b):no(new Error('PNG leer')),'image/png')}catch(e){no(e)}})}
C.svgPng=svgPng;
