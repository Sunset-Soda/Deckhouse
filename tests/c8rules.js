const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
for(const f of ['common','crazy8']) vm.runInContext(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'),ctx);
const G=vm.runInContext('GAMES.crazy8',ctx);
function seeded(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=seeded(5);Object.defineProperty(G,'locked',{value:false,writable:true});Math.random=seeded(9);
const keys=G.ruleDefs.map(d=>d.key);
function allMoves(s){const out=[];const h=s.hands[0];
 h.forEach(c=>{for(const k of['play','jump'])for(let su=0;su<4;su++)for(let w=0;w<4;w++){const mv={k,id:c.id,who:0,suit:su,swap:w};out.push(mv);}});
 out.push({k:'draw'},{k:'end'},{k:'call'});return out.filter(m=>G.legal(s,m));}
let total=0,wins=0,losses=0,mercy=0,stale=0;const used={};
for(let t=0;t<600;t++){
 const rules=Object.assign({},G.ruleDefaults);keys.forEach(k=>{rules[k]=R()<0.5});rules.mercyAt=[10,12,15,20][Math.floor(R()*4)];
 if(t<3)keys.forEach(k=>rules[k]=t===1); // none / all
 G.rules=rules;const opp=1+t%3;let s=G.newState(opp,seeded(t+1));const N=rules.jump?104:52;let k=0;const mode=t%2;
 while(!G.over(s)){
  const ids=[].concat(...s.hands.map(h=>h.map(c=>c.id)),s.stock.map(c=>c.id),s.discard.map(c=>c.id));
  if(ids.length!==N||new Set(ids).size!==N)throw new Error('conservation '+ids.length+' vs '+N+' '+JSON.stringify(rules));
  s.hands.forEach((h,p)=>h.forEach(c=>{if(c.up!==(p===0))throw new Error('up flag '+p)}));
  if(G.pending(s)) s=G.step(s);
  else{let mv;
   if(mode===0){const h=G.hints(s,new Set());if(!h.length)throw new Error('no hint human turn '+JSON.stringify(s.log));mv=h[0].mv;if(!G.describe(s,mv))throw new Error('desc');}
   else{const ms=allMoves(s);if(!ms.length)throw new Error('no legal human move');mv=ms[Math.floor(R()*ms.length)];}
   if(!G.legal(s,mv))throw new Error('illegal '+JSON.stringify(mv));
   s=G.apply(s,mv);}
  const st=G.status(s);if(typeof st!=='string')throw new Error('status');
  if(++k>6000){stale++;break;}
 }
 total++;if(k<=6000){if(G.won(s))wins++;else losses++;if(s.loser>=0)mercy++;}
 keys.forEach(x=>{if(rules[x])used[x]=(used[x]||0)+1});
}
console.log({total,wins,losses,mercy,stale});
