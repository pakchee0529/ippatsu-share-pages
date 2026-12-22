import test from 'node:test';
import assert from 'node:assert/strict';
import {CUTS, enable, correctBase, directChange, refresh, setNone, undoNone} from '../portal/shared-ledger/ledger-operations.mjs';
import {codes, toNative, projectUI} from '../portal/shared-ledger/native-adapter.mjs';
import {groups} from '../portal/shared-ledger/ledger-view-model.mjs';

function example(initial=30) {
  const source={case_id:'00000000-0000-4000-8000-000000000001',management_no:'90000001',
    span_label:'架空1～2',work_date:'301122',planned:Object.fromEntries(codes.map(c=>[c,c==='SB'?initial:0]))};
  const ui={schema:'ippatsu-photo-ledger-ui/3',trialId:source.case_id,revision:1,designNo:'',clearanceM:null,
    records:codes.map(code=>({code,initial:source.planned[code],mode:'unchanged',revised:null,additional:0})),
    cuts:Object.fromEntries(CUTS.map(c=>[c,[]])),details:Object.fromEntries(CUTS.map(c=>[c,[]])),
    pairs:{BA:[],SB:[],TR:[],TK:[]},special:{US:[]},adjustments:[],selected:['SB']};
  enable(ui);
  return {source,ui};
}

function measure(ui,...pairs) {
  ui.pairs.SB=pairs.map(([width,height],i)=>({id:'pair-'+i,width,height,
    before:{date:'301122',no:String(2*i+1)},after:{date:'301122',no:String(2*i+2)}}));
  assert.deepEqual(refresh(ui).errors,[]);
}

function read({source,ui}) {
  const document=JSON.parse(JSON.stringify(toNative(ui,null,source)));
  const {records}=projectUI(document.ledger_ui_v3,source.planned,source.case_id,{mode:'read'});
  const snapshot=structuredClone({document,records});
  const list=groups({document,records});
  assert.deepEqual({document,records},snapshot);
  return list.filter(g=>g.category==='柴' && g.type!=='寸法').map(g=>[g.type,g.text??g.count]);
}

test('無しは元数訂正ではなく変更1件、取消で解消',()=>{
  const f=example();
  setNone(f.ui,'SB');
  assert.deepEqual(read(f),[['変更','30㎡→0㎡']]);
  undoNone(f.ui,'SB');
  assert.deepEqual(read(f),[]);
});
test('写真の確定寸法と複数組合計の減少',()=>{
  const f=example();
  measure(f.ui,[10,2]);
  assert.deepEqual(read(f),[['変更','30㎡→20㎡']]);
  measure(f.ui,[4,3],[2,4]);
  assert.deepEqual(read(f),[['変更','30㎡→20㎡']]);
  measure(f.ui,[10,3]);
  assert.deepEqual(read(f),[]);
  measure(f.ui,[10,4]);
  assert.deepEqual(read(f),[['追加',10]]);
});
test('直接入力は重複しない',()=>{
  const f=example();
  directChange(f.ui,'SB',20);
  measure(f.ui,[10,2]);
  assert.deepEqual(read(f),[['変更','30㎡→20㎡']]);
});
test('上部変更より小さく実測した場合も保存値を1件だけ表示',()=>{
  const f=example();
  directChange(f.ui,'SB',20);
  measure(f.ui,[5,3]);
  assert.deepEqual(read(f),[['変更','30㎡→15㎡']]);
});
test('訂正した元数からの減少と元数訂正だけを区別',()=>{
  const f=example(50);
  correctBase(f.ui,'SB',30);
  assert.deepEqual(read(f),[['修正','50㎡ を 30㎡ に置換（以後の元数）']]);
  measure(f.ui,[10,2]);
  assert.deepEqual(read(f).at(-1),['変更','30㎡→20㎡']);
});
test('未確認は0とみなさず、元から0の無しも変更なし',()=>{
  const f=example(0);
  setNone(f.ui,'SB');
  assert.deepEqual(read(f),[]);
  for(const [initial,revised] of [[null,0],[30,null]]){
    const {ui}=example();
    assert.deepEqual(groups({document:{ledger_ui_v3:ui},records:[{code:'SB',mode:'replace',initial,revised,additional:0}]}),[]);
  }
});
