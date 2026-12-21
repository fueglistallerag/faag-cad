// Erfundene Parzellen in «Musterhausen» (BFS 4999) für Test 139: geo.admin.ch-Antworten (parzelle.json) und ein dazu
// deckungsgleicher Geometerplan in LV95 (parzelle-geometer.dxf) mit Höhenkoten, Fixpunkt und Höhenlinien.
// node tests/fixtures/parzelle.gen.cjs
const fs=require('fs'),path=require('path');
const E0=2655000,N0=1245000,A=12*Math.PI/180;
const R=(x,y)=>[+(E0+x*Math.cos(A)-y*Math.sin(A)).toFixed(3),+(N0+x*Math.sin(A)+y*Math.cos(A)).toFixed(3)];
const Z=(E,N)=>470+0.04*(N-N0)+0.01*(E-E0);// Gelände: Ebene, 4 % nach Norden
const PARZ=[
 {nr:'2045',egrid:'CH000000002045',P:[R(-16,-14),R(16,-14),R(18,4),R(10,14),R(-16,14)]},
 {nr:'2044',egrid:'CH000000002044',P:[R(-46,-14),R(-16,-14),R(-16,14),R(-46,14)]},
 {nr:'2046',egrid:'CH000000002046',P:[R(16,-14),R(48,-14),R(48,14),R(10,14),R(18,4)]},
 {nr:'2050',egrid:'CH000000002050',P:[R(-46,14),R(48,14),R(48,40),R(-46,40)]}];
const HAUS=[R(-5,-4),R(5,-4),R(5,4),R(-5,4)];// bestehendes Haus auf 2045 (enthält die Parzellenmitte)
const NB_GEB=[[R(-38,-6),R(-26,-6),R(-26,5),R(-38,5)],[R(26,-6),R(40,-6),R(40,6),R(26,6)]];
const ring=P=>[[...P.map(q=>q.slice()),P[0].slice()]];
const KOTEN=[[-10,-8],[10,-8],[12,6],[-10,9],[0,10],[-12,0]].map(([x,y])=>{const p=R(x,y);return{p,z:Math.round(Z(p[0],p[1])*100)/100}});
const FIX={p:R(-14,-12)};FIX.z=Math.round(Z(FIX.p[0],FIX.p[1])*100)/100;
function json(){return{E0,N0,
 parzellen:PARZ.map(o=>({layerBodId:'ch.kantone.cadastralwebmap-farbe',attributes:{number:o.nr,egris_egrid:o.egrid,ak:'AG'},geometry:{type:'Polygon',coordinates:ring(o.P)}})),
 gemeinde:{layerBodId:'ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill',featureId:4999,attributes:{gemname:'Musterhausen'},geometry:null},
 gebaeude:[HAUS,...NB_GEB].map((P,i)=>({layerBodId:'ch.swisstopo.swissbuildings3d_3_0',attributes:{gesamthoehe:7+i},geometry:{type:'Polygon',coordinates:ring(P)}})),
 strassen:[{layerBodId:'ch.swisstopo.swisstlm3d-strassen',attributes:{objektart:'6m Strasse'},geometry:{type:'LineString',coordinates:[R(-60,-20),R(60,-20)]}}],
 koten:KOTEN,fix:FIX}}
function dxf(){const o=['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES'];
 const pl=(l,P,c,e)=>{o.push('0','LWPOLYLINE','8',l,'90',String(P.length),'70',c?'1':'0');if(e!=null)o.push('38',e.toFixed(2));for(const p of P)o.push('10',p[0].toFixed(3),'20',p[1].toFixed(3))};
 const pt=(l,p,z)=>o.push('0','POINT','8',l,'10',p[0].toFixed(3),'20',p[1].toFixed(3),'30',(z||0).toFixed(3));
 const ins=(l,p)=>o.push('0','INSERT','8',l,'2','HOEHE','10',p[0].toFixed(3),'20',p[1].toFixed(3),'30','0');
 const tx=(l,p,s,h)=>o.push('0','TEXT','8',l,'10',p[0].toFixed(3),'20',p[1].toFixed(3),'40',String(h||1),'1',s);
 for(const q of PARZ){pl('01611',q.P,1);const c=q.P.reduce((s,p)=>[s[0]+p[0]/q.P.length,s[1]+p[1]/q.P.length],[0,0]);tx('01619',c,q.nr,2)}
 const gp=new Set();for(const q of PARZ)for(const p of q.P){const k=p.join();if(!gp.has(k)){gp.add(k);pt('01651',p)}}
 pl('01211',HAUS,1);for(const P of NB_GEB)pl('01211',P,1);
 pl('01221',[R(-60,-17),R(60,-17)],0);pl('01221',[R(-60,-23),R(60,-23)],0);
 for(const k of KOTEN){ins('01431',k.p);tx('01439',[k.p[0]+0.6,k.p[1]+0.2],'T '+k.z.toFixed(2),1)}
 pt('01131',FIX.p,FIX.z);tx('01139',[FIX.p[0]+0.8,FIX.p[1]],'LFP3 '+FIX.z.toFixed(2),1);
 // Höhenlinien: Ebene Z = c → N = N0 + (c − 470 − 0.01·(E − E0)) / 0.04; 4 mit Elevation, 1 nur beschriftet
 const kurve=c=>{const P=[];for(let dx=-50;dx<=50;dx+=10){const E=E0+dx;P.push([E,N0+(c-470-0.01*dx)/0.04])}return P};
 for(const c of [469,470,471,472])pl('Hoehenkurven',kurve(c),0,c);
 const k473=kurve(473);pl('01411',k473,0);tx('01419',[k473[5][0],k473[5][1]+0.5],'473',1.2);
 o.push('0','ENDSEC','0','EOF');return o.join('\n')}
module.exports={json,dxf,Z,E0,N0,PARZ,KOTEN,FIX};
if(require.main===module){fs.writeFileSync(path.join(__dirname,'parzelle.json'),JSON.stringify(json(),null,0));fs.writeFileSync(path.join(__dirname,'parzelle-geometer.dxf'),dxf());console.log('parzelle.json, parzelle-geometer.dxf geschrieben')}
