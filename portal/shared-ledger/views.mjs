import('../assets/appearance/portal.mjs?v=261216a').catch(() => {});
import {documentDesignNumber} from './design-number.mjs?v=20261216-photo-basis-r1';
import {attachSubmissionButton,completeDailySubmissionRows,savedSubmissionRow} from './futaku-submission.mjs?v=20261216-photo-basis-r1';
import {resolveLocation} from './oaza-location.mjs?v=20261216-photo-basis-r1';
import {attachEntranceLinks} from './daily-entrance.mjs?v=20261216-photo-basis-r1';
import {attachCorrectionEditor} from './correction-editor.mjs?v=20261216-photo-basis-r1';
const assetVersion=new URL(import.meta.url).searchParams.get('v')||'';
import {config} from './config.mjs?v=20261216-photo-basis-r1';
import {loadDay,applyCard,CODES} from './read-model.mjs?v=20261222-bush-r1';
import {normalizeProjection} from './ledger-view-model.mjs?v=20261222-bush-r1';
import {renderProjection} from './ledger-view-render.mjs?v=20261222-bush-r1';
let refreshNumber=0,published;
function submissionDesign(document) {
  try { return documentDesignNumber(document); } catch { return null; }
}
async function snapshot(){try{return (await loadDay()).map(normalizeProjection);}catch(error){return config.cases.map(entry=>({entry,error:error.message,records:CODES.map(code=>({code,initial:entry.base[code],mode:'unchanged',revised:null,additional:0})),message:error.message+'。付託基準を表示',revision:null,document:null,photos:{states:{},branchCount:0}}));}}
async function publishedSource(){if(!published){const response=await fetch('../index.html',{cache:'no-store'});if(!response.ok)throw Error('共有ページの現場条件を読み取れません');published=new DOMParser().parseFromString(await response.text(),'text/html');}return published;}
function metadata(source,entry){const card=source.querySelector('article[data-management-no-key="'+entry.cs+'"]');if(!card)throw Error('共有カードの対象を確認できません');const summary=card.querySelector('.instr-summary');if(!summary)throw Error('現場条件を確認できません');return {conditions:document.importNode(summary,true),notes:[...card.querySelectorAll('.instr-note')].map(x=>document.importNode(x,true)),mapLink:card.querySelector('a.btn-map')?.href};}
function content(){let root=document.querySelector('#content');if(!root){root=document.createElement('div');root.id='content';const main=document.querySelector('main');main.querySelectorAll('.view-help,.scroll,#warnings').forEach(x=>x.remove());main.append(root);}return root;}
async function refresh(){if(document.querySelector('[data-base-correction-pending="true"]'))return;const sequence=++refreshNumber,mode=document.body.dataset.shareView;try{const ps=await snapshot();if(sequence!==refreshNumber)return;if(!mode){for(const p of ps){const card=document.querySelector('article[data-management-no-key="'+p.entry.cs+'"]');if(card)applyCard(card,p);}}else{const source=await publishedSource();if(sequence!==refreshNumber)return;const root=content();root.replaceChildren();document.querySelector('#error')?.replaceChildren();document.querySelector('h1').textContent='20'+config.date.slice(0,2)+'/'+config.date.slice(2,4)+'/'+config.date.slice(4)+' '+(mode==='daily'?'日次離隔表':'指示書');if(mode==='instructions'){const cs=new URLSearchParams(location.search).get('management_no'),p=ps.find(x=>x.entry.cs===cs);if(!p)throw Error('対象径間がありません');renderProjection(root,p,{mode,date:config.date,...metadata(source,p.entry)});attachCorrectionEditor(root,p,{api:config.api,refresh});const link=document.querySelector('#ledger-input-top');if(link)link.href='../../../portal/shared-ledger/input.html?date='+config.date+'&management_no='+cs+'&ui='+encodeURIComponent(assetVersion);}else for(const p of ps){
  const section=renderProjection(root,p,{mode:'daily',date:config.date,showLocation:true,...metadata(source,p.entry)});
  const design = submissionDesign(p.document);
  if (design && p.revision > 0 && !p.error) {
    attachSubmissionButton(section.querySelector('nav')??section, design, async ()=>
      completeDailySubmissionRows(design,(await snapshot()).filter(item=>submissionDesign(item.document)===design).map(item=>{
        if (item.error || item.readErrors?.length || item.legacyWarnings?.length) throw Error('保存台帳の数量を確認してください。');
        return savedSubmissionRow(item.document,item.revision,{records:item.records});
      }))
    );
  }
  const card=source.querySelector('article[data-management-no-key="'+p.entry.cs+'"]');
  void resolveLocation(card,source).then(location=>{
    section.querySelector('[data-oaza-location]').textContent=location;
  });
}}document.documentElement.dataset.savedLedgerReady='true';}catch(error){if(sequence!==refreshNumber)return;document.querySelector('#error')?.replaceChildren(document.createTextNode(error.message));document.documentElement.dataset.savedLedgerReady='error';}}
attachEntranceLinks(config.date);
if (document.body.dataset.sharePageDate === config.date || document.body.dataset.shareView === 'daily') {
  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = new URL('./field-updates.css?v=20261216-photo-basis-r1', import.meta.url).href;
  document.head.append(styles);
}
if (document.body.dataset.sharePageDate === config.date && !document.body.dataset.shareView) {
  // Live day only. Keep the read-only views independent of completion.
  import('./day-completion.mjs?v=20261222-report-r1')
    .then(({attachDayCompletion}) => attachDayCompletion(config))
    .catch(() => console.warn('完了報告を読み込めませんでした。日別を再読込してください。'));
  // Optional and independent of ledger availability.
  import('./report-times.mjs?v=20261216-photo-basis-r1')
    .then(({watchReportTimes}) => watchReportTimes(config))
    .catch(() => {}); // A missing optional module must not block the ledger.
}
await refresh();addEventListener('pageshow',event=>{if(event.persisted)refresh();});addEventListener('focus',()=>refresh());
