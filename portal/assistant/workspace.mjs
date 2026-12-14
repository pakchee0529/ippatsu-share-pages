// Known first-party screens only. No generated HTML, arbitrary selectors, or write calls.
const tools=[
  ["現場と帳票",[["共有ページ","share"],["台帳入力","ledger"],["離隔表","daily"],["指示書・メモ","instructions"],["完了アーカイブ","archive"],["社内カレンダー","calendar"]]],
  ["案件と工程",[["案件管理","cases"],["現調待ち","survey"],["交渉待ち","negotiation"],["付託待ち","entrustment"],["工事待ち","construction"],["返却待ち","returns"]]],
  ["現調と道具",[["現調リスト","sandbox/survey-lists"],["進入口写真","sandbox/entrance"],["ライブカメラ","sandbox/cameras"],["昼休みマップ","sandbox/lunch"],["今日の一枚","sandbox/daily-photo"],["銀行・支店コード","sandbox/bank-code-lookup"],["OJT","ojt"],["砂場の一覧","sandbox"]]]
];
const dateOK=s=>/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const root=new URL("../../",import.meta.url);
export function screenURL(raw,site=root){
  let url;
  try{url=new URL(raw,site);}catch{return null;}
  if(url.origin!==site.origin||url.username||url.password||!url.pathname.startsWith(site.pathname))return null;
  const path=url.pathname.slice(site.pathname.length);
  if(!/^(?:portal\/(?:calendar|archive|survey|negotiation|cases(?:\/detail)?|entrustment|ojt|ledger-v2|sandbox(?:\/(?:survey-lists|bank-code-lookup|cameras|entrance|lunch|daily-photo))?)\/|portal\/shared-ledger\/input\.html|portal\/archive\/\d{6}\/(?:view\.html|saved-forms\/final-ledger-[a-f0-9]{20}\/(?:daily|instructions)\.html)?|share\/\d{6}\/(?:(?:daily|instructions)\/)?)$/.test(path))return null;
  return url.href;
}
function field(doc,selector,value,notify=false){
  const input=doc.querySelector(selector);
  if(!input||input.disabled||!value)return false;
  input.value=String(value).slice(0,input.maxLength>0?input.maxLength:160);
  if(notify)input.dispatchEvent(new doc.defaultView.Event("input",{bubbles:true}));
  return true;
}
const norm=s=>String(s||"").normalize("NFKC").replace(/條/g,"条").replace(/\s|銀行$|支店$/g,"");
function exactOption(doc,list,text){
  const buttons=[...doc.querySelectorAll(list+" button")];
  const found=buttons.filter(b=>[b.querySelector("strong"),b.querySelector("span")].some(el=>el&&norm(el.textContent)===norm(text)));
  if(found.length===1)found[0].click();
  return found.length===1;
}
function prefill(win,tool){
  const doc=win.document;
  const path=win.location.pathname;
  if(!tool)return;
  const {mode,date,end,type,title,person,query,branch}=tool;
  if(path.endsWith("/calendar/")){
    if(mode==="manage")win.openManageModal();
    if(mode==="day"&&dateOK(date)){
      const [y,m]=date.split("-").map(Number);
      win.calendarGetMonth(y,m).then(events=>{
        win.mergeMonthEvents(y,m,events);
        win.openDayModal(date,new win.Date(date+"T12:00:00"));
      }).catch(()=>{if(win.document===doc)document.getElementById("tool-hint").textContent="指定月を再取得できません。カレンダーで対象日を確認してください。";});
    }
    if(mode==="create"&&dateOK(date)&&dateOK(end)&&end>=date){
      win.openAddModal(date);
      field(doc,"#eventDateEnd",end);
      if(["company","absent","day_off","business_trip"].includes(type))field(doc,"#eventType",type);
      field(doc,"#eventTitle",title);
      field(doc,"#eventPerson",person);
    }
    return;
  }
  if(path.endsWith("/sandbox/bank-code-lookup/")&&query){
    field(doc,"#bank",query,true);
    if(exactOption(doc,"#bank-options",query)&&branch&&field(doc,"#branch",branch,true))exactOption(doc,"#branch-options",branch);
  }
  if(path.endsWith("/sandbox/entrance/"))field(doc,"#query",query,true);
  if(mode==="create"&&path.endsWith("/sandbox/lunch/"))field(doc,'input[name="name"]',title);
  if(mode==="create"&&path.endsWith("/sandbox/daily-photo/"))field(doc,"#caption",title);
  if(/\/(cases|survey|negotiation|entrustment)\/$/.test(path)){
    const selector=path.endsWith("/survey/")?"#survey-search-input":"#caseSearch";
    const apply=()=>{
      const input=doc.querySelector(selector);
      if(input&&input.value&&input.value!==query)return;
      field(doc,selector,query,true);
      if(["return_wait","construction_wait"].includes(tool.status))doc.getElementById("status-"+tool.status)?.scrollIntoView();
    };
    apply();
    // Initial HTML may be replaced by a live DB read. Keep user edits if they have already typed.
    const observer=new win.MutationObserver(changes=>{
      if(changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&
        (n.matches("[data-management-no-key]")||n.querySelector("[data-management-no-key]")))))apply();
    });
    observer.observe(doc.body,{childList:true,subtree:true});
    win.setTimeout(()=>observer.disconnect(),12000);
  }
  if(path.endsWith("/daily/")&&/^\d{8}$/.test(query)){
    const focus=()=>{
      const row=[...doc.querySelectorAll("td")].find(el=>el.textContent.trim()===query);
      if(row){(row.closest("article,section")||row).scrollIntoView({block:"start"});return true;}
    };
    if(!focus()){
      const observer=new win.MutationObserver(()=>{if(focus())observer.disconnect();});
      observer.observe(doc.body,{subtree:true,childList:true});
      win.setTimeout(()=>observer.disconnect(),12000);
    }
  }
}

