import assert from 'node:assert/strict';
import test from 'node:test';
import {readDesk,writeDesk,switchWork,filterByName,editorTarget,publishReview,disambiguate} from '../portal/assistant/studio.mjs';
import {packCheckpoint} from '../portal/assistant/checkpoint.mjs';

const draft={title:'朝の確認',html:'<h1>朝の確認</h1>'};
const list={title:'調査Ａ　２',html:'<h1>調査</h1>'};
const old={draft,history:[{role:'user',text:'確認表を作る'}],photo:{image:'data:image/png;base64,AA'}};
const survey={draft:list,survey:true,renderInfo:{reply:{survey:{rows:[{name:'試験1～2',management_no:'50111111'}]}}}};
const store=()=>({data:null,setItem(k,v){this.data=v;},removeItem(){this.data=null;}});

test('old single draft, new survey and previous version survive a storage round trip',()=>{
  const first=readDesk(packCheckpoint(old));
  assert.deepEqual(first.active,old);
  const shelf=switchWork(first.active,first.shelf).shelf;
  const mem=store();
  writeDesk(mem,'desk',{...survey,previous:old},shelf);
  const saved=readDesk(mem.data);
  assert.deepEqual(saved.active.previous,old);
  assert.equal(mem.data.split('data:image/png').length,2);
  const back=switchWork(saved.active,saved.shelf,saved.shelf[0]);
  assert.deepEqual(back.active,old);
  assert.equal(back.shelf[0].renderInfo.reply.survey.rows[0].management_no,'50111111');
  assert.equal(switchWork(back.active,back.shelf,back.shelf[0]).shelf.length,1);
});
test('unknown publication stays in place and missing work cannot be opened by guess',()=>{
  const active={...old,pendingPublication:{draft}};
  assert.throws(()=>switchWork(active,[survey],survey),/掲載結果/);
  assert.throws(()=>switchWork(old,[],survey),/作業一覧/);
  const mem=store();writeDesk(mem,'desk',active,[]);
  assert.deepEqual(readDesk(mem.data).active.pendingPublication,{draft});
});
test('quota errors leave the last good checkpoint intact',()=>{
  const mem=store();writeDesk(mem,'desk',old,[]);
  mem.setItem=()=>{throw Error('quota');};
  assert.throws(()=>writeDesk(mem,'desk',survey,[old]),/quota/);
  assert.deepEqual(readDesk(mem.data).active,old);
  writeDesk(mem,'desk',null,[]);
  assert.deepEqual(readDesk(mem.data),{format:2,active:null,shelf:[]});
});
test('search tolerates width, case, spaces, and duplicate titles without selecting a page',()=>{
  const one={id:'01230001',definition:list},two={id:'01230002',definition:list};
  const rows=filterByName([one,two,old],' 調査a 2 ');
  assert.deepEqual(rows,[one,two]);
  assert.notEqual(disambiguate(rows,one),disambiguate(rows,two));
  assert.deepEqual(filterByName([survey,old],'朝'),[old]);
  assert.equal(filterByName([one,two],'なし').length,0);
});
test('an update requires the ID and revision chosen from the shelf',()=>{
  const listed={id:'01230001',revision:3,definition:draft};
  const full={...listed,shared_inputs:{name:'value'}};
  const target=editorTarget(listed,full);
  assert.deepEqual(target,{id:'01230001',revision:3,title:draft.title});
  for(const diff of [{id:'01230002'},{revision:4},{definition:{}}])
    assert.throws(()=>editorTarget(listed,{...full,...diff}),/選び直し/);
  const plan=publishReview({...list,photo:'image'},target);
  assert.equal(plan.label,'更新する');
  assert.match(plan.detail,/朝の確認.*第3版.*01230001.*添付写真/);
  assert.equal(plan.title,list.title);
  assert.equal(publishReview(list,null).label,'掲載する');
  assert.throws(()=>publishReview(draft,{id:'01230002'}));
  assert.throws(()=>publishReview(null,null));
});
