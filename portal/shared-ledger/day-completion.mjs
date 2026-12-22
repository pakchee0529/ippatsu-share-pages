// Live shared day. The server owns the proposal, the final guard and dispatch.
import {loadDay} from './read-model.mjs?v=20261222-bush-r1'
import {normalizeProjection} from './ledger-view-model.mjs?v=20261222-bush-r1'
import {activity} from './ledger-view-render.mjs?v=20261222-bush-r1'

const endpoint='https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/ippatsu-assistant?client=field-report'
const sessionKey='ippatsu.field.report.session'
const uuid=id=>typeof id==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/.test(id)
const iso=d=>'20'+d.slice(0,2)+'-'+d.slice(2,4)+'-'+d.slice(4)
const el=(tag,text='',cls='')=>{
  const n=document.createElement(tag)
  n.className=cls
  n.textContent=text
  return n
}
function button(text,click,cls){
  const b=el('button',text,cls)
  b.type='button'
  b.onclick=click
  return b
}
function requireMatch(ok,message){
  if(!ok)throw Error(message)
}
function store(storage,key,text){
  storage.setItem(key,text)
  requireMatch(storage.getItem(key)===text,'端末に受付番号を保存できません。')
}
// localStorage writes trigger a rerender in other open ledger editors.
// Use an independent journal. Commit and verify the id before allowing apply.
async function journal(key,value){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('ippatsu.day.report.v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('receipts')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(Error('受付記録を開けません。'))
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('receipts',value?'readwrite':'readonly')
      const table=tx.objectStore('receipts')
      if(value)table.put(value,key)
      const get=table.get(key)
      tx.oncomplete=()=>resolve(get.result)
      tx.onabort=()=>reject(tx.error||Error('受付記録を保存できません。'))
    })
  }finally{db.close()}
}
async function api(action,data){
  const token=sessionStorage.getItem(sessionKey)
  requireMatch(action==='login'||token,'暗証番号を入力してください。')
  requireMatch(navigator.onLine,'通信が戻ってから確認してください。')
  const response=await fetch(endpoint,{
    method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',...(token?{'x-ippatsu-session':token}:{})},
    body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(22000)
  })
  if(response.status===401)sessionStorage.removeItem(sessionKey)
  const result=await response.json()
  if(!response.ok)throw Object.assign(Error(result.message||'受付の照合に失敗しました。'),{status:response.status})
  requireMatch(!result.test&&result.state!=='test','テストモード中です。登録は行いません。')
  return result
}
function checkDraft(id){
  const prefix='ippatsu-native-ledger-ui-v3:'+id+':draft'
  for(const k of Object.keys(localStorage)){
    if(k===prefix||k.startsWith(prefix+':tab:')||k.startsWith('instruction-base-correction:'+id+':'))
      throw Error('未保存の入力があります。台帳や指示書を確認してください。')
  }
}
function validatePage(config){
  const {date,cases}=config
  const d=iso(date)
  requireMatch(/^\d{6}$/.test(date)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)&&
    d<=new Date(Date.now()+32400000).toISOString().slice(0,10),'施工日を確認してください。未来の予定は報告できません。')
  const cards=[...document.querySelectorAll('main article[data-management-no-key]')]
  requireMatch(cases.length>0&&cards.length===cases.length&&new Set(cases.map(c=>c.cs)).size===cases.length&&
    new Set(cases.map(c=>c.binding)).size===cases.length&&cases.every((c,i)=>
      /^\d{8}$/.test(c.cs)&&/^[a-f0-9]{64}$/.test(c.binding)&&c.label?.trim()&&
      cards[i].dataset.managementNoKey===c.cs&&cards[i].dataset.date===date&&
      cards[i].querySelector('.item-mgmt')?.textContent.replace(/\s/g,'')===c.cs&&
      cards[i].querySelector('.card-title')?.textContent.trim()===c.label.trim()),
    '予定の件数・順番・案件を確認できません。日別を更新してください。')
}
async function snapshot(config){
  validatePage(config)
  let live
  const rows=await loadDay(async(url,opts)=>{
    const r=await fetch(url,{...opts,signal:AbortSignal.timeout(16000)})
    if(r.ok)live=await r.clone().json()
    return r
  })
  requireMatch(rows.length===live.cases.length,'予定件数が変わりました。日別を更新してください。')
  return rows.map(row=>{
    const {entry,document:doc}=row
    requireMatch(!row.error&&!row.readErrors?.length&&!row.legacyWarnings?.length,
      entry.label+' の保存台帳を照合できません。台帳を確認してください。')
    requireMatch(!doc||doc.case.work_date===config.date,entry.label+' の台帳は別日です。作業日を確認してください。')
    const source=live.cases.find(c=>String(c.management_no).replace(/\D/g,'')===entry.cs)
    try{checkDraft(source.case_id)}catch(e){throw Error(entry.label+'　'+e.message)}
    return normalizeProjection(row)
  })
}
function proposalMatches(result,date,sites,cases){
  if(!uuid(result.proposal)||typeof result.message!=='string')return false
  // Published labels can include alignment spaces absent from the case register.
  const actual=result.message.split('\n')
  return actual.length===sites.length+1&&actual[0]===date+' の完了報告'&&sites.every((s,i)=>{
    const start=s.number+'　',end=s.status==='done'?'　完了':'　未完了　'+s.reason
    const row=actual[i+1]
    return row.startsWith(start)&&row.endsWith(end)&&
      row.slice(start.length,-end.length).replace(/\s/g,'')===cases[i].label.replace(/\s/g,'')
  })
}
function statusLabel(r){
  if(r.state==='saved'){
    if(r.publication==='closed')return '登録済み・アーカイブ公開済み・予定終了済み'
    if(r.publication==='published')return '登録済み・アーカイブ公開済み・予定終了を確認中'
    return '登録済み・アーカイブ公開と予定終了は未確認'
  }
  if(r.state==='queued')return '受付済み・登録を確認中'
  if(r.state==='held')return '保留中・受付内容を確認してください'
  if(r.state==='preview')return '確認案のままです。送信の確定は未確認です。'
  return '登録結果が不明です。再送せず受付を照会してください。'
}

