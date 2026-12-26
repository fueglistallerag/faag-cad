// mod:aushub – Koordinaten für den Aushub (Christian 22.12.2026: «LV95 brauche ich für die Profile und die Koordinaten für den Baumeister
// und Aushub»). Baugrube aus dem untersten Geschoss: Aussenkante Rohbau + Arbeitsraum = Ecken der Sohle, darüber die Böschung bis zum
// Terrain = Böschungskante oben. Alles in LV95 mit Höhe, als CSV und Punktliste, dazu eine Kubatur als Schätzung.
// Annahmen (änderbar, Befehl «aushub 0.80 1:1 0.05»): Arbeitsraum 0.60 m (BauAV Art. 69: begehbare Gräben über 1 m mind. 0.60 m),
// Böschung 1:1 (Christian 22.12.2026: «Ich würde 1:1 machen, auch dass wir dort sicher sind»; BauAV Art. 76: steiler als 1:1 bei rolligem
// Material braucht einen Nachweis). Kommt die Böschung aufs Nachbargrundstück: Warnung mit Grenze und Mass, steiler nur mit Geologe.
// bis 1.50 m Tiefe senkrecht (BauAV Art. 68), Sauberkeitsschicht (Magerbeton) 5 cm unter der Bodenplatte.
// Ersetzt keine Baugrubenplanung: Grundwasser, Hangwasser, Lasten am Rand und Böschungen über 4 m brauchen den Geotechniker (Art. 76).
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const f2=x=>(Math.round(x*100)/100).toFixed(2);
const G=()=>C.GEL.G();
function par(){const g=G();g.aushub=g.aushub||{};const a=g.aushub;return{ar:a.ar!=null?a.ar:0.60,bn:a.bn!=null?a.bn:1,mb:a.mb!=null?a.mb:0.05}}
// Polygon um d nach aussen versetzen (Gehrung, Ecken als Schnitt der versetzten Kanten)
function versatz(P,d){if(Math.abs(d)<1e-9)return P.map(q=>q.slice());const s=area(P)>0?1:-1,n=P.length,out=[];
 for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],u=sub(b,a),v=sub(c,b),lu=len(u)||1,lv=len(v)||1;
  const nu=mul([u[1],-u[0]],s/lu),nv=mul([v[1],-v[0]],s/lv),A=add(a,mul(nu,d)),B=add(b,mul(nu,d)),Cc=add(b,mul(nv,d)),D=add(c,mul(nv,d));
  const r=sub(B,A),q=sub(D,Cc),den=r[0]*q[1]-r[1]*q[0];if(Math.abs(den)<1e-9){out.push(B);continue}
  const t=((Cc[0]-A[0])*q[1]-(Cc[1]-A[1])*q[0])/den;out.push(add(A,mul(r,t)))}return out}
