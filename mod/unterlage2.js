// mod:unterlage2 – Unterlage einfacher (Christian 19.12.2026: «Bei Verschieben und Ausrichten bin ich ganz rausgekommen …
// Ich will einfach, wenn ich den Plan auswähle, dann will ihn drin haben und dann soll er erkennen.»)
// Hier: Rechtsklick auf die Unterlage (Korrekturen), Raumnamen und Flächen aus dem Text eines Vektor-PDF, Raumstempel an
// eine freie Stelle im Raum (nicht über Texte der Unterlage), Prüfung «Fläche weicht vom alten Plan ab».
// Ablauf beim Laden (gesperrt, erkannt, ausgerichtet) und das schlanke Feld stehen in mod/unterlage.js (// mod:unterlage2).
const C=window.CAD;const H=C.HOOKS;
H.ctx=H.ctx||[];H.ctxLeer=H.ctxLeer||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const esc=s=>C.esc(String(s));
const UL=()=>window.UNTERLAGE;

/* ---------- Raumtexte aus dem PDF (pdf.js getTextContent) ----------
   Ein Raumstempel aus dem CAD: Nummer, Name, «BF 28.57 m²» (oft «BF» und Fläche als eigene Textstücke), «FF …» = Fensterfläche.
   Gelesen wird in der Schreibrichtung des Textes (Pläne liegen oft gedreht auf dem Blatt). */
const LAB=/^(BF|NGF|HNF|NNF|NF|GF|FF|NWF)\s*:?$/i;
const AREA=/^(?:(BF|NGF|HNF|NNF|NF|GF|FF|NWF)\s*:?\s*)?(\d{1,4}[.,]\d{1,2})\s*m(?:²|2)$/i;
const MAT=/^(parkett|platten|keramik|laminat|teppich|linoleum|weissputz|abrieb|anhydrit|zement|beton|gips|tapete|naturstein|holz|feinsteinzeug|vinyl|kork|unterlagsboden|ehemals|bestehend|neu\b)/i;
function isName(s){return /[A-Za-zÄÖÜäöüéèà]{3,}/.test(s)&&!AREA.test(s)&&!LAB.test(s)&&!/m²|\bm2\b|\d+[.,]\d+/.test(s)&&!MAT.test(s)&&!/^(UK|OK|RH|LH|BRH|STH|FBH|DN|NW)\b/i.test(s)&&s.length<=40&&!/:\s*\d|^\s*(M\s*)?1\s*:/.test(s)}
function stempelAusPdf(items,vp){
 const T=items.filter(i=>i.str&&i.str.trim()).map(i=>{const [a,b,c,d,e,f]=i.transform,h=Math.hypot(c,d)||Math.hypot(a,b)||1;return{s:i.str.trim().replace(/\s+/g,' '),o:[e,f],h,dir:nrm([a,b]),up:nrm([c,d])}});
 const rel=(q,p)=>{const d=sub(q.o,p.o);return[dot(d,p.dir),dot(d,p.up)]};
 const out=[],used=new Set();
 for(const t of T){const m=t.s.match(AREA);if(!m)continue;let lab=m[1],ref=t;
  if(!lab){let best=null,bd=1e9;for(const q of T){if(q===t||!LAB.test(q.s))continue;const r=rel(q,t);if(Math.abs(r[1])<.5*t.h&&r[0]<0&&r[0]>-6*t.h&&-r[0]<bd){bd=-r[0];best=q}}
   if(best){lab=best.s.replace(/[:\s]/g,'');ref=best}}
  if(lab&&/^FF$/i.test(lab))continue;// Fensterfläche
  let nm=null,nd=1e9;for(const q of T){if(q===t||q===ref||!isName(q.s))continue;const r=rel(q,ref);if(r[1]>.4*ref.h&&r[1]<3*ref.h&&Math.abs(r[0])<4*ref.h){const d=r[1]+Math.abs(r[0])*.3;if(d<nd){nd=d;nm=q}}}
  if(nm)used.add(nm);const o=[ref.o[0]+ref.dir[0]*ref.h+ref.up[0]*ref.h*.3,ref.o[1]+ref.dir[1]*ref.h+ref.up[1]*ref.h*.3];
  out.push({name:nm?nm.s:'',fl:parseFloat(m[2].replace(',','.')),ip:vp.convertToViewportPoint(o[0],o[1]),h:ref.h})}
 // Namen ohne Fläche (einfache Pläne): nur, wenn sie im Raum allein stehen – der Raum nimmt den grössten
 for(const q of T)if(!used.has(q)&&isName(q.s)){const o=[q.o[0]+q.dir[0]*q.h+q.up[0]*q.h*.3,q.o[1]+q.dir[1]*q.h+q.up[1]*q.h*.3];out.push({name:q.s,fl:null,lose:true,ip:vp.convertToViewportPoint(o[0],o[1]),h:q.h})}
 return out}
