// mod:fensterfarbe – Farbe aussen je Fenster (Christian 26.12.2026: «ein Fenster einrichten mit Fensterbank innen aussen, Farbe Metall
// aussen, etc.»). o.fa aussen (FARBEN, ohne Angabe 3D wie bisher anthrazit), o.fi innen (INNEN). Wirkt auf Rahmen und Fensterbank im 3D
// und steht im Fensterplan beim Material. Übertragen auf andere Fenster: mod/stift.js.
const C=window.CAD;
export const FARBEN={weiss:['Weiss RAL 9010',0xf1efe8],vweiss:['Verkehrsweiss RAL 9016',0xf6f7f5],hgrau:['Lichtgrau RAL 7035',0xcbd0cc],alu:['Weissaluminium RAL 9006',0xa5a8a6],galu:['Graualuminium RAL 9007',0x8b8b88],
 quarz:['Quarzgrau RAL 7039',0x6b685e],anth:['Anthrazitgrau RAL 7016',0x383e42],umbra:['Umbragrau RAL 7022',0x4b4a44],braun:['Graubraun RAL 8019',0x3d3635],schw:['Tiefschwarz RAL 9005',0x15171a],natur:['Alu farblos eloxiert',0xc5c7c6],bronze:['Alu bronze eloxiert',0x6e5a44]};
// Innen: ist nur aussen eine Farbe gewählt, gilt innen das Material (Holz und Holz-Metall: Holz, Kunststoff: weiss, Metall: wie aussen). Ganz ohne Angabe bleibt das 3D, wie es war. h = nur bei Fenstern mit Holz
export const INNEN={weiss:['Weiss RAL 9010',0xf1efe8],vweiss:['Verkehrsweiss RAL 9016',0xf6f7f5],hgrau:['Lichtgrau RAL 7035',0xcbd0cc],anth:['Anthrazitgrau RAL 7016',0x383e42],schw:['Tiefschwarz RAL 9005',0x15171a],fichte:['Fichte natur',0xe3c08d,1],laerche:['Lärche natur',0xcf9a66,1],eiche:['Eiche natur',0xbd9464,1]};
for(const [k,f] of Object.entries(FARBEN))C.COL3['fa_'+k]=f[1];
for(const [k,f] of Object.entries(INNEN))C.COL3['fi_'+k]=f[1];C.COL3.fi_holz=0xd9b98a;
const matVon=o=>o.mat||((C.ftypen&&C.ftypen.typ(o.ft))||{}).mat||'Holz-Metall';
const innen=o=>{const f=passt(o)&&INNEN[o.fi];return f&&(!f[2]||/holz/i.test(matVon(o)))?f:null};
C.fenFi=o=>{if(!passt(o))return'';if(innen(o))return'fi_'+o.fi;if(!C.fenFa(o))return'';/* nichts angegeben: Rahmen wie bisher, auch im Innenbild */const m=matVon(o);return/holz/i.test(m)?'fi_holz':/kunststoff/i.test(m)?'fi_vweiss':C.fenFa(o)};
C.fenFiText=o=>innen(o)?innen(o)[0]:'';
const passt=o=>!!o&&o.kind==='fenster'&&!o.ea&&!o.art;
C.fenFa=o=>passt(o)&&FARBEN[o.fa]?'fa_'+o.fa:'';// Schlüssel fürs 3D
C.fenFaText=o=>passt(o)&&FARBEN[o.fa]?FARBEN[o.fa][0]:'';
const wert=o=>FARBEN[o.fa]?o.fa:'';
C.fenFaRow=el=>{if(!passt(el))return'';// Eigenschaften links, gleich unter dem Material
 return C.row('Farbe aussen',`<select data-fafa title="Farbe von Rahmen und Fensterbank aussen, im 3D und im Fensterplan"><option value="">noch offen</option>${Object.entries(FARBEN).map(([k,f])=>`<option value="${k}"${wert(el)===k?' selected':''}>${f[0]}</option>`).join('')}</select>`)
 +C.row('Farbe innen',`<select data-fafi title="Farbe des Rahmens innen, im 3D und im Fensterplan"><option value="">noch offen</option>${Object.entries(INNEN).filter(([,f])=>!f[2]||/holz/i.test(matVon(el))).map(([k,f])=>`<option value="${k}"${innen(el)&&el.fi===k?' selected':''}>${f[0]}</option>`).join('')}</select>`)};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||(t.dataset.fafa===undefined&&t.dataset.fafi===undefined))return;const k=t.dataset.fafa!==undefined?'fa':'fi';const o=C.findAny(C.sel);if(!passt(o))return;
 if(t.value)o[k]=t.value;else delete o[k];C.commit();C.say(C.on(o)+(k==='fa'?': aussen '+(C.fenFaText(o)||'noch offen'):': innen '+(C.fenFiText(o)||'noch offen'))+'.')});
