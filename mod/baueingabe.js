// mod:baueingabe – Baueingabepläne mit einem Klick (Christian 25.12.2026: «Die Pläne für die Baueingabe sollten auch automatisch
// erstellt werden. Ein Teil ist schon da, Grundrisse, Schnitt, Fassade, wenn möglich auf einen Plan.»)
// Baut auf dem Vorhandenen auf, nichts doppelt: Ansichten (renderVP), Planblatt mit FAAG-Plankopf (newSheet, planart «Baueingabe»
// → Unterschriften, mod/legende), nächste freie Plannummer (nrFrei), Nachweispläne (mod/nachweise makeAll), Prüfliste
// «Baueingabe vollständig?» (mod/nachweise bePruef).
// Blatt «Baueingabe»: alle Grundrisse (von unten nach oben), Dachaufsicht, Fassaden und Schnitte 1:100 auf dem kleinsten Format
// A3–A0 quer, auf dem alles Platz hat (Reihen: Grundrisse, dann Fassaden und Schnitte; neben dem Plankopf nur bis zu seiner
// Oberkante). Passt es auch auf A0 nicht: zwei Blätter (Grundrisse / Fassaden und Schnitte), jedes wieder so klein wie möglich.
// Situation 1:500 auf eigenem Blatt (wie Büro 822/841: Situation eigener Plan). Erneut «Baueingabe»: dieselben Blätter
// (Nummer bleibt) werden neu belegt, von Hand verschobene Ansichten also neu gesetzt.
const C=window.CAD,H=C.HOOKS;
const FM=[['A3',420,297],['A2',594,420],['A1',841,594],['A0',1189,841]];
const RAND={l:20,o:12,r:10,u:12,kopfB:205,kopfH:92,gap:14,titel:13};
const setView=v=>(C.setView||window.__cad.setView)(v);

function ansichten(){const M=C.M,L=M.levels.slice().sort((a,b)=>a.z-b.z),gr=L.map(l=>'l:'+l.id);
 try{if(C.dachaufsicht&&C.dachaufsicht.geo&&C.dachaufsicht.geo())gr.push('l:'+C.dachaufsicht.id)}catch(e){}
 const fa=['a:nord','a:ost','a:sued','a:west'];let se=[];try{C.secGet&&C.secGet();se=(M.secs||[]).map(q=>'s:'+q.id)}catch(e){}
 return{gr,el:fa.concat(se)}}
// Grösse einer Ansicht auf dem Blatt (mm), Ansichten ohne Inhalt fallen weg
function mass(v,sc){try{const r=C.renderVP({id:'_be:'+v,v,sc});if(!r||!(r.w>1&&r.h>1))return null;const o={v,sc,w:r.w,h:r.h,top:0};
  // Grundrisse auf gleicher Modellhöhe (wie das Einrasten in mod/planblatt): Oberkante relativ zum gemeinsamen Modellursprung
  if(/^l:/.test(v)&&C.planblattFang){const i=C.planblattFang.info({id:'_be:'+v,v,sc,x:0,y:0});if(i&&i.m)o.top=i.dy-i.m.cy*i.k-r.h/2}
  return o}catch(e){return null}}
// Reihen von links nach rechts; neue Reihe bei Gruppenwechsel oder wenn die Breite nicht reicht
function packe(gruppen,W,Hh){const out=[];let y=RAND.o;
 for(const G of gruppen){let x=RAND.l,row=[];
  const schliesse=()=>{if(!row.length)return true;const t0=Math.min(...row.map(q=>q.top)),rowH=Math.max(...row.map(q=>q.top-t0+q.h)),unten=y+rowH+RAND.titel;const maxX=unten>Hh-RAND.kopfH?W-RAND.kopfB:W-RAND.r;
   if(unten>Hh-RAND.u||row[row.length-1].x+row[row.length-1].w>maxX)return false;
   for(const q of row)out.push({v:q.v,sc:q.sc,x:q.x+q.w/2,y:y+q.top-t0+q.h/2});y=unten+6;return true};
  for(const a of G){if(row.length&&x+a.w>W-RAND.r){if(!schliesse())return null;x=RAND.l;row=[]}
   row.push({...a,x});x+=a.w+RAND.gap}
  if(!schliesse())return null}
 return out}
