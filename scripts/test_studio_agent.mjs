import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewWork} from '../portal/assistant/studio-review.mjs';
const steps=[{action:'click',id:'start'}];
const reply={kind:'newDraft',steps,draft:{html:'candidate'},brief:{goal:'目的'}};
test('repair retains brief, original checks and work boundary',async()=>{
 const seen=[];
 const result=await reviewWork({reply,fresh:true,verify:async(html,checks)=>{
   seen.push(checks[0].id);return html==='candidate'?'error':'';
 },preserve:async(_,html)=>html,repair:async(_,checks,error,brief,n)=>{
   assert.deepEqual(checks,steps);assert.equal(error,'error');assert.equal(n,1);assert.deepEqual(brief,reply.brief);
   return {kind:'draft',steps:[{action:'click',id:'other'}],draft:{html:'ok'}};
 }});
 assert.deepEqual(seen,['start','other','start']);
 assert.equal(result.kind,'newDraft');assert.deepEqual(result.brief,reply.brief);
});
test('two failed repairs cannot discard a failing test or publish a candidate',async()=>{
 let count=0;
 await assert.rejects(reviewWork({reply,verify:async(_,checks)=>checks===steps?'NG':'',
   preserve:()=>assert.fail(),repair:async()=>{count++;return {steps:[{id:'replace'}],draft:{html:'x'}};}
 }),/NG/);
 assert.equal(count,2);
});
test('switching works aborts in-flight inspection without further operations',async()=>{
 let live=true;
 await assert.rejects(reviewWork({reply,current:()=>live,verify:async()=>{live=false;return 'x';},
   preserve:()=>assert.fail(),repair:()=>assert.fail()}),/切り替え/);
});
test('regression refusal keeps current draft intact',async()=>{
 const prior={html:'original'};
 await assert.rejects(reviewWork({reply,prior,verify:async()=>'',preserve:async()=>{throw Error('保留');}}),/保留/);
 assert.equal(prior.html,'original');
});
