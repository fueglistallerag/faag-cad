// Erfundenes Mehrfamilienhaus für Tests: UG Beton mit Abteilen, EG und DG Einsteinmauerwerk, Haustür, Brandschutztür, Briefkästen, Lage in LV95
exports.haus=(p,dg)=>p.evaluate(dg=>{window.DG=dg;const C=CAD,M=C.M,St=M.store;for(const k of Object.keys(St))if(Array.isArray(St[k]))St[k].length=0;
 M.levels.splice(0,M.levels.length,{id:'UG',name:'Untergeschoss',z:-2.8,h:2.8},{id:'EG',name:'Erdgeschoss',z:0,h:2.905},{id:'OG',name:'Dachgeschoss',z:2.905,h:2.8});
 M.roof={...C.ROOFDEF,typ:'sattel',neig:35,first:'x',...(window.DG?{dg:1,knie:1}:{})};const P=[[0,0],[11,0],[11,8],[0,8]];let n=1;
 for(const lv of ['UG','EG','OG'])for(let i=0;i<4;i++)St.walls.push({id:'W'+(n++),lv,a:P[i],b:P[(i+1)%4],type:lv==='UG'?'AW36':'FWA22'});
 const iw=Object.keys(C.WT).find(k=>/^IW|^IB/.test(k));St.walls.push({id:'W'+(n++),lv:'EG',a:[6,0],b:[6,8],type:iw},{id:'W'+(n++),lv:'EG',a:[6,3],b:[11,3],type:iw});
 const O=(id,wall,t,x)=>St.open.push({id,wall,t,hinge:'l',swing:'in',...x});
 O('F1','W5',2,{kind:'fenster',nr:'F1',w:1.3,h:1.42,sill:.9});O('F2','W5',8,{kind:'fenster',nr:'F2',w:1,h:1.25,sill:.9});O('F3','W7',3,{kind:'fenster',nr:'F3',w:1.3,h:1.42,sill:.9});O('F4','W10',4,{kind:'fenster',nr:'F4',w:1.3,h:1.2,sill:.9});
 O('T1','W6',1.5,{kind:'tuer',nr:'T1',ea:'haustuer',w:1.4,h:2.2,sill:0,st:.4,sts:'r'});O('T2','W13',5.5,{kind:'tuer',nr:'T2',w:1,h:2.1,sill:0,bsk:'EI30'});O('T3','W8',5,{kind:'tuer',nr:'T3',w:1.1,h:2.2,sill:0,swing:'out'});
 St.open.push({id:'F5',wall:'W8',t:2,kind:'einbau',ea:'briefkasten',n:4,sill:.75,w:.8,h:.64});C.setLevel('EG');C.commit();
 C.setLevel('EG');St.ebk.push({id:'EB1',lv:'EG',p:[14,2],rot:90,n:7,w:1.56,d:.4,h:.64,uk:.7});
 St.symb.push({id:'ZS1',lv:'UG',s:'kellerabteil',p:[5,1.7],rot:180,n:4,w:6,d:2.5},{id:'ZS2',lv:'UG',s:'kellerabteil',p:[5,6.3],rot:0,n:3,w:6,d:2.5});
 C.geo={E:2668100,N:1250100,H:450,rot:12};C.commit();return{ty:!!C.WT.FWA22,sy:St.symb.length,ro:M.rooms.length}},dg);
