// Erfundenes Testhaus mit den Eigenheiten des Pilotprojekts (Christian 24.12.2026 «weshalb sind die Fehler?»):
// Grundriss gedreht und leicht schief (kein rechter Winkel), OG mit herausgezogener Loggia (Raum ragt über die Wand),
// Terrasse mit Brüstung, Attika anders gedreht mit 7 cm offener Ecke, Flachdach. Keine echten Daten.
// baueTesthaus(p): legt das Haus im offenen CAD an und speichert es so, wie ein Benutzer es speichert.
async function baueTesthaus(p){return p.evaluate(async()=>{const C=CAD,M=C.M,st=M.store;
 const ty=C.typen&&C.WT?Object.keys(C.WT):[];const AW=ty.find(k=>/^AW/.test(k))||ty[0],IW=ty.find(k=>/^IW|^IB/.test(k))||ty[0];
 const rot=(q,a,c=[0,0])=>{const s=Math.sin(a),k=Math.cos(a),x=q[0]-c[0],y=q[1]-c[1];return[c[0]+x*k-y*s,c[1]+x*s+y*k]};
 const A=8*Math.PI/180,R=q=>rot(q,A);
 // Grundriss: leicht schiefes Viereck 12 × 9 m (Westwand um 0.12 m verzogen)
 const Q=[[0,0],[12,0],[12,9],[0.12,9]].map(R);
 M.levels.splice(0,M.levels.length,{id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8},{id:'AT',name:'Attika',z:5.6,h:2.8});
 st.walls=[];st.rooms=[];for(const k of ['open','stairs','terrasse','gelaender','symb','dims','texts'])if(Array.isArray(st[k]))st[k]=[];
 let n=0;const W=(lv,a,b,t)=>st.walls.push({id:'TW'+(++n),lv,a:[...a],b:[...b],type:t||AW,ph:'n'});
 for(const lv of ['EG','OG'])for(let k=0;k<4;k++)W(lv,Q[k],Q[(k+1)%4]);
 const m1=R([6,0]),m2=R([6.06,9]);W('EG',m1,m2,IW);W('OG',m1,m2,IW);
 const ring=(P)=>P.map(R);
 st.rooms.push({id:'TR1',lv:'EG',name:'Wohnen',nutz:'Wohnen',poly:ring([[.2,.2],[5.9,.2],[5.95,8.8],[.32,8.8]])},{id:'TR2',lv:'EG',name:'Zimmer',nutz:'Schlafen',poly:ring([[6.1,.2],[11.8,.2],[11.8,8.8],[6.15,8.8]])},
  {id:'TR3',lv:'OG',name:'Zimmer 1',nutz:'Schlafen',poly:ring([[.2,.2],[5.9,.2],[5.95,8.8],[.32,8.8]])},{id:'TR4',lv:'OG',name:'Zimmer 2',nutz:'Schlafen',poly:ring([[6.1,.2],[11.8,.2],[11.8,8.8],[6.15,8.8]])},
  // herausgezogene Loggia: liegt grösstenteils vor der Südwand
  {id:'TRL',lv:'OG',name:'Loggia',nutz:'Aussen',poly:ring([[6.5,-2.4],[11.5,-2.4],[11.5,.05],[6.5,.05]])});
 // Attika: um 5° anders gedreht, kleiner, eine Ecke 7 cm offen
 const B=13*Math.PI/180,C0=R([6,4.5]),AQ=[[2.5,1.8],[9.5,1.5],[9.6,7.6],[2.6,7.8]].map(q=>rot(R(q),B-A,C0));
 for(let k=0;k<4;k++)W('AT',AQ[k],k===3?[AQ[0][0]+.072,AQ[0][1]-.016]:AQ[(k+1)%4]);
 st.rooms.push({id:'TR5',lv:'AT',name:'Studio',nutz:'Wohnen',poly:AQ.map(q=>[...q])});
 M.roof=Object.assign(M.roof||{},{typ:'flach',d4:1,t4:'flach',vor:0,vk:[],df:[],dicke:.41});
 M.cur='OG';C.commit();await new Promise(r=>setTimeout(r,400));
 localStorage.setItem('bzcad-proto-v4',C.snap());return {walls:st.walls.length,rooms:st.rooms.map(r=>r.id)}})}
module.exports={baueTesthaus};
