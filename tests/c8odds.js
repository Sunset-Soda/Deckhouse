const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
for(const f of ['common','crazy8']) vm.runInContext(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'),ctx);
const G=vm.runInContext('GAMES.crazy8',ctx);
function seeded(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function run(rules,N){const out={};G.rules=Object.assign({},G.ruleDefaults,rules);
 for(const opp of [1,2,3]){let w=0;Math.random=seeded(opp*77);
  for(let t=0;t<N;t++){let s=G.newState(opp,seeded(t*31+opp));let k=0;
   while(!G.over(s)&&k++<4000){if(G.pending(s))s=G.step(s);else{const h=G.hints(s,new Set());s=G.apply(s,h[0].mv);}}
   if(G.won(s))w++;}
  out[opp+' bot'+(opp>1?'s':'')]=(100*w/N).toFixed(0)+'%';}
 return out;}
console.log('current rules, hint-following player:',run({},1500));
console.log('classic (no house rules):',run({jump:false,reverse:false,skip:false,twoDraw:false,announce:false,penalty:false},1500));
console.log('fair share would be 50% / 33% / 25%');
