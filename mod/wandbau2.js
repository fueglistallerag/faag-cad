// mod:wandbau2 – Wandbau, zweite Runde (Christian 21.12.2026: «bitte korrekt machen»)
// 1. Baukasten: Putz aussen/innen unabhängig – der Fehler sass in mod/baukasten.js fromWT() (dort markiert): nach dem ersten
//    Zeichnen baut mod/typen.js die Typen ohne Aufbau neu, dann war keine Taste mehr aktiv und der nächste Klick kippte die
//    andere Putzseite mit. Backstein-Schraffur: Strich in der Kachelmitte (Kern patDefs, markiert), nicht mehr halb abgeschnitten.
// 2. Haarlinien: Umrisslinien enden genau am Bauteil (die Verlängerung um die halbe Strichbreite aus mod/waendezu.js wird
//    zurückgenommen), keine schwarzen Gehrungskeile («Punkte») an den Wandenden, Schraffuren sichtbar (nicht blass bis
//    unsichtbar), Schnittkanten der Wände bleiben kräftiger als die übrigen Linien.
// 3. Öffnung schneidet die ganze Wand: liegt über der Wand mit der Tür/dem Fenster eine zweite, parallele Wand (z. B. zuerst
//    «IW 15 BA» gezeichnet, dann die Aussenwand darüber), schneidet die Öffnung auch diese (Haken opsCut in wallPieces).
const C=window.CAD,H=C.HOOKS;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];

/* ================= 3. Öffnung schneidet auch darüberliegende parallele Wände ================= */
H.opsCut=H.opsCut||[];
function geo(w){const I=C.infC&&C.infC.get(w.id);if(!I||!I.d)return null;const n=I.d.length-1;
 const v=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(v[0],v[1]);if(L<1e-6)return null;const u=[v[0]/L,v[1]/L];
 return{u,nn:[-u[1],u[0]],L,d0:Math.max(I.d[0],I.d[n]),d1:Math.min(I.d[0],I.d[n]),I}}
// mod:tempo Wände und ihre Lage je Stand der Wandstösse einmal nachschlagen statt je Öffnung in der Liste suchen
let GC={J:null,m:null};const wg=id=>{if(GC.J!==C.J)GC={J:C.J,m:new Map(C.M.walls.map(w=>[w.id,{w,g:undefined}]))};const x=GC.m.get(id);if(x&&x.g===undefined)x.g=geo(x.w);return x};
H.opsCut.push((w,ops)=>{const M=C.M;if(!M||!M.open||!M.open.length)return ops;const G=geo(w);if(!G)return ops;let add=null;
 for(const o of M.open){if(o.wall===w.id||o.art==='nische')continue;const x=wg(o.wall),h=x&&x.w;if(!h||h.lv!==w.lv)continue;
  const Gh=x.g;if(!Gh)continue;const c=Math.abs(dot(G.u,Gh.u));if(c<.9998)continue;// parallel (< ~1°)
  // Mitte der Öffnung auf der Achse der Gastwand → Lage in w
  const P=[h.a[0]+Gh.u[0]*o.t,h.a[1]+Gh.u[1]*o.t],q=[P[0]-w.a[0],P[1]-w.a[1]],t=dot(q,G.u),off=dot(q,G.nn);
  // Wandbänder quer überlappen? (Abstand der Achsen gegen die Stärken, Lage der Schichten über n)
  const sgn=dot(G.nn,Gh.nn)>0?1:-1,h0=off+sgn*Gh.d0,h1=off+sgn*Gh.d1,lo=Math.min(h0,h1),hi=Math.max(h0,h1);
  if(hi<=G.d1+.005||lo>=G.d0-.005)continue;
  if(t+o.w/2<=.01||t-o.w/2>=G.L-.01)continue;
  (add=add||[]).push(Object.assign({},o,{t,_wb2:h.id}))}
 if(!add)return ops;return ops.concat(add).sort((a,b)=>a.t-b.t)});

/* ================= 2. Haarlinien ================= */
{const s=document.createElement('style');s.textContent=
 '#svg.pzHaar polygon[data-zk]{display:none}'+// Gehrungskeile gehören nicht in den Haarlinienplan
 '#svg.pzHaar pattern *{opacity:1!important}#svg.pzHaar [fill^="url("]{fill-opacity:1!important}'+// Schraffur sichtbar
 '#svg.pzHaar pattern line{stroke-width:.6px!important}';document.head.appendChild(s)}
function haarPost(){const s=C.svg||document.querySelector('#svg');if(!s||!s.classList.contains('pzHaar'))return;
 const thick=+C.lw(.35);
 for(const el of s.querySelectorAll('line[data-zx]')){if(el.dataset.wb2)continue;el.dataset.wb2='1';
  const [e0,e1]=el.dataset.zx.split(',').map(Number);const a=[+el.getAttribute('x1'),+el.getAttribute('y1')],b=[+el.getAttribute('x2'),+el.getAttribute('y2')];
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<=e0+e1+1e-6)continue;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
  el.setAttribute('x1',(a[0]+u[0]*e0).toFixed(2));el.setAttribute('y1',(a[1]+u[1]*e0).toFixed(2));
  el.setAttribute('x2',(b[0]-u[0]*e1).toFixed(2));el.setAttribute('y2',(b[1]-u[1]*e1).toFixed(2))}
 // Schnittkante: Wandumrisse, die normal kräftig sind, bleiben in Haarlinien etwas kräftiger (1 px statt 0.5 px)
 for(const el of s.querySelectorAll('line,path,polyline,polygon')){if(el.closest('pattern,text,marker'))continue;const sw=el.closest('[stroke-width]');if(!sw)continue;const w=+sw.getAttribute('stroke-width');if(w>=thick-1e-6)el.style.setProperty('stroke-width','1px','important')}}
