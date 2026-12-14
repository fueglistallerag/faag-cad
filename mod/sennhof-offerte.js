// mod:sennhof – Leser für Offerten/Apparatelisten von Sanitas Troesch (Spalten Pos.Nr · Menge · Überschrift · Artikelnummer ·
// Richtpreis · Betrag, 13-stellige Artikelnummern «8111 111.000.000», Raum-Überschriften, Sets «zugehörige Pos.Nr 1010 bis 1020»,
// Link-Annotationen auf den Profishop) und für das PDF «Masszeichnungen» (je Artikel Nummer + Name, darunter die Zeichnung).
// Reine Funktionen ohne window: Eingabe sind die Seiten aus pdf.js als {n, items:[{x,y,s,w}], links:[{u,r}], notes:[{s,r}]}.
export const ARTNR13=/^\d{4} \d{3}\.\d{3}\.\d{3}$/;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
export const ziffern=s=>String(s||'').replace(/\D/g,'');
// Profishop-Link ohne Werbe-Parameter (utm_…)
export function linkSauber(u){if(!u)return'';try{const x=new URL(u);for(const k of [...x.searchParams.keys()])if(/^utm_/i.test(k))x.searchParams.delete(k);return x.toString()}catch(e){return String(u).replace(/([?&])utm_[^&#]*&?/g,'$1').replace(/[?&]$/,'')}}
const zahl=s=>{const m=String(s).trim().match(/^((?:\d{1,3}(?:['’]\d{3})+|\d+)\.\d{2})$/);return m?+m[1].replace(/['’]/g,''):null};
function zeilen(items,tol=2.5){const L=[];for(const it of items){let l=L.find(l=>Math.abs(l.y-it.y)<tol);if(!l){l={y:it.y,it:[]};L.push(l)}l.it.push(it)}
 L.sort((a,b)=>b.y-a.y);for(const l of L)l.it.sort((a,b)=>a.x-b.x);return L}
const txt=a=>{let t='',ex=null;for(const i of a){t+=(ex!=null&&i.x-ex>1.5?' ':'')+i.s;ex=i.x+(i.w||0)}return t.replace(/\s+/g,' ').trim()};
export function istOfferte(pages){return pages.some(p=>p.items.some(i=>i.s.trim()==='Pos.Nr')&&p.items.some(i=>i.s.trim()==='Artikelnummer'))}
export function istMsz(pages){if(istOfferte(pages))return false;const h=pages.filter(p=>p.items.some(i=>ARTNR13.test(i.s.trim())&&i.x<150)).length;
 if(!h)return false;const kenn=pages.some(p=>p.items.some(i=>/^masszeichnung(en)?$|massangaben/i.test(i.s.trim())));
 const preise=pages.some(p=>p.items.some(i=>/^(?:\d{1,3}(?:['’]\d{3})+|\d+)\.\d{2}$/.test(i.s.trim())));return kenn||(!preise&&h>=Math.max(1,pages.length*.5))}
// Geschoss aus einer Überschrift
function gsKurz(t){const n=norm(t);if(/untergeschoss|keller|\bug\b/.test(n))return'UG';if(/erdgeschoss|\beg\b/.test(n))return'EG';const o=n.match(/(\d)\.\s*(og|obergeschoss)/);if(o)return o[1]+'.OG';
 if(/obergeschoss|\bog\b/.test(n))return'OG';if(/dachgeschoss|\bdg\b/.test(n))return'DG';if(/attika/.test(n))return'AT';return''}
const GSRE=/\b(untergeschoss|erdgeschoss|obergeschoss|dachgeschoss|attikageschoss|attika|\d\.\s*og|\d\.\s*obergeschoss|ug|eg|og|dg)\b/i;
function kopf(t,st){const n=norm(t);st.gsR='';
 if(/^(haus|gebaude|block|wohnung|whg)\b/.test(n)){st.haus=t;st.gs='';st.raum='';return}
 const g=t.match(GSRE);if(g){st.gs=gsKurz(g[0]);st.raum=t.replace(g[0],'').replace(/^[\s,\/\-–]+|[\s,\/\-–]+$/g,'').trim();return}
 if(/keller/.test(n))st.gsR='UG';// Keller-Raum ohne Geschoss-Überschrift: nur dieser Raum im UG
 st.raum=t}
// Offerte → rohe Positionen (Typ und Masse bestimmt sanitas.js)
export function ausOfferte(pages){const out=[],bauseits=[],notizen=[],st={haus:'',gs:'',gsR:'',raum:''};let cur=null,ende=false,summe=null;
 for(const pg of pages){if(ende)break;const hd=s=>pg.items.find(i=>i.s.trim()===s);const P=hd('Pos.Nr'),A=hd('Artikelnummer');
  for(const n of pg.notes||[])if(n.s&&n.s.trim())notizen.push({seite:pg.n,text:n.s.replace(/\s+/g,' ').trim()});
  if(!P||!A){cur=null;continue}
  const Mg=hd('Menge'),U=hd('Überschrift'),Rp=hd('Richtpreis'),Bt=hd('Betrag');
  const xM=(Mg?Mg.x:P.x+40)-2,xU=(U?U.x:A.x-80)-3,xA=A.x-3,xR=(Rp?Rp.x:A.x+200)-15,xB=(Bt?Bt.x:xR+90)-20,yTop=P.y-16,yBot=36;
  const L=zeilen(pg.items.filter(i=>i.s.trim()&&i.y<yTop&&i.y>yBot));let blk=null,lastU=null;
  for(const l of L){const c={p:[],m:[],u:[],d:[],r:[],b:[]};for(const i of l.it){const k=i.x<xM?'p':i.x<xU?'m':i.x<xA?'u':i.x<xR?'d':i.x<xB?'r':'b';c[k].push(i)}
   const pT=txt(c.p),mT=txt(c.m),uT=txt(c.u),dT=txt(c.d);
   if(/^\d{2,6}$/.test(pT)){// neue Position
    lastU=null;cur={pos:+pT,haus:st.haus,gs:st.gsR||st.gs,raum:st.raum,artnr:'',desc:[],x:c.d.length?c.d[0].x:A.x,menge:null,einheit:'',preis:null,total:null,link:'',seite:pg.n,y:l.y,ax:c.d[0]||null};out.push(cur);
    if(dT)cur.artnr=dT;const mg=mT.match(/^(\d+(?:\.\d+)?)/);if(mg)cur.menge=+mg[1];
    for(const i of c.r){const z=zahl(i.s);if(z!=null&&cur.preis==null)cur.preis=z}for(const i of c.b){const z=zahl(i.s);if(z!=null&&cur.total==null)cur.total=z}
    if(cur.ax){const a=cur.ax;const k=(pg.links||[]).find(q=>a.y>=q.r[1]-3&&a.y<=q.r[3]+3&&a.x>=q.r[0]-3&&a.x<=q.r[2]+3);if(k)cur.link=linkSauber(k.u)}
    continue}
   if(uT&&!/^\(keine abbildung\)$/i.test(uT)){// Überschrift oder «Bauseits»-Hinweis
    if(/^preis[uü]bersicht$/i.test(uT)){ende=true;const t=L.find(x=>x.it.some(i=>/^total$/i.test(i.s.trim())));if(t){const z=zahl(txt(t.it.filter(i=>i.x>=xB)));if(z!=null)summe=z}break}
    const neu=lastU==null||lastU-l.y>13;lastU=l.y;cur=null;
    if(/^bauseits$/i.test(uT)){blk='bs';continue}
    if(blk==='bs'&&!neu){if(!/^(aktionen|www\.)/i.test(uT))bauseits.push({haus:st.haus,gs:st.gsR||st.gs,raum:st.raum,text:uT});continue}
    blk='k';if(/^(aktionen|www\.)/i.test(uT))continue;kopf(uT,st);continue}
   if(!cur)continue;
   if(/^[a-z]{1,3}\.?$/i.test(mT)&&!cur.einheit)cur.einheit=mT;
   if(dT)cur.desc.push(dT)}}
 // Sets: «zugehörige Pos.Nr 1010 bis 1020»
 for(const q of out){const t=q.desc.join(' '),m=t.match(/zugeh[oö]rige\s+pos\.?\s*nr\.?\s*(\d+)\s*(?:bis|-)\s*(\d+)/i);
  if(m){q.setKopf=true;for(const r of out)if(r!==q&&r.pos>=+m[1]&&r.pos<=+m[2])r.set=q.pos}}
 const items=out.map(q=>{const d=q.desc.filter(s=>!/^zugeh[oö]rige\s+pos/i.test(s));const o={pos:q.pos,haus:q.haus,gs:q.gs,raum:q.raum,artnr:q.artnr,bez:d[0]||'',lines:d,text:d.join(' '),link:q.link,
  preis:q.preis,total:q.total,menge:q.menge,einheit:q.einheit,seite:q.seite};if(q.set)o.set=q.set;if(q.setKopf)o.setKopf=true;if(q.x>A0(pages)+4)o.sub=true;
  if(!o.link&&ARTNR13.test(o.artnr)){const z=ziffern(o.artnr);for(const p of pages)for(const k of p.links||[])if(!o.link&&ziffern((k.u.match(/[?&]q=([^&]+)/)||[])[1])===z)o.link=linkSauber(k.u)}
  return o});
 return{items,bauseits,notizen,summe}}
function A0(pages){for(const p of pages){const a=p.items.find(i=>i.s.trim()==='Artikelnummer');if(a)return a.x-.5}return 0}
// Masszeichnungen: je Artikel Seite und Ausschnitt (PDF-Koordinaten, y nach oben)
export function mszSeiten(pages){const o=[];
 for(const pg of pages){const H=pg.items.filter(i=>ARTNR13.test(i.s.trim())&&i.x<150).sort((a,b)=>b.y-a.y);const top=pg.h||842;
  const foot=Math.max(36,...pg.items.filter(i=>/^haftung|^seite \d+ von/i.test(i.s.trim())).map(i=>i.y+10));
  H.forEach((h,j)=>{const nm=pg.items.filter(i=>Math.abs(i.y-h.y)<2.5&&i.x>h.x+(h.w||60)+5).sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ').trim();
   const k=(pg.links||[]).find(q=>h.y>=q.r[1]-3&&h.y<=q.r[3]+3&&h.x<=q.r[2]+3&&h.x+20>=q.r[0]-3);
   o.push({artnr:h.s.trim(),name:nm,seite:pg.n,y0:Math.min(top,h.y+14),y1:j+1<H.length?H[j+1].y+14:foot,link:k?linkSauber(k.u):''})})}
 return o}
