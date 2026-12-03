import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CUTS, compute, directChange, enable, refresh} from '../portal/shared-ledger/ledger-operations.mjs';
import {fromNative,toNative,codes} from '../portal/shared-ledger/native-adapter.mjs';
import {orderedQuantities} from '../portal/shared-ledger/quantity-kinds.mjs';

const source={case_id:'00000000-0000-4000-8000-000000000001',management_no:'90000001',span_label:'合成試験',work_date:'261204',planned:Object.fromEntries(codes.map(c=>[c,c==='E30'?1:c==='N20'?null:0]))};
const fresh={schema:'ippatsu-photo-ledger-ui/3',trialId:source.case_id,revision:1,designNo:'',clearanceM:null,
 records:codes.map(code=>({code,initial:source.planned[code],mode:'unchanged',revised:null,additional:0})),
 cuts:Object.fromEntries(CUTS.map(c=>[c,c==='E40'?[{id:'test',date:'261204',no:'045',count:1}]:[]])),
 pairs:{BA:[],SB:[],TR:[],TK:[]},details:Object.fromEntries(CUTS.map(c=>[c,[]])),
 special:{US:[]},adjustments:[],selected:['E40']};
const input=readFileSync(new URL('../portal/shared-ledger/input.mjs', import.meta.url),'utf8');
const renderSource=input.slice(input.indexOf('function planFields()'),input.indexOf('\nfunction qty('));
const render=doc=>runInNewContext(renderSource+'\nplanFields()', {doc,orderedQuantities,CUTS,label:x=>x,esc:String});
const legacy=structuredClone(fresh);enable(legacy);
directChange(legacy,'E30',0);directChange(legacy,'E40',1);
const old=toNative(legacy,null,source,{mode:'reconcile'});
const saved=fromNative(old,source,1,()=>{throw Error('no seed');});
const html=render(saved);
assert.equal([...html.matchAll(/data-cut-change-result=/g)].length,12);
assert.deepEqual([...html.matchAll(/data-direct-code="([^"]+)"/g)].map(x=>x[1]),['TK','TR','SB']);
assert.ok(!html.includes('data-direct-cancel'));
assert.match(html,/data-cut-change-result="E30">0本/);
assert.match(html,/data-cut-change-result="E40">1本/);
assert.match(html,/data-cut-change-result="N20">未確認</);
assert.equal(toNative(saved,old,source,{mode:'reconcile'}).case.planned.E40,1);
assert.equal(old.cuts.E40[0].no,'045');
const detail=structuredClone(fresh);enable(detail);detail.quantityOperations.photoTotals={E40:1};
detail.details.E40.push({id:'row',kind:'added',species:'広葉樹',diameter:30,count:1,changeFrom:{cut:'枝',size:'28',species:'広葉樹'},targetCut:'枝'});
assert.deepEqual(refresh(detail).errors,[]);
const current=toNative(detail,null,source,{mode:'reconcile'});
assert.deepEqual([current.case.planned.E30,current.case.planned.E40,current.share_quantity_adjustments.additional.E40,current.cuts.E40[0].no],[0,1,0,'045']);
assert.deepEqual(compute(detail).errors,[]);
assert.match(render(detail),/data-cut-change-result="E40">1本/);
console.log('cut-detail-only: 12 read-only results, legacy and new quantities/photos retained, no network');
