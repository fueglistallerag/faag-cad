// mod:backstein – Mauerwerk wie gebaut (Christian 26.12.2026, Schnitte 911)
// 1. Sturz: «Backsteinecke unter Beton … hält ja auch nicht» und «Auch das geht nicht mit dem Backstein über dem Beton».
//    C.sturzO(o): Betonsturz über ALLE zusammenhängenden Backsteinschichten; bis UK Decke, wenn darüber nicht mindestens drei
//    Steinlagen (60 cm) Platz haben. Gilt gleich in Schnitt (mod/bauteile.js), 3D (bau3) und Mengen.
//    Annahme (von Claude, Bemessung Bauingenieur): Grenze drei Lagen à 20 cm. 597 Schnitt B und E: über Türen immer nur ein Material bis zur Decke.
// 2. «Es gibt keine Backsteinaufdoppelung. Dann ist es einfach ein breiterer Backstein»: Wände mit mehreren Backsteinschichten
//    direkt aneinander werden gemeldet, «Beheben» macht daraus einen Stein. Dicke, Lage und Öffnungen bleiben.
const C=window.CAD,H=C.HOOKS,cm1=v=>String(Math.round(v*1000)/10),r4=v=>Math.round(v*10000)/10000;
const LAGE=.2,LAGEN=3,STEIN=[.125,.15,.175,.2,.25];
const istV=l=>l[3]==='bekl'||l[5]==='bekl'||/vormauer|vorsatz/i.test(l[2]||'');
// zusammenhängende Backsteinschichten um den Kern: [von, bis]
function band(ly,k){if(!ly[k]||ly[k][0]!=='mauer')return null;let a=k,b=k;while(a>0&&ly[a-1][0]==='mauer'&&!istV(ly[a-1]))a--;while(b<ly.length-1&&ly[b+1][0]==='mauer'&&!istV(ly[b+1]))b++;return[a,b]}

/* ---------- 1. Sturz ---------- */
// {a,b: Schichten von–bis, d0,d1: Abstand von der Achse, zt: UK Sturz, z1: OK Sturz, top: OK Mauerwerk, voll: bis oben, dicke}, sonst null
function sturzO(o,w){w=w||C.M.walls.find(x=>x.id===o.wall);if(!w||o.art==='nische')return null;const I=C.infC.get(w.id)||C.info(w),lv=C.lvOf(w.lv);if(!I||!lv)return null;const B=band(I.ly,I.core);if(!B)return null;
 const ukd=lv.z+lv.h-C.FA-((+lv.db)||.28),top=w.h>0?Math.min(ukd,lv.z+w.h):ukd,zt=lv.z+(o.sill||0)+o.h,rest=top-zt;if(rest<=.03)return null;
 if(o.kind==='fenster'&&o.rvo==null&&ukd-zt<=.35&&C.sonne&&C.sonne.nische(o))return null;// Rahmen läuft hinter dem Storenkasten bis zur Decke
 const s=+o.sturz||.2,voll=rest-s<LAGE*LAGEN-1e-6;
 // Einsteinmauerwerk (mod/einstein.js): der Betonsturz liegt nur innen auf, davor Dämmung und Stein. C.sturzTiefe(w) = Auflagertiefe ab Innenkante Mauerwerk in m, sonst null
 const d0=I.d[B[0]],dv=I.d[B[1]+1],tf=C.sturzTiefe?+C.sturzTiefe(w):0,d1=tf>0?Math.max(dv,d0-tf):dv;
 return{a:B[0],b:B[1],d0,d1,zt,z1:voll?top:zt+s,top,voll,dicke:d0-d1}}
C.sturzO=sturzO;
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{for(const o of C.M.open){if(o.ab)continue;const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.ab)continue;const S=sturzO(o,w);if(S)put('211.5','Betonsturz über Öffnungen (in der Wandfläche enthalten)',w.lv,o.w*(S.z1-S.zt)*S.dicke,'m³',[o.id],w.lv)}});

