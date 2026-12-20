// mod:symbole – Symbole (Katalog und Setzen in mod/zeichnen2d.js, C.SYMB): Fangpunkte für alle Werkzeuge,
// Drehen/Spiegeln nur an einer Stelle (die allgemeinen «Bearbeiten»-Knöpfe Drehen/Spiegeln werden bei Symbolen ausgeblendet),
// Rechtsklick-Menü (HOOKS.ctx, falls vorhanden) und Befehle «symbol drehen», «symbol spiegeln».
const C=window.CAD;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=v=>Math.hypot(v[0],v[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const isSym=id=>typeof id==='string'&&id.startsWith('ZS');

/* ---------- Fang: Ecken, Kantenmitten, Mitte und Kante jedes Symbols ---------- */
C.HOOKS.snapPts.push((p,tol)=>{const Z=C.SYMB;if(!Z||C.viewMode!=='plan'||!C.M)return[];const lv=C.M.cur,pts=[],edges=[];
 for(const s of C.M.symb||[]){if(s.lv!==lv)continue;const b=Z.geoS(s).box;if(!b)continue;
  // grob filtern
  if(b.every(q=>len(sub(q,p))>tol+Math.max(len(sub(b[0],b[2])),.2)))continue;
  for(let i=0;i<4;i++){const a=b[i],c=b[(i+1)%4];pts.push(a,mul(add(a,c),.5));edges.push([a,c])}
  pts.push(mul(add(b[0],b[2]),.5))}
 const near=pts.filter(q=>len(sub(q,p))<tol);if(near.length)return near;
 // Kante: Lotfusspunkt auf der nächsten Symbolkante
 let best=null,bd=tol;for(const [a,c] of edges){const u=sub(c,a),L2=dot(u,u)||1e-9,t=Math.max(0,Math.min(1,dot(sub(p,a),u)/L2)),q=add(a,mul(u,t)),d=len(sub(q,p));if(d<bd){bd=d;best=q}}
 return best?[best]:[]});

/* ---------- Drehen/Spiegeln nur einmal im Eigenschaftenfeld ---------- */
function onlySyms(){const ids=C.hl&&C.hl.size?[...C.hl]:(C.sel?[C.sel]:[]);return ids.length>0&&ids.every(isSym)}
C.HOOKS.refresh.push(()=>{const fx=document.getElementById('fxbar');if(!fx||!onlySyms())return;
 for(const op of ['dreh','spiegeln']){const b=fx.querySelector(`[data-fx="${op}"]`);if(b&&b.parentElement)b.parentElement.style.display='none'}});

/* ---------- Aktionen ---------- */
function act(id,a){const el=C.findAny(id);if(!el||!el.s)return 'Zuerst ein Symbol wählen.';
 if(a==='rot'){el.rot=(Math.round((el.rot||0)/90)*90+90)%360;C.commit();return 'Um 90° gedreht.'}
 if(a==='mir'){if(C.SYMB.symMir(el)){C.commit();return 'Gespiegelt.'}return 'Symmetrisch – Spiegeln ändert nichts.'}
 if(a==='wand'){const pl=C.SYMB.symPlace(el.p,{s:el.s,rot:el.rot,mir:el.mir,w:el.w,d:el.d/* mod:symbole2 */,ign:el});if(!pl.wall)return 'Keine Wand in der Nähe.';el.p=pl.p;el.rot=pl.rot;C.commit();return 'An der Wand ausgerichtet.'}}
// Rechtsklick-Menü (mod:kontext), falls vorhanden: Einträge {t:Text, f:Funktion}
C.HOOKS.ctx=C.HOOKS.ctx||[];
C.HOOKS.ctx.push((x)=>{const id=typeof x==='string'?x:(x&&x.id)||C.sel;if(!isSym(id))return[];const S=C.SYMB&&C.SYMB.SYM[(C.findAny(id)||{}).s]||{};
 const o=[{t:'Drehen 90°',f:()=>C.say(act(id,'rot'))}];if(!S.sy&&!S.el)o.push({t:'Spiegeln',f:()=>C.say(act(id,'mir'))});if(S.wand)o.push({t:'An Wand ausrichten',f:()=>C.say(act(id,'wand'))});return o});

/* ---------- Befehlszeile ---------- */
C.HOOKS.commands.push(s=>{if(!isSym(C.sel))return;
 if(/^(symbol )?drehen( 90)?$/.test(s))return act(C.sel,'rot');
 if(/^(symbol )?spiegeln$/.test(s))return act(C.sel,'mir');
 if(/^(an (die )?wand( ausrichten)?|ausrichten)$/.test(s))return act(C.sel,'wand')});
