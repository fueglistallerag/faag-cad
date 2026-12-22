// mod:ausrichten – Haus an einer Linie ausrichten (Christian 22.12.2026: «Grundriss … passt genau auf Grenzabstand … wie kann ich
// jetzt den Plan drehen, dass das passt?»). Rechtsklick auf eine Hausseite (Wand im Grundriss oder Umriss in der Situation)
// › «An Linie ausrichten …», dann die Linie anklicken: Grenzabstandslinie, Parzellengrenze oder eine Linie der Vermessung.
// Das ganze Haus dreht, bis diese Seite parallel liegt, und rückt mit der Aussenkante genau auf die Linie. Gedreht wird die Lage
// (Parzelle und Umgebung unter dem Modell), wie bei «Lage drehen»: das Modell bleibt rechtwinklig, LV95 stimmt. Ein Schritt, Ctrl+Z.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const RT=(p,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL&&C.GEL.G();
const foot=(p,a,b)=>{const v=sub(b,a),L2=v[0]*v[0]+v[1]*v[1];if(L2<1e-12)return a;const t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2));return add(a,mul(v,t))};
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
const tol=()=>Math.max(.4,10/((C.pv&&C.pv.s)||20));
let AUS=null;// {a,b} Hausseite (Aussenkante, lokale Meter)

/* Aussenkante des Hauses nahe p (exakter Umriss), sonst null */
function seiteBei(p,t){const U=C.GEL&&C.GEL.umriss&&C.GEL.umriss();if(!U||!U.length)return null;let best=null;
 for(const pg of U){const R=pg[0];for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];if(len(sub(b,a))<0.3)continue;const d=len(sub(p,foot(p,a,b)));if(d<t&&(!best||d<best.d))best={a,b,d}}}return best}
/* Ziellinien: Grenzabstandslinie, Parzellengrenze, Nachbarparzellen und -gebäude, Linien der Vermessung */
function ziele(){const g=G(),L=[],seg=(P,zu,art)=>{if(!P||P.length<2)return;for(let i=0;i<P.length-(zu?0:1);i++){const a=P[i],b=P[(i+1)%P.length];if(len(sub(b,a))>0.2)L.push({a,b,art})}};
 try{for(const l of (C.bauzone&&C.bauzone.gaLinie())||[])seg(l.p,false,'Grenzabstandslinie')}catch(e){}
 if(g){seg(g.parz,true,'Parzellengrenze');for(const n of g.nb||[])seg(n.poly,true,'Nachbarparzelle');for(const b of g.geb||[])seg(b.poly,true,'Nachbargebäude');for(const t of g.gebT||[])seg(t.p||t.poly,!!t.zu,'Vermessung')}return L}
function zielBei(p,t){let best=null;for(const z of ziele()){const d=len(sub(p,foot(p,z.a,z.b)));if(d<t&&(!best||d<best.d))best={...z,d}}return best}

function start(s){AUS={a:s.a,b:s.b};document.body.classList.add('aus-wahl');C.say('Linie anklicken, auf die diese Hausseite kommen soll: Grenzabstandslinie, Parzellengrenze oder eine Linie der Vermessung. Esc bricht ab.')}
function ende(){AUS=null;document.body.classList.remove('aus-wahl')}
/* Hausseite s auf Linie z: Lage um −δ drehen (Haus relativ +δ), dann senkrecht auf die Linie schieben */
function ausrichten(s,z){const g=G();if(!g||!C.GEL.siteRot)return false;
 let d=ang(z.a,z.b)-ang(s.a,s.b);d=((d%180)+180)%180;if(d>90)d-=180;
 const c=(()=>{const H=C.GEL.footHull();return H.length?mul(H.reduce((q,p)=>add(q,p),[0,0]),1/H.length):[0,0]})();
 if(Math.abs(d)>1e-9)C.GEL.siteRot(-d);
 const T=p=>add(c,RT(sub(p,c),-d)),A=T(z.a),B=T(z.b);
 /* Abstand der Hausseite (Mitte) zur gedrehten Linie, senkrecht */
 const m=mul(add(s.a,s.b),.5),u=sub(B,A),n=[-u[1]/len(u),u[0]/len(u)],e=(m[0]-A[0])*n[0]+(m[1]-A[1])*n[1];
 C.GEL.gebSchieben(mul(n,-e));C.commit();
 C.say(`Hausseite an ${z.art} ausgerichtet: um ${(Math.round(d*100)/100).toFixed(2)}° gedreht und ${C.fm(Math.abs(e))} m geschoben. Feinschieben mit den Pfeiltasten (1 cm, Shift 10 cm), Ctrl+Z macht es rückgängig.`);return true}

