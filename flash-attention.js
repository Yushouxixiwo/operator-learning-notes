(function(root){
 'use strict';
 // One query, scalar values: the same recurrence also applies to vector values.
 function online(scores,values,blockSize){
  if(scores.length!==values.length||!Number.isInteger(blockSize)||blockSize<1)throw new Error('Invalid input');
  let m=-Infinity,l=0,a=0;const steps=[];
  for(let start=0;start<scores.length;start+=blockSize){
   const end=Math.min(start+blockSize,scores.length),block=scores.slice(start,end);
   const nextM=Math.max(m,...block),r=l===0?0:Math.exp(m-nextM);
   let nextL=r*l,nextA=r*a;
   for(let i=start;i<end;i++){const w=Math.exp(scores[i]-nextM);nextL+=w;nextA+=w*values[i];}
   m=nextM;l=nextL;a=nextA;steps.push({start,end,m,l,a,r,o:a/l,block});
  }
  return steps;
 }
 function reference(scores,values){const m=Math.max(...scores),w=scores.map(s=>Math.exp(s-m));return w.reduce((a,x,i)=>a+x*values[i],0)/w.reduce((a,x)=>a+x,0);}
 const api={online,reference};if(typeof module==='object'&&module.exports)module.exports=api;
 root.FlashLesson=api;if(typeof document==='undefined')return;
 const el=id=>document.getElementById(id),format=x=>x.toFixed(6),values=[10,20,30,40];
 const scenes={normal:[1,2,3,4],large:[1000,1001,1002,1003],mixed:[4,1,3,2]};
 let cursor=0,steps=[],scores=[],count=4;
 function render(){
  const s=steps[cursor-1],processed=s?s.end:0,ref=reference(scores.slice(0,count),values.slice(0,count));
  el('tokens').innerHTML=scores.map((x,i)=>`<div class="token ${i>=count?'masked':i<processed?'done':''}">k${i+1} · v=${values[i]}<strong>s=${x}</strong>${i>=count?'未来 · 已屏蔽':i<processed?'已累计':'尚未处理'}</div>`).join('');
  el('m-value').textContent=s?format(s.m):'—';el('l-value').textContent=s?format(s.l):'0';el('a-value').textContent=s?format(s.a):'0';
  el('step-text').textContent=`已处理 ${cursor} / ${steps.length} 块，${processed} / ${count} 条可见记录。`;
  el('rescale').textContent=!s?'第一块将直接建立 m、l、a。':cursor===1?'第一块：没有旧累计量需要换算。':`本次旧累计量乘 r=${format(s.r)}，再加入新块。`;
  el('result').textContent=!s?'点击按钮，开始累计。':cursor===steps.length?`最终 o = a/l = ${format(s.o)}；与一次性计算的差 = ${Math.abs(s.o-ref).toExponential(2)}`:`只看已处理记录：a/l = ${format(s.o)}（还不是最终输出）`;
  el('history').innerHTML=steps.slice(0,cursor).map((x,i)=>`<tr><td>${i+1}</td><td>[${x.block.join(', ')}]</td><td>${i?format(x.r):'初始化'}</td><td>${format(x.m)}</td><td>${format(x.l)}</td><td>${format(x.a)}</td><td>${format(x.o)}</td></tr>`).join('');
  el('reference').textContent=`校验答案：对全部 ${count} 条可见记录一次性做稳定 softmax，o=${format(ref)}。`;
  el('step').disabled=cursor===steps.length;
 }
 function reset(){cursor=0;count=Number(el('query').value);scores=scenes[el('scenario').value];steps=online(scores.slice(0,count),values.slice(0,count),Number(el('block').value));render();}
 el('step').addEventListener('click',()=>{if(cursor<steps.length){cursor++;render();}});el('reset').addEventListener('click',reset);
 ['scenario','block','query'].forEach(id=>el(id).addEventListener('change',reset));
 function memory(){const n=2**Number(el('length').value),mib=n*n*2/2**20;el('length-value').textContent=n.toLocaleString();el('elements').textContent=(n*n).toLocaleString();el('table-memory').textContent=mib.toLocaleString()+' MiB';el('two-memory').textContent=(mib*2).toLocaleString()+' MiB';}
 el('length').addEventListener('input',memory);
 document.querySelectorAll('.answer').forEach(b=>b.addEventListener('click',()=>{el('feedback').textContent=b.dataset.correct==='true'?'正确。配对数从 N² 变为 (2N)²=4N²。FlashAttention 减少中间量存储和搬运，dense 配对量级仍为平方。':'再想一下：每个 query 要匹配的 key 数也加倍了，所以配对数是 2×2=4 倍。';}));
 reset();memory();
})(typeof globalThis!=='undefined'?globalThis:this);
