import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUTS, correctBase, directChange, enable, refresh, photoTargets } from '../portal/shared-ledger/ledger-operations.mjs';
import { printedPhotoGrid } from '../portal/shared-ledger/print-order.mjs';
import { fromNative, toNative, codes } from '../portal/shared-ledger/native-adapter.mjs';
import { saveBaseCorrections } from '../portal/shared-ledger/correction-editor.mjs';

function fixture(code='E40',initial=4){
  const source={case_id:'00000000-0000-4000-8000-000000000001',management_no:'90000001',
    span_label:'架空1～2',work_date:'261216',planned:Object.fromEntries(codes.map(c=>[c,c===code?initial:0]))};
  const ui={schema:'ippatsu-photo-ledger-ui/3',trialId:source.case_id,revision:1,designNo:'',clearanceM:null,
    records:codes.map(c=>({code:c,initial:source.planned[c],mode:'unchanged',revised:null,additional:0})),
    cuts:Object.fromEntries(CUTS.map(c=>[c,[]])),details:Object.fromEntries(CUTS.map(c=>[c,[]])),
    pairs:{BA:[],SB:[],TR:[],TK:[]},special:{US:[]},adjustments:[],selected:[code]};
  return {source,ui};
}
function photos(ui,counts,code='E40'){
  ui.cuts[code]=counts.map((count,i)=>({id:code+i,date:'261216',no:String(54+i).padStart(3,'0'),count}));
  const total=counts.reduce((a,n)=>a+n,0);
  if(!ui.quantityOperations){
    const record=ui.records.find(r=>r.code===code);
    record.additional=Math.max(0,total-record.initial);
  }else{
    (ui.quantityOperations.photoTotals??={})[code]=total;
    assert.deepEqual(refresh(ui).errors,[]);
  }
}
function grid(ui,code='E40'){
  const before=structuredClone(ui);
  const r=ui.records.find(r=>r.code===code);
  const result=printedPhotoGrid(ui.cuts[code],r.mode==='replace'?r.revised:r.initial,code,ui);
  assert.deepEqual(ui,before);
  assert.ok(result.exact);
  return result;
}
for(const later of [true,false])test(later?'photos first, correct on the instruction, then reopen':'correction first, add photos, then reopen',async()=>{
  const {source,ui}=fixture();
  const counts=[1,1,1,1,1];
  if(later)photos(ui,counts);
  let stored={revision:1,document:toNative(ui,null,source,{mode:'reconcile'})};
  const old=structuredClone(stored);
  const calls=[];
  const wire=async(query,body)=>{
    if(body){
      calls.push('save');assert.equal(body.expected_revision,1);
      stored={revision:2,document:structuredClone(body.document)};
    }else{
      calls.push('read');assert.equal(query.id,source.case_id);
      return structuredClone(stored);
    }
  };
  const saved=await saveBaseCorrections(old,{E40:5},wire);
  assert.deepEqual(calls,['read','save','read']);
  assert.equal(old.document.case.planned.E40,4);
  assert.equal(saved.document.case.original_planned.E40,4);
  assert.equal(saved.document.case.planned.E40,5);
  assert.equal(saved.document.share_quantity_adjustments.additional.E40,0);
  if(later)assert.deepEqual(saved.document.cuts.E40,old.document.cuts.E40);
  let next=fromNative(saved.document,source,2,()=>assert.fail('no reseed'));
  if(!later){
    photos(next,counts);
    const withPhotos=toNative(next,saved.document,source,{mode:'reconcile'});
    next=fromNative(withPhotos,source,3,()=>assert.fail('no reseed'));
  }
  assert.equal(next.quantityOperations.anchorRecords.find(r=>r.code==='E40').initial,4);
  const printed=grid(next);
  assert.deepEqual(printed.ordered.map(x=>x.claim),Array(5).fill('PLANNED'));
  assert.match(printed.html,/data-photo-no="058" data-claim="PLANNED"/);
  assert.doesNotMatch(printed.html,/追加/);
  photos(next,[...counts,1]);
  assert.deepEqual(grid(next).ordered.filter(x=>x.claim==='ADDED').map(x=>x.no),['059']);
});
test('repeated edits, decrease and explicit zero replace the base without losing genuine additions',()=>{
  for(const code of CUTS){
    const {ui}=fixture(code);
    photos(ui,[1,1,1,1,1],code);
    for(const n of [5,3,0,4]){
      correctBase(ui,code,n);
      assert.equal(grid(ui,code).ordered.filter(r=>r.claim==='ADDED').length,5-n);
      assert.equal(ui.records.find(r=>r.code===code).additional,5-n);
    }
  }
});
test('multi-count photos stay together and follow corrected counts',()=>{
  const {ui}=fixture('N10',2);photos(ui,[3,2,1],'N10');correctBase(ui,'N10',5);
  assert.deepEqual(grid(ui,'N10').ordered.map(r=>r.quantityGroup),['original','original','added']);
});
test('subtract an outgoing detail once and retain changed and added groups at the destination',()=>{
  const {ui}=fixture();
  correctBase(ui,'E40',5);correctBase(ui,'N30',1);
  ui.details.N30.push({kind:'added',species:'杉',count:1,diameter:25,targetCut:'根',changeFrom:{cut:'枝',size:'35',species:'杉'}});
  photos(ui,[1,1,1,1]);photos(ui,[1,1,1],'N30');
  assert.deepEqual(photoTargets(ui,'E40'),{original:4,changed:0});
  assert.deepEqual(grid(ui,'N30').ordered.map(r=>r.quantityGroup),['original','changed','added']);
});
test('legacy correction, uncorrected input and direct change after base correction',()=>{
  const {ui}=fixture();
  assert.equal(photoTargets(ui,'E40'),null);
  enable(ui).corrections.E40=3;
  assert.equal(photoTargets(ui,'E40').original,3);
  ui.quantityOperations.corrections.E40=4;
  correctBase(ui,'E40',5);
  directChange(ui,'E40',6);
  photos(ui,[1,1,1,1,1,1,1]);
  assert.deepEqual(grid(ui).ordered.map(r=>r.quantityGroup),[...Array(5).fill('original'),'changed','added']);
});
