import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beginChange, sameTree, setExpanded, editSharedField, setCut, renderDetail}
  from '../portal/shared-ledger/construction-fields.mjs';

const row = {id:'sample',kind:'added',species:'杉',diameter:14,count:2,
  changeFrom:{cut:'根',size:'14',species:'杉'},photoIds:['photo-1']};
const ui = {options:()=>'',counts:()=>'',btn:(action,text)=>text,esc:String,
  SPECIES:['杉'],allDiameters:()=>[],diameterOptions:()=>[]};
const copy = structuredClone(row);
assert.equal(sameTree(row),true);
assert.match(renderDetail('E20',0,row,ui),/芯止め/);
assert.doesNotMatch(renderDetail('N20',0,row,ui),/class="seg"/);
assert.deepEqual(row,copy);
assert.throws(()=>setCut(row,'N20','芯'));
assert.throws(()=>setCut(row,'E20','根'));
setCut(row,'E20','芯');
assert.deepEqual(row,{...copy,targetCut:'芯'});
setExpanded(row,true);
editSharedField(row,'diameter','16');
assert.equal(row.changeFrom.size,'14');
setExpanded(row,false);
editSharedField(row,'diameter','16');
assert.equal(row.changeFrom.size,'16');
for (const old of [{species:''},{species:'松'},{size:'12'}]) {
  const prior = {...copy,changeFrom:{...copy.changeFrom,...old}};
  const value = structuredClone(prior);
  assert.match(renderDetail('E20',0,prior,ui),/data-op-from-species/);
  editSharedField(prior,'species','梅');
  assert.deepEqual(prior,value);
}
const fresh={...copy,id:'new',changeFrom:{cut:'',size:'',species:''}};
beginChange(fresh);
assert.deepEqual(fresh.changeFrom,{cut:'',size:'14',species:'杉'});
const range={...fresh,id:'range',diameter:'70+',changeFrom:{cut:'',size:'',species:''}};
beginChange(range);
assert.equal(range.changeFrom.size,'');
assert.equal(sameTree(range),false);

const manifest = JSON.parse(readFileSync(new URL('../portal/assets/site.webmanifest',import.meta.url)));
const url=new URL('https://example.org/site/portal/assets/site.webmanifest');
const scope=new URL(manifest.scope,url);
assert.equal(new URL(manifest.start_url,url).pathname,'/site/portal/index.html');
assert.equal(scope.pathname,'/site/');
for(const path of ['portal/','share/300101/','share/300101/daily/','share/300101/instructions/','portal/shared-ledger/input.html']){
  assert.ok(new URL('/site/'+path,url).href.startsWith(scope.href));
}
assert.ok(!new URL('/another-site/',url).href.startsWith(scope.href));
console.log('PASS construction changes, preserved source fields and app scope');
