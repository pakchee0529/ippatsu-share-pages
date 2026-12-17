// Run the actual chat confirmation handler with a disposable DOM and clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../portal/assistant/chat.mjs',import.meta.url),'utf8');
const handler=source.slice(source.indexOf('function confirmation('),source.indexOf('let balanceRequest'));
function chat(responses,restore=false,title='当日の完了報告'){
  const calls=[],timers=new Map(),bubbles=[],buttons=[];
  const ctx={
    token:'qa',history:[],saveHistory(){},conversationKey:k=>k,
    sessionStorage:{getItem:()=>null},
    document:{hidden:false,createTextNode:t=>t,createElement(tag){
      const node={isConnected:true,click(){return this.onclick()},remove(){this.isConnected=false}};
      if(tag==='button')buttons.push(node);
      return node;
    }},
    api:async(action,{id})=>{calls.push([action,id]);return responses.shift()},
    bubble(text){const b={textContent:text,append(){}};bubbles.push(b);return b},
    clearTimeout(key){timers.delete(key)},
    setTimeout(fn,delay){timers.set(fn,delay);return fn}
  };
  vm.runInNewContext(handler,ctx);
  ctx.confirmation('qa-id',title,restore);
  return {ctx,calls,buttons,bubbles,timers,async tick(ms){
    const [fn,delay]=timers.entries().next().value;
    assert.equal(delay,ms);timers.delete(fn);fn();
    await new Promise(resolve=>setImmediate(resolve));
  }};
}
test('one apply, early DB readback, finish only on typed receipt',async()=>{
  const job={workflow_kind:'completion',state:'saved'};
  const c=chat([{...job,state:'queued',dispatch_confirmed:true},
    {...job,publication:'pending',message:'予定を終了しました'},
    {...job,publication:'closed',message:'終了確認済み'}]);
  await c.buttons[0].click();
  assert.match(c.bubbles[1].textContent,/画面を閉じても/);
  await c.tick(3000);
  assert.match(c.bubbles[1].textContent,/登録し、履歴/);
  assert.equal(c.buttons[0].isConnected,true);
  await c.tick(6000);
  assert.equal(c.bubbles[1].textContent,'終了確認済み');
  assert.equal(c.buttons[0].isConnected,false);
  assert.equal(c.timers.size,0);
  assert.deepEqual(c.calls.map(x=>x[0]),['apply','status','status']);
});
test('a restored preview never submits or polls while hidden',async()=>{
  const c=chat([{state:'preview',summary:'内容確認'}],true);
  c.ctx.document.hidden=true;
  await c.tick(50);
  assert.equal(c.calls.length,0);
  c.ctx.document.hidden=false;
  await c.tick(3000);
  assert.deepEqual(c.calls,[['status','qa-id']]);
  assert.equal(c.buttons[1].textContent,'この内容で反映');
  assert.equal(c.timers.size,0);
});
test('no automatic redispatch after error, review hold or logout',async()=>{
  for(const result of [{state:'queued',dispatch_failed:true},{state:'held'},
    {state:'saved',publication:'pending',message:'帳票は要確認です'}]){
    const c=chat([{workflow_kind:'completion',...result}]);
    await c.buttons[0].click();assert.equal(c.timers.size,0);
  }
  const c=chat([{state:'queued',workflow_kind:'completion'}]);
  await c.buttons[0].click();c.ctx.token='new';
  await c.tick(3000);assert.deepEqual(c.calls,[['apply','qa-id']]);
});
test('schedule still follows the existing publication path',async()=>{
  const c=chat([{state:'queued',workflow_kind:'schedule'},{state:'saved',workflow_kind:'schedule',publication:'published'}],false,'施工予定');
  await c.buttons[0].click();await c.tick(15000);
  assert.deepEqual(c.calls.map(x=>x[0]),['apply','status']);
  assert.equal(c.timers.size,0);
});
