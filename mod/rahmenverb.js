// mod:rahmenverb – Rahmenverbreiterung über dem Fenster (Christian 26.12.2026: «Im Schnitt wenn ich auf das Fenster klicke, will ich die
// Rahmenverbreiterung einstellen oder auch im Grundriss eingeben können. Rahmenverbreiterung bis Decke kann auch sein, wenn nur Isolation ist.»)
// o.rvo = Verbreiterung oben in m, in o.h (Rohmass) enthalten: das Fenster bleibt gleich gross, die Öffnung wächst nach oben, der Sturz wird
// kleiner oder entfällt. o.rvd = 1: bis UK Decke, wächst mit der Geschosshöhe mit. Rechnung im Kern (C.rvO, C.lapU), gezeichnet in
// Schnitt, Fassade, 3D und Fensterplan. Ohne o.rvo gilt hinter einem Storenkasten von selbst «bis Decke» (mod/bauteile.js, Masse über roh()).
// Seitlich und unten: o.rvl (zum Wandanfang), o.rvr (zum Wandende), o.rvu; in o.w, o.h, o.sill enthalten. Das Fenster bleibt am Ort, die Öffnung wächst.
// Eingabe und Beschriftung «links/rechts» gelten von aussen gesehen, wie im Fensterplan (die Wandrichtung ist zufällig).
const C=window.CAD,H=C.HOOKS,r5=v=>Math.round(v*1e5)/1e5,cm=v=>String(Math.round(v*1000)/10);
const fen=o=>!!o&&o.kind==='fenster'&&!o.art&&!o.ea&&!o.bib,wand=o=>C.M.walls.find(w=>w.id===o.wall);
// Platz ab UK Öffnung bis UK Decke oder bis OK der niedrigen Wand
function platz(o){const w=wand(o),l=w&&C.lvOf(w.lv);if(!l)return null;const d=l.h-(C.faOf?C.faOf(l):C.FA)-((+l.db)||.28);return r5((w.h>0?Math.min(d,w.h):d)-(+o.sill||0))}
const licht=o=>r5(o.h-C.rvO(o)-C.rvS(o,'u'));// Fensterhöhe ohne Verbreiterung
// hinter dem Storenkasten von selbst bis zur Decke
function auto(o){if(o.rvo!=null||!C.sonne||!C.sonne.nische(o))return null;const D=platz(o),r=D==null?0:r5(D-o.h);return r>.002&&r<=.35?r:null}
// Das Fenster, wie es gebaut und bestellt wird: hinter dem Storenkasten zählt der Rahmen bis zur Decke mit (Kopie, das Modell bleibt gleich). Alle Rohmasse,
// Koten, Listen und Mengen lesen h und rvo von hier, damit Zeichnung und Bestellung gleich sind
function roh(o){const a=fen(o)?auto(o):null;return a==null?o:Object.assign({},o,{h:r5(o.h+a),rvo:a,rvd:1})}
function setze(o,v,bis){const h=r5(o.h-C.rvO(o)),D=platz(o);if(D==null)return{err:'Die Wand hat kein Geschoss.'};const p=r5(D-h);if(p<-.0005&&(bis||v>0))return{err:'Über dem Fenster ist kein Platz.'};
 let zu=false;if(!bis&&v>p+.0005){v=p;zu=true}v=r5(bis?p:Math.max(0,v));
 if(!bis&&!v){delete o.rvd;o.h=h;delete o.rvo;if(auto(o))o.rvo=0/* Sturz ausdrücklich gewählt, obwohl ein Storenkasten davor sitzt */;return{v:0}}
 if(bis)o.rvd=1;else delete o.rvd;o.rvo=v;o.h=r5(h+v);o.tpl=o.ft?o.tpl:'frei';return{v,zu}}
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>{for(const o of C.M.open){for(const k of ['rvl','rvr','rvu'])if(o[k]!=null&&(!fen(o)||!(o[k]>0)))delete o[k];if(o.rvo==null)continue;if(!fen(o)){delete o.rvo;delete o.rvd;continue}if(!o.rvd)continue;const D=platz(o);if(D==null||Math.abs(o.h-D)<1e-5)continue;const h=r5(o.h-C.rvO(o)),v=r5(D-h);if(v<0)continue;o.rvo=v;o.h=D}});

