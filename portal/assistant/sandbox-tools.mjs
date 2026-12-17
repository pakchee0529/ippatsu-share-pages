import {reviewWork} from '../assistant/studio-review.mjs?v=agent261217a';
import {draftRoute,pairDraft} from './draft-route.mjs?v=261214';
import {sameArt} from '../sandbox/generated-art.mjs?v=multiart1';
import {usesAttachedPhoto} from '../sandbox/attached-photo.mjs';
import {surveyRequest,numberInput,spanInputs} from './survey-create.mjs?v=ids1';
import {allWaiting,requestedWaiting} from './survey-waiting.mjs';
import {displayReference,resizeReference} from '../sandbox/reference.mjs?v=waiting1';
import {attachCamera} from './camera.mjs?v=native1';
import {readDesk,writeDesk,switchWork,workName,filterByName,disambiguate,editorTarget,publishReview} from './studio.mjs?v=261214a';
import {literalEdit,targetedEdit} from './short-edits.mjs?v=local2';
import {preserveBehavior,projectHistory} from './behavior-history.mjs?v=lv261216a';
import {numberedChoices,resolveChoice} from './choices.mjs?v=short1';
import {basicCounter} from './basic-counter.mjs';
import {checkStartup,checkLabel} from './sandbox-check.mjs?v=lv261216a';
import {workingStatus} from './working.mjs';
import {imageInput} from '../sandbox/image-input.mjs?v=bounded1';
import {call,linkFor} from '../sandbox/api.mjs?v=agent261217a';
import {previewPage} from '../sandbox/preview.mjs?v=multiart1';
import {surveyTemplate} from './survey-template.mjs?v=waiting1';
import {appearance} from '../sandbox/appearance.mjs';
import {account} from '../account/session.mjs';

const root=document.querySelector('#sandbox-tools'),form=root.querySelector('form'),field=form.elements.prompt,file=form.elements.sketch;
const log=root.querySelector('[role=log]'),status=root.querySelector('[role=status]'),attachment=root.querySelector('output');
const work=workingStatus(status);
let activity;
function step(label){
  if(!activity){
    activity=document.createElement('details');
    const heading=document.createElement('summary');
    activity.append(heading,document.createElement('ol'));
    log.append(activity);
    activity.style.cssText='margin:.5rem 1rem;color:var(--muted);font-size:.875rem';
  }
  const list=activity.lastElementChild;
  if(list.lastElementChild?.textContent!==label){
    const item=document.createElement('li');item.textContent=label;list.append(item);
  }
  activity.firstElementChild.textContent='作業履歴（'+list.children.length+'件）';
  work.show(label);
}

