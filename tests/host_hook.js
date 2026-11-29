const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__saved=[];window.__lines=[];window.solitaireHost={info:{shell:'electron',appImage:true},log:l=>window.__lines.push(l),saveLog:(n,t)=>window.__saved.push([n,t.length])};});
await p.goto('file:///home/claude/deckhouse/index.test.html');await p.waitForTimeout(600);
await p.click('#btnSettings');await p.click('#tab-logs');await p.click('#logDl');
console.log(await p.evaluate(()=>({saved:__saved,lines:__lines.length,first:__lines[0]})));
await p.click('#tab-about');console.log(await p.textContent('#aboutList'));console.log('errs',errs);await b.close();})();
