// Austausch: IFC4-Export/Import, DXF für DWG, BCF 2.1, Kosten nach BKP, Kollisionsprüfung
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),os=require('os'),path=require('path');
const HLKS=`ISO-10303-21;
HEADER;FILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');FILE_NAME('hlks.ifc','2026-12-13T10:00:00',(''),(''),'Test','Test','');FILE_SCHEMA(('IFC4'));ENDSEC;
DATA;
#1=IFCCARTESIANPOINT((0.,0.,0.));#2=IFCAXIS2PLACEMENT3D(#1,$,$);#3=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#2,$);
#4=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);#5=IFCUNITASSIGNMENT((#4));#6=IFCPROJECT('1hlksProjekt0000000001',$,'HLKS',$,$,$,$,(#3),#5);
#7=IFCLOCALPLACEMENT($,#2);#8=IFCBUILDING('1hlksBau00000000000001',$,'Bau',$,$,#7,$,$,.ELEMENT.,$,$,$);#9=IFCRELAGGREGATES('1hlksAgg00000000000001',$,$,$,#6,(#8));
#10=IFCBUILDINGSTOREY('1hlksEG000000000000001',$,'EG',$,$,#7,$,$,.ELEMENT.,0.);#11=IFCRELAGGREGATES('1hlksAgg00000000000002',$,$,$,#8,(#10));
#20=IFCCARTESIANPOINT((-1.,6.3,2.35));#21=IFCDIRECTION((1.,0.,0.));#22=IFCDIRECTION((0.,1.,0.));#23=IFCAXIS2PLACEMENT3D(#20,#21,#22);#24=IFCLOCALPLACEMENT(#7,#23);
#25=IFCCARTESIANPOINT((0.,0.));#26=IFCAXIS2PLACEMENT2D(#25,$);#27=IFCCIRCLEPROFILEDEF(.AREA.,$,#26,0.08);#28=IFCDIRECTION((0.,0.,1.));
#29=IFCEXTRUDEDAREASOLID(#27,#2,#28,12.);#30=IFCSHAPEREPRESENTATION(#3,'Body','SweptSolid',(#29));#31=IFCPRODUCTDEFINITIONSHAPE($,$,(#30));
#32=IFCPIPESEGMENT('1hlksRohr000000000001',$,'Abwasser DN 150',$,$,#24,#31,$,.RIGIDSEGMENT.);
#33=IFCRELCONTAINEDINSPATIALSTRUCTURE('1hlksCont0000000000001',$,$,$,(#32),#10);
ENDSEC;END-ISO-10303-21;`;
const T0=Date.now();(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
 await p.route('https://cdn.jsdelivr.net/npm/web-ifc@0.0.81/*.wasm',r=>r.fulfill({path:'/tmp/cdn/web-ifc@0.0.81/package/'+r.request().url().split('/').pop(),contentType:'application/wasm'}));
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ax-'));const hlks=path.join(tmp,'hlks.ifc');fs.writeFileSync(hlks,HLKS);
 const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m)}console.log((c?'ok  ':'NEIN')+' '+m+'  ['+Math.round((Date.now()-T0)/1000)+' s]')};
 const down=async(fn)=>{const [d]=await Promise.all([p.waitForEvent('download'),fn()]);return fs.readFileSync(await d.path())};
 const choose=async(sel,file)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(file)};
 // 1. Export-Menü: DXF für DWG, IFC4
 ok((await p.textContent('#expm [data-ex="dxf"]')).includes('DWG')&&/DWG/.test(await p.getAttribute('#rb [data-rbk="ex:dxf"]','title'))/* mod:aufr */,'DXF heisst «für DWG-Programme»');
 const ifc=(await down(()=>p.click('#rb [data-rbk="ex:ifc"]')/* mod:aufr */)).toString();fs.writeFileSync(path.join(tmp,'modell.ifc'),ifc);
 const cnt=k=>(ifc.match(new RegExp('='+k+'\\(','g'))||[]).length;
 ok(ifc.startsWith('ISO-10303-21;')&&ifc.includes("FILE_SCHEMA(('IFC4'))"),'IFC4 STEP-Kopf');
 ok(cnt('IFCBUILDINGSTOREY')===2&&cnt('IFCWALL')===16&&cnt('IFCMATERIALLAYERSETUSAGE')>=2&&cnt('IFCOPENINGELEMENT')===22&&cnt('IFCWINDOW')===14&&cnt('IFCDOOR')===8&&cnt('IFCSPACE')===10&&cnt('IFCSLAB')===3&&cnt('IFCSTAIR')===1&&cnt('IFCROOF')===1,'IFC enthält Geschosse, Wände mit Schichten, Öffnungen, Fenster, Türen, Räume, Decken, Treppe, Dach');
 ok(/IFCQUANTITYAREA\('NetFloorArea'/.test(ifc),'Räume mit Fläche');
 // 2. Kosten
 await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#axp #axsum');
 const sum=async()=>+(await p.textContent('#axsum')).replace(/[’' ]/g,'');const s0=await sum();ok(s0>100000,'Kostenliste nach BKP, Total CHF '+s0);
 const rows=await p.$$eval('#axp tr[data-key]',r=>r.map(x=>x.dataset.key));ok(rows.includes('F:Kunststoff')&&rows.includes('F:Holz-Metall')&&rows.some(k=>k.startsWith('W:mauer'))&&rows.includes('B:Parkett')&&rows.includes('DEC'),'Zeilen Wände, Fenster je Material, Decken, Bodenbeläge');
 await p.screenshot({path:'/tmp/cadtest-ax-kosten.png'});
 // Fenster Kunststoff anklicken und auf Holz-Metall umstellen -> Preis ändert sofort
 const fk=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.mat==='Kunststoff'&&o.kind==='fenster');CAD.M.cur=CAD.M.walls.find(w=>w.id===o.wall).lv;CAD.refresh();const w=CAD.M.walls.find(w=>w.id===o.wall),I=CAD.infC.get(w.id),c=CAD.pt(I,o.t,0),r=document.querySelector('#svg').getBoundingClientRect(),s=CAD.W2S(c);return{id:o.id,x:r.left+s[0],y:r.top+s[1]}});
 await p.click('#rb .rbb[title^="Listen –"]');await p.waitForTimeout(200);// Fenster schliessen, damit der Plan frei ist
 await p.mouse.click(fk.x,fk.y);await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.sel),'Fenster angeklickt: '+fk.id);
 await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#axp #axsum');const s1=await sum();
 await p.selectOption('#props select[data-k="mat"]','Holz-Metall');await p.waitForTimeout(400);const s2=await sum();ok(s2>s1,`Material Kunststoff → Holz-Metall: Total ${s1} → ${s2}`);
 // Kennwert ändern
 const inp=p.locator('#axp input[data-kp="F:Holz-Metall"]');await inp.fill('1200');await inp.press('Enter');await p.waitForTimeout(400);ok(await sum()>s2,'Kennwert Fenster geändert, Total steigt');
 const csv=(await down(()=>p.click('#axp [data-ax="kcsv"]'))).toString();ok(csv.replace('﻿','').startsWith('bkp;text;menge;einheit;preis;betrag;bauteilIds')&&csv.includes('221.2;Fenster Holz-Metall'),'CSV für BAUZENTRO-KV');
 const js=JSON.parse((await down(()=>p.click('#axp [data-ax="kjson"]'))).toString());ok(js.positionen.length>8&&js.positionen[0].bkp&&Array.isArray(js.positionen[0].bauteilIds)&&js.total>0,'JSON mit positionen[bkp,text,menge,einheit,preis,betrag,bauteilIds]');
 // 3. Kollision: Sperrzone zeichnen, Fachplaner-IFC laden, prüfen
 await p.click('[data-pb="xa:koll"]');await p.click('#axp [data-ax="zs"]');await p.waitForTimeout(200);
 await p.evaluate(()=>{CAD.M.cur='EG';CAD.refresh()});
 const sp=await p.evaluate(()=>{const r=document.querySelector('#svg').getBoundingClientRect();return [[4.4,5.8],[5.4,6.8]].map(q=>{const s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]})});
 await p.mouse.click(...sp[0]);await p.waitForTimeout(150);await p.mouse.move(sp[1][0],sp[1][1],{steps:4});await p.mouse.click(...sp[1]);await p.waitForTimeout(300);
 ok(await p.evaluate(()=>(CAD.M.sperr||[]).length===1),'Sperrzone gezeichnet');
 await p.click('[data-pb="xa:koll"]');await p.waitForSelector('#axp [data-ax="lfach"]');
 await choose('#axp [data-ax="lfach"]',hlks);await p.waitForFunction(()=>CAD.austausch.REFS.length===1,null,{timeout:60000});
 await p.click('#axp [data-ax="kp"]');await p.waitForTimeout(400);
 const H=await p.evaluate(()=>CAD.austausch.HITS.map(h=>[h.sev,h.art,h.ziel.id]));console.log(JSON.stringify(H));
 ok(H.some(h=>h[1]==='sperr')&&H.filter(h=>h[1]==='wand').length>=3,'Treffer: Leitung in Sperrzone und durch Wände');
 ok(await p.locator('#svg [data-hit]').count()>0,'Treffer rot im Grundriss');
 await p.screenshot({path:'/tmp/cadtest-ax-koll.png'});
 await p.click('#axp [data-ax="hbcf"] >> nth=0');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.M.bcf.length===1&&CAD.M.bcf[0].typ==='Kollision'),'Treffer als BCF-Thema übernommen');
 // 4. BCF: Thema im 3D anlegen, Export, Import
 await p.click('[data-pb="3:"]');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-ax-3d.png'});
 await p.click('[data-pb="xa:bcf"]');await p.waitForSelector('#axp [data-ax="bnew"]');await p.click('#axp [data-ax="bnew"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-ax-bcf.png'});await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
 await p.fill('#axp [data-bf="title"]','Fenster Süd prüfen');await p.press('#axp [data-bf="title"]','Tab');await p.waitForTimeout(200);
 await p.fill('#axp [data-bf="desc"]','Sturzhöhe mit Ingenieur klären.');await p.press('#axp [data-bf="desc"]','Tab');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.bcf.length===2&&CAD.M.bcf[1].title==='Fenster Süd prüfen'&&CAD.M.bcf[1].view.mode==='d3'&&!!CAD.M.bcf[1].snap),'Thema mit Kamera und Bild');

 const zip=await down(()=>p.click('#axp [data-ax="bexp"]'));const zf=path.join(tmp,'t.bcfzip');fs.writeFileSync(zf,zip);
 const ff=require('/tmp/cdn/fflate@0.8.2/package/lib/node.cjs');const un=ff.unzipSync(new Uint8Array(zip));const ks=Object.keys(un);
 ok(ks.includes('bcf.version')&&ks.filter(k=>k.endsWith('/markup.bcf')).length===2&&ks.filter(k=>k.endsWith('/viewpoint.bcfv')).length===2,'bcfzip mit bcf.version, markup, viewpoint');
 ok(ff.strFromU8(un[ks.find(k=>k.endsWith('viewpoint.bcfv'))]).includes('IfcGuid='),'Viewpoint mit Bauteil-GUIDs');
 await p.evaluate(()=>{CAD.M.bcf=[];CAD.commit()});await choose('#axp [data-ax="bimp"]',zf);await p.waitForFunction(()=>CAD.M.bcf.length===2,null,{timeout:10000});
 ok(await p.evaluate(()=>CAD.M.bcf.some(t=>t.title==='Fenster Süd prüfen'&&t.desc.includes('Sturzhöhe')&&t.view&&t.view.mode==='d3')),'BCF wieder geladen');
 await p.click('#axp [data-bt] >> nth=1');await p.waitForTimeout(600);ok(await p.evaluate(()=>CAD.viewMode==='d3'),'Thema anklicken zeigt die 3D-Kamera');await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
 // 5. IFC laden als Referenz und Wände übernehmen (leeres Projekt)
 await p.evaluate(()=>{CAD.setModel(CAD.blank());CAD.M.levels.push({id:'OG',name:'Obergeschoss',z:2.8,h:2.8});CAD.commit()});
 await choose('[data-pb="ein:ifc"]',path.join(tmp,'modell.ifc'));await p.click('#ifcQ [data-ifcq="ref"]');await p.waitForFunction(()=>CAD.austausch.REFS.length===2,null,{timeout:60000});// mod:register Import › IFC importieren › Referenz
 await p.click('[data-pb="xa:ifc"]');await p.waitForSelector('#axp [data-refsum="REF2"]');
 ok((await p.textContent('#axp [data-refsum="REF2"]')).includes('16 Wände'),'Referenz: '+(await p.textContent('#axp [data-refsum="REF2"]')));
 await p.click('#axp [data-ax="ruse"][data-r="REF2"]');await p.waitForTimeout(500);
 const m=await p.evaluate(()=>({w:CAD.M.walls.length,o:CAD.M.open.length,r:CAD.M.rooms.length,eg:CAD.M.walls.filter(w=>w.lv==='EG').length,t:[...new Set(CAD.M.walls.map(w=>w.type))].join()}));console.log(JSON.stringify(m));
 ok(m.w===16&&m.eg===8&&m.o===22&&m.r===10,'Übernommen: Wände, Öffnungen, Räume');
 await p.click('[data-pb="xa:ifc"]');await p.click('[data-pb="l:EG"]');await p.evaluate(()=>{CAD.fitPlan();CAD.renderPlan()});await p.waitForTimeout(400);await p.click('[data-pb="xa:ifc"]');await p.waitForTimeout(300);
 await p.screenshot({path:'/tmp/cadtest-ax-import.png'});
 // Revit: Schichtwand (Backstein 17.5 + Dämmung 16 als zwei Körper) wird zu einer Wand zusammengeführt
 const rv=await p.evaluate(()=>{const box=(x0,y0,x1,y1,z0,z1)=>{const V=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],a=[];for(let i=0;i<4;i++){const P=V[i],Q=V[(i+1)%4];[[P,z0],[Q,z0],[Q,z1],[P,z0],[Q,z1],[P,z1]].forEach(([q,z])=>a.push(q[0],z,-q[1]))}[[0,1,2],[0,2,3]].forEach(t=>t.forEach(i=>a.push(V[i][0],z0,-V[i][1])));[[0,2,1],[0,3,2]].forEach(t=>t.forEach(i=>a.push(V[i][0],z1,-V[i][1])));const pos=new Float32Array(a);return{typ:'IFCWALL',pos,bb:[x0,y0,z0,x1,y1,z1],col:[1,1,1,1]}};
  CAD.setModel(CAD.blank());const r=CAD.austausch.uebernehmen({objs:[box(20,0,26,.175,0,2.6),box(20,-.16,26,0,0,2.6)]});return{r,w:CAD.M.walls.map(w=>[w.type,w.a,w.b])}});
 console.log(JSON.stringify(rv));ok(rv.r.w===1&&rv.r.merged===1&&rv.w[0][0]==='AW36','Revit-Schichtwand zusammengeführt zu AW 33.5');
 console.log('errs',errs);await zu()})();