/* ---------- links, rechts, unten ---------- */
const flip=o=>{const w=wand(o),I=w&&(C.infC.get(w.id)||C.info(w));if(!I)return false;const n=I.ly.length,s=Math.sign(I.d[n]-I.d[0])||1;return I.u[0]*-I.n[1]*s+I.u[1]*I.n[0]*s<0};// t=0 liegt von aussen gesehen rechts
const feld=(o,n)=>n==='unten'?'rvu':(n==='links')!==flip(o)?'rvl':'rvr';
const seiten=o=>({links:C.rvS(o,feld(o,'links')[2]),rechts:C.rvS(o,feld(o,'rechts')[2]),unten:C.rvS(o,'u')});
// n = 'links' | 'rechts' | 'unten', v in m
function setzeSeite(o,n,v){const w=wand(o);if(!w)return{err:'Das Fenster hat keine Wand.'};const k=feld(o,n),alt=C.rvS(o,k[2]);v=r5(Math.max(0,v));let zu=false;
 if(k==='rvu'){const m=r5((+o.sill||0)+alt);if(m<.005&&v>0)return{err:'Unter der Fenstertür läuft der Rahmen von selbst bis auf den Beton.'};if(v>m){v=m;zu=true}o.sill=r5(m-v);o.h=r5(o.h+v-alt)}
 else{const w0=o.w,t0=o.t,sg=k==='rvl'?-1:1,probe=x=>{const nw=r5(w0+x-alt),nt=r5(t0+sg*(x-alt)/2);if(x<=alt)return[nw,nt];const f=C.fitOpening(w,nt,nw,o);return f.err||Math.abs(f.t-nt)>1e-4?null:[nw,nt]};
  let p=probe(v);if(!p){zu=true;let x=Math.floor(v*200)/200;while(x>alt&&!(p=probe(x)))x=r5(x-.005);if(!p)return{err:`${n==='links'?'Links':'Rechts'} vom Fenster ist kein Platz.`};v=x}o.w=p[0];o.t=p[1]}
 if(v)o[k]=v;else delete o[k];if(!o.ft)o.tpl='frei';return{v,zu}}
// Vorlage oder Typ gewechselt: w, h, sill sind die Masse des Fensters, die Verbreiterungen kommen dazu
function dazu(o){if(!fen(o))return;const u=Math.min(+o.rvu||0,+o.sill||0);if(o.rvu!=null)o.rvu=u;o.w=r5(o.w+(+o.rvl||0)+(+o.rvr||0));o.h=r5(o.h+(+o.rvo||0)+u);o.sill=r5((+o.sill||0)-u)}
const tausch=o=>{if(o.rvl==null&&o.rvr==null)return;const a=o.rvl,b=o.rvr;if(b)o.rvl=b;else delete o.rvl;if(a)o.rvr=a;else delete o.rvr};// Wand umgedreht oder gespiegelt
const text=o=>{if(!fen(o))return'';o=roh(o);const S=seiten(o),L=[['oben',C.rvO(o)],['unten',S.unten],['links',S.links],['rechts',S.rechts]].filter(q=>q[1]>.0005);return L.length?'Rahmenverbreiterung '+L.map(q=>q[0]+' '+cm(q[1])+' cm').join(', '):''};
// Mengen: [Breite, Länge]; oben und unten über die ganze Öffnung, seitlich auf Fensterhöhe
const stuecke=o=>{if(!fen(o))return[];o=roh(o);const F=C.fenL(o);return[[C.rvO(o),o.w],[C.rvS(o,'u'),o.w],[C.rvS(o,'l'),F.h],[C.rvS(o,'r'),F.h]].filter(q=>q[0]>.0005)};
function anwendenSeite(o,n,v){const L=wahl(o);let z=0,t='';for(const x of L){const r=setzeSeite(x,n,v);if(r.err)t=`${C.on(x)}: ${r.err}`;else{z++;if(!t||r.zu)t=r.v?`${C.on(x)}: Rahmenverbreiterung ${n} ${cm(r.v)} cm${r.zu?', mehr hat nicht Platz':''}. Das Fenster bleibt am gleichen Ort.`:`${C.on(x)}: ${n} ohne Rahmenverbreiterung.`}}
 if(z)C.commit();if(C.renderProps)C.renderProps();C.say(z>1?`${z} Fenster: ${t.replace(/^[^:]*: /,'')}`:t)}

