// mod:blattpass – Zeichnungen bleiben ganz auf dem Blatt (Christian 25.12.2026: «Pläne stehen ausserhalb von Plan»).
// Die Ansichten wachsen mit dem Modell und mit neuen Zeichenregeln, ihre Lage auf dem Blatt stammt aber vom letzten Aufteilen.
// - auf(S): vor dem Zeichnen und vor jeder Ausgabe. Ragt auf einem Detailplan etwas über den Rand, in den Plankopf oder übereinander
//   und ist nichts von Hand verschoben (Signatur S.nzs/S.dps), wird das Blatt neu aufgeteilt, wenn nötig im nächstgrösseren Format.
// - Von Hand verschobene Blätter und Planblätter bleiben, wie sie sind: Meldung in der Prüfung mit «Blatt neu aufteilen»
//   bzw. «Auf dem Blatt einpassen».
// Gemessen wird, sobald ein Blatt gezeichnet oder ausgegeben wird (renderVP ist zwischengespeichert, kostet also nichts zusätzlich).
const C=window.CAD,H=C.HOOKS;
const RAND=5,TITEL=15,TOL=1;// mm: freier Rand, Titel unter der Ansicht
let RES=new Map(),MM=null,ZU=null;
const mitKopf=S=>S.vorl!=='praes';
function boxen(S){return S.vps.map(v=>{const r=C.renderVP(v);return{v,x0:v.x-r.w/2,x1:v.x+r.w/2,y0:v.y-r.h/2,y1:v.y+r.h/2+TITEL}})}
// Mängel eines Blatts: [Ansicht, Text]
function mass(S,streng){const [W,Hb]=C.shDim(S),o=[],B=boxen(S),g=streng?0:TOL;for(const b of B){const n=C.vpTitle(b.v),q=[['oben',RAND-b.y0],['links',RAND-b.x0],['rechts',b.x1-(W-RAND)],['unten',b.y1-(Hb-RAND)]].filter(([,d])=>d>g).sort((a,c)=>c[1]-a[1])[0];
  if(q)o.push([b.v,`${n} ragt ${q[0]} über den Rand`]);else if(mitKopf(S)&&S.pk3i&&b.x1>W-190+g&&b.y1-TITEL>Hb-70+g)o.push([b.v,`${n} läuft in den Plankopf`])}
 return{o,B}}
const ueberein=(B,g=2)=>B.some((a,i)=>B.slice(i+1).some(b=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>g&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>g));
const teil=S=>S.nz&&C.nasszelle.eintrag(S.nz)?{E:C.nasszelle.eintrag(S.nz),setzen:C.nasszelle.setzen,sig:'nzs'}:S.dp&&C.detailplan&&C.detailplan.eintrag(S.dp)?{E:C.detailplan.eintrag(S.dp),setzen:C.detailplan.setzen,sig:'dps'}:null;
// von Hand verschoben (Signatur) oder 3D-Ausschnitt von Hand vergrössert (E.b3w = zuletzt selbst gesetzte Grösse)
const vonHand=(S,T)=>C.z20.sig(S)!==S[T.sig]||S.vps.some(v=>v.b3&&T.E.b3w&&v.b3.w+'x'+v.b3.h!==T.E.b3w);
function merken(S,o){const t=o.map(q=>q[1]).join(', '),a=RES.get(S.id)||'';if(t===a)return;if(t)RES.set(S.id,t);else RES.delete(S.id);C.chkLater&&C.chkLater()}
function auf(S){if(!S||!S.vps||!S.vps.length||ZU)return false;if(MM!==C.M){MM=C.M;RES=new Map()}if(C.drag)return false;
 let m=mass(S),neu=false;const T=teil(S);
 if(T&&!vonHand(S,T)&&(m.o.length||ueberein(m.B))){const key=C.VER+'|'+S[T.sig];if(auf.mal.get(S)!==key){ZU=S;const f=S.fmt;try{T.setzen(S,T.E,true);if(!T.E.b3&&/^A[01]$/.test(S.fmt))T.setzen(S,T.E)/* mehr Platz: der 3D-Ausschnitt füllt ihn */}finally{ZU=null}auf.mal.set(S,C.VER+'|'+S[T.sig]);neu=true;m=mass(S);
   C.say(`Plan ${S.nr} neu aufgeteilt, weil die Ansichten grösser geworden sind${f!==S.fmt?` (neu ${S.fmt} statt ${f})`:''}.`)}}
 merken(S,T&&ueberein(m.B,10)?[...m.o,[null,'Ansichten liegen übereinander']]:m.o);return neu}
