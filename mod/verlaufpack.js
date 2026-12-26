// mod:verlaufpack – Verlauf klein ablegen (Projekt 911, 24.12.2026: Datei 4.5 MB, weil jeder der 22 Stände die ganze Zeichnung samt
// Gelände nochmals enthielt; die Zeichnung selbst hat 0.2 MB). Gleiche Teile (Gelände, Räume, Wände …) liegen nur einmal in `teile`,
// ein Stand verweist darauf mit {$t:n}. Verlustfrei: jeder Stand wird beim Packen zurückgerechnet und verglichen, bei der kleinsten
// Abweichung bleibt er ungepackt (`snap`). Alte Dateien ohne `teile` gehen unverändert auf.
const MIN=80;// kleinere Teile bleiben an Ort, ein Verweis würde nichts sparen
export function auspacker(teile){const fertig=[];
 const auf=v=>{if(v===null||typeof v!=='object')return v;if(Array.isArray(v))return v.map(auf);
  if('$t' in v){const n=v.$t;if(!(n in fertig)){if(!(n in teile))throw new Error('Verlauf: Teil '+n+' fehlt.');fertig[n]=auf(teile[n])}return fertig[n]}
  const o={};for(const k in v)o[k]=auf(v[k]);return o};
 return auf}
export function packer(){let teile=[],nr=new Map(),wurzel=new Map(),neu=0;
 const leeren=()=>{teile=[];nr=new Map();wurzel=new Map();neu=0};
 const ab=v=>{if(typeof v==='string'){if(v.length<MIN)return v}else if(v===null||typeof v!=='object')return v;
  const s=JSON.stringify(v);if(s.length<MIN)return v;let n=nr.get(s);
  if(n===undefined){let p=v;if(Array.isArray(v))p=v.map(ab);else if(typeof v==='object'){p={};for(const k in v)p[k]=ab(v[k])}n=teile.push(p)-1;nr.set(s,n)}
  return{$t:n}};
 const stand=s=>{if(wurzel.has(s))return wurzel.get(s);let r=null;try{r=ab(JSON.parse(s));if(JSON.stringify(auspacker(teile)(r))!==s)r=null}catch(e){r=null}wurzel.set(s,r);neu++;return r};
 // → {verlauf, teile}; die Einträge selbst bleiben unverändert
 return{packen(entries){if(neu>60)leeren();/* Teile alter Stände wieder loswerden */
  const verlauf=entries.map(e=>{if(!e.snap)return e;const r=stand(e.snap);if(!r)return e;const{snap,...x}=e;return{...x,st:r}});return{verlauf,teile}}}}
// Einträge mit `st` wieder zu ganzen Ständen (`snap`) machen
export function auspacken(verlauf,teile){if(!Array.isArray(verlauf))return[];if(!Array.isArray(teile))return verlauf;const auf=auspacker(teile);
 return verlauf.map(e=>{if(!e||!e.st)return e;const{st,...x}=e;try{return{...x,snap:JSON.stringify(auf(st))}}catch(f){console.warn('Verlauf',f);return x}})}
