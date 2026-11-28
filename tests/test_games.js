const fs=require('fs'),vm=require('vm');
const ctx={};vm.createContext(ctx);
for(const f of ['common','klondike','freecell','spider','pyramid','tripeaks','crazy8','golf','accordion','yukon','blackjack','gofish','hearts','gin']) vm.runInContext(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'),ctx,{filename:f});
const GAMES=vm.runInContext('GAMES',ctx);
function seeded(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function allCards(g,s){const ids=[];const walk=v=>{if(!v)return;if(Array.isArray(v))v.forEach(walk);else if(typeof v==='object'&&'id' in v&&'r' in v)ids.push(v.id);else if(typeof v==='object')Object.keys(v).forEach(k=>walk(v[k]));};walk(s);return ids;}
const cfg=[['klondike',1,52],['klondike',3,52],['freecell',null,52],['spider',1,104],['spider',2,104],['spider',4,104],['pyramid',null,52],['tripeaks',null,52],['golf',null,52],['accordion',null,52],['yukon',null,52]];
const geo={W:1000,cw:90,ch:126,gap:10,vh:800,rowGap:17,col:i=>i*100};
for(const [id,opt,n] of cfg){const G=GAMES[id];let wins=0,stuck=0,N=id==='spider'?60:150,steps=0;
 for(let t=0;t<N;t++){let s=G.newState(opt,seeded(t*131+7));const hist=[];let k=0;
  while(!G.won(s)){
   const ids=allCards(G,s);if(new Set(ids).size!==ids.length||(['pyramid','tripeaks','golf'].includes(id)?ids.length>n:ids.length!==n))throw new Error(id+' conservation '+ids.length);
   const L=G.layout(s,geo);const shown=new Set(L.cards.map(c=>c.id));if(shown.size!==L.cards.length)throw new Error(id+' dup placement');
   const seen=new Set(hist.map(G.sig));seen.add(G.sig(s));
   let mv=null;
   if(G.canAutoFinish(s)){mv=G.autoFinish(s);}
   if(!mv){const h=G.hints(s,seen);if(!h.length){stuck++;break;}mv=h[0].mv;}
   if(!G.legal(s,mv))throw new Error(id+' illegal hint '+JSON.stringify(mv));
   if(!G.describe(s,mv))throw new Error(id+' no desc');
   const mk=G.marks(s,mv);if(!mk||!mk.src)throw new Error(id+' marks');
   hist.push(s);s=G.apply(s,mv);k++;if(k>4000)throw new Error(id+' no termination');}
  if(G.won(s))wins++;steps+=k;}
 console.log(id+(opt?' ('+opt+')':'').padEnd(5),'wins',wins+'/'+N,'stuck',stuck,'avg steps',Math.round(steps/N));}
// pointer-style moveFor sanity: moveFor results legal for hint moves

// ---- games against bots: play with the top hint ----
(function(){
 const cfg=[['blackjack',25],['gofish',1],['gofish',2],['gofish',3],['hearts',null],['gin',null]];
 for(const [id,opt] of cfg){const G=GAMES[id];let wins=0,N=id==='gin'?150:200,maxK=0;
  for(let t=0;t<N;t++){Math.random=seeded(t*7+3);let s=G.newState(opt,seeded(t*53+id.length));let k=0;
   while(!G.over(s)&&!G.won(s)){
    const L=G.layout(s,geo);const shown=new Set(L.cards.map(c=>c.id));if(shown.size!==L.cards.length)throw new Error(id+' dup placement');
    const ids=allCards(G,s);if(new Set(ids).size!==ids.length)throw new Error(id+' duplicate card '+ids.length);
    if(typeof G.status(s)!=='string')throw new Error(id+' status');
    if(G.pending(s))s=G.step(s);
    else{const h=G.hints(s,new Set());if(!h.length)throw new Error(id+' no hint');const mv=h[0].mv;
      if(!G.legal(s,mv))throw new Error(id+' illegal hint '+JSON.stringify(mv));if(!G.describe(s,mv))throw new Error(id+' desc');
      const mk=G.marks(s,mv);if(!mk||!mk.src)throw new Error(id+' marks');
      const tp=G.tap?G.tap(s,{kind:'card',id:(mv.id!==undefined?mv.id:-1),key:'hand',ids:[mv.id]}):null;
      s=G.apply(s,mv);}
    if(++k>3000)throw new Error(id+' no termination');}
   maxK=Math.max(maxK,k);if(G.won(s))wins++;}
  console.log(id+(opt?' ('+opt+')':''),'wins',wins+'/'+N,'longest',maxK);}
})();