auf.mal=new WeakMap();
H.blattAuf=H.blattAuf||[];H.blattAuf.push(auf);
// vor der Ausgabe: das Format muss stimmen, bevor die Blattgrösse gelesen wird
C.blattFit=S=>{let n=false;for(const f of H.blattAuf)n=f(S)||n;return n};
const RX=/^Plan .* ragt .* über den Rand|^Plan .* läuft in den Plankopf|^Plan .* liegen übereinander/;
H.checks.push(()=>MM!==C.M?[]:C.sheets().filter(S=>RES.has(S.id)).map(S=>['w',`Plan ${S.nr} ${S.name}: ${RES.get(S.id)}`,S.id,'Pläne']));
// Planblatt: Ansichten hineinrücken; erst wenn sie zusammen nicht Platz haben, das nächste Format
function einpassen(S){const F=['A4','A3','A2','A1','A0'],f0=S.fmt;for(let i=Math.max(0,F.indexOf(S.fmt));i<F.length;i++){S.fmt=F[i];const [W,Hb]=C.shDim(S),B=boxen(S);
  const x0=Math.min(...B.map(b=>b.x0)),x1=Math.max(...B.map(b=>b.x1)),y0=Math.min(...B.map(b=>b.y0)),y1=Math.max(...B.map(b=>b.y1)),R=13;
  if(x1-x0>W-2*R||y1-y0>Hb-2*R)continue;const dx=Math.max(R-x0,Math.min(0,W-R-x1)),dy=Math.max(R-y0,Math.min(0,Hb-R-y1)),alt=S.vps.map(v=>[v.x,v.y]);
  for(const [a,b] of [[dx,dy],[Math.min(dx,W-195-x1),dy],[dx,Math.min(dy,Hb-75-y1+TITEL)]]){if(x0+a<RAND||y0+b<RAND)continue;S.vps.forEach((v,j)=>{v.x=Math.round(alt[j][0]+a);v.y=Math.round(alt[j][1]+b)});if(!mass(S).o.length)return true}
  S.vps.forEach((v,j)=>{[v.x,v.y]=alt[j]})}
 S.fmt=f0;return false}
function beheben(id){const S=C.sheets().find(q=>q.id===id);if(!S)return null;const T=teil(S),f=S.fmt;ZU=S;try{if(T){T.setzen(S,T.E,true);if(!T.E.b3&&/^A[01]$/.test(S.fmt))T.setzen(S,T.E)}else if(!einpassen(S))return'Die Ansichten haben auch auf A0 nicht Platz: Massstab kleiner wählen oder auf zwei Blätter verteilen.'}finally{ZU=null}
 merken(S,mass(S).o);if(C.LPV)C.LPV.fit=false;return`Plan ${S.nr}: Ansichten neu auf dem Blatt verteilt${f!==S.fmt?`, neu ${S.fmt}`:''}. Ctrl+Z holt zurück.`}
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Blatt neu aufteilen'))C.hgFix.push([RX,'Blatt neu aufteilen',c=>beheben(c[2])])});
// mod:schluss teilt sich dieses Blatt vor der Ausgabe noch selbst neu auf? (dann ist es kein Mangel)
const selbst=S=>{const T=teil(S);return !!T&&!vonHand(S,T)&&auf.mal.get(S)!==C.VER+'|'+S[T.sig]};
// Christian 26.12.2026: Blätter platzsparend aufteilen. Von Hand verschobene bleiben, hier lassen sie sich neu aufteilen
H.sheetProps=H.sheetProps||[];H.sheetProps.push(S=>{const T=teil(S);return T&&vonHand(S,T)?'<div class="btns" style="margin-top:10px"><button class="ib" data-bpneu="1" title="Ansichten platzsparend anordnen, kleinstes passendes Format">Blatt neu aufteilen</button></div><p class="sub">Ansichten wurden von Hand verschoben und bleiben sonst, wie sie sind.</p>':''});
document.querySelector('#props').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bpneu]'),S=b&&C.shCur();if(!S)return;const t=beheben(S.id);C.commit();C.renderProps();if(t)C.say(t)});
C.blattpass={mass,auf,beheben,boxen,selbst};