/* ---------- 2. ein Stein statt mehrerer Schichten ---------- */
function gruppe(ly){for(let i=0;i<ly.length;i++){const B=!istV(ly[i])&&band(ly,i);if(B&&B[1]>B[0])return{a:B[0],b:B[1],d:r4(ly.slice(B[0],B[1]+1).reduce((s,l)=>s+(+l[1]),0))}}return null}
const stein=d=>STEIN.find(s=>Math.abs(s-d)<.0006);
const RX=/Backstein in \d+ Schichten/;
H.checks.push(()=>{const T=new Map();for(const w of C.M.walls){if(w.ab||(w.ph&&w.ph!=='n'))continue;const t=C.WT[w.type];if(!t||t.bestand||!t.layers)continue;const g=gruppe(t.layers);if(!g)continue;if(!T.has(w.type))T.set(w.type,{g,t,ids:[]});T.get(w.type).ids.push(w.id)}
 return[...T.values()].map(({g,t,ids})=>['w',`${ids.length>1?'Wände':'Wand'} ${ids.join(', ')}: Backstein in ${g.b-g.a+1} Schichten (${t.layers.slice(g.a,g.b+1).map(l=>cm1(+l[1])).join(' + ')} cm). Es gibt keine Aufdoppelung in Backstein, `+(stein(g.d)?`gebaut wird ein Stein ${cm1(g.d)} cm.`:`und einen Stein ${cm1(g.d)} cm gibt es nicht (${STEIN.map(cm1).join(', ')} cm). Wandstärke anpassen.`),ids[0],'Werkplan (Mauerwerk)'])});
// Wandtyp mit einem Stein der Gesamtstärke: Baukasten-Typ, wo der Aufbau dort vorkommt, sonst abgeleiteter Projekttyp
function einStein(k){const t=C.WT[k],g=t&&gruppe(t.layers),d=g&&stein(g.d);if(!d)return null;const ly=t.layers.map(l=>l.slice());ly.splice(g.a,g.b-g.a+1,['mauer',d,'Backstein '+cm1(d)]);
 const M=C.M,gleich=x=>x&&x.length===ly.length&&x.every((l,i)=>l[0]===ly[i][0]&&Math.abs(l[1]-ly[i][1])<.0006);if(!M.typen)M.typen={};
 const P=t.putz||[0,0],BK=C.baukasten,b0=BK&&BK.fromWT(k.replace(/~.*$/,''));
 if(b0&&b0.k==='mauer'){const def=BK.defOf(Object.assign({},b0,{d}));if(gleich(def.ly)&&def.putz.every((p,i)=>(p>0)===(P[i]>0))){const da=BK.sameAs(def.bk);if(da){const q=M.typen[da];if(q&&/~/.test(da)&&/ – (Backstein|aufgedoppelt)/.test(q.name||'')){q.name=def.name;q.bk=def.bk;C.typen&&C.typen.sync()}return da}/* Name eines früher abgeleiteten Typs: «Backstein 25», nicht «17.5 … – Backstein 25» */if(!M.typen[def.k])M.typen[def.k]=Object.assign(def,{ly:def.ly.map(l=>l.slice()),putz:P.slice()});C.typen&&C.typen.sync();return def.k}}
 const aw=ly.some(l=>l[0]==='daemm'),k2=k.replace(/~.*$/,'')+'~'+ly.map(l=>l[0][0]+Math.round(l[1]*1000)).join('');
 if(!M.typen[k2]){const wd=ly.filter(l=>l[0]==='daemm').reduce((s,l)=>s+(+l[1]),0);M.typen[k2]={k:k2,cat:'wand',gr:t.gr||(aw?'aussen':'innen'),kurz:(aw?'AW ':'IW ')+cm1(ly.reduce((s,l)=>s+(+l[1]),0))+' BA',name:(aw?'Aussenwand':'Innenwand')+' Backstein '+cm1(d)+(wd?' + WD '+cm1(wd):''),ly,putz:P.slice()}}
 C.typen&&C.typen.sync();return k2}
function beheben(c){const w0=C.M.walls.find(w=>w.id===c[2]);if(!w0)return null;const alt=w0.type,neu=einStein(alt);if(!neu)return null;if(!C.WT[neu]&&C.typen&&C.typen.apply)C.typen.apply();if(!C.WT[neu])return null;
 const d=stein(gruppe(C.WT[alt].layers).d),ws=C.M.walls.filter(w=>w.type===alt&&!w.ab&&(!w.ph||w.ph==='n'));for(const w of ws)w.type=neu;C.joints();return`${ws.map(w=>w.id).join(', ')}: Backstein ${cm1(d)} cm in einer Schicht. Wandstärke, Lage und Öffnungen sind gleich geblieben.`}
const F=[RX,'Ein Stein',beheben];const add=()=>{if(C.hgFix&&!C.hgFix.includes(F))C.hgFix.push(F)};add();H.start.push(add);
C.backstein={band,gruppe,stein,einStein,STEIN};
