const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:850}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let mode='ok';
await p.route('https://api.github.com/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({tag_name:'v2.0.0',name:'Two',body:'Notes here',html_url:'https://github.com/Sunset-Soda/Deckhouse/releases/tag/v2.0.0',assets:[{name:'Deckhouse-2.0.0-x64.AppImage',browser_download_url:'https://github.com/Sunset-Soda/Deckhouse/releases/download/v2.0.0/Deckhouse-2.0.0-x64.AppImage',size:1000,digest:'sha256:'+'ab'.repeat(32)}]})}));
await p.addInitScript(()=>{window.__calls=[];let cb=null;window.solitaireHost={info:{canInstall:true},log(){},saveLog(){},onUpdateProgress(f){cb=f},restart(){window.__calls.push('restart')},installUpdate(i){window.__calls.push(i);return new Promise((res,rej)=>{let n=0;const t=setInterval(()=>{n++;cb&&cb(n/4);if(n==2&&window.__fail){clearInterval(t);rej(new Error("Error invoking remote method 'host:install': Error: the download does not match its checksum"))}if(n==4){clearInterval(t);res(true)}},120)})}};});
await p.goto('file:///home/claude/deckhouse/index.test.html');await p.waitForTimeout(500);
const ok=(c,m)=>console.log(c?'PASS':'FAIL',m);
await p.click('#btnSettings');await p.click('#tab-updates');await p.click('#updCheck');await p.waitForSelector('#updInstall:not([hidden])');
ok(/Install v2\.0\.0/.test(await p.textContent('#updInstall')),'install button: '+await p.textContent('#updInstall'));
ok(await p.isHidden('#updRestart'),'no restart yet');
// failure first
await p.evaluate(()=>window.__fail=true);await p.click('#updInstall');await p.waitForTimeout(150);
ok(await p.isVisible('#updBar'),'progress bar shows');ok(await p.isDisabled('#updCheck'),'check disabled while downloading');
await p.waitForFunction(()=>/could not be installed/.test(document.getElementById('updStatus').textContent));
console.log(' ',await p.textContent('#updStatus'));ok(await p.isVisible('#updInstall'),'can retry after failure');
// success
await p.evaluate(()=>window.__fail=false);await p.click('#updInstall');
await p.waitForSelector('#updRestart:not([hidden])');
ok(/installed/.test(await p.textContent('#updStatus')),'ready: '+await p.textContent('#updStatus'));
const c=await p.evaluate(()=>window.__calls);ok(c[0].sha256==='ab'.repeat(32)&&c[0].size===1000&&/releases\/download/.test(c[0].url),'sha/size/url passed to host');
await p.click('#updRestart');ok((await p.evaluate(()=>window.__calls)).includes('restart'),'restart called');
console.log('pageerrors',errs);await b.close();})();