H.down.unshift((e,p)=>{if(!AUS)return false;if(e.button===2){ende();C.say('Ausrichten abgebrochen.');return true}
 const z=zielBei(p,tol());if(!z){C.say('Dort ist keine Linie. Grenzabstandslinie oder Parzellengrenze anklicken, Esc bricht ab.');return true}
 const s=AUS;ende();ausrichten(s,z);return true});
H.keys.unshift((e,k)=>{if(AUS&&(k==='Escape'||e.key==='Escape')){ende();C.say('Ausrichten abgebrochen.');return true}return false});
// Rechtsklick auf eine Wand im Grundriss: deren Aussenkante
(H.ctx=H.ctx||[]).push((el,id)=>{if(!el||!id||C.kindOf(id)!=='wall'||!el.a||!el.b||el.arc)return null;if(!['plan','beide'].includes(C.viewMode))return null;
 const m=mul(add(el.a,el.b),.5),s=seiteBei(m,(+el.d||.4)+.3);if(!s)return null;return[{t:'An Linie ausrichten … (Grenzabstand, Grenze)',f:()=>start(s)}]});
// Rechtsklick an den Hausumriss (Situation oder Grundriss)
(H.ctxLeer=H.ctxLeer||[]).push(p=>{if(!['plan','beide','sit'].includes(C.viewMode))return[];const s=seiteBei(p,tol());if(!s)return[];return[{t:'Hausseite an Linie ausrichten … (Grenzabstand, Grenze)',f:()=>start(s)}]});
H.commands.push(s=>/^(an linie ausrichten|haus ausrichten|ausrichten)$/i.test(s)?'Rechtsklick auf eine Hausseite › «An Linie ausrichten …», dann die Linie anklicken (Grenzabstandslinie oder Parzellengrenze).':null);
document.head.insertAdjacentHTML('beforeend','<style>body.aus-wahl #svg{cursor:crosshair}</style>');
C.ausrichten={ziele,seiteBei,zielBei,ausrichten,start,get aktiv(){return !!AUS}};

/* ---------- Projektnorden auffindbar (Christian 22.12.2026: «wo ich den Projektnorden einstelle … nicht gefunden») ----------
   Register Gelände › Lage › «Projektnorden» und Klick auf den Nordpfeil der Situation: «Linie waagrecht legen …» (Wand oder
   Grenze anklicken) und «Zurück auf Norden». Dreht nur die Arbeitsrichtung (Modell und Lage gemeinsam), LV95 bleibt. */
let PN=false,PNM=null;
function pnZu(){if(PNM){PNM.remove();PNM=null}}
function pnMenu(x,y){pnZu();const g=G(),r=g?(+g.rot||0):0,d=document.createElement('div');d.id='pnMenu';
 d.innerHTML=`<div class="hd">Projektnorden${Math.abs(r)>0.005?' · Grundriss '+(Math.round(r*100)/100).toFixed(2)+'° gegen Norden':' · Grundriss nach Norden'}</div>
<div class="it" data-pn="linie">Wand oder Grenze gerade legen … <small>anklicken, dann unten/oben/links/rechts wählen</small></div>
<div class="it${Math.abs(r)>0.005?'':' aus'}" data-pn="nord">Zurück auf Norden</div>`;
 document.body.appendChild(d);const b=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x,innerWidth-b.width-6))+'px';d.style.top=Math.max(4,Math.min(y,innerHeight-b.height-6))+'px';PNM=d;
 d.onpointerdown=e=>e.stopPropagation();d.onclick=e=>{const it=e.target.closest('[data-pn]');if(!it||it.classList.contains('aus'))return;pnZu();
  if(it.dataset.pn==='nord'){const g=G();if(C.projektnord&&g)C.projektnord.drehen(-(+g.rot||0),'Norden');return}
  if(C.viewMode!=='plan'&&C.viewMode!=='beide'){try{C.setView?C.setView('plan'):document.querySelector('#pbtree [data-pb^="l:"]').click()}catch(err){}}
  try{const e=document.querySelector('#pbtree [data-pb="l:'+C.M.levels.slice().sort((a,b)=>Math.abs(a.z)-Math.abs(b.z))[0].id+'"]');if(e&&C.viewMode==='plan')e.click()}catch(err){}try{if(C.allesZeigen)C.allesZeigen()}catch(err){}
  PN=true;document.body.classList.add('aus-wahl');C.say('Wand oder Parzellengrenze anklicken, danach wählen, wo sie im Plan liegen soll (unten, oben, links, rechts). Modell und Lage drehen gemeinsam. Esc bricht ab.')}}
