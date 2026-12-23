// Grosses, frei erfundenes Testprojekt für Tempo-Prüfungen (Christian 22.12.2026: «geht es extrem lang, bis ich zur nächsten Tür kann»):
// Zweifamilienhaus schräg zum Raster, UG/EG/OG/Attika, eingerichtet, Situation mit Umgebung, 91 × 91 Geländepunkten und Höhenlinien.
// bauen() läuft in der Seite: await p.evaluate(require('./tempo-modell.cjs').bauen)
function bauen(){
 const C=window.CAD,A=17*Math.PI/180,R=([x,y])=>[+(x*Math.cos(A)-y*Math.sin(A)).toFixed(5),+(x*Math.sin(A)+y*Math.cos(A)).toFixed(5)];
 const m=C.blank();m.levels=[{id:'UG',name:'Untergeschoss',z:-2.7,h:2.7},{id:'EG',name:'Erdgeschoss',z:0,h:2.9},{id:'OG',name:'Obergeschoss',z:2.9,h:2.9},{id:'AT',name:'Attika',z:5.8,h:2.9}];m.cur='EG';C.setModel(m);C.commit();
 const W={};const w=(lv,k,a,b,t)=>{const x=C.addWall(lv,R(a),R(b),t);if(x)W[lv+k]=x;return x};
 const haus=(lv,x0,y0,x1,y1)=>{w(lv,'s',[x0,y0],[x1,y0],'AW36');w(lv,'e',[x1,y0],[x1,y1],'AW36');w(lv,'n',[x1,y1],[x0,y1],'AW36');w(lv,'w',[x0,y1],[x0,y0],'AW36')};
 for(const lv of ['UG','EG','OG']){haus(lv,0,0,20,11);w(lv,'m',[10,0],[10,11],'IW15');
  for(const [s,o] of [['l',0],['r',10]]){w(lv,s+'h',[o,6],[o+10,6],'IW15');w(lv,s+'v1',[o+3.4,6],[o+3.4,11],'IW15');w(lv,s+'v2',[o+5.6,6],[o+5.6,11],'IW15');w(lv,s+'v3',[o+5,0],[o+5,6],'IW15');w(lv,s+'q',[o+5.6,8.4],[o+10,8.4],'IW15')}}
 haus('AT',3,2.5,17,10);w('AT','m',[10,2.5],[10,10],'IW15');for(const [s,o] of [['l',3],['r',10]]){w('AT',s+'h',[o,6.5],[o+7,6.5],'IW15');w('AT',s+'v1',[o+2.6,6.5],[o+2.6,10],'IW15');w('AT',s+'v2',[o+4.8,6.5],[o+4.8,10],'IW15');w('AT',s+'v3',[o+3.6,2.5],[o+3.6,6.5],'IW15')}
 C.commit();
 const O=(k,kind,t,b,h,sill)=>{const x=W[k];if(!x)return;C.M.open.push({id:C.nid(kind==='fenster'?'F':'T'),kind,wall:x.id,tpl:kind==='fenster'?'F120':'T80',t,w:b,h,sill:sill||0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',ph:'n'})};
 for(const lv of ['EG','OG']){for(const t of [2.5,7.5,12.5,17.5]){O(lv+'s','fenster',t,2,2.3,0);O(lv+'n','fenster',t-.8,1.2,1.4,.9)}for(const t of [3,8.5]){O(lv+'e','fenster',t,1.2,1.4,.9);O(lv+'w','fenster',t,1.2,1.4,.9)}
  for(const s of 'lr'){for(const t of [1.7,4.5,8])O(lv+s+'h','tuer',t,.8,2.1);O(lv+s+'v3','tuer',4.5,.9,2.1);O(lv+s+'q','tuer',1.2,.8,2.1)}}
 for(const t of [2,5.5,8.5,12])O('ATs','fenster',t,1.8,2.3,0);for(const t of [2,6,9,12.5])O('ATn','fenster',t,1,1.3,.9);
 const S=(lv,s,x,y,r)=>{if(C.M.symb)C.M.symb.push({id:C.nid('ZS'),lv,s,p:R([x,y]),rot:17+(r||0),mir:false})};
 for(const lv of ['EG','OG'])for(const o of [0,10]){S(lv,'wc',o+4,10.4);S(lv,'lavabo',o+4.8,10.6);S(lv,'dusche',o+4.4,7);S(lv,'kueche',o+7.4,.6);S(lv,'bett180',o+1.8,8.6);S(lv,'bett90',o+7.4,9.6);S(lv,'sofa',o+2.4,3);S(lv,'esstisch',o+7.4,3.4);S(lv,'schrank',o+9,7.4)}
 for(const o of [3,10]){S('AT','bett180',o+1.3,8.4);S('AT','lavabo',o+3.6,9.6);S('AT','sofa',o+1.8,4.4);S('AT','kueche',o+5.4,3.1)}
 C.geo.set({E:2661000,N:1243500});const g=C.GEL.G(),V=(P)=>P.map(R);g.ref=450;g.refOk=true;
 g.parz=V([[-6,-7],[27,-8],[28,18],[-5,17]]);g.edges=g.parz.map(()=>({t:'n'}));g.nr='1234';
 g.nb=[];g.geb=[];g.gebT=[];g.avTxt=[];g.grpt=[];g.strL=[{p:V([[-70,-14],[0,-13],[80,-15]]),b:5,name:'Musterstrasse',auto:true},{p:V([[-12,-70],[-11,0],[-12,80]]),b:4,name:'Musterweg',auto:true}];
 let k=0;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(!i&&!j)continue;const x=i*34-6,y=j*27-7,q=[[x,y],[x+16,y+.3],[x+33,y],[x+33.4,y+13],[x+33,y+26],[x+15,y+25.6],[x,y+26]];k++;
  g.nb.push({poly:V(q),nr:String(2000+k),auto:true});const b=[[x+8,y+7],[x+20,y+7],[x+20,y+10],[x+24,y+10],[x+24,y+17],[x+14,y+17],[x+14,y+19],[x+8,y+19]];g.geb.push({poly:V(b),h:7+k%5,hsrc:'',src:'AV Bodenbedeckung',egid:'',auto:true});
  for(let n=0;n<6;n++)g.gebT.push({p:V([[x+8+n,y+4],[x+9+n,y+5],[x+8+n,y+6],[x+7+n,y+5],[x+8+n,y+4]]),art:n%2?'bb':'teil',a:'uebriger_Gebaeudeteil'});
  g.avTxt.push({p:R([x+14,y+12]),t:String(k),k:'hnr',o:0},{p:R([x+16,y+14]),t:String(900+k),k:'gnr',o:0});for(const c of q)g.grpt.push(R(c))}
 const T=[];let n=0;for(let i=0;i<91;i++)for(let j=0;j<91;j++,n++){const x=-80+i*2,y=-85+j*2;T.push([+(x+((n*7919)%97/97-.5)*.002).toFixed(3),+(y+((n*104729)%89/89-.5)*.002).toFixed(3),+(449.5+x*.04+y*.03+Math.sin(x/17)*.8+Math.cos(y/13)*.6).toFixed(2)])}
 g.tp.gew=T;g.dtm={name:'Testgelände',fmt:'Profil',kind:'gew',n0:T.length,n:T.length,ext:[182,182],zr:[Math.min(...T.map(q=>q[2])),Math.max(...T.map(q=>q[2]))],sys:'LV95',hl:true,am:'2026-12-22',auto:true};g.geoKoten=true;
 C.commit();
 return{waende:C.M.walls.length,raeume:C.M.rooms.length,oeffnungen:C.M.open.length,symb:(C.M.symb||[]).length,kB:Math.round(C.lastSnap.length/1024)};
}
// Punkt auf einer Wand (Anteil f) in Bildschirmkoordinaten
const aufWand=(lv,k,f)=>{const C=window.CAD,L=C.M.walls.filter(w=>w.lv===lv&&C.WT[w.type]&&w.type==='IW15'),w=L[k%L.length],q=[w.a[0]+(w.b[0]-w.a[0])*f,w.a[1]+(w.b[1]-w.a[1])*f],s=C.W2S(q),r=C.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]};
module.exports={bauen,aufWand};
