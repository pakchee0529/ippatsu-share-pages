import {test} from 'node:test';
import assert from 'node:assert/strict';
import {creditText} from '../portal/assistant/credit-meter.mjs';
import {draftRoute,pairDraft} from '../portal/assistant/draft-route.mjs';
test('usage is unavailable rather than zero on a failed or expired read',()=>{
 const now=Date.parse("2027-01-02T12:00:00Z");
 const data={available:true,budget:100,used:14.78,checked:now,start:"2026-12-13T00:00:00Z",next:"2027-01-13T00:00:00Z"};
 assert.match(creditText(data,now).label,/14.8% 使用/);
 assert.match(creditText(data,now).detail,/85.22/);
 assert.match(creditText({...data,stale:true},now).label,/前回/);
 assert.match(creditText({...data,used:0.02},now).label,/未満/);
 assert.match(creditText({...data,used:120},now).label,/100%/);
 for(const v of [{available:false},null,{...data,next:data.start},{...data,used:null}])assert.match(creditText(v,now).label,/未集計/);
});
test('a prior survey does not capture an unrelated tool, edits keep their document',()=>{
 assert.deepEqual(draftRoute("別件、工具を管理するもの作って",true,true,false),{survey:false,separate:true});
 assert.deepEqual(draftRoute("日報の集計ツールを作って",true,true,false),{survey:false,separate:true});
 assert.deepEqual(draftRoute("ここの文字を大きくして",true,true,false),{survey:false,separate:false});
 assert.equal(draftRoute("試験谷",true,false,false).survey,true);
 assert.equal(draftRoute("写真で手順書を作って",false,false,true).survey,false);
});
test('survey creation and later additions agree on number and name',()=>{
 const route=draftRoute("架空甲14～15 50111111",true,false,false);
 assert.equal(route.pairs[0].number,"50111111");
 const checked=pairDraft(route.pairs,{source:"db-management-number",rows:[{name:"架空甲14～15",management_no:"50111111"}],held:[]});
 assert.equal(checked.numbers[0].text,"50111111");
 const wrong=pairDraft(route.pairs,{source:"db-management-number",rows:[{name:"架空乙4～5",management_no:"50111111"}],held:[]});
 assert.equal(wrong.rows.length,0);assert.equal(wrong.held.length,1);
});