const wahl=o=>{const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[],L=ids.map(i=>C.M.open.find(x=>x.id===i)).filter(fen);return L.includes(o)?L:[o]};
function anwenden(o,v,bis){const L=wahl(o);let n=0,t='';for(const x of L){const r=setze(x,v,bis);if(r.err)t=`${C.on(x)}: ${r.err}`;else{n++;if(!t||r.zu)t=r.v?`${C.on(x)}: Rahmenverbreiterung oben ${cm(r.v)} cm${bis||r.zu?', bis zur Decke':''}. Das Fenster bleibt ${C.fm(licht(x))} m hoch.`:`${C.on(x)}: ohne Rahmenverbreiterung.`}}
 if(n){C.commit();if(C.renderProps)C.renderProps()}C.say(n>1?`${n} Fenster: ${t.replace(/^[^:]*: /,'')}`:t)}
const stand=o=>{const a=auto(o),v=a??C.rvO(o),D=platz(o);return{a,v,bis:a!=null||v>0&&D!=null&&Math.abs(o.h-D)<.002}};

H.propsAdd=H.propsAdd||[];H.propsAdd.unshift((o,id)=>{if(!id||C.kindOf(id)!=='open'||!fen(o)||platz(o)==null)return'';const S=stand(o),SE=seiten(o);
 return`<div data-rvb="1"><div class="row"><label>Rahmen oben</label><select data-rv="art"><option value="s"${S.bis?'':' selected'}>bis Sturz</option><option value="d"${S.bis?' selected':''}>bis Decke</option></select></div>`+
  `<div class="row"><label>Verbreiterung oben cm</label><input type="text" data-rv="cm" value="${cm(S.v)}" title="Rahmenverbreiterung über dem Fenster, 0 = ohne"></div>`+
  ['links','rechts','unten'].map(n=>`<div class="row"><label>Verbreiterung ${n} cm</label><input type="text" data-rv="${n}" value="${cm(SE[n])}" title="Rahmenverbreiterung ${n}${n==='unten'?'':', von aussen gesehen'}, 0 = ohne"></div>`).join('')+
  (S.a!=null?'<p class="sub">Hinter dem Storenkasten geht der Rahmen von selbst bis zur Decke: Öffnung roh '+C.fm(o.w)+' × '+C.fm(roh(o).h)+' m, so steht es in Plan, Liste und Mengen.</p>':C.fenL(o)!==o?`<p class="sub">Fenster ${C.fm(C.fenL(o).w)} × ${C.fm(licht(o))} m + Verbreiterung = Öffnung roh ${C.fm(o.w)} × ${C.fm(o.h)} m.</p>`:'')+(SE.links||SE.rechts?'<p class="sub">Links und rechts von aussen gesehen.</p>':'')+'</div>'});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.rv;if(!k||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!fen(o))return;
 if(k==='art')return anwenden(o,0,t.value==='d');const v=parseFloat(String(t.value).replace(',','.'));if(!isFinite(v)||v<0){C.say('Breite in cm eintippen, 0 = ohne.');return C.renderProps()}k==='cm'?anwenden(o,v/100,false):anwendenSeite(o,k,v/100)});
H.ctx=H.ctx||[];H.ctx.push((o,id)=>{if(!o||C.kindOf(id)!=='open'||!fen(o)||platz(o)==null)return null;return[stand(o).bis?{t:'Rahmen oben bis Sturz',f:()=>anwenden(o,0,false)}:{t:'Rahmen oben bis Decke verbreitern',f:()=>anwenden(o,0,true)}]});
C.rahmenverb={roh,setze,licht,platz,auto,stand,seiten,setzeSeite,dazu,tausch,text,stuecke};
