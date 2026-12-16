// Run with Playwright installed. No actual page, API or user storage is used.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const origin='https://isolated.invalid';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  let unexpected=0;
  await page.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.origin===origin&&url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
   if(url.origin===origin&&/^\/portal\/(assistant|sandbox|account|assets)\/[\w-]+\.mjs$/.test(url.pathname)){
    return r.fulfill({contentType:'text/javascript',body:await readFile(new URL('..'+url.pathname,import.meta.url))});
   }
   unexpected++;return r.abort();
  });
  await page.goto(origin);
  const run=(html,steps=[],fresh=true)=>page.evaluate(async ({html,steps,fresh})=>{
   const {checkStartup}=await import('/portal/assistant/sandbox-check.mjs');
   return checkStartup(html,steps,fresh);
  },{html,steps,fresh});
  const steps=[{action:'click',id:'b',value:''},{action:'expectText',id:'status',value:'B 貸出中'}];
  const html='<style>button{min-height:48px;min-width:64px}</style><div data-lv-row="A"><button data-lv-for="A">A</button></div><div data-lv-row="B"><button id="b" data-lv-for="B" onclick="document.getElementById(\'status\').textContent=this.dataset.lvFor+\' 貸出中\'">B</button></div><output id="status">選択前</output>';
  assert.equal(await run(html,steps),'');
  assert.equal(await run(html+'<button style="opacity:0;pointer-events:none">非表示</button>',steps),'');
  assert.match(await run(html.replace('48px','24px'),steps),/44px/);
  assert.match(await run(html.replace('data-lv-for="B"','data-lv-for="A"'),steps),/別の行/);
  assert.match(await run(html.replace('data-lv-row="B"','data-lv-row="A"'),steps),/重複/);
  assert.match(await run(html.replace('this.dataset.lvFor',"'A'"),steps),/期待値/);
  assert.match(await run('<main style="width:330px">幅</main>'),/320px/);
  assert.equal(await run('<main style="width:330px">既存</main>',[],false),'');
  assert.equal(await run(html.replace('48px','24px'),steps,false),'');
  assert.equal(await run('<input id="memo">',[{action:'fill',id:'memo',value:'残す'},{action:'expectValue',id:'memo',value:'残す'}]),'');
  assert.equal(await page.locator('iframe').count(),0);
  assert.equal(unexpected,0);
  // Exercise the actual studio with its own preview, request and repair logic.
  const studio=await browser.newPage({viewport:{width:390,height:844}});
  const base=origin+'/portal/assistant/';
  const calls=[],errors=[];
  studio.on('pageerror',e=>errors.push(e.message));
  await studio.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==='POST'){
      const data=req.postDataJSON();
      calls.push(data);
      if(data.action!=='sandboxDraft'||calls.length>2)return route.abort();
      const body=calls.length===1?html.replace('48px','24px'):html;
      return route.fulfill({json:{kind:'draft',draft:{title:'貸出',html:body},message:'試作',steps}});
    }
    if(url.origin===origin&&url.pathname==='/portal/assistant/'){
      const source=await readFile(new URL('../portal/assistant/index.html',import.meta.url),'utf8');
      return route.fulfill({contentType:'text/html; charset=utf-8',body:source.replace(/<script type="module" src="chat\.mjs[^<]+<\/script>/,'')});
    }
    if(url.origin===origin&&/^\/portal\/(assistant|sandbox|account|assets)\/[\w-]+\.(mjs|css)$/.test(url.pathname)){
      return route.fulfill({contentType:url.pathname.endsWith('.css')?'text/css':'text/javascript',body:await readFile(new URL('..'+url.pathname,import.meta.url))});
    }
    return route.abort();
  });
  await studio.addInitScript(()=>{if(window===top)sessionStorage.setItem('ippatsu.chat.session','isolated');});
  await studio.goto(base+'?mode=sandbox');
  await studio.evaluate(()=>{for(const id of ['thread','sandbox-tools'])document.getElementById(id).hidden=false;
    for(const id of ['welcome','messages','compose','chat-tools'])document.getElementById(id).hidden=true;});
  const request='備品の貸し出しを管理するページを作って';
  await studio.locator('#sandbox-tools textarea').fill(request,{timeout:3000});
  await studio.locator('#sandbox-tools form').evaluate(f=>f.requestSubmit());
  const preview=studio.frameLocator('#studio-paper iframe');
  try{await preview.locator('#b').waitFor({timeout:6000});}
  catch(e){console.log(errors,calls.map(c=>c.action),await studio.locator('#sandbox-tools [role=log]').textContent());throw e}
  assert.deepEqual(errors,[]);
  assert.equal(calls.length,2);
  assert.equal(calls[0].prompt,request);
  assert.match(calls[1].prompt,/44px/);
  assert.deepEqual(calls[1].repairSteps,steps);
  assert.equal(await preview.locator('#status').textContent(),'選択前');
  assert.ok((await preview.locator('#b').boundingBox()).height>=44);
  await preview.locator('#b').click({timeout:3000});
  assert.equal(await preview.locator('#status').textContent(),'B 貸出中');
  await studio.reload();
  await preview.locator('#b').waitFor({state:'attached',timeout:3000});
  assert.equal(calls.length,2);
  console.log(engine.name(),'PASS studio mock repair once / clean preview / reload without resending');
  console.log(engine.name(),'PASS valid / target size / wrong and duplicate row / behavior / narrow / legacy / reopen');
 }finally{await browser.close()}
}
