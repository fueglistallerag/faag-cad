// mod:unterlage2 – Rechtsklick auf die Unterlage wie ein Mensch: freie Stelle der Unterlage im sichtbaren Plan (nicht unter dem
// Feld links, nicht auf einem Bauteil) suchen, rechts klicken, Eintrag wählen. Liegt dort doch ein Bauteil, über «Unterlage ›».
async function ulPunkt(p){return p.evaluate(()=>{const u=UNTERLAGE.cur(),b=UNTERLAGE.modelBox(u),r=CAD.svg.getBoundingClientRect(),pn=document.querySelector('#ulp'),
  pr=pn&&pn.offsetParent?pn.getBoundingClientRect():null;const c1=CAD.W2S([b[0],b[3]]),c2=CAD.W2S([b[2],b[1]]);
  const x0=Math.max(r.left+c1[0],r.left+8,pr?pr.right+12:0),x1=Math.min(r.left+c2[0],r.right-60),y0=Math.max(r.top+c1[1],r.top+8),y1=Math.min(r.top+c2[1],r.bottom-40);
  let best=null;for(let i=1;i<20&&!best;i++)for(let j=1;j<20;j++){const x=x0+(x1-x0)*i/20,y=y0+(y1-y0)*j/20,e=document.elementFromPoint(x,y);
   if(e&&e.closest('#svg')&&!e.closest('[data-id]')&&!e.closest('#rvc,#vcube,.vcube')){best=[x,y];break}}
  return best||[(x0+x1)/2,(y0+y1)/2]})}
async function ulMenu(p,item,sub){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));/* Plan erst fertig gezeichnet, sonst trifft der Rechtsklick ins Leere (GitHub 24.12.2026) */const s=await ulPunkt(p);await p.mouse.move(s[0],s[1]);await p.mouse.click(s[0],s[1],{button:'right'});await p.waitForSelector('#kxMenu',{timeout:5000});
 const it=t=>p.locator('#kxMenu .it',{hasText:t}).first();
 if(!await it(item).count()&&await it('Unterlage').count())await it('Unterlage').click();
 await it(item).click();if(sub)await it(sub).click();await p.waitForTimeout(150)}
async function ulMenuTexte(p){const s=await ulPunkt(p);await p.mouse.click(s[0],s[1],{button:'right'});await p.waitForSelector('#kxMenu',{timeout:5000});
 let t=await p.$$eval('#kxMenu .it',a=>a.map(x=>x.textContent));if(!t.some(x=>/Massstab/.test(x))&&t.some(x=>/^Unterlage/.test(x))){await p.locator('#kxMenu .it',{hasText:'Unterlage'}).first().click();t=await p.$$eval('#kxMenu .it',a=>a.map(x=>x.textContent))}
 await p.evaluate(()=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));return t}
module.exports={ulPunkt,ulMenu,ulMenuTexte};
