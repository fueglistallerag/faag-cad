// mod:untersicht 3D von unten ansehen (Christian 24.12.2026: «im 3D drehen … dass ich von unten schaue»):
// im Arbeits-3D darf die Kamera unter den Boden; sobald sie tiefer als die Blickmitte schaut (von unten),
// werden Gelände, Grundfläche und Umgebung durchsichtig, damit Untersicht Balkon und Decken sichtbar sind. Zurück wie gewohnt.
const C=window.CAD,H=C.HOOKS;
const OBEN=Math.PI*.495,UNTEN=Math.PI*.97;let UNTER=false,N=0;const ALT=new Map();
const boden=o=>{const L=[];C.scene.traverse(x=>{if(!x.isMesh)return;let p=x,in_=false;while(p){if(p.name==='gelaende'||p.name==='umgebung'){in_=true;break}p=p.parent}
 if(in_&&x.name!=='nachbargebaeude')L.push(x);else if(x.parent===C.scene&&x.geometry&&x.geometry.type==='CircleGeometry')L.push(x)});return L};
function setzen(u){UNTER=u;if(u){for(const m of boden()){const ms=Array.isArray(m.material)?m.material:[m.material];for(const mt of ms){if(ALT.has(mt))continue;ALT.set(mt,[mt.transparent,mt.opacity,mt.depthWrite]);mt.transparent=true;mt.opacity=.18;mt.depthWrite=false;mt.needsUpdate=true}}}
 else{for(const [mt,[t,o,d]] of ALT){mt.transparent=t;mt.opacity=o;mt.depthWrite=d;mt.needsUpdate=true}ALT.clear()}}
H.frame3.push(()=>{const c=C.ctl;if(!c)return false;
 // nur das Arbeits-3D (Kamerafahrt, Visualisierung und Augenhöhe stellen die Grenze selbst)
 if(Math.abs(c.maxPolarAngle-OBEN)<1e-6)c.maxPolarAngle=UNTEN;
 const u=c.maxPolarAngle>=UNTEN-1e-6&&c.getPolarAngle()>Math.PI*.5+.02;if(u!==UNTER)setzen(u);else if(u&&++N%20===0)setzen(true)/* neu gebautes Gelände auch durchsichtig */;return false});
C.untersicht={aktiv:()=>UNTER,boden};