H.planPost=H.planPost||[];H.planPost.push(haarPost);
H.refresh.push(haarPost);

C.wandbau2={haarPost};

/* ================= 4. Hebeschiebefenster/-tür: Rahmen, Festteil, Schiebeflügel mit Pfeil (1:100 und 1:50) ================= */
const isHS=x=>x&&x.kind==='fenster'&&!x.art&&!x.ea&&(/^HS/i.test(x.tpl||'')||x.ft==='HS2'||/hebeschieb/i.test(((C.FTPL||[]).find(t=>t.id===x.tpl)||{}).name||''));
let HSG=false;
const P2=q=>{const s=C.W2S(q);return s[0].toFixed(2)+','+s[1].toFixed(2)};
function hsSym(x,w,I,isS){const n=I.ly.length-1+1,lo=x.t-x.w/2,hi=x.t+x.w/2,Q=(t,d)=>C.pt(I,t,d),col=isS?'#0a84ff':'#111';
 const dn=I.d[I.d.length-1],f0=I.d[I.core+1],sgo=Math.sign(f0-dn)||1;// von aussen nach innen
 const fd=Math.min(.16,Math.abs(I.d[I.core]-f0)+.02),f1=f0+sgo*fd,m50=C.scale<=50;
 const R=(a,b,c,d,fill,sw,extra='')=>`<polygon points="${[Q(a,c),Q(b,c),Q(b,d),Q(a,d)].map(P2).join(' ')}" fill="${fill}" stroke="${col}" stroke-width="${sw}"${extra}/>`;
 const L=(a,c,b,d,sw)=>`<line x1="${P2(Q(a,c)).split(',')[0]}" y1="${P2(Q(a,c)).split(',')[1]}" x2="${P2(Q(b,d)).split(',')[0]}" y2="${P2(Q(b,d)).split(',')[1]}" stroke="${col}" stroke-width="${sw}"/>`;
 let o=`<g pointer-events="none" data-wb2="hs">`;
 // Öffnung frei machen (vorherige einfache Darstellung abdecken), Blendrahmen
 o+=R(lo+.002,hi-.002,f0,f1,'#fff','0',' stroke="none"');
 const fr=m50?.06:0;
 o+=R(lo,hi,f0,f1,'#fff',C.lw(m50?.18:.25));
 if(m50){o+=R(lo,lo+fr,f0,f1,'#fff',C.lw(.18))+R(hi-fr,hi,f0,f1,'#fff',C.lw(.18))}
 // zwei Schienen: aussen Festteil, innen Schiebeflügel (überlappen 8 cm in der Mitte)
 const tA=f0+sgo*fd*.3,tB=f0+sgo*fd*.7,sh=fd*.16,mid=x.t,ov=.04,swS=C.lw(m50?.18:.13);
 const fest=x.hinge==='r'?[mid-ov,hi-fr]:[lo+fr,mid+ov],schieb=x.hinge==='r'?[lo+fr,mid+ov]:[mid-ov,hi-fr];
 o+=R(fest[0],fest[1],tA-sh,tA+sh,'#fff',swS,' data-wb2="fest"')+R(schieb[0],schieb[1],tB-sh,tB+sh,'#fff',swS,' data-wb2="schiebe"');
 if(m50){o+=L(fest[0]+.03,tA,fest[1]-.03,tA,C.lw(.1))+L(schieb[0]+.03,tB,schieb[1]-.03,tB,C.lw(.1))}// Glas
 // Pfeil auf dem Schiebeflügel, zeigt zum Festteil (innen neben dem Flügel)
 const ya=f1+sgo*C.pm(m50?2.2:1.6),dir=x.hinge==='r'?1:-1,a0=(schieb[0]+schieb[1])/2-dir*(schieb[1]-schieb[0])*.25,a1=(schieb[0]+schieb[1])/2+dir*(schieb[1]-schieb[0])*.25,ah=C.pm(m50?1.6:1.4);
 o+=L(a0,ya,a1,ya,C.lw(.13))+`<polygon data-wb2="pfeil" points="${[Q(a1,ya),Q(a1-dir*ah,ya+ah*.4),Q(a1-dir*ah,ya-ah*.4)].map(P2).join(' ')}" fill="${col}" stroke="none"/>`;
 return o+'</g>'}
H.openSym.unshift((x,w,isS)=>{if(HSG||!isHS(x))return null;const I=C.infC.get(w.id);if(!I||I.core==null)return null;HSG=true;let s;try{s=C.openSym(x,w,isS)}finally{HSG=false}
 if(!s||!/<\/g>$/.test(s))return s;if(s.includes('data-ft="hspfeil"'))return s;/* mod:zeichen: der Fenstertyp zeichnet Flügel und Pfeil schon selbst, sonst liegt beides doppelt */let add='';try{add=hsSym(x,w,I,isS)}catch(e){console.warn('wandbau2 hs',e)}
 // Beschriftungen (Typ, OK/UK) liegen zuletzt: Rahmen davor einsetzen, damit nichts überdeckt wird
 const k=s.search(/<g pointer-events="none"[^>]*(?:data-d50="fbs"|font-family)[^>]*>(?![\s\S]*<g pointer-events="none"[^>]*(?:data-d50="fbs"|font-family))/);
 return k>0?s.slice(0,k)+add+s.slice(k):s.slice(0,-4)+add+'</g>'});