export function attachDayCompletion(config){
  const {date,cases}=config
  if(!/^\d{6}$/.test(date)||!Array.isArray(cases))return
  if(document.getElementById('day-complete')||document.body.dataset.shareView||
     document.body.dataset.sharePageDate!==date||!location.pathname.match(new RegExp('/share/'+date+'/(index\\.html)?$')))return
  const key='field33:receipt:'+date
  const launch=button('全件完了',open)
  launch.id='day-complete'
  launch.setAttribute('aria-haspopup','dialog')
  const style=el('link')
  style.rel='stylesheet'
  style.href=new URL('./day-completion.css?v=20261222-report-r1',import.meta.url).href
  document.head.append(style)
  // The themed sticky header replaces the legacy clearance link asynchronously.
  function place(){
    const tabs=document.querySelector('.field-nav .field-tabs')
    const target=tabs||document.querySelector('[data-daily-clearance]')
    if(target&&launch.parentNode!==target)target.append(launch)
    return !!tabs
  }
  if(!place()){
    const observer=new MutationObserver(()=>{if(place())observer.disconnect()})
    observer.observe(document.body,{childList:true})
  }

  const modal=el('dialog'),heading=el('h2'),head=el('div','','report-head')
  modal.id='day-report'
  heading.id='report-title'
  modal.setAttribute('aria-labelledby',heading.id)
  const list=el('div','','report-list'),footer=el('div','','report-actions')
  const msg=el('p','','report-feedback'),buttons=el('div','','report-buttons')
  msg.setAttribute('role','status')
  const close=button('閉じる',()=>modal.close())
  head.append(heading,close)
  footer.append(msg,buttons)
  modal.append(head,list,footer)
  document.body.append(modal)
  const choices=cases.map(()=>({status:'done',reason:''}))
  let rows,review,receipt,busy=false,timer
  const title=iso(date)+'　'+cases.length+'件'
  async function read(){
    const r=await journal(key)??JSON.parse(localStorage.getItem(key))
    if(r===null)return null
    requireMatch(r?.date===date&&uuid(r.id),'受付番号を確認できません。再送は控えてください。')
    return r
  }
  async function save(r){
    const check=await journal(key,r)
    requireMatch(check?.id===r.id&&check.date===date&&check.state===r.state,'受付番号を保存できません。')
  }
  function pinPanel(){
    if(sessionStorage.getItem(sessionKey))return
    const input=el('input')
    input.type='password';input.inputMode='numeric';input.autocomplete='off';input.maxLength=16
    input.placeholder='いっぱつちゃんの暗証番号'
    input.setAttribute('aria-label',input.placeholder)
    buttons.prepend(input)
  }
  async function login(){
    if(sessionStorage.getItem(sessionKey))return
    const pin=buttons.querySelector('input')
    requireMatch(pin?.value,'暗証番号を入力してください。')
    const value=pin.value
    pin.value=''
    const {token}=await api('login',{pin:value})
    requireMatch(typeof token==='string'&&token.length===72,'暗証番号を確認してください。')
    store(sessionStorage,sessionKey,token)
  }
  modal.oncancel=e=>{if(busy)e.preventDefault()}
  modal.onclose=()=>{clearTimeout(timer);buttons.replaceChildren();review=null}
  async function run(text,fn){
    if(busy)return
    busy=true
    clearTimeout(timer)
    list.inert=buttons.inert=close.disabled=true
    msg.textContent=text
    try{
      await fn()
    }catch(e){
      const detail=e instanceof TypeError||e.name==='TimeoutError'?'通信できませんでした。':e.message
      if(receipt){
        showReceipt()
        msg.textContent=detail+' 再送せず、受付を照会してください。'
      }else{
        review=null
        if(rows)edit()
        else buttons.replaceChildren(button('読み直す',open))
        msg.textContent=detail
      }
    }finally{
      list.inert=buttons.inert=close.disabled=busy=false
    }
  }
  function open(){
    if(busy)return
    if(!modal.open)modal.showModal()
    heading.textContent=title
    list.replaceChildren();buttons.replaceChildren()
    rows=null
    return run('保存済み台帳を確認中…',async()=>{
      receipt=await read()
      if(receipt){showReceipt();return}
      rows=await snapshot(config)
      edit()
    })
  }
  function showRows(locked){
    list.replaceChildren()
    rows.forEach((p,i)=>{
      const choice=choices[i],card=el('section'),label=el('strong',(i+1)+'. '+p.entry.label)
      const meta=el('div',p.entry.cs+'　'+(p.revision?'保存台帳 版'+p.revision:'台帳未保存'),'report-meta')
      card.append(label,meta)
      if(p.document)activity(card,p,'daily')
      if(locked)card.append(el('b',choice.status==='done'?'完了':'未完了　'+choice.reason.trim()))
      else{
        const select=el('select')
        select.setAttribute('aria-label',p.entry.label+' の結果')
        select.add(new Option('完了','done'));select.add(new Option('未完了','remain'))
        select.value=choice.status
        const reason=el('input')
        reason.maxLength=120;reason.value=choice.reason;reason.placeholder='未完了の理由'
        reason.setAttribute('aria-label',p.entry.label+' の未完了理由')
        reason.hidden=choice.status==='done'
        reason.oninput=()=>{choice.reason=reason.value}
        select.onchange=()=>{choice.status=select.value;reason.hidden=choice.status==='done';if(!reason.hidden)reason.focus()}
        card.append(select,reason)
      }
      list.append(card)
    })
    list.scrollTop=0
  }
  function edit(){
    review=null
    heading.textContent=title
    showRows(false)
    msg.textContent='未完了の現場だけ結果と理由を変更してください。'
    buttons.replaceChildren(button('報告内容を確認',prepare,'primary'))
    pinPanel()
  }
  function collect(){
    return rows.map(({entry,revision},i)=>{
      const {status,reason}=choices[i]
      requireMatch(status==='remain'?reason.trim():revision>0,entry.label+
        (status==='remain'?' の未完了理由を入力してください。':' の台帳を先に保存してください。'))
      return {number:entry.cs,binding:entry.binding,revision,status,reason:status==='remain'?reason.trim():''}
    })
  }
  async function recheck(){
    const fresh=await snapshot(config)
    if(fresh.some((p,i)=>p.revision!==rows[i].revision)){
      rows=fresh
      throw Error('台帳が更新されました。最新の内容を確認し直してください。')
    }
    requireMatch(!await read(),'別の画面で受付されています。閉じて受付を確認してください。')
  }
  function prepare(){
    return run('予定と台帳を照合中…',async()=>{
      const sites=collect()
      await login()
      await recheck()
      const result=await api('fieldReport',{date:iso(date),sites})
      requireMatch(proposalMatches(result,iso(date),sites,cases),'予定と確認案が違います。日別を更新してください。')
      review={id:result.proposal,sites}
      const done=sites.filter(s=>s.status==='done').length
      showRows(true)
      msg.textContent='完了 '+done+'件　未完了 '+(sites.length-done)+'件　まだ送信していません。'
      const send=button('この内容で送信',submit,'primary')
      // A second tap on preview must never land on a just-created send button.
      send.disabled=true
      buttons.replaceChildren(button('内容を直す',edit),send)
      setTimeout(()=>{send.disabled=false},650)
    })
  }
  function submit(){
    if(!review||receipt||busy)return
    return run('送信前の最終確認中…',async()=>{
      requireMatch(navigator.locks,'二重送信を防ぐため、対応ブラウザで開いてください。')
      await navigator.locks.request(key,async()=>{
        await recheck()
        requireMatch(review&&JSON.stringify(collect())===JSON.stringify(review.sites),'報告内容を再確認してください。')
        requireMatch(navigator.onLine&&sessionStorage.getItem(sessionKey),'接続と暗証番号を確認してください。')
        const r={date,id:review.id,state:'unknown'}
        await save(r)
        receipt=r
        review=null
        await progress(true)
      })
    })
  }
  function showReceipt(){
    clearTimeout(timer)
    launch.textContent='受付確認'
    list.replaceChildren(el('strong',statusLabel(receipt)),el('p','受付番号　'+receipt.id))
    if(receipt.message)list.append(el('p',receipt.message))
    msg.textContent=''
    buttons.replaceChildren()
    if(receipt.state==='saved'&&receipt.publication==='closed')return
    buttons.append(button('受付結果を確認',poll,'primary'))
    pinPanel()
  }
  function poll(){return run('受付を照会中…',()=>progress(false))}
  async function progress(apply){
    await login()
    const {id}=receipt
    let result
    try{result=await api(apply?'apply':'status',{id})}
    catch(e){
      if(apply||!e.status||e.status===401)throw e
      result=await api('fieldReceipt',{id})
    }
    requireMatch(result.workflow_kind==='completion'&&(!result.id||result.id===id),'受付の種類か番号を確認できません。')
    const latest=await read()
    requireMatch(latest?.id===id,'受付番号が変わりました。再確認してください。')
    receipt=latest.publication==='closed'||(latest.state==='saved'&&result.state!=='saved')?latest:{date,id,state:result.state,publication:result.publication||''}
    await save(receipt)
    receipt={...receipt,message:result.message}
    showReceipt()
    if(!result.history&&!result.dispatch_failed&&!result.awaiting_dispatch&&(receipt.state==='queued'||receipt.state==='saved'&&receipt.publication!=='closed')){
      timer=setTimeout(()=>{if(modal.open&&!document.hidden)poll()},12000)
    }
  }
  read().then(r=>{if(r)launch.textContent='受付確認'}).catch(()=>{/* Opening fails closed. */})
}
