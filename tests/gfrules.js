const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
for(const f of ['common','gofish']) vm.runInContext(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'),ctx);
const G=vm.runInContext('GAMES.gofish',ctx);
function seeded(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=seeded(3);Math.random=seeded(8);
const keys=G.ruleDefs.map(d=>d.key);let wins=0,N=800,evs={};
for(let t=0;t<N;t++){
 const rules={};keys.forEach(k=>rules[k]=R()<0.5);if(t===0)keys.forEach(k=>rules[k]=false);if(t===1)keys.forEach(k=>rules[k]=true);
 G.rules=rules;const opp=1+t%3;let s=G.newState(opp,seeded(t+1));let k=0;const mode=t%2;
 while(!G.over(s)){
  const bs=s.bs,cards=s.hands.reduce((n,h)=>n+h.length,0)+s.stock.length+s.books.reduce((n,b)=>n+b.length*bs,0);
  if(cards!==52)throw new Error('conservation '+cards+JSON.stringify(rules));
  const ids=[].concat(...s.hands.map(h=>h.map(c=>c.id)),s.stock.map(c=>c.id));if(new Set(ids).size!==ids.length)throw new Error('dup');
  s.hands.forEach((h,p)=>h.forEach(c=>{if(c.up!==(p===0))throw new Error('up flag')}));
  if(typeof G.status(s)!=='string')throw new Error('status');
  const L=G.layout(s,{W:1000,cw:90,ch:126,gap:10,vh:800,rowGap:17,col:i=>i*100});
  if(G.pending(s))s=G.step(s);
  else{let mv;const h=G.hints(s,new Set());if(!h.length)throw new Error('no hint');
   if(mode){const c=s.hands[0][Math.floor(R()*s.hands[0].length)];const r=G.tap(s,{kind:'card',id:c.id,key:'hand',ids:[c.id]});mv=r.mv||(r.choose&&r.choose.options[0].mv);if(!mv)throw new Error('tap gave nothing');}
   else mv=h[0].mv;
   if(!G.legal(s,mv))throw new Error('illegal '+JSON.stringify(mv)+JSON.stringify(rules));if(!G.describe(s,mv))throw new Error('desc');
   s=G.apply(s,mv);}
  (s.events||[]).forEach(e=>{if(!e.title||!e.sub)throw new Error('bad event');evs[e.title]=(evs[e.title]||0)+1;});
  if(++k>4000)throw new Error('no termination '+JSON.stringify(rules));
 }
 if(G.won(s))wins++;
}
console.log({games:N,wins,events:evs});