function terr(q){try{const g=G(),k=g.mass&&(g.tp[g.mass]||[]).length?g.mass:(g.tp.gew||[]).length?'gew':null;return k?C.GEL.hAt(k,q):null}catch(e){return null}}
function calc(){const g=G(),GR=C.georef;if(!g.o)return{err:'Aushub braucht die Lage in LV95: Adresse in den Projektdaten eintragen.'};
 const L=C.M.levels.slice().sort((a,b)=>a.z-b.z),lv=L[0];if(!lv)return{err:'Kein Geschoss.'};
 const R=GR.ecken(lv,true);if(R.length<3)return{err:'Keine Gebäudeecken im untersten Geschoss – zuerst Aussenwände zeichnen.'};
 const p=par(),bp=(C.NW&&C.NW.bpT?C.NW.bpT():(C.NW&&C.NW.S&&+C.NW.S().bp)||0.30),ub=C.unterbau?C.unterbau.par():null,sohle=g.ref+lv.z-bp-(ub?ub.xps+ub.kies+ub.mb:p.mb);/* mod:unterbau Sohle = UK Magerbeton unter XPS und Kies (Christian 25.12.2026) */
 const S=versatz(R,p.ar),zs=S.map(terr).filter(z=>z!=null);if(!zs.length)return{err:'Für den Aushub fehlt das Terrain (Gelände › Terrain laden).'};
 const zT=zs.reduce((a,b)=>a+b,0)/zs.length,t=Math.max(0,zT-sohle),bo=t>1.5?t/p.bn:0,O=versatz(R,p.ar+bo);
 const oben=O.map(q=>({q,z:terr(q)??zT})),A1=Math.abs(area(S)),A2=Math.abs(area(O)),V=t>0?t/3*(A1+A2+Math.sqrt(A1*A2)):0;
 const warn=[];if(t>4)warn.push('Böschung über 4 m: Nachweis Geotechniker (BauAV Art. 76).');
 // Böschungskante ausserhalb der Parzelle? je Grenze das grösste Mass (Christian 22.12.2026: «… aufs Nachbargrundstück kommen, dann sollte
 // eine Fehlermeldung kommen, Achtung, Aushub muss steiler sein, abklären mit Geologe»)
 const P=g.parz||[],ueber=[];if(P.length>2){const ed=P.map((a,i)=>[a,P[(i+1)%P.length]]),dSeg=(q,a,b)=>{const u=sub(b,a),l2=u[0]*u[0]+u[1]*u[1]||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1])/l2));return len(sub(q,add(a,mul(u,t))))};
  const pts=[];for(let i=0;i<O.length;i++){const a=O[i],b=O[(i+1)%O.length];for(let k=0;k<=10;k++)pts.push(add(a,mul(sub(b,a),k/10)))}
  const sg=area(P)>0?1:-1;// je Grenze: wie weit hinter der Grenzlinie (rechtwinklig), nur Punkte ausserhalb der Parzelle, die neben dieser Grenze liegen
  for(const q of pts){if(C.inPoly(q,P))continue;ed.forEach(([a,b],i)=>{const u=sub(b,a),l=len(u)||1,t=((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1])/(l*l),d=-sg*(u[0]*(q[1]-a[1])-u[1]*(q[0]-a[0]))/l;
   if(d>0.005&&t>-0.05&&t<1.05&&dSeg(q,a,b)<d+2){const f=ueber.find(x=>x.i===i);if(f)f.d=Math.max(f.d,d);else ueber.push({i,d})}})}
  for(const u of ueber.sort((x,y)=>y.d-x.d))warn.push(`Achtung: Böschung ${p.bn}:1 reicht an Grenze ${u.i+1} um ${f2(u.d)} m aufs Nachbargrundstück – Aushub muss steiler sein (Baugrubensicherung), mit Geologe abklären.`)}
 return{ueber,lv,R,S,O:oben,sohle,t,bo,p,bp,ub,unten:ub?ub.xps+ub.kies+ub.mb:p.mb,V,A1,A2,warn,LV:q=>GR.toLV(q)}}
function csv(save){const r=calc();if(r.err)return r.err;
 const rows=(G().refProv?[['Achtung','','','','Höhen provisorisch: ±0.00 noch nicht bestätigt']]:[]).concat([['Punkt','E','N','H','Bezeichnung']]);
 r.S.forEach((q,i)=>{const L=r.LV(q);rows.push(['S'+(i+1),L[0].toFixed(3),L[1].toFixed(3),f2(r.sohle),'Baugrubensohle (UK Magerbeton), Arbeitsraum '+f2(r.p.ar)+' m'])});
 r.O.forEach((o,i)=>{const L=r.LV(o.q);rows.push(['B'+(i+1),L[0].toFixed(3),L[1].toFixed(3),f2(o.z),r.bo>0?'Böschungskante oben ('+r.p.bn+':1), Terrain':'Baugrubenrand senkrecht (bis 1.50 m), Terrain'])});
 r.R.forEach((q,i)=>{const L=r.LV(q);rows.push(['R'+(i+1),L[0].toFixed(3),L[1].toFixed(3),f2(r.sohle+r.unten),'Aussenkante Rohbau '+r.lv.name+', UK Bodenplatte'])});
 const s=rows.map(x=>x.join(';')).join('\r\n')+'\r\n';
 if(save)C.dl(((C.pkGet&&C.pkGet().projnr)||'projekt')+'_aushub.csv','\ufeff'+s,'text/csv');
 return text(r)+(save?' – CSV gespeichert.':'')}
function text(r){return(G().refProv?'Höhen PROVISORISCH (±0.00 nicht bestätigt). ':'')+`Aushub ${r.lv.name}: Sohle ${f2(r.sohle)} m ü. M. (UK Bodenplatte ${f2(r.bp)} m${r.ub?` + XPS ${f2(r.ub.xps)} + Kies ${f2(r.ub.kies)} + Magerbeton ${f2(r.ub.mb)} m`:` + Magerbeton ${f2(r.p.mb)} m`}), Tiefe im Mittel ${f2(r.t)} m, `+
 `Arbeitsraum ${f2(r.p.ar)} m, `+(r.bo>0?`Böschung ${r.p.bn}:1 (${f2(r.bo)} m breit)`:'senkrecht (bis 1.50 m)')+`, ${r.S.length} Sohlen- und ${r.O.length} Randpunkte in LV95. `+
 `Kubatur fest ca. ${Math.round(r.V)} m³ (Schätzung, ohne Humus und Auflockerung).`+(r.p.bn!==1?` Böschung ${r.p.bn}:1 statt 1:1 – nur mit Geologe.`:'')+(r.warn.length?' '+r.warn.join(' '):'')}
