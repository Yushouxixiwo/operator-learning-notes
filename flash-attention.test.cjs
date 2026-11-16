const assert=require('node:assert/strict');
const {online,reference}=require('./flash-attention.js');
const close=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} != ${b}`);
// Independent direct exponential reference at moderate magnitudes.
for(const scores of [[1,2,3,4],[4,1,3,2],[-20,0,5,-3]])for(let n=1;n<=4;n++)for(const size of [1,2,4]){
 const s=scores.slice(0,n),v=[10,20,30,40].slice(0,n),w=s.map(Math.exp);
 const expected=w.reduce((a,x,i)=>a+x*v[i],0)/w.reduce((a,x)=>a+x,0);
 close(online(s,v,size).at(-1).o,expected);
 close(reference(s,v),expected);
 close(online(s.map(x=>x+1000),v,size).at(-1).o,expected);
}
const steps=online([1,2,3,4],[10,20,30,40],2);
close(steps[0].l,1+Math.exp(-1));close(steps[1].r,Math.exp(-2));
close(steps[1].a,10*Math.exp(-3)+20*Math.exp(-2)+30*Math.exp(-1)+40);close(steps[1].o,34.926527345857695);
console.log('PASS: 36 block/causal-prefix cases, shifted-large scores, hand-worked accumulators');