document.addEventListener('pointerdown',e=>{if(PNM&&!PNM.contains(e.target))pnZu()},true);
H.down.unshift((e,p)=>{if(!PN)return false;PN=false;document.body.classList.remove('aus-wahl');if(e.button!==0){C.say('Abgebrochen.');return true}
 const PJ=C.projektnord;if(!PJ)return true;const t=tol();let best=null;
 for(const w of C.M.walls){if(w.lv!==C.M.cur||w.arc)continue;const d=len(sub(p,foot(p,w.a,w.b)));if(d<(+w.d||.3)/2+t*.5&&(!best||d<best.d))best={a:w.a,b:w.b,d,wo:'Wand'}}
 const gz=PJ.grenzeBei&&PJ.grenzeBei(p);if(gz&&(!best||gz.d<best.d))best={a:gz.a,b:gz.b,d:gz.d,wo:'Grenze'};
 if(!best){C.say('Dort ist keine Wand und keine Grenze. Nochmals über Gelände › Projektnorden.');return true}
 if(PJ.wahl)PJ.wahl(best.a,best.b,best.wo,e.clientX+8,e.clientY+8);else PJ.drehen(PJ.winkelZu(best.a,best.b),best.wo);return true});
H.keys.unshift((e,k)=>{if(PN&&e.key==='Escape'){PN=false;document.body.classList.remove('aus-wahl');C.say('Abgebrochen.');return true}return false});
H.pb.push(({li,g})=>g('pn','Projektnorden',li('pn:menu','Projektnorden …',false)));
H.pbClick.push((k,v,it)=>{if(k!=='pn')return false;const b=(it&&it.getBoundingClientRect)?it.getBoundingClientRect():{left:200,bottom:120};pnMenu(b.left,b.bottom+4);return true});
/* Leiste: eigener Knopf mit Nordpfeil (Test 122: gleiches Bild = gleiche Wirkung), der Eintrag links bleibt */
try{if(C.RB){C.RB.ort['pb:pn:menu']=null;C.RB.extra.push({tab:'Gelände',group:'Lage',icon:'<circle cx="12" cy="12" r="9"/><path d="M12 5l3.5 10L12 13l-3.5 2z" fill="currentColor"/>',label:'Projekt-norden',
 title:'Projektnorden: eine Wand oder Grenze waagrecht legen, oder zurück auf Norden',run:()=>{const r=document.querySelector('#rb [data-rbk="x:Gelände/Projekt-norden"]');const b=r?r.getBoundingClientRect():{left:300,bottom:140};pnMenu(b.left,b.bottom+4)}})}}catch(e){}
// Klick auf den Nordpfeil der Situation
C.svg.addEventListener('click',e=>{const n=e.target.closest&&e.target.closest('[data-nord]');if(!n||C.viewMode!=='sit')return;pnMenu(e.clientX+2,e.clientY+2)});
H.commands.push(s=>{if(/^(projektnorden|projekt-?norden einstellen|norden)$/i.test(s)){const r=document.querySelector('#rb [data-rbk="x:Gelände/Projekt-norden"]')||document.querySelector('#pbtree [data-pb="pn:menu"]');const b=r?r.getBoundingClientRect():{left:300,bottom:140};pnMenu(b.left,b.bottom+4);return 'Projektnorden: Linie waagrecht legen oder zurück auf Norden.'}
 if(/^zurück auf norden$/i.test(s)){const g=G();if(C.projektnord&&g)C.projektnord.drehen(-(+g.rot||0),'Norden');return' '}return null});
document.head.insertAdjacentHTML('beforeend',`<style>#pnMenu{position:fixed;z-index:60;background:#fff;border:1px solid #d6dae0;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.14);padding:4px;font-size:13px;min-width:240px}
#pnMenu .hd{font-size:11px;color:#8a93a0;padding:4px 8px}#pnMenu .it{padding:6px 8px;border-radius:6px;cursor:pointer}#pnMenu .it:hover{background:#eaf2ff}#pnMenu .it small{color:#8a93a0;margin-left:6px}#pnMenu .it.aus{color:#b8bec7;cursor:default;background:none}</style>`);
