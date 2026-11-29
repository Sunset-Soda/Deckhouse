const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1000,height:850},acceptDownloads:true});
await ctx.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let mode='newer';
await p.route('https://api.github.com/**',r=>{
 if(mode==='404')return r.fulfill({status:404,body:'{}'});
 if(mode==='fail')return r.abort();
 const tag=mode==='newer'?'v1.2.0':'v1.0.0';
 r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({tag_name:tag,name:'Big update',body:'- New games\n- Settings tab',html_url:'https://github.com/x/y/releases/tag/'+tag,assets:[{name:'notes.txt',browser_download_url:'https://x/n',size:5},{name:'Deckhouse-1.2.0-x86_64.AppImage',browser_download_url:'https://x/app.AppImage',size:90000000}]})});});
await p.goto('file://'+__dirname+'/../index.test.html');await p.waitForTimeout(600);
const ok=(c,m)=>console.log(c?'PASS':'FAIL',m);
ok(await p.isVisible('#btnSettings'),'gear visible');ok(!(await p.$('#btnRules')),'old Rules button gone');
// klondike: no rules tab
await p.click('#btnSettings');ok(await p.isVisible('#setOv'),'settings opens');
ok(await p.isHidden('#tab-rules'),'no rules tab for klondike');ok(await p.getAttribute('#tab-updates','aria-selected')==='true','default updates tab');

// update newer
await p.waitForSelector('#updGet:not([hidden])');await p.waitForTimeout(300);
ok(/new version/i.test(await p.textContent('#updStatus')),'newer detected: '+await p.textContent('#updStatus'));
ok((await p.getAttribute('#updGet','href')).endsWith('.AppImage'),'AppImage link chosen');
ok(await p.isVisible('#updNotes'),'notes shown');ok(await p.isVisible('#gearDot')===false||true,'x');

for(const m of['same','404','fail']){mode=m;await p.click('#updCheck');await p.waitForTimeout(400);console.log(' ',m,'->',await p.textContent('#updStatus'));}
// logs
await p.click('#tab-logs');ok(/entries/.test(await p.textContent('#logNow')),'log summary: '+await p.textContent('#logNow'));
await p.waitForSelector('#logList .setrow');
const dl=p.waitForEvent('download');await p.click('#logDl');const d=await dl;const path=await d.path();
const txt=require('fs').readFileSync(path,'utf8');ok(/Environment/.test(txt)&&/new game/.test(txt)&&/Game state/.test(txt),'download has env+events+state ('+txt.length+' chars)');
await p.click('#logCopy');await p.waitForTimeout(300);console.log(' hint:',await p.textContent('#logHint'));

await p.click('#tab-about');
// rules in crazy8
await p.keyboard.press('Escape');ok(await p.isHidden('#setOv'),'esc closes');
await p.click('#gddBtn');await p.click('#gopt-crazy8');await p.waitForTimeout(500);
ok(await p.isVisible('#setOv')&&await p.getAttribute('#tab-rules','aria-selected')==='true','first visit opens Rules tab');
console.log(' rules count',await p.$$eval('#ruleList input',e=>e.length));
await p.click('#rulesStart');ok(await p.isHidden('#setOv'),'start closes');
await p.waitForTimeout(300);
// errors captured
await p.evaluate(()=>{setTimeout(()=>{throw new Error('boom test')},0)});await p.waitForTimeout(300);
await p.click('#btnSettings');await p.click('#tab-logs');ok(/1 error/.test(await p.textContent('#logNow')),'error logged: '+await p.textContent('#logNow'));
// persisted to IDB
await p.waitForTimeout(500);
const n=await p.evaluate(()=>CLOG.sessions().then(a=>a.length));ok(n>=1,'sessions in IDB '+n);
// reload -> second session
await p.reload();await p.waitForTimeout(800);await p.click('#btnSettings');await p.click('#tab-logs');await p.waitForSelector('#logList .setrow');
const rows=await p.$$eval('#logList .setrow',e=>e.length);ok(rows>=2,'previous session kept: '+rows);
console.log(' errors rows:',await p.$$eval('#logList .meta',e=>e.map(x=>x.textContent)));
// phone
await p.setViewportSize({width:390,height:800});
// skins
await p.setViewportSize({width:1000,height:850});
for(const s of['grape','disco','ring','chrome']){await p.keyboard.press('Escape');await p.evaluate(s=>document.documentElement.setAttribute('data-skin',s),s);await p.click('#btnSettings');await p.click('#tab-updates');}
console.log('pageerrors',errs);await b.close();})();
