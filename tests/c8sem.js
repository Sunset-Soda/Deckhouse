const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
for(const f of ['common','crazy8']) vm.runInContext(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'),ctx);
const G=vm.runInContext('GAMES.crazy8',ctx);const assert=require('assert');
Math.random=()=>0.99; // no random jumpers
const C=(r,s,id)=>({id:id,r:r,s:s,up:false});
function mk(rules,opp,hands,top){G.rules=Object.assign({},G.ruleDefaults,{stack:false,untilPlayable:true,jump:false,reverse:false,skip:false,twoDraw:false,multi8:false,announce:false,penalty:false,single:true,swap7:false,zero:false,four:false,roulette:false,mercy:false,silent:false},rules);
 const s=G.newState(opp,()=>0.3);let n=100;const used=new Set();
 s.hands=hands.map(h=>h.map(([r,su])=>C(r,su,n++)));s.hands.forEach((h,p)=>h.forEach(c=>c.up=p===0));
 s.discard=[C(top[0],top[1],n++)];s.suit=top[1];s.stock=[1,2,3,4,5,6,7,8,9,10].map(i=>C(3,2,n+i*0+i+200));s.stock.forEach((c,i)=>c.id=300+i);return s;}
const P=(s,r,su)=>s.hands[s.turn].find(c=>c.r===r&&(su===undefined||c.s===su));
let s;
// stacking
s=mk({twoDraw:true,stack:true},1,[[[2,0],[5,1]],[[2,1],[9,3]]],[4,0]);
s=G.apply(s,{k:'play',id:P(s,2).id});assert.equal(s.turn,1);assert.equal(s.owe,2);
assert(G.legalAny(s,{k:'play',id:P(s,2).id}));assert(!G.legalAny(s,{k:'play',id:P(s,9).id}));
s=G.apply(s,{k:'play',id:P(s,2).id});assert.equal(s.owe,4);assert.equal(s.turn,0);
s=G.apply(s,{k:'draw'});assert.equal(s.hands[0].length,5);assert.equal(s.turn,1);assert.equal(s.owe,0);
// no stack: must draw
s=mk({twoDraw:true},1,[[[2,0],[5,1]],[[2,1],[9,3]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,2).id});
assert(!G.legalAny(s,{k:'play',id:P(s,2).id}));s=G.apply(s,{k:'draw'});assert.equal(s.hands[1].length,4);assert.equal(s.turn,0);
// ace reverse 3 players, skip
s=mk({reverse:true},2,[[[1,0],[5,1]],[[9,3]],[[8,3],[6,0]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,1).id});assert.equal(s.dir,-1);assert.equal(s.turn,2);
s=mk({skip:true},2,[[[12,0],[5,1]],[[9,3]],[[8,3],[6,0]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,12).id});assert.equal(s.turn,2);
s=mk({skip:true},1,[[[12,0],[5,1]],[[9,3]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,12).id});assert.equal(s.turn,0);
// single off: chain
s=mk({single:false},1,[[[6,0],[6,1],[5,2]],[[9,3]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,6,0).id});assert.equal(s.turn,0);assert.equal(s.chain,6);
assert(!G.legalAny(s,{k:'play',id:P(s,5).id}));s=G.apply(s,{k:'play',id:P(s,6).id});assert.equal(s.turn,1);
// multi 8
s=mk({multi8:true},1,[[[8,0],[8,1],[5,2]],[[9,3]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,8,0).id,suit:2});assert.equal(s.chain,8);
s=G.apply(s,{k:'end'});assert.equal(s.turn,1);assert.equal(s.suit,2);
// seven swap
s=mk({swap7:true},1,[[[7,0],[5,1],[6,1]],[[9,3]]],[4,0]);assert(!G.legalAny(s,{k:'play',id:P(s,7).id}));
s=G.apply(s,{k:'play',id:P(s,7).id,swap:1});assert.equal(s.hands[0].length,1);assert.equal(s.hands[1].length,2);assert(s.hands[0][0].up&&!s.hands[1][0].up);
// zero rotation
s=mk({zero:true},2,[[[10,0],[5,1]],[[9,3]],[[8,3],[6,0],[4,0]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,10).id});
assert.deepEqual(s.hands.map(h=>h.length),[3,1,1]);
// four
s=mk({four:true},1,[[[9,2]],[[9,3]]],[4,0]);s=G.apply(s,{k:'draw'});assert.equal(s.hands[0].length,5);assert.equal(s.turn,1);
// draw-one when off
s=mk({untilPlayable:false},1,[[[9,2]],[[9,3]]],[4,0]);s=G.apply(s,{k:'draw'});assert.equal(s.turn,1);// drew unplayable (3 of diamonds vs 4 spades)
// jump
s=mk({jump:true},2,[[[4,0],[5,1]],[[9,3]],[[8,3],[6,0]]],[4,0]);s.turn=1;
assert(G.legal(s,{k:'jump',who:0,id:s.hands[0][0].id}));assert(!G.legal(s,{k:'jump',who:0,id:s.hands[0][1].id}));
s=G.apply(s,{k:'jump',who:0,id:s.hands[0][0].id});assert.equal(s.turn,1);
// announce penalty
s=mk({announce:true,penalty:true},1,[[[5,0],[6,0]],[[9,3]]],[4,0]);assert(G.legal(s,{k:'call'}));
let a=G.apply(s,{k:'play',id:P(s,5).id});assert.equal(a.hands[0].length,3); // forgot -> drew 2
let b=G.apply(G.apply(s,{k:'call'}),{k:'play',id:P(s,5).id});assert.equal(b.hands[0].length,1);
// mercy
s=mk({mercy:true,mercyAt:3},1,[[[9,2],[8,0]],[[9,3],[9,0]]],[4,1]);s.suit=1;s=G.apply(s,{k:'play',id:P(s,8).id,suit:2});s=G.apply(s,{k:'draw'});
assert(G.over(s)&&s.loser===1&&s.winner===0);
// roulette: no suit required
s=mk({roulette:true},1,[[[8,0],[5,1]],[[9,3]]],[4,0]);assert(G.legalAny(s,{k:'play',id:P(s,8).id}));
// silent
s=mk({silent:true},1,[[[5,0],[6,0]],[[9,0]]],[4,0]);s=G.apply(s,{k:'play',id:P(s,5).id});s=G.step(s);assert.equal(s.log,'');
console.log('all rule checks passed');
// call only offered when a card can actually be played
s=mk({announce:true,penalty:true},1,[[[9,2],[6,3]],[[9,3]]],[4,0]);assert(!G.legal(s,{k:'call'}));assert.equal(G.actions(s).length,0);
s=mk({announce:true,penalty:true},1,[[[9,2],[4,3]],[[9,3]]],[4,0]);assert(G.legal(s,{k:'call'}));assert.equal(G.actions(s).length,1);
console.log('call-only-when-playable ok');