export function workspace({pageDate,ask,allowed,note}){
  const $=id=>document.getElementById(id);
  const menu=$("tool-menu"),sheet=$("tool-sheet"),date=$("tool-date"),launcher=$("tools"),back=$("resume-tool");
  let frame=null,changed=false;
  const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
  function clear(){
    menu.close();sheet.close();frame?.remove();frame=null;back.hidden=true;changed=false;
    $("tool-tab").removeAttribute("href");date.value="";
  }
  function openMenu(){
    if(!date.value)date.value=pageDate||today();
    menu.showModal();
  }
  function open(item){
    const url=screenURL(item.url);
    if(!url)return;
    if(!allowed()){note("テスト中または利用状態を確認中です。本番画面は開きません。");return;}
    if(frame&&changed&&!confirm("作業中の画面を閉じて切り替えますか？ 未保存の入力は失われます。"))return;
    const selected=date.value;
    clear();date.value=selected;
    $("tool-title").textContent=item.label;
    $("tool-tab").href=url;
    $("tool-hint").textContent="読み込み中…";
    frame=document.createElement("iframe");
    const current=frame;
    current.title=item.label;
    current.referrerPolicy="same-origin";
    current.allow="camera 'self'; geolocation 'self'";
    let first=true;
    current.onload=()=>{
      if(current!==frame)return;
      const hint=$("tool-hint");
      hint.textContent="";
      try{
        const win=current.contentWindow;
        if(first&&win.location.href===url){
          prefill(win,item.tool);
          if(item.tool?.mode==="create"){
            changed=true;
            hint.textContent="下書きです。保存前に内容をご確認ください。";
          }
        }
        if(win.location.pathname.endsWith("/portal/assistant/")){clear();return;}
        const dirty=e=>{if(e.isTrusted&&e.target.type!=="search")changed=true;};
        for(const name of ["input","change"])win.document.addEventListener(name,dirty,true);
      }catch{hint.textContent="自動入力できません。画面内で確認してください。";}
      first=false;
    };
    current.src=url;
    sheet.append(current);sheet.showModal();
    back.hidden=false;back.textContent="作業に戻る";
  }
  for(const [heading,items] of tools){
    const group=document.createElement("section"),h=document.createElement("h3");
    h.textContent=heading;group.append(h);
    for(const [label,key] of items){
      const button=document.createElement("button");button.type="button";button.textContent=label;
      button.onclick=()=>{
        const dated=["share","daily","ledger","instructions"].includes(key);
        if(dated&&!dateOK(date.value)){date.focus();date.reportValidity();return;}
        menu.close();
        if(dated){ask(date.value,key==="ledger"?"ledger_input":key,label);return;}
        const filtered=["construction","returns"].includes(key);
        const status=key==="returns"?"return_wait":"construction_wait";
        const path=filtered?"cases/#status-"+status:key+"/"+(key==="sandbox/cameras"?"?v=hourly-3":"");
        open({label,url:new URL("portal/"+path,root).href,tool:{kind:key,status:filtered?status:null}});
      };
      group.append(button);
    }
    $("tool-groups").append(group);
  }
  launcher.onclick=openMenu;
  back.onclick=()=>{if(frame&&allowed())sheet.showModal();};
  $("tool-return").onclick=()=>sheet.close();
  $("tool-close").onclick=()=>menu.close();
  return {open,openMenu,clear,hasChanges:()=>changed};
}