function setzen(s){const m=s.match(/^aushub\s+([\d.,]+)(?:\s+([\d.,]+)\s*:\s*1)?(?:\s+([\d.,]+))?$/i);if(!m)return null;const g=G();g.aushub=g.aushub||{};
 const n=x=>parseFloat(String(x).replace(',','.'));if(m[1])g.aushub.ar=n(m[1]);if(m[2])g.aushub.bn=n(m[2]);if(m[3])g.aushub.mb=n(m[3]);C.commit();return csv(true)}
H.pb.push(({li,g})=>g('aush','Aushub',li('aush:csv','Aushub Baugrube (LV95)',false)+li('aush:bg','Baugespann Profile (LV95)',false)));
H.pbClick.push((k,v)=>{if(k!=='aush')return false;if(v==='csv')C.say(csv(true));else if(v==='bg'){if(C.NW&&C.NW.csv)C.NW.csv();else C.say('Baugespann: Nachweise sind nicht geladen.')}return true});
/* Leiste: ein Knopf «Koordinaten ▾» für Absteckplan, Aushub und Baugespann (Test 122: Gelände bei 1024 px sonst zu voll) */
function koMenu(){let m=document.getElementById('koMenu');if(m){m.remove();return}const r=document.querySelector('#rb [data-rbk="x:Gelände/Koordinaten"]'),b=r?r.getBoundingClientRect():{left:300,bottom:140};
 m=document.createElement('div');m.id='koMenu';m.style.left=b.left+'px';m.style.top=(b.bottom+4)+'px';
 m.innerHTML=[['aplan','Absteckplan Schnurgerüst','Aussenkante Rohbau in LV95, ±0.00 (Baumeister, Geometer)'],['abst','Absteckpunkte (CSV)','Ecken Rohbau, Fassade, Dach in LV95 mit Höhe'],['aush','Aushub Baugrube (CSV)','Sohle und Böschungskante in LV95 mit Höhe, Kubatur'],['bg','Baugespann Profile (CSV)','Profilpunkte in LV95 mit Höhe und Stangenlänge'],['pick','Koordinate abgreifen','Punkt im Plan anklicken: E, N, H wird kopiert'],['efp','Einfügepunkt setzen','Fester Bezugspunkt für andere Büros, in allen Grundrissen und im DXF']].map(([k,t,s])=>`<div class="it" data-ko="${k}"><b>${t}</b><small>${s}</small></div>`).join('');
 document.body.appendChild(m);m.addEventListener('click',e=>{const it=e.target.closest('[data-ko]');if(!it)return;m.remove();const k=it.dataset.ko,GR=C.georef;
  if(k==='aplan')C.say(GR.absteckplan(true));else if(k==='abst')C.say(GR.absteckpunkte(true));else if(k==='aush')C.say(csv(true));else if(k==='efp')C.einfuegepunkt.start();else if(k==='pick'){const b=document.querySelector('[data-pb="geo:pick"]');if(b)b.click();else if(!(C.HOOKS.pbClick||[]).some(f=>f('geo','pick')))C.say('Koordinate abgreifen: Befehl «lv95».');C.refresh&&C.refresh()}/* der Knopf ist nur noch hier im Menü */else if(C.NW&&C.NW.csv)C.NW.csv();else C.say('Baugespann: Nachweise sind nicht geladen.')})}
document.addEventListener('pointerdown',e=>{const m=document.getElementById('koMenu');if(m&&!m.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-rbk="x:Gelände/Koordinaten"]')))m.remove()},true);
try{if(C.RB){for(const k of ['pb:aush:csv','pb:aush:bg','pb:geo:aplan','pb:geo:pick'])C.RB.ort[k]=null;
 C.RB.extra.push({tab:'Gelände',group:'Lage',icon:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12h16M12 4v16"/><circle cx="12" cy="12" r="2.5"/>',label:'Koordinaten',title:'Koordinaten LV95 mit Höhe: Absteckplan Schnurgerüst, Absteckpunkte, Aushub, Baugespann, Koordinate abgreifen',run:koMenu})}}catch(e){}
document.head.insertAdjacentHTML('beforeend','<style>#koMenu{position:fixed;z-index:60;background:#fff;border:1px solid #d6dae0;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.14);padding:4px;font-size:13px;width:300px}#koMenu .it{padding:6px 8px;border-radius:6px;cursor:pointer}#koMenu .it:hover{background:#eaf2ff}#koMenu small{display:block;color:#6b7280;font-size:11px}</style>');
H.commands.push(s=>{s=String(s).trim();if(/^(aushub|baugrube|aushubpunkte)$/i.test(s))return csv(true);return setzen(s)});
C.aushub={calc,csv,versatz};
