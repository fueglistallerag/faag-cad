// Masszahlen immer sichtbar (Christian 23.12.2026): keine Linie und kein Text auf einer Zahl, sonst weisser Hof; Mass bleibt gleich
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:1000}});
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
// Prüfung am gezeichneten Bild, unabhängig vom Modul: Kasten der Zahl gegen Türbogen, Linien und Polygone (Punkte auf dem Umriss)
const pruef=()=>p.evaluate(()=>{const S=CAD.svg,I=S.getScreenCTM().inverse(),aus=[];const Z=[...S.querySelectorAll('text[data-mz]')];
 const L=[...S.querySelectorAll('line,polyline,polygon,path')].filter(e=>{if(e.closest('defs,.hint,.grip,[data-hit]')||e.getAttribute('clip-path'))return false;const c=getComputedStyle(e).stroke;return c!=='none'&&!/, 0\)$/.test(c)&&c!=='transparent'});
 const P=L.map(e=>{const M=I.multiply(e.getScreenCTM()),n=e.getTotalLength(),o=[];for(let s=0;s<=n;s+=1){const q=e.getPointAtLength(s);o.push([M.a*q.x+M.c*q.y+M.e,M.b*q.x+M.d*q.y+M.f])}return o});
 let hof=0;for(const t of Z){if(t.hasAttribute('data-mzhof')||t.closest('[data-innen]')&&t.getAttribute('paint-order')){hof++;continue}const N=I.multiply(t.getScreenCTM()).inverse(),b=t.getBBox(),fs=+t.getAttribute('font-size'),y=+t.getAttribute('y');
  if(P.some(o=>o.some(q=>{const u=N.a*q[0]+N.c*q[1]+N.e,v=N.b*q[0]+N.d*q[1]+N.f;return u>b.x+.5&&u<b.x+b.width-.5&&v>y-fs*.7&&v<y})))aus.push(t.textContent)}
 return{n:Z.length,hof,aus,werte:Z.map(t=>t.textContent).sort().join(' ')}});
try{
for(const g of ['Erdgeschoss','Obergeschoss']){await p.locator('#pbtree').getByText(g,{exact:true}).first().click();await p.waitForTimeout(200);
 for(const s of [50,100]){await p.evaluate(s=>{CAD.scale=s;CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=70;CAD.renderPlan()},s);const r=await pruef();
  ok(r.n>10&&!r.aus.length,`${g} 1:${s}: keine Linie auf ${r.n} Masszahlen (${r.hof} mit weissem Hof) `+r.aus.join(' '))}}
// eine Zahl wirklich verdecken: Linie genau durch die Mitte → sie rutscht der Masslinie entlang, der Wert bleibt
await p.locator('#pbtree').getByText('Erdgeschoss',{exact:true}).first().click();
const v=await p.evaluate(()=>{const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');s.setAttribute('width',400);s.setAttribute('height',300);document.body.appendChild(s);
 const T=(x,y,t,mz,g=0)=>`<g data-id="D9"><text transform="translate(${x},${y}) rotate(${g})" y="-3" text-anchor="middle" font-size="9" data-mz="${mz}">${t}</text></g>`;
 s.innerHTML='<line x1="100" y1="20" x2="100" y2="80" stroke="#111"/><line x1="20" y1="191" x2="380" y2="191" stroke="#111"/>'+T(100,60,'3.67',80)+T(300,60,'2.10',40)+T(200,197,'5.00',150)+T(100,260,'12',4)+'<line x1="60" y1="253" x2="140" y2="253" stroke="#111"/><line x1="60" y1="267" x2="140" y2="267" stroke="#111"/>'
  +'<g class="hgm"><circle cx="300" cy="55" r="8"/></g>';
 CAD.masszahl.ordnen(s);const r=[...s.querySelectorAll('text')].map(t=>[t.textContent,t.getAttribute('transform'),+t.getAttribute('y'),t.getAttribute('paint-order')]);const m=s.querySelector('.hgm').getAttribute('transform');const l=s.querySelectorAll('[data-fahne]').length;s.remove();return{r,m,l}});
console.log(JSON.stringify(v));
const x0=+v.r[0][1].match(/translate\(([-\d.]+)/)[1];ok(v.r[0][0]==='3.67'&&Math.abs(x0-100)>9&&Math.abs(x0-100)<25,'senkrechte Linie: Zahl rutscht daneben ('+x0+')');
ok(/translate\(300,60\)/.test(v.r[1][1])&&v.r[1][2]===-3,'freie Zahl bleibt in der Mitte');
ok(v.r[2][2]>0,'Linie der ganzen Länge nach: Zahl wechselt die Seite');
ok(v.l===1&&v.r[3][3]!=='stroke','kein Platz im Feld: Zahl daneben mit Verbindungslinie (seit 23.12.2026, vorher weisser Hof)');
ok(!!v.m,'Prüfmarke rückt neben die Zahl '+v.m);
// ganz hineingezoomt: Zeichnen bleibt schnell (hing am 23.12.2026 bei 200 000 Bildpunkten je Meter)
const zm=await p.evaluate(()=>{const o=[];for(const s of [2000,20000,200000]){CAD.pv.s=s;const a=performance.now();CAD.masszahl.ordnen(CAD.svg);CAD.renderPlan();CAD.masszahl.ordnen(CAD.svg);o.push(Math.round(performance.now()-a))}CAD.pv.s=70;CAD.renderPlan();return o});ok(zm.every(x=>x<2000),'Zoom bis 200 000: Zeichnen in '+zm.join(' / ')+' ms');
// Schnitt und Fassade: Höhenkoten nicht auf Fassade und Masslinie, sonst mit Hof
for(const n of ['Schnitt A','Fassade Süd']){await p.locator('#pbtree').getByText(n,{exact:true}).first().click();await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const S=CAD.svg,L=[...S.querySelectorAll('line')].filter(l=>!l.closest('defs,.hint,.grip,[data-hit]')&&l.x1.baseVal.value===l.x2.baseVal.value&&Math.abs(l.y1.baseVal.value-l.y2.baseVal.value)>150).map(l=>l.getBoundingClientRect());
  const T=[...S.querySelectorAll('text')].filter(t=>/^(OK RD|UK Decke|Traufe|[+±]\d)/.test(t.textContent));return{n:T.length,L:L.length,aus:T.filter(t=>{const b=t.getBoundingClientRect();return !t.getAttribute('paint-order')&&L.some(l=>l.left>b.left+1&&l.left<b.right-1&&l.top<b.bottom&&l.bottom>b.top)}).map(t=>t.textContent),
   rechts:T.filter(t=>/^(OK RD|UK Decke)/.test(t.textContent)&&t.getAttribute('data-mzhof')).length}});
 ok(r.n>=6&&r.L>0&&!r.aus.length,n+': keine Kote auf einer Masslinie '+JSON.stringify(r))}
console.log('errs',errs);
}catch(e){console.log(e.message);console.log('errs',errs.concat(['FEHLER '+e.message]))}
await zu()})();