// Raum (Polygon im Modell) → {name, fl} aus den Raumtexten darin
function raumText(poly,stamps){const S=(stamps||[]).filter(s=>s.p&&C.inPoly(s.p,poly));if(!S.length)return null;
 const mitF=S.filter(s=>s.fl);if(mitF.length)return mitF.find(s=>s.name)||mitF[0];
 return S.slice().sort((a,b)=>b.h-a.h)[0]}

/* ---------- freie Stelle für den Raumstempel ----------
   Tinte der Unterlage (dunkle Punkte) als Summenbild; der Stempel kommt dorthin, wo am wenigsten Tinte liegt, möglichst
   nahe der Raummitte. */
const INK={};
async function prepInk(u){if(!u||u.kind!=='img'||!u.img)return;const src=u._url||u.img.src;if(!src)return;const key=u.id+'|'+String(u.img.src||'').length+'|'+(u.page||0);if(INK[u.id]&&INK[u.id].key===key)return;
 const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src}).catch(()=>null);if(!im)return;
 const k=Math.min(1,1400/Math.max(u.img.w,u.img.h)),W=Math.max(1,Math.round(u.img.w*k)),Hh=Math.max(1,Math.round(u.img.h*k));
 const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,Hh);g.drawImage(im,0,0,W,Hh);
 const D=g.getImageData(0,0,W,Hh).data,S=new Uint32Array((W+1)*(Hh+1));
 for(let y=0;y<Hh;y++){let row=0;for(let x=0;x<W;x++){const i=(y*W+x)*4;row+=(.299*D[i]+.587*D[i+1]+.114*D[i+2])<170?1:0;S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+row}}
 INK[u.id]={key,k,W,H:Hh,S}}
function inkIn(u,I,b){// b = Modell-Rechteck [x0,y0,x1,y1] → Anteil dunkler Punkte
 const q=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(p=>{const f=UL().M2F(u,p);return[f[0]*I.k,-f[1]*I.k]});
 const x0=Math.max(0,Math.floor(Math.min(...q.map(p=>p[0])))),x1=Math.min(I.W,Math.ceil(Math.max(...q.map(p=>p[0])))),y0=Math.max(0,Math.floor(Math.min(...q.map(p=>p[1])))),y1=Math.min(I.H,Math.ceil(Math.max(...q.map(p=>p[1]))));
 if(x1<=x0||y1<=y0)return 0;const W=I.W+1,S=I.S,n=S[y1*W+x1]-S[y0*W+x1]-S[y1*W+x0]+S[y0*W+x0];return n/((x1-x0)*(y1-y0))}
