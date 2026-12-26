// mod:pfeil – Pfeiltasten verschieben die Auswahl im Grundriss (Christian 22.12.2026: «die letzten Schritte mit dem Pfeil machen von der
// Tastatur … wie aus der Wand rausgeschoben und extrem langsam»).
// · 1 cm je Druck, Shift 10 cm. Jeder Druck ist sofort sichtbar; gespeichert (commit mit Prüfung, Räumen usw.) wird erst 300 ms nach dem
//   letzten Druck, darum stockt es nicht.
// · Apparate und Symbole, die an einer Wand hängen (Vorwand, WC, Lavabo, Küche), bewegen sich nur entlang dieser Wand – auch schräg.
//   Links/Rechts bzw. Auf/Ab wirken entlang der Wand, je nachdem, welche Richtung am Bildschirm näher liegt; quer dazu bleibt das Element an der Wand
//   (lösen durch Ziehen mit der Maus).
// · Richtung immer wie am Bildschirm, auch bei gedrehtem Plan (Christian 26.12.2026: «Links klicke schob das Sofa nach oben»).
// · In der Situation behält mod/gelaende.js die eigene Belegung (Lage des Hauses).
const C=window.CAD;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],r6=v=>Math.round(v*1e6)/1e6;
// Richtungen am Bildschirm (x nach rechts, y nach oben) ↔ Modell, bei jeder Drehung des Plans; ungedreht ist beides gleich
const r9=v=>Math.round(v*1e9)/1e9||0;
const achsen=()=>{const o=C.S2W(200,200),q=C.S2W(300,200),x=q[0]-o[0],y=q[1]-o[1],l=Math.hypot(x,y)||1;return{r:[x/l,y/l],h:[-y/l,x/l]}};
C.schirm={
 zuModell:d=>{const {r,h}=achsen();return[r9(r[0]*d[0]+h[0]*d[1]),r9(r[1]*d[0]+h[1]*d[1])]},
 vonModell:d=>{const {r,h}=achsen();return[r9(dot(d,r)),r9(dot(d,h))]},
 winkel:a=>{const {r}=achsen();return a+Math.round(Math.atan2(r[1],r[0])*180/Math.PI*1e6)/1e6},// Winkel am Bildschirm → Winkel im Modell (Grad)
 vonWinkel:a=>{const {r}=achsen();return a-Math.round(Math.atan2(r[1],r[0])*180/Math.PI*1e6)/1e6},
 // Breite × Tiefe eines Rechtecks: am Bildschirm waagrecht × senkrecht, im Modell immer parallel zu dessen Achsen (nächste Vierteldrehung)
 viertel:(d,zurueck)=>{const {r}=achsen(),k=((Math.round(Math.atan2(r[1],r[0])/(Math.PI/2))*(zurueck?-1:1))%4+4)%4;return k===0?[d[0],d[1]]:k===1?[-d[1],d[0]]:k===2?[-d[0],-d[1]]:[d[1],-d[0]]},
 gerade:d=>{const s=C.schirm.vonModell(d);return C.schirm.zuModell(Math.abs(s[0])>Math.abs(s[1])?[s[0],0]:[0,s[1]])}// nur waagrecht oder senkrecht
};
let T=null,N=0;
function ids(){const s=C.hl&&C.hl.size?[...C.hl]:C.sel?[C.sel]:[];return s.filter(id=>C.findAny(id)&&id!=='PK'&&id!=='DACH')}
function verschieben(id,v){const el=C.findAny(id),k=C.kindOf(id);if(!el)return false;const f=q=>[r6(q[0]+v[0]),r6(q[1]+v[1])];
 if(k==='wall'||k==='axes'||k==='hlines'){el.a=f(el.a);el.b=f(el.b)}
 else if(k==='room')el.poly=el.poly.map(f);
 else if(k==='stair'||k==='text')el[k==='stair'?'a':'p']=f(el[k==='stair'?'a':'p']);
 else if(k==='dim'){C.chainNorm&&C.chainNorm(el);el.pts=el.pts.map(f);if(el.base)el.base=f(el.base)}
 else if(k==='kamin'){el.x=r6(el.x+v[0]);el.y=r6(el.y+v[1])}
 else if(k==='open'){const w=C.M.walls.find(x=>x.id===el.wall);if(!w)return false;const u=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(u[0],u[1]);el.t=r6(Math.max(0,Math.min(L,el.t+dot(v,u)/L)))}
 else if(el.p){el.p=f(el.p)}
 else return false;return true}
// an der Wand: Richtung der Wandfläche (C.bad3.wandVon), sonst null
function wandU(id){const el=C.findAny(id);if(!el||!el.p||!C.bad3||!C.bad3.wandVon)return null;try{const F=C.bad3.wandVon(el);return F&&F.u?F.u:null}catch(e){return null}}
document.addEventListener('keydown',e=>{
 if(!/^Arrow(Up|Down|Left|Right)$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(C.viewMode!=='plan'||(C.tool&&C.tool!=='sel'))return;
 const t=e.target;if(t&&t.matches&&t.matches('input,select,textarea,[contenteditable="true"]'))return;
 if(C.treppe3&&C.treppe3.RT)return;
 const L=ids();if(!L.length)return;
 e.preventDefault();e.stopImmediatePropagation();
 const st=e.shiftKey?.10:.01,h=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,vv=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0;
 const v0=C.schirm.zuModell([h*st,vv*st]);let n=0,quer=0;
 // Wände: wie mod/schieben6 (Anschlüsse nachgeführt, T-Stösse bleiben), Richtung relativ zum Bildschirm, aber 1 cm und Speichern erst nach dem letzten Druck
 if(C.schieben6&&L.some(id=>C.kindOf(id)==='wall')){
  const W=L.filter(id=>C.kindOf(id)!=='open');C.schieben6.verschieben(W,v0.map(r6),false);C.refitRooms=true;n=W.length;
  N++;if(C.renderPlan)C.renderPlan();clearTimeout(T);T=setTimeout(()=>{T=null;C.commit();C.say&&C.say('Verschoben ('+(e.shiftKey?'10':'1')+' cm je Pfeil, Shift = 10 cm), Anschlüsse nachgeführt.')},300);return}
 for(const id of L){let v=v0;const u=L.length===1?wandU(id):null;
  if(u){// entlang der Wand: die Pfeilachse, die am Bildschirm näher an der Wand liegt
   const b=C.schirm.vonModell(u),horiz=Math.abs(b[0])>=Math.abs(b[1]);if((horiz&&!h)||(!horiz&&!vv)){quer++;continue}
   const s=horiz?Math.sign(b[0])*h:Math.sign(b[1])*vv;v=[u[0]*st*s,u[1]*st*s]}
  if(verschieben(id,v))n++}
 if(quer&&!n){C.say&&C.say('Hängt an der Wand: Pfeile verschieben entlang der Wand. Lösen durch Ziehen mit der Maus.');return}
 if(!n)return;N++;
 if(C.renderPlan)C.renderPlan();
 clearTimeout(T);T=setTimeout(()=>{T=null;C.commit();C.say&&C.say('Verschoben ('+(e.shiftKey?'10':'1')+' cm je Pfeil, Shift = 10 cm).')},300);
},true);
// Ctrl+Z gleich nach den Pfeilen: zuerst die Serie speichern, dann holt ein Rückgängig die ganze Serie zurück
document.addEventListener('keydown',e=>{if(T&&(e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)){clearTimeout(T);T=null;C.commit()}},true);
C.pfeil={verschieben,wandU,get offen(){return !!T}};