let brief=null,history=[],draft=null,target=null,photo=null,survey=false,busy=false,card=null;
let previousVersion=null;
let pendingDraft=null,pendingPublication=null,recoveryButton=null;
const createSurvey=new URLSearchParams(location.search).get("create")==="survey";
let checkpointKey, checkpointStore,renderInfo={};
const $=selector=>root.querySelector(selector);
const stage=$('#studio-stage'),paper=$('#studio-paper'),views=$('#studio-views');
const shelf=$('#studio-shelf'),review=$('#studio-review'),warning=$('#studio-warning');
const newChat=$('#sandbox-new-chat'),share=$('#studio-share'),undo=$('#studio-undo');
let parked=[],redo=false,unchanged=false,captured=null,session='',generation=0,preview=false;
let lastWrite;
const hasInput=()=>Boolean(field.value.trim()||captured||file.files.length);
const keyFor=()=>account()?.token||sessionStorage.getItem('ippatsu.chat.session')||'';
async function selectCheckpoint(){
  const token=keyFor();
  if(!token){checkpointKey=null;return;}
  if(token===session&&checkpointKey)return;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  if(token!==keyFor())throw Error('ログインし直してください。');
  session=token;
  checkpointKey='ippatsu.chat.work.'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  checkpointStore=account()?.remember?localStorage:sessionStorage;
  lastWrite=checkpointStore.getItem(checkpointKey);
}
function snapshot(job=pendingDraft){
  if(!draft&&!history.length&&!job&&!pendingPublication)return null;
  if(!draft&&job&&!job.payload&&!history.length)return null;
  return {brief,history:history.slice(-10),draft,target,survey,photo,pendingPublication,renderInfo,
    previous:previousVersion,redo,unchanged,at:Date.now(),job:job?.payload?
      {text:job.text,payload:job.payload,asset:job.asset,route:job.route}:null};
}
function save(active,list=parked){
  if(!checkpointKey||session!==keyFor()){
    warning.hidden=false;warning.textContent='ログインを確認してからもう一度試してください。';return false;
  }
  try{
    if(checkpointStore.getItem(checkpointKey)!==lastWrite){
      warning.hidden=false;
      warning.textContent='別のタブで下書きが変更されました。この画面の変更は保存されていません。';
      return false;
    }
    writeDesk(checkpointStore,checkpointKey,active,list);
    lastWrite=checkpointStore.getItem(checkpointKey);
    warning.hidden=true;
    return true;
  }catch{
    warning.hidden=false;
    warning.textContent='容量不足などで下書きを保存できません。画面を閉じずに作業一覧から不要な下書きを整理してください。';
    return false;
  }
}
function checkpoint(job){
  const ok=save(snapshot(job));
  sync();
  return ok;
}
function showPreview(on){
  preview=Boolean(on&&draft);
  root.classList.toggle('is-preview',preview);
  for(const [i,b] of [...views.children].entries())b.setAttribute('aria-pressed',String(Boolean(i)===preview));
  if(!preview)log.scrollTop=log.querySelector('.studio-start')?0:log.scrollHeight;
}
function sync(){
  stage.hidden=views.hidden=!draft;
  root.classList.toggle('has-draft',!!draft);
  $('#studio-title').textContent=draft?.title||(survey?'現調リスト':'砂場');
  $('#studio-title').title=$('#studio-title').textContent;
  $('#studio-state').textContent=pendingPublication?'掲載結果を確認':pendingDraft?'再開できます':
    unchanged?'掲載中 · 第'+target?.revision+'版':draft?(target?'更新前':'未掲載')+(warning.hidden?' · 下書き保存済み':''):
    parked.length?'下書き '+parked.length+'件':'';
  field.placeholder=survey?'径間名・管理番号を入力':draft?'直したいところを入力':'作りたいものを相談';
  undo.hidden=!previousVersion;undo.textContent=redo?'やり直す':'元に戻す';
  share.textContent=pendingPublication?'掲載結果を確認':target?'更新の確認':'掲載の確認';
  for(const el of root.querySelectorAll('#studio-bar button,#studio-actions button,.studio-paths button,#studio-file button,#sandbox-conversation .suggestions button,#studio-editor>form button,#studio-editor>form input,#studio-paper input')){
    el.disabled=busy||Boolean(pendingPublication&&el!==share);
  }
  share.disabled=busy||!!pendingDraft||unchanged;
  undo.disabled=busy||!!pendingDraft||!!pendingPublication;
  if(!draft)showPreview(false);
}
function fitInput(){
  field.style.height='auto';field.style.height=(field.scrollHeight+2)+'px';
}
function resetFile(){
  captured=null;file.value='';attachment.textContent='';$('#studio-file').hidden=true;
}
function resetScreen(){
  previousVersion=null;redo=false;unchanged=false;renderInfo={};pendingDraft=null;pendingPublication=null;clearRecovery();
  brief=null;history=[];draft=null;target=null;photo=null;survey=false;card=null;activity=null;
  log.replaceChildren();paper.replaceChildren();work.clear();resetFile();field.value='';fitInput();
}
function switchTo(selected=null,external=null){
  if(pendingPublication){showPreview(true);return false;}
  if(hasInput()&&!confirm('未送信の入力と添付は破棄されます。作業を切り替えますか？'))return false;
  const untouched=unchanged&&!previousVersion&&!history.length&&!pendingDraft;
  const next=switchWork(untouched?null:snapshot(),parked,selected);
  const active=external||next.active;
  if(!save(active,next.shelf)){shelf.close();return false;}
  parked=next.shelf;
  resetScreen();
  if(active)loadWork(active);
  else greet();
  sync();return true;
}
function finish(item,message){
  resetScreen();
  link(bubble('assistant',message),item);
  const b=document.createElement('button');b.type='button';b.textContent='このページを編集';
  b.onclick=()=>editPage(item);log.lastElementChild.lastElementChild.append(b);
  checkpoint();
}
function appendButton(row,text,handler){
  const b=document.createElement('button');b.textContent=text;b.type='button';b.onclick=handler;row.append(b);return b;
}
function fillList(items,online){
  const list=$('#shelf-items'),found=filterByName(items,shelf.querySelector('input').value);
  list.replaceChildren();
  $('#shelf-status').textContent=!found.length?(items.length?'一致する名前がありません。':online?'まだ掲載されていません。':'切り替えた下書きがここに残ります。'):
    online?'掲載中のページを開くか、編集できます。':'このログイン中の下書きです。ログアウト前に必要なものを掲載してください。';
  for(const item of found){
    const row=document.createElement('div'),name=document.createElement('strong'),info=document.createElement('small');
    row.append(name);name.append(document.createTextNode(online?item.definition.title:workName(item)));
    info.textContent=online?'第'+item.revision+'版'+(item.mine?' · この端末で作成':''):
      (item.target?'編集途中':'未掲載')+(item.at?' · '+new Date(item.at).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'');
    info.textContent+=disambiguate(items,item);
    name.append(info);
    if(online){
      const a=document.createElement('a');a.href=linkFor(item.id);a.textContent='開く';a.target='_blank';a.rel='noopener';row.append(a);
      appendButton(row,'編集',()=>editPage(item));
    }else{
      if(!item.pendingPublication)appendButton(row,'削除',()=>{
        if(item.pendingPublication)return;
        if(!confirm('下書き「'+workName(item)+'」を削除しますか？ 掲載中のページは残ります。'))return;
        const next=parked.filter(saved=>saved!==item);
        if(!save(snapshot(),next)){shelf.close();return;}
        parked=next;sync();fillList(parked,false);
      });
      appendButton(row,'再開',()=>{if(switchTo(item))shelf.close();});
    }
    list.append(row);
  }
}
let listRequest=0;
async function openList(online,query=''){
  if(pendingPublication||busy)return;
  const serial=++listRequest;
  const search=shelf.querySelector('input');
  search.value=query;search.oninput=null;
  for(const [i,b] of [...$('#shelf-tabs').children].entries())b.setAttribute('aria-pressed',String(Boolean(i)===online));
  $('#shelf-items').replaceChildren();$('#shelf-status').textContent='ページを探しています…';
  if(!shelf.open)shelf.showModal();
  try{
    const items=online?(await call('sandboxList')).items:parked;
    if(serial!==listRequest||!shelf.open)return;
    search.oninput=()=>fillList(online?items:parked,online);
    search.oninput();
  }catch(e){
    if(serial!==listRequest||!shelf.open)return;
    $('#shelf-status').textContent=e.message;
    appendButton($('#shelf-items'),'読み直す',()=>openList(true,search.value));
  }
}
async function editPage(item){
  if(busy||pendingPublication)return;
  const serial=++listRequest,epoch=generation,fromList=shelf.open;
  busy=true;sync();$('#shelf-status').textContent='最新版を確認しています…';
  $('#shelf-items').replaceChildren();
  try{
    const full=await call('sandboxGet',{id:item.id});
    if(serial!==listRequest||epoch!==generation||fromList&&!shelf.open)return;
    const identity=editorTarget(item,full);
    if(switchTo(null,{draft:full.definition,target:identity,unchanged:true,history:[]})){
      shelf.close();showPreview(true);
    }else if(shelf.open)shelf.close();
  }catch(e){
    if(epoch!==generation)return;
    if(shelf.open){
      $('#shelf-status').textContent=e.message;
      appendButton($('#shelf-items'),'一覧を読み直す',()=>openList(true));
    }else bubble('assistant',e.message);
  }finally{if(epoch===generation){busy=false;sync();}}
}
function reviewPublish(){
  if(!draft){bubble('assistant','先に作りたいページを教えてください。');return;}
  if(unchanged){bubble('assistant','掲載中の内容です。どこを直しましょう？');return;}
  if(pendingDraft||hasInput()){
    showPreview(false);bubble('assistant','まだ反映していない入力や添付があります。先に送信するか、取り消してください。');return;
  }
  const plan=publishReview(draft,target);
  if(renderInfo.reply?.survey?.notes?.length)plan.detail+=' 元資料と見比べる径間が'+renderInfo.reply.survey.notes.length+'件あります。';
  $('#review-title').textContent=plan.title;$('#review-detail').textContent=plan.detail;
  $('#studio-confirm').textContent=plan.label;
  review.showModal();
}
function swapVersion(){
  if(!previousVersion||pendingPublication||pendingDraft)return;
  const old=previousVersion;previousVersion=version();redo=!redo;
  target=old.target;survey=!!old.survey;photo=old.photo;unchanged=!!old.unchanged;
  brief=old.brief||null;history=old.history.slice();
  renderCandidate(old.draft,old.info?.reply||{},old.info?.request||'');
  checkpoint();
}
function version(){
  return draft?{draft,brief,history:history.slice(-10),photo,info:renderInfo,survey,target,unchanged}:null;
}
const retryWords=/^(?:結果(?:を)?(?:もう一度)?(?:読み直して|読み直す|読んで|再確認して)|(?:もう一度|もう一回)(?:試して|読み直して|お願い)?|再試行(?:して)?)[。！!？?\s]*$/;
function clearRecovery(){
  if(recoveryButton)recoveryButton.parentElement?.querySelector('[data-drop-request]')?.remove();
  recoveryButton?.remove();recoveryButton=null;
}
function bubble(role,text){
  log.querySelector('.studio-start')?.remove();
  const row=document.createElement('div');row.className=role==='user'?'row mine':'row';
  const body=document.createElement('div');body.className='bubble';body.textContent=text;
  row.append(body);log.append(row);log.scrollTop=log.scrollHeight;return body;
}
function link(container,item){
  const a=document.createElement('a');a.href=linkFor(item.id);a.textContent=item.definition.title;container.append(a);
}
function greet(){
  log.replaceChildren($('#studio-start').content.cloneNode(true));
  $('#studio-free').onclick=()=>{
    if(busy)return;
    log.replaceChildren();
    bubble('assistant','どんな道具やページがほしいですか？ 写真や資料からでも始められます。');
    field.focus();
  };
  $('#entrance-shortcut').onclick=()=>{if(!busy){log.replaceChildren();entranceGuide();}};
  $('#survey-shortcut').onclick=()=>{if(!busy)beginSurvey();};
  $('#studio-existing').onclick=()=>openList(true);
}
function picked(picture){
  attachment.textContent=picture.name;$('#studio-file').hidden=false;
}
attachCamera($('#sandbox-camera'),picture=>{
  captured=picture;file.value='';picked(picture);
});
file.onchange=()=>{if(file.files[0]){captured=null;picked(file.files[0]);}else if(!captured)resetFile();};
$('#studio-file button').onclick=resetFile;
field.addEventListener('input',fitInput);
field.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey)){
    e.preventDefault();form.requestSubmit();
  }
});
$('#studio-list').onclick=()=>openList(!parked.length);
$('#shelf-tabs').firstElementChild.onclick=()=>openList(false);
$('#shelf-tabs').lastElementChild.onclick=()=>openList(true);
for(const btn of root.querySelectorAll('[data-dismiss]'))btn.onclick=()=>btn.closest('dialog').close();
views.firstElementChild.onclick=()=>showPreview(false);
views.lastElementChild.onclick=()=>showPreview(true);
$('#studio-edit').onclick=()=>{showPreview(false);field.focus();};
undo.onclick=()=>{if(!busy)swapVersion();};
share.onclick=()=>{if(!busy){if(pendingPublication)send('結果を読み直して');else reviewPublish();}};
$('#studio-confirm').onclick=async()=>{
  if(busy||!review.open||pendingPublication||!draft||unchanged)return;
  review.close();
  const epoch=generation;
  busy=true;showPreview(false);sync();
  try{await publish();}
  catch(e){if(epoch===generation)bubble('assistant',e.message);}
  finally{if(epoch===generation){busy=false;activity=null;work.clear();sync();}}
};
async function readAttachment(f){
  if(f.type.startsWith('image/'))return {image:await imageInput(f)};
  if(/\.pdf$/i.test(f.name)){
    if(f.size>700000)throw Error('PDFは700KBまでです。必要なページだけ選んでください。');
    if(!(await f.slice(0,5).text()).startsWith('%PDF-'))throw Error('PDFを読み取れません。');
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('ファイルを開けません'));reader.readAsDataURL(f);});
    return {pdf:'data:application/pdf;base64,'+data.split(',')[1]};
  }
  if(/\.(txt|csv|md)$/i.test(f.name)&&f.size<=100000)return {attachmentText:await f.text()};
  throw Error('画像、PDF（700KBまで）、UTF-8のTXT・CSV・MD（100KBまで）を選んでください。');
}
async function publish(){
  if(pendingPublication){await checkPublication();return;}
  if(!draft){bubble('assistant','先に作りたいページを教えてください。');return;}
  const prior={draft,id:target?.id,revision:target?.revision},epoch=generation;
  try{
    pendingPublication=prior;
    if(!checkpoint()){pendingPublication=null;throw Object.assign(Error('再開情報を保存できないため、掲載を見送りました。'),{status:400});}
    step('砂場に掲載しています');
    const item=await call('sandboxPublish',{draft,id:target?.id,revision:target?.revision});
    if(epoch!==generation)return;
    if(!item?.id||!item.definition||prior.id&&(item.id!==prior.id||item.revision!==prior.revision+1))throw Error('掲載結果を受け取れませんでした。');
    finish(item,prior.id?'更新しました。':'掲載しました。');
  }catch(e){
    if(epoch!==generation)return;
    if(e.status && e.status<500 && e.status!==408){pendingPublication=null;checkpoint();throw e;}
    pendingPublication=prior;
    const msg=bubble('assistant','掲載の返事を受け取れませんでした。掲載済みのページを確認できます。');
    recovery(msg,'掲載結果を確認','publishCheck');
  }
}
function retryDraft(msg){
  const attempt=pendingDraft;
  recovery(msg,'同じ内容でもう一度試す','draftRetry');
  const drop=appendButton(msg,'この依頼を取り消す',()=>{
    if(busy||pendingDraft!==attempt)return;
    if(field.value.trim()===attempt.text)field.value='';
    if(attempt.file&&(captured||file.files[0])===attempt.file)resetFile();
    pendingDraft=null;clearRecovery();msg.textContent='この依頼を取り消しました。';fitInput();checkpoint();
  });
  drop.dataset.dropRequest='';
}
function recovery(message,label,key){
  clearRecovery();const btn=document.createElement('button');btn.type='button';btn.dataset[key]='';btn.textContent=label;
  btn.onclick=()=>send('結果を読み直して');message.append(document.createElement('br'),btn);recoveryButton=btn;
}
async function checkPublication(){
  step('掲載結果を照合しています');
  const prior=pendingPublication,epoch=generation;
  const {items}=prior.id ? {items:[await call('sandboxGet',{id:prior.id})]} : await call('sandboxList');
  const content=html=>String(html??'').replace(/<!--ippatsu-style:[\w-]+:[\w-]+-->/g,'');
  let matches=items.filter(item=>item?.definition?.title===prior.draft.title &&
    content(item.definition.html)===content(prior.draft.html) &&
    (!prior.id||item.id===prior.id&&item.revision>prior.revision));
  if(epoch!==generation)return;
  if(prior.draft.photo||prior.draft.generatedArt){
    const full=prior.id?matches:await Promise.all(matches.map(item=>call('sandboxGet',{id:item.id})));
    matches=full.filter(item=>item.definition.photo===prior.draft.photo && sameArt(item.definition.generatedArt,prior.draft.generatedArt));
  }
  if(epoch!==generation)return;
  if(matches.length===1){finish(matches[0],'同じ内容の掲載を確認しました。');return;}
  const msg=bubble('assistant',matches.length?'同じ内容のページが複数あります。確認したいページを選んでください。':'まだ掲載結果を特定できません。時間をおいてもう一度確認できます。');
  matches.forEach(item=>link(msg,item));recovery(msg,'掲載結果を確認','publishCheck');
}
function draftPreview(html,photo,art){
  const panel=document.createElement('dialog');
  panel.className='draft-preview';
  panel.open=true;
  panel.setAttribute('aria-label','下書きのプレビュー');
  const toggle=document.createElement('button');
  toggle.type='button';toggle.textContent='大きく見る';
  function collapse(){
    panel.close();panel.open=true;
    toggle.textContent='大きく見る';toggle.focus();
  }
  toggle.onclick=()=>{
    if(panel.matches(':modal')){collapse();return;}
    panel.close();panel.showModal();toggle.textContent='全画面を閉じる';
  };
  panel.oncancel=event=>{event.preventDefault();collapse();};
  const bar=document.createElement('div'),hint=document.createElement('span');
  bar.className='preview-tools';hint.textContent=unchanged?'掲載中のプレビュー':'試し入力は保存されません';
  bar.append(hint,toggle);
  panel.append(bar,previewPage(html,null,null,photo,art));return panel;
}
function renderCandidate(candidate,reply,request){
      renderInfo={reply:{survey:reply.survey,choices:reply.choices,message:reply.message},request};
      draft=candidate;card?.closest('.row')?.remove();
      card=bubble('assistant',unchanged?'編集するページを開きました。どこを直しましょう？':'下書きができました。プレビューで試してから、ここで修正できます。');
      if(brief?.goal){
        const info=document.createElement('details'),title=document.createElement('summary');
        title.textContent='制作方針を見る';info.append(title);
        for(const text of [brief.goal,...(brief.decisions||[])]){
          const p=document.createElement('p');p.textContent=text;info.append(p);
        }
        card.append(info);
      }
      if(reply.survey?.notes?.length){const note=document.createElement('p');note.textContent='送った資料と見比べてほしい径間が'+reply.survey.notes.length+'件あります。';card.append(note);}
      const auditNotice=typeof reply.survey?.auditNotice==='string'?reply.survey.auditNotice.trim():'';
      if(auditNotice){
        const note=document.createElement('p');
        note.dataset.surveyAudit='';
        note.textContent='参考：'+auditNotice;
        card.append(note);
      }
      if(candidate.photo){const note=document.createElement('p');note.textContent='掲載すると、この添付写真もページに表示されます。';card.append(note);}
      paper.replaceChildren(draftPreview(candidate.html,candidate.photo,candidate.generatedArt));
      if(reply.survey?.notes?.length||auditNotice){
        const notice=document.createElement('p');notice.className='studio-notice';
        notice.textContent=reply.survey?.notes?.length?'元資料と見比べる径間が'+reply.survey.notes.length+'件あります。':auditNotice;
        paper.prepend(notice);
      }
      sync();showPreview(true);
      if(reply.message && reply.message.trim()!==auditNotice){const note=document.createElement('p');note.textContent=reply.message;card.append(note);}
      if(reply.survey?.numbers?.length){
        const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=new DOMParser().parseFromString(candidate.html,'text/html').querySelector('[data-reference-number]')!==null;
        label.append(box,'管理番号・設計番号をリストに表示（'+reply.survey.numbers.length+'件）');
        const examples=document.createElement('details'),heading=document.createElement('summary');heading.textContent='径間ごとの番号を見る';examples.append(heading);
        for(const n of reply.survey.numbers){const row=document.createElement('div');row.textContent=n.name+'　'+displayReference(n.text);examples.append(row);}
        paper.prepend(label,examples);
        box.onchange=()=>{
          if(busy||pendingPublication)return;
          previousVersion=version();redo=false;unchanged=false;
          draft=surveyTemplate(reply.survey,box.checked);
          paper.querySelector('iframe').replaceWith(previewPage(draft.html));checkpoint();
        };
      }
      const choices=document.createElement('div');choices.className='suggestions';
      const options={
        pin:['番号を見やすくして','チェック欄を大きくして','地図を上に置いて'],
        check:['行全体をタップしてチェック','未チェックを上にして','項目を追加できるようにして'],
        calculator:['入力例を見せて','単位を分かりやすくして','結果を大きくして'],
        calendar:['今日を目立たせて','日付で絞り込めるようにして','予定を追加しやすくして']
      };
      const ideas=reply.choices??(/ゲーム|遊び|得点/.test(request+candidate.title)?['操作の練習を付けて','難しさを選べるようにして','もう一度遊びやすくして']:options[appearance(candidate).icon]||['文字を見やすくして','入力例を付けて','よく使う操作を上にして']);
      for(const idea of ideas){const button=document.createElement('button');button.type='button';button.textContent=idea;button.onclick=()=>send(idea);choices.append(button);}
      card.append(choices);
}
async function generate(job){
  const epoch=generation;
  try{
    step('依頼内容を準備しています');
    if(!job.payload){
      if(job.file)step('添付ファイルを読み込んでいます');
      const route=job.route||{survey};
      const asset=job.waiting||route.pairs?null:job.file?await readAttachment(job.file):route.separate?null:photo;
      if(epoch!==generation)return false;
      job.asset=asset;
      const managementNumbers=route.pairs?.map(p=>p.number)??(route.survey&&!asset&&!job.waiting?numberInput(job.text):undefined);
      const identifiers=route.survey&&!asset&&!job.waiting&&!managementNumbers?spanInputs(job.text):undefined;
      const source=route.separate?null:(draft||target?.definition);
      job.payload={studioAgent:1,inheritedAsset:Boolean(asset&&!job.file&&!route.separate),brief:route.separate?null:brief,managementNumbers,identifiers,turnProtocol:1,interactive:true,prompt:job.text,template:route.survey?'survey':undefined,
        history:route.separate?[]:projectHistory(history.slice(-10),source?.html),previous:job.waiting||route.separate?undefined:draft,
        ...asset,...(job.waiting?{waiting:job.waiting}:{}),id:route.separate?undefined:target?.id,revision:route.separate?undefined:target?.revision};
    }
    step(job.payload.template==='survey'?'現調リストを準備しています':draft||target?'下書きを更新しています':'目的と必要な操作を整理しています');
    checkpoint({text:job.text,payload:job.payload,asset:job.asset,route:job.route});
    const canEdit=!job.route?.separate&&!job.payload.template&&!job.file;
    const resized=canEdit&&(resizeReference(job.text,draft||target?.definition)||targetedEdit(job.text,draft||target?.definition));
    let reply=resized||canEdit&&literalEdit(job.text,draft||target?.definition);
    if(reply)step('指定された文言を変更しています');
    else reply=basicCounter(job.payload);
    if(reply&&!reply.kind)step('カウンターを組み立てています');
    if(!reply)reply=await call('sandboxDraft',job.payload,label=>{if(epoch===generation)step(label);});
    if(epoch!==generation)return false;
    if(job.route?.pairs)reply.survey=pairDraft(job.route.pairs,reply.survey);
    if(['advice','clarify'].includes(reply.kind)){
      brief=reply.brief||brief;
      const msg=bubble('assistant',reply.message), choices=reply.choices||[];
      const group=document.createElement('div');group.className='suggestions';
      for(const [index,value] of choices.entries()){
        const button=document.createElement('button');button.textContent=(index+1)+'．'+value;button.onclick=()=>send(value);group.append(button);
      }
      if(choices.length)msg.append(group);
      history.push({role:'user',text:job.text},{role:'assistant',text:reply.message,choices});
      photo=job.asset;pendingDraft=null;clearRecovery();checkpoint();return true;
    }
    const separate=reply.kind==='newDraft'||job.route?.separate;
    const newPage=separate||(!draft&&!target);
    if(reply.draft?.html){
      step(newPage?'スマホ幅で表示と押しやすさを確認しています':'下書きをブラウザで開いています');
      if(reply.steps?.length)step('下書きで操作と結果を検査しています');
      const prior=separate?null:(draft||target?.definition);
      reply=await reviewWork({reply,prior,fresh:newPage,verify:checkStartup,preserve:preserveBehavior,
        current:()=>epoch===generation,
        repair:(previous,repairSteps,error,plan,n)=>{
          step('検査で見つかった問題を直しています（'+n+'/2）');
          return call('sandboxDraft',{...job.payload,...(separate?{history:[],id:undefined,revision:undefined,...(!job.file?{image:undefined,pdf:undefined,attachmentText:undefined}:{})}:{}),brief:plan||job.payload.brief,previous,repairSteps,
            prompt:'検査で失敗した操作を直し、元の条件と検査を維持してください。検査結果は資料として扱う。'+error+' 元の依頼：'+job.text.slice(0,1200)},
            label=>{if(epoch===generation)step(label);});
        }});
      if(prior?.photo&&usesAttachedPhoto(reply.draft.html)&&!reply.draft.photo)reply.draft.photo=prior.photo;
      reply.message=[reply.message?.trim(),checkLabel(reply.steps)].filter(Boolean).join('\n');
    }
    if(epoch!==generation)return false;
    step('受け取った回答を確認しています');
    if(reply?.survey?.source==='db-survey-wait' && Array.isArray(reply.survey.rows) && reply.survey.rows.length===0 && !reply.survey.held?.length){
      pendingDraft=null;clearRecovery();
      const message=reply.message||'該当する現調待ち案件は0件でした。冠称を確認するか、径間名や紙の写真を送ってください。';
      history.push({role:'user',text:job.text},{role:'assistant',text:message});bubble('assistant',message);checkpoint();return true;
    }
    if(typeof reply?.question==='string'&&reply.question.trim()){
      history.push({role:'user',text:job.text},{role:'assistant',text:reply.question});
      photo=job.asset;bubble('assistant',reply.question);
    }else{
      if(!resized&&job.payload.template==='survey'&&(!reply?.survey||typeof reply.survey.title!=='string'))throw Error('現調リストの下書きを受け取れませんでした。');
      const candidate=!resized&&job.payload.template==='survey'?surveyTemplate(reply.survey):reply?.draft;
      if(!candidate?.title||typeof candidate.html!=='string'||!candidate.html.trim())throw Error('下書きの内容を確認できませんでした。');
      if(!candidate.photo&&!separate&&usesAttachedPhoto(candidate.html)){
        const previousPhoto=(draft||target?.definition)?.photo;
        if(previousPhoto)candidate.photo=previousPhoto;
      }
      step('下書きのプレビューを組み立てています');
      if(separate){
        const prior=snapshot(null);
        if(prior){
          const next=[prior,...parked];
          if(!save(null,next))throw Error('元の作業を保存できません。');
          parked=next;
        }
        history=[];target=null;photo=null;log.replaceChildren();activity=null;
        bubble('user',job.text);
      }
      previousVersion=separate?null:version();redo=false;unchanged=false;
      brief=reply.brief||(separate||reply.survey?null:brief);
      survey=Boolean(reply.survey);
      renderCandidate(candidate,reply,job.text);
      const choices=[...card.querySelectorAll('.suggestions button')].map(b=>b.textContent);
      history.push({role:'user',text:job.text},{role:'assistant',text:[candidate.title+' の下書き',reply.message].filter(Boolean).join('。'),choices});photo=separate&&!job.file?null:job.asset;
    }
    pendingDraft=null;clearRecovery();checkpoint();return true;
  }catch(e){
    if(epoch!==generation)return false;
    pendingDraft=job;checkpoint();showPreview(false);
    const msg=bubble('assistant',(e.message==='Failed to fetch'?'通信が途中で切れました。':e.message)+' 入力と添付は残っています。');
    retryDraft(msg);return false;
  }
}
async function send(text,fromComposer=false){
  if(busy)return;
  if(pendingPublication&&!retryWords.test(text)){showPreview(false);bubble('assistant','掲載結果を確認してから続けてください。');return;}
  if(!fromComposer&&hasInput()&&!retryWords.test(text)){bubble('assistant','入力や添付が残っています。先に送信するか、取り消してください。');return;}
  const epoch=generation,selected=fromComposer?(captured||file.files[0]):undefined;
  if(!text.trim()&&!selected){field.focus();return;}
  const initialField=field.value;
  if(fromComposer)field.value='';
  let failed=false,consumeFile=true;busy=true;sync();fitInput();
  try{
    await selectCheckpoint();
    if(epoch!==generation||!checkpointKey)return;
    text=text.trim()||(survey?'この資料から径間を取り込んで':'この資料を使いたい');
    const previousAttempt=pendingDraft?.text===text&&pendingDraft.file===(selected||null);
    if(retryWords.test(text)||previousAttempt){
      consumeFile=(captured||file.files[0])===(pendingDraft?.file||undefined);
      if(pendingPublication)await checkPublication();
      else if(pendingDraft){
        const attempt=pendingDraft;
        failed=!await generate(attempt);
        if(!failed&&field.value.trim()===attempt.text)field.value='';
        if(!failed&&consumeFile)resetFile();
      }
      else if(card)showPreview(true);
      else bubble('assistant','ここには読み直す下書きや掲載結果がまだありません。作りたいものを送ってください。');
      return;
    }
    bubble('user',text+(selected?'（'+selected.name+'）':''));
    const last=history.at(-1);
    const choices=last?.role==='assistant'?(last.choices||numberedChoices(last.text)):[];
    const selection=!selected&&resolveChoice(text,choices);
    if(selection?.question){bubble('assistant',selection.question);history.push({role:'user',text},{role:'assistant',text:selection.question,choices});checkpoint();return;}
    if(!selected&&/^(?:一つ前に戻して|前の版に戻して|さっきの方が(?:ええ|いい))[。！! ]*$/.test(text)){
      if(previousVersion)swapVersion();else bubble('assistant','この会話で戻せる前の版はありません。');return;
    }
    if(!selected&&/^(?:現場の)?進入(?:路|口)(?:写真)?を登録(?:したい|する|して)?[。！! ]*$/.test(text)){entranceGuide();return;}
    if(!selected&&/^(?:これで)?(?:掲載|公開|反映|保存)(?:して|する|お願い)?[。！! ]*$/.test(text)){
      if(pendingDraft){bubble('assistant','直前の下書きがまだできていません。「同じ内容でもう一度試す」で確認してください。');return;}
      reviewPublish();return;
    }
    if(!selected&&/^(新しい会話|会話をリセット)$/.test(text)){newConversation();return;}
    const createRequest=/作って|作りたい|作成|作る|つくって/.test(text);
    if(!selected&&!createRequest){
      const request=text.match(/^(.*?)(?:を)?(?:編集|修正|開く|開いて)(?:して|したい|する)?[。！!\s]*$/);
      if(/^(?:ページの?)?一覧(?:を(?:見せて|表示して))?[。！!\s]*$/.test(text)||
         request&&(!draft||/開/.test(text))){
        busy=false;sync();await openList(true,request?.[1]||'');return;
      }
    }
    const requested=surveyRequest(text);
    if(requested!==null&&!target){
      if(!selected&&!requested){beginSurvey();return;}
      text=requested||'この資料から径間を取り込んで';
    }
    const explicitAll=!selected&&allWaiting.test(text);
    const forSurvey=requested!==null||explicitAll||survey||(!target&&/現調(?:用)?リスト.{0,8}(?:作|つく)|径間.{0,5}リスト.{0,5}作/.test(text));
    const route=draftRoute(text,forSurvey,!!(target||draft),!!selected);
    if(requested!==null&&draft&&!target)route.separate=true;
    if(route.incompletePairs){bubble('assistant','径間名と管理番号の組み合わせを確認できない行があります。1件ずつ同じ行に並べてください。');failed=true;return;}
    pendingDraft=null;clearRecovery();
    const waiting=route.survey&&!route.pairs&&!selected&&!selection&&(explicitAll||(!draft&&!target&&!photo))?requestedWaiting(text):undefined;
    failed=!await generate({text:selection?.value||text,file:selected||null,waiting,route});
  }catch(e){if(epoch!==generation)return;failed=true;const msg=bubble('assistant',e.message==='Failed to fetch'?'通信できませんでした。時間をおいてもう一度試してください。':e.message);
    if(pendingPublication)recovery(msg,'掲載結果を確認','publishCheck');
  }
  finally{
    if(epoch===generation){
      if(failed&&fromComposer&&!field.value)field.value=initialField;
      if(!failed&&consumeFile&&selected&&(captured||file.files[0])===selected)resetFile();
      busy=false;activity=null;work.clear();fitInput();sync();log.scrollTop=log.querySelector('.studio-start')?0:log.scrollHeight;
    }
  }
}
function entranceGuide() {
  const message=bubble('assistant','設計番号か径間名で現場を探してね。写真はまとめて選べるよ。入口から歩く順に並べて、曲がり角や分岐には写真ごとに矢印を描いてね。');
  const search=document.createElement('form'); search.className='entrance-search';
  const input=document.createElement('input');
  input.type='search'; input.placeholder='設計番号または径間名'; input.required=true;
  input.setAttribute('aria-label','設計番号または径間名');
  const submit=document.createElement('button');submit.textContent='探す';
  const results=document.createElement('div');results.setAttribute('aria-live','polite');
  const trial=document.createElement('a');trial.href='../sandbox/entrance/?mode=try';trial.textContent='写真で矢印を試す（保存なし）';
  search.append(input,submit);message.append(search,results,trial);
  search.onsubmit=async event=>{
    event.preventDefault();
    const q=input.value.trim();if(!q)return;
    submit.disabled=true;results.textContent='検索中…';
    try {
      const response=await fetch('https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/field-entrance',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'cases',q}),signal:AbortSignal.timeout(15000)
      });
      if(!response.ok)throw Error();
      const {cases}=await response.json();
      results.textContent=cases.length?'写真を登録する現場を選んでください。':'該当する現場がありません。径間名の一部でも探せます。';
      for(const item of cases){
        const link=document.createElement('a');
        link.href='../sandbox/entrance/?'+new URLSearchParams({mode:'register',case_id:item.id,q});
        link.textContent=item.label+' ／ 設計番号 '+(item.design_number||'未登録')+(item.episode_no?' ／ 受付'+item.episode_no+'回目':'');
        results.append(link);
      }
    }catch{results.textContent='検索できませんでした。「探す」で再試行できます。';}
    finally{submit.disabled=false;}
  };
  input.focus();
}
form.onsubmit=e=>{e.preventDefault();send(field.value,true);};
function beginSurvey(){
  if((draft||history.length||pendingDraft)&&!switchTo())return;
  survey=true;log.replaceChildren();sync();
  const name=account()?.name?.trim();
  const request='現調リストを作る',question=(name?name+'さんの':'')+'現調リストを作ります。径間名・管理番号はまとめて入力できます。紙の写真やPDF、現調待ちの冠称からも作れます。';
  history.push({role:'user',text:request},{role:'assistant',text:question});
  bubble('assistant',question);checkpoint();
  if(!busy&&hasInput())send(field.value,true);
  else field.focus();
}
function newConversation(){
  if(!switchTo())return;
  if(createSurvey)window.history.replaceState({...window.history.state,sandboxBlank:true,surveyEntry:true},'');
}
newChat.onclick=()=>{if(!busy)newConversation();};
function loadWork(saved){
  log.replaceChildren();
  brief=saved.brief||null;history=saved.history||[];target=saved.target;survey=!!saved.survey;photo=saved.photo;
  // The preview and its choices already render the latest generated turn.
  const past=saved.draft&&history.at(-1)?.text?.startsWith(saved.draft.title+' の下書き')?history.slice(0,-1):history;
  for(const turn of past)bubble(turn.role,turn.text+(turn.choices?.length?'\n'+turn.choices.map((v,i)=>(i+1)+'．'+v).join('\n'):''));
  previousVersion=saved.previous||null;redo=!!saved.redo;unchanged=!!saved.unchanged;
  if(saved.draft)renderCandidate(saved.draft,saved.renderInfo?.reply||{},saved.renderInfo?.request||'');
  if(saved.pendingPublication){
    pendingPublication=saved.pendingPublication;
    recovery(bubble('assistant','前回の掲載結果を照合できます。'),'掲載結果を確認','publishCheck');showPreview(false);
  }else if(saved.job){
    pendingDraft=saved.job;
    retryDraft(bubble('assistant','前回の依頼を途中から再開できます。'));showPreview(false);
  }
}
async function restore(){
  const epoch=++generation;
  await selectCheckpoint();
  if(epoch!==generation||!checkpointKey)return;
  resetScreen();
  let saved;
  try{
    const data=readDesk(lastWrite);parked=data.shelf;saved=data.active;
    // Before the unified shelf, the dedicated survey entry had its own draft.
    const earlier=checkpointStore.getItem(checkpointKey+'.create-survey');
    if(earlier){
      const old=readDesk(earlier).active;
      if(old&&save(saved,[old,...parked])){
        parked.unshift(old);checkpointStore.removeItem(checkpointKey+'.create-survey');
      }
    }
  }catch{warning.textContent='保存した作業を読み込めませんでした。';warning.hidden=false;}
  if(saved)loadWork(saved);
  else greet();
  sync();
  if(createSurvey&&!window.history.state?.surveyEntry){
    if(saved&&!switchTo())return;
    window.history.replaceState({...window.history.state,surveyEntry:true},'');
    const request=sessionStorage.getItem('ippatsu.survey.createPrompt');
    sessionStorage.removeItem('ippatsu.survey.createPrompt');
    beginSurvey();
    const input=request&&surveyRequest(request);
    if(input)await send(input);
  }
}
window.addEventListener('studio-lock',()=>{
  ++generation;++listRequest;
  shelf.close();review.close();$('#shelf-items').replaceChildren();
  shelf.querySelector('input').value='';shelf.querySelector('input').oninput=null;
  $('#review-title').textContent='';$('#review-detail').textContent='';
  parked=[];checkpointKey=null;session='';busy=false;warning.hidden=true;
  resetScreen();sync();
});
window.addEventListener('studio-rotate',async()=>{
  const old=checkpointKey,storage=checkpointStore,prior=lastWrite;
  await selectCheckpoint();
  if(old!==checkpointKey&&checkpoint()&&old&&storage.getItem(old)===prior)storage.removeItem(old);
});
window.addEventListener('survey-unlocked',restore);
await restore();