function stempelFlaeche(){const k=(C.scale||50)/1000,f=2.2*k,F=3.2*k;return{w2:4.5*f+.03,top:2.4*F+.03,bot:8.1*f-1.4*F+.03}}// um den Stempelpunkt, Modell (y nach oben)
function platz(r,u){const I=u&&INK[u.id];if(!I)return null;const {w2,top,bot}=stempelFlaeche(),b=C.bbox(r.poly),m=.05,c0=C.labelPt(r.poly);
 if(b[2]-b[0]<2*w2+2*m||b[3]-b[1]<top+bot+2*m)return null;
 const st=Math.max(.05,Math.min(.15,(b[2]-b[0])/40));let best=null,bs=1e18;
 for(let x=b[0]+w2+m;x<=b[2]-w2-m+1e-9;x+=st)for(let y=b[1]+bot+m;y<=b[3]-top-m+1e-9;y+=st){const R=[x-w2,y-bot,x+w2,y+top];
  if(![[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]].every(p=>C.inPoly(p,r.poly)))continue;
  const s=inkIn(u,I,R)+.004*len(sub([x,y],c0));if(s<bs){bs=s;best=[Math.round(x*1000)/1000,Math.round(y*1000)/1000]}}
 return best}

/* ---------- Prüfung: Fläche im alten Plan ---------- */
const fm=v=>C.fm(v);
function abweichung(r){if(!r.ulFl||r.ulFlOk)return null;const A=Math.abs(C.polyArea(r.poly)),d=(A-r.ulFl)/r.ulFl;return Math.abs(d)>.05?{A,d}:null}
H.checks.push(()=>C.M.rooms.filter(r=>r.lv===C.M.cur).map(r=>{const x=abweichung(r);if(!x)return null;
 return['w',`${r.name||'Raum'}: im alten Plan ${fm(r.ulFl)} m², gezeichnet ${fm(x.A)} m² (${x.d>0?'+':''}${Math.round(x.d*100)} %) – Wände prüfen oder «Stimmt so».`,r.id]}).filter(Boolean));
H.propsAdd.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='room')return'';const x=abweichung(el);if(!x)return'';
 return`<div class="pruefbox" style="margin:8px 0;padding:7px 8px;border:1px dashed #e8590c;border-radius:8px;background:#fff8f0;font-size:12px">Im alten Plan steht ${fm(el.ulFl)} m², gezeichnet sind ${fm(x.A)} m² (${x.d>0?'+':''}${Math.round(x.d*100)} %).<div style="margin-top:5px"><button data-ulflok="${id}" style="font:inherit;padding:3px 8px;border:1px solid #e8590c;border-radius:6px;background:#fff;cursor:pointer">Stimmt so</button></div></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ulflok]');if(!b)return;const r=C.findAny(b.dataset.ulflok);if(!r)return;r.ulFlOk=true;C.commit();C.refresh();C.say('Fläche bestätigt.')});

/* ---------- Rechtsklick auf die Unterlage: Korrekturen ---------- */
function ulAt(p){const L=(UL().UL[C.M.cur]||[]).filter(u=>u.vis);for(let i=L.length-1;i>=0;i--){const b=UL().modelBox(L[i]);if(p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3])return L[i]}return null}
function items(u){const X=UL(),ms=u.msst&&u.cal?u.msst:null;
 return[{t:'Massstab korrigieren (2 Punkte)',f:()=>X.korr(u,'mass')},
  {t:'Massstab 1:…',key:'›',sub:()=>[20,50,100,200].map(m=>({t:'1:'+m+(ms===m?' ✓':''),f:()=>X.msst(u,m)}))},
  {t:'Verschieben',f:()=>X.korr(u,'move')},{t:'Ausrichten (drehen)',f:()=>X.korr(u,'rot')},
  {t:u.lock?'Entsperren':'Sperren',f:()=>X.sperren(u,!u.lock)},{t:'Wände neu erkennen',f:()=>X.neu(u)}]}
H.ctxLeer.push(p=>{if(C.viewMode!=='plan'||!p)return[];const u=ulAt(p);return u?items(u):[]});
H.ctx.push((el,id,p)=>{if(C.viewMode!=='plan'||!p)return[];const u=ulAt(p);return u?[{t:'Unterlage',key:'›',sub:()=>items(u)}]:[]});

C.ul2={stempelAusPdf,raumText,prepInk,platz,isName,ulAt};