function layout(gruppen){for(const [f,W,Hh] of FM){const P=packe(gruppen,W,Hh);if(P)return{f,W,H:Hh,P}}return null}
function blatt(key,name,lay,nr0){const M=C.M;let S=C.sheets().find(s=>s.be===key);
 if(!S){S=C.newSheet(lay.f);S.be=key;if(nr0){S.nr='';S.nr=C.nrFrei(nr0)}}
 S.fmt=lay.f;S.hoch=false;S.name=name;S.planart='Baueingabe';S.inhalt=null;
 S.vps=lay.P.map((p,i)=>({id:'V'+Date.now().toString(36)+i+Math.floor(Math.random()*99),v:p.v,sc:p.sc,x:Math.round(p.x),y:Math.round(p.y)}));return S}
function baueingabe(opt={}){const M=C.M,sc=100,A=ansichten(),gr=A.gr.map(v=>mass(v,sc)).filter(Boolean),el=A.el.map(v=>mass(v,sc)).filter(Boolean);
 if(!gr.length){C.say('Baueingabe: zuerst Geschosse und Wände zeichnen.');return null}
 const made=[];let lay=layout([gr,el]);
 if(lay){made.push(blatt('alle','Grundrisse, Fassaden, Schnitte',lay,101));const alt=C.sheets().filter(s=>s.be==='gr'||s.be==='el');for(const s of alt)M.sheets.splice(M.sheets.indexOf(s),1)}
 else{const a=layout([gr]),b=layout([el]);const alt=C.sheets().find(s=>s.be==='alle');if(alt)M.sheets.splice(M.sheets.indexOf(alt),1);
  if(a)made.push(blatt('gr','Grundrisse',a,101));if(b&&el.length)made.push(blatt('el','Fassaden, Schnitte',b,101));
  C.say(!a||!b?'Baueingabe: Ansichten 1:100 passen auch einzeln nicht auf A0 – von Hand aufteilen.':'Baueingabe: Nicht alles passt auf ein A0. Vorschlag: zwei Blätter (Grundrisse / Fassaden, Schnitte) – bitte anschauen.');opt._zwei=true}
 // Situation 1:500 (eigenes Blatt), sobald eine Parzelle da ist
 let sit=null;try{const g=C.GEL&&C.GEL.G();if(g&&g.parz&&g.parz.length>2){const m=mass('sit:A',500);if(m){const l2=layout([[m]]);if(l2)sit=blatt('sit','Situation',l2,100)}}}catch(e){}
 if(sit)made.unshift(sit);
 // Nachweispläne (bestehend) dazu
 let nw=[];if(opt.nachweise!==false&&C.NW&&C.NW.makeAll){try{nw=C.NW.makeAll()||[]}catch(e){}}
 C.commit();const S0=made.find(s=>s.be==='alle'||s.be==='gr')||made[0];if(S0){M.curSheet=S0.id;setView('layout');C.LPV.fit=false;C.LSEL=null;C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()}
 const fehlt=(()=>{try{return C.NW&&C.NW.bePruef?C.NW.bePruef().filter(x=>x.grp!=='Pläne'&&x.auto&&x.st===false).length:0}catch(e){return 0}})();
 if(!opt._zwei)C.say('Baueingabe: '+made.map(s=>'Plan '+s.nr+' '+s.name+' '+s.fmt).join(', ')+(nw.length?' und '+nw.length+' Nachweispläne':'')+'.'+(fehlt?' Prüfliste «Baueingabe vollständig?»: '+fehlt+' Punkte offen.':''));
 return{made,nw}}
C.baueingabe=baueingabe;
H.pb.push(({li,g})=>g('be','Baueingabe',li('beall:','+ Baueingabepläne erzeugen',false)+C.sheets().filter(s=>s.be).sort((a,b)=>String(a.nr).localeCompare(String(b.nr))).map(s=>li('p:'+s.id,s.nr+' '+s.name,C.viewMode==='layout'&&C.M.curSheet===s.id)).join('')));
H.pbClick.push((k)=>{if(k==='beall'){baueingabe();return true}return false});
H.commands.push(s=>{if(/^baueingabe$/i.test(s)){const r=baueingabe();return r?'Baueingabepläne erzeugt.':'Keine Baueingabepläne.'}});
// Knopf oben: Beschriften › Erzeugen, kurz «Baueingabe» (Test 122: Text muss sichtbar sein)
if(C.RB&&C.RB.ort){C.RB.ort['pb:beall:']=['Beschriften','Erzeugen'];if(C.RB.lbl)C.RB.lbl['pb:beall:']='Baueingabe';}
