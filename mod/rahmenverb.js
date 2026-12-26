// mod:rahmenverb – Rahmenverbreiterung über dem Fenster (Christian 26.12.2026: «Im Schnitt wenn ich auf das Fenster klicke, will ich die
// Rahmenverbreiterung einstellen oder auch im Grundriss eingeben können. Rahmenverbreiterung bis Decke kann auch sein, wenn nur Isolation ist.»)
// o.rvo = Verbreiterung oben in m, in o.h (Rohmass) enthalten: das Fenster bleibt gleich gross, die Öffnung wächst nach oben, der Sturz wird
// kleiner oder entfällt. o.rvd = 1: bis UK Decke, wächst mit der Geschosshöhe mit. Rechnung im Kern (C.rvO, C.lapU), gezeichnet in
// Schnitt, Fassade, 3D und Fensterplan. Ohne o.rvo gilt hinter einem Storenkasten wie bisher von selbst «bis Decke» (mod/bauteile.js).
const C=window.CAD,H=C.HOOKS,r5=v=>Math.round(v*1e5)/1e5,cm=v=>String(Math.round(v*1000)/10);
const fen=o=>!!o&&o.kind==='fenster'&&!o.art&&!o.ea&&!o.bib,wand=o=>C.M.walls.find(w=>w.id===o.wall);
// Platz ab UK Öffnung bis UK Decke oder bis OK der niedrigen Wand
function platz(o){const w=wand(o),l=w&&C.lvOf(w.lv);if(!l)return null;const d=l.h-(C.faOf?C.faOf(l):C.FA)-((+l.db)||.28);return r5((w.h>0?Math.min(d,w.h):d)-(+o.sill||0))}
const licht=o=>r5(o.h-C.rvO(o));// Fensterhöhe ohne Verbreiterung
// hinter dem Storenkasten von selbst bis zur Decke
function auto(o){if(o.rvo!=null||!C.sonne||!C.sonne.nische(o))return null;const D=platz(o),r=D==null?0:r5(D-o.h);return r>.002&&r<=.35?r:null}
function setze(o,v,bis){const h=licht(o),D=platz(o);if(D==null)return{err:'Die Wand hat kein Geschoss.'};const p=r5(D-h);if(p<-.0005&&(bis||v>0))return{err:'Über dem Fenster ist kein Platz.'};
 let zu=false;if(!bis&&v>p+.0005){v=p;zu=true}v=r5(bis?p:Math.max(0,v));
 if(!bis&&!v){delete o.rvd;o.h=h;delete o.rvo;if(auto(o))o.rvo=0/* Sturz ausdrücklich gewählt, obwohl ein Storenkasten davor sitzt */;return{v:0}}
 if(bis)o.rvd=1;else delete o.rvd;o.rvo=v;o.h=r5(h+v);o.tpl=o.ft?o.tpl:'frei';return{v,zu}}
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>{for(const o of C.M.open){if(o.rvo==null)continue;if(!fen(o)){delete o.rvo;delete o.rvd;continue}if(!o.rvd)continue;const D=platz(o);if(D==null||Math.abs(o.h-D)<1e-5)continue;const h=licht(o),v=r5(D-h);if(v<0)continue;o.rvo=v;o.h=D}});

const wahl=o=>{const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[],L=ids.map(i=>C.M.open.find(x=>x.id===i)).filter(fen);return L.includes(o)?L:[o]};
function anwenden(o,v,bis){const L=wahl(o);let n=0,t='';for(const x of L){const r=setze(x,v,bis);if(r.err)t=`${C.on(x)}: ${r.err}`;else{n++;if(!t||r.zu)t=r.v?`${C.on(x)}: Rahmenverbreiterung oben ${cm(r.v)} cm${bis||r.zu?', bis zur Decke':''}. Das Fenster bleibt ${C.fm(licht(x))} m hoch.`:`${C.on(x)}: ohne Rahmenverbreiterung.`}}
 if(n){C.commit();if(C.renderProps)C.renderProps()}C.say(n>1?`${n} Fenster: ${t.replace(/^[^:]*: /,'')}`:t)}
const stand=o=>{const a=auto(o),v=a??C.rvO(o),D=platz(o);return{a,v,bis:a!=null||v>0&&D!=null&&Math.abs(o.h-D)<.002}};

H.propsAdd=H.propsAdd||[];H.propsAdd.unshift((o,id)=>{if(!id||C.kindOf(id)!=='open'||!fen(o)||platz(o)==null)return'';const S=stand(o);
 return`<div data-rvb="1"><div class="row"><label>Rahmen oben</label><select data-rv="art"><option value="s"${S.bis?'':' selected'}>bis Sturz</option><option value="d"${S.bis?' selected':''}>bis Decke</option></select></div>`+
  `<div class="row"><label>Verbreiterung oben cm</label><input type="text" data-rv="cm" value="${cm(S.v)}" title="Rahmenverbreiterung über dem Fenster, 0 = ohne"></div>`+
  (S.a!=null?'<p class="sub">Hinter dem Storenkasten geht der Rahmen von selbst bis zur Decke.</p>':S.v>0?`<p class="sub">Fenster ${C.fm(licht(o))} m + Verbreiterung = Öffnung roh ${C.fm(o.h)} m hoch.</p>`:'')+'</div>'});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.rv;if(!k||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!fen(o))return;
 if(k==='art')return anwenden(o,0,t.value==='d');const v=parseFloat(String(t.value).replace(',','.'));if(!isFinite(v)||v<0){C.say('Breite in cm eintippen, 0 = ohne.');return C.renderProps()}anwenden(o,v/100,false)});
H.ctx=H.ctx||[];H.ctx.push((o,id)=>{if(!o||C.kindOf(id)!=='open'||!fen(o)||platz(o)==null)return null;return[stand(o).bis?{t:'Rahmen oben bis Sturz',f:()=>anwenden(o,0,false)}:{t:'Rahmen oben bis Decke verbreitern',f:()=>anwenden(o,0,true)}]});
C.rahmenverb={setze,licht,platz,auto,stand};
