import {documentDesignNumber} from './design-number.mjs?v=20261203-cut-details-r1';
import {projectUI} from './native-adapter.mjs?v=20261203-cut-details-r1';
import {quantityTotal} from './quantity-format.mjs?v=20261203-cut-details-r1';
import {quantityLabel,quantityUnit} from './quantity-kinds.mjs?v=20261203-cut-details-r1';
import {sectionActive} from './special-summary.mjs?v=20261203-cut-details-r1';

const codes = [...['E','N'].flatMap(k => [10,20,30,40,50,60].map(n => k+n)), 'TK','TR','SB'];
const columns = [...codes,'transport','guard','photos'];
const axis = [348,393,438,483,528,573,618,663,708,753,798,843,888,933,978,1113,1158,1204];
const profiles = {
  '6399': {
    sha:'33a603093f696f2282e62b08ff9deada79b045c7abe8e61e050f48984c53d952',
    rows:[
      {number:'51403607',photo:0,y:432,baseline:'90c61c4a1a254aca4081c8d447970a488ffb9e07069e1e489957acbeea8da805'},
      {number:'51403609',photo:10,y:482,baseline:'745e8e9d4479d4517dbef3ab10fa165b6ca98bee32d02e366833f928c7bfb43e'},
      {number:'51403612',photo:6,y:532,baseline:'134519fa114fc0c857bbe69dddca83d4f38d6d6063c040aba22634b0895ddaaa'},
      {number:'51403719',photo:10,y:582,baseline:'fdacf7f684896403398f5328da3076322c93beb8bd60d817ea4681a6f92a9d8b'},
      {number:'51403721',photo:9,y:632,baseline:'53df0bf9673fc5710643dcf327af315c1c92cb4d3104b2481ea108bae7683c35',
        sourceCorrections:{N20:{printed:14,confirmed:4}}},
    ],
    total:1073, dx:0
  },
  '6349': {
    sha: '3d0eef82fb767f78fb9c9370df7cac04df6d753b1b8de314e65e611c5353253f',
    rows: [
      {number:'51406421',photo:4,y:426,baseline:'f85374c39b0f0a918dc0341d17d55d5f2b2ae56c232072767ed6375758cf4524'},
      {number:'51406563',photo:1,y:476,baseline:'edb3ef1f6bbfcfadd7ebd8871c49faaa75858e387d9154472c1080fb830275ea'},
    ],
    total:1068, dx:2
  },
  '6353': {
    sha: '3e61c1297c709d45817d70e31d7d8d9cdcad94ddacdaf4472de49e6a27200327',
    rows: [
      {number:'51404275',photo:2,y:428,baseline:'09504a01565a01e76e930cebed2a522bb6d357af272918d0ab731adc54310bb0'},
      {number:'51404280',photo:1,y:478,baseline:'82ca9a2961bf3e96d543e7da14f22e4ec7f3e9caffbbcbf7d354addde0147ba0'},
    ],
    total:1069, dx:2
  },
  '6370': {
    sha: '72b28cc927752e7e3605ed6dd61917fbc5c52b50ebf32a5d86f100291f966d9c',
    rows: [
      {number:'51405969',photo:4,y:428,baseline:'470a660d97daf97a97b23447d247b67d76099f82bc27cdd0cfe21b29939366d4'},
      {number:'51405970',photo:7,y:478,baseline:'2950c9c98c4be4765af1a51bf9fa243db431e5b3f1fc3ab648046db8ac305406'},
      {number:'51405974',photo:4,y:528,baseline:'6446243668d2e73aa7c169eea15fdc39bf69197df72c00258d9697f452a2dcfc'},
    ],
    total:1070, dx:2
  },
  '6386': {
    sha: '01569b4ec75dbd83993caa03b245bbd7e2c05dd2f012778f55178278680cb76f',
    rows: [
      {number:'51402264',photo:1,y:430,baseline:'9b42a6163fedb2326cf79dc02dc003bd209fcb19683ca7cb4bc8e414c15bde39'},
      {number:'51402267',photo:8,y:480,baseline:'6d0c96b7fedfd8d21264213f9550edb5991f6ab94d07f21084438a0d4215dd97'},
      {number:'51402365',photo:4,y:530,baseline:'566ebabc7810c4b5eae95f28c79a368fd28183bcddd0fd060d348ea0830f68c7'},
      {number:'51402368',photo:5,y:580,baseline:'a6eb4e532de8dcc77fabbf81c261f42cdb83947e498b4311241f5ff565a6fdd1'},
      {number:'51405446',photo:5,y:630,baseline:'6db46f34c16f42eade1fabfe1f31e2443aa7bd1848c4bccf1f782aef605ceb84'},
      {number:'51405448',photo:4,y:680,baseline:'0dc3ff5dfb087b5e482889d8dd3e27d0af4f653ebf4661ce5f06e4ae1af077c5'},
      {number:'51410334',photo:3,y:730,baseline:'3a6e04e79a185c34a3783be5b7a48003061d610981c6d519cffa3a48bce3545a'},
    ],
    total:1071, dx:4
  },
  '6400': {
    sha: 'ebb208a164def140c3689368ef5a54c00b2dfef4637d25a096c2439328442773',
    rows: [{number:'51410423', photo:35, y:430, baseline:'2a6b4e33b4735f71ba3e79fb202c126d77e1f371bbec8c9c682e74fe9e55e2fd'}], total:1071, dx:0
  },
  '6373': {
    sha: '1e822d5469f33847fb3d1b0880d23c365179ba70c10ec5a4174569c11b4b704a',
    rows: [
      {number:'51403130', photo:23, y:425, baseline:'ea284ad96a3feda4d7323b38f61cef5daf036e6e314e4b771d56aae362f74202'},
      {number:'51410424', photo:5, y:475, baseline:'b590b3f2f559ad261eb0710468530e563bf2cbd7453970ced78d08fff1616f55'},
    ], total:1067, dx:2
  }
};
const count = n => Number.isSafeInteger(n) && n>=0 && n<=1000000;
const dayPattern = /^\d{6}$/;
const caseNumber = v => String(v??'').replace(/[ \u3000]/g,'');
const dateLabel = day => Number(day.slice(2,4))+'/'+Number(day.slice(4,6));
const refKey = p => dayPattern.test(p?.date??'') && /^\d{1,3}$/.test(String(p?.no??'')) && Number(p.no)>0
  ? p.date+':'+Number(p.no) : null;

function branchPhotos(document) {
  const refs = new Set();
  for (const code of codes.filter(code => code.startsWith('E'))) {
    if (!sectionActive(document,code)) continue;
    for (const row of document.cuts?.[code]??[]) {
      const reference = refKey(row);
      if (!reference) throw Error('枝切りの写真番号が未確認です。');
      refs.add(reference);
    }
  }
  return refs.size;
}

export function savedSubmissionRow(document, revision, {records, photos}={}) {
  if (document?.schema!=='ippatsu-photo-ledger/v2' || document.id!==document.case?.case_id ||
      !Number.isSafeInteger(revision) || revision<1 || !dayPattern.test(document.case.work_date??'')) {
    throw Error('作業日と保存台帳の版を確認してください。');
  }
  const ui = document.ledger_ui_v3;
  if (!records) {
    if (ui?.revision!==revision) throw Error('保存台帳の版が一致しません。');
    const result = projectUI(ui,document.case.original_planned,document.id,{mode:'read'});
    if (result.readErrors?.length || result.legacyWarnings?.length) throw Error('台帳の数量に未確認の項目があります。');
    records = result.records;
  }
  const design = documentDesignNumber(document);
  const number = caseNumber(document.case.management_no);
  if (!design || !/^\d{8}$/.test(number)) throw Error('設計番号と管理番号を確認してください。');
  const clearance = ui && Object.hasOwn(ui,'clearanceM') ? ui.clearanceM : document.clearanceM;
  if (typeof clearance!=='number'||!Number.isFinite(clearance)||clearance<0) throw Error('保存台帳の離隔を確認してください。');
  const initial = {}, final = {};
  for (const code of codes) {
    const matches = records.filter(item=>item.code===code);
    if (matches.length!==1) throw Error(code+'の施工数量を確認してください。');
    const record = matches[0], end = quantityTotal(record);
    if (!count(record.initial) || record.initial!==document.case.original_planned?.[code] || !count(end)) {
      throw Error(code+'の付託基準または施工数量が未確認です。');
    }
    initial[code] = record.initial;
    final[code] = end;
  }
  const photosForBranch = photos??branchPhotos(document);
  if (!count(photosForBranch) || (photosForBranch===0 && codes.some(code=>code.startsWith('E')&&final[code]>0))) {
    throw Error('枝切りの写真枚数を確認してください。');
  }
  return {design,number,revision,day:document.case.work_date,episode:document.case.episode_no,
    initial,final,photos:photosForBranch,clearance};
}

export function validateRows(design, rows) {
  const profile = profiles[design];
  if (!profile) throw Error('この設計番号の原本レイアウトは未確認です。');
  if (rows.length!==profile.rows.length || new Set(rows.map(row=>row.number)).size!==rows.length ||
      profile.rows.some(item=>!rows.some(row=>row.number===item.number&&row.design===design))) {
    throw Error('付託の全径間の保存台帳がそろってから作成してください。');
  }
  return profile;
}

export function submissionEdits(design, rows, confirmed={}) {
  const profile = validateRows(design,rows), edits = [], totals = {}, originalTotals = {};
  for (const position of profile.rows) {
    const row = rows.find(item=>item.number===position.number), extra = confirmed[row.number]??{};
    const values = {...row.final,...(extra.quantities??{}), photos:extra.photos??row.photos};
    for (const field of ['transport','guard']) if (extra[field]!==undefined) values[field]=extra[field];
    // The paper may still show a value corrected when the order was accepted.
    const before = {...row.initial, photos:position.photo};
    for (const [code, correction] of Object.entries(position.sourceCorrections??{})) {
      before[code] = correction.printed;
    }
    const dates = extra.workDates??[dateLabel(row.day)];
    if (!Array.isArray(dates) || dates.length<1 || dates.length>3 || !dates.every(d=>/^(?:[1-9]|1[0-2])\/(?:[1-9]|[12]\d|3[01])$/.test(d))) {
      throw Error('伐採日は月/日で3日分まで入力してください。');
    }
    const clearance = extra.clearance??row.clearance;
    if (typeof clearance!=='number'||!Number.isFinite(clearance)||clearance<0||clearance>99.9) throw Error('離隔を確認してください。');
    for (const [i,field] of columns.entries()) {
      const value = values[field];
      if (value===undefined) continue;
      if (!count(value)) throw Error('提出用数量・写真枚数は0以上の整数にしてください。');
      totals[field] = (totals[field]??0)+value;
      originalTotals[field] = (originalTotals[field]??0)+(before[field]??0);
      if (value!==before[field]) edits.push({x:axis[i]+profile.dx,y:position.y,value,old:before[field]||null});
    }
    edits.push({x:302+profile.dx,y:position.y,dates},{x:1572,y:position.y,value:clearance.toFixed(1)});
  }
  for (const [i,field] of columns.entries()) {
    if ((totals[field]??0)!==(originalTotals[field]??0)) {
      edits.push({x:axis[i]+profile.dx,y:profile.total,value:totals[field]??0,old:originalTotals[field]||null,total:true});
    }
  }
  return edits;
}

async function originalHash(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
}

async function verifyBaseline(profile, rows) {
  for (const row of rows) {
    const position = profile.rows.find(position=>position.number===row.number);
    const serialized = codes.map(code=>row.initial[code]).join(',');
    if (await originalHash(new TextEncoder().encode(serialized)) !== position.baseline ||
        Object.entries(position.sourceCorrections??{}).some(([code, correction])=>row.initial[code]!==correction.confirmed)) {
      throw Error(row.number+' の元数量が確認済みの付託原本と異なります。');
    }
  }
}

export async function buildSubmissionPdf(pdfLib, bytes, design, rows, confirmed={}) {
  const profile = validateRows(design,rows);
  if (await originalHash(bytes)!==profile.sha) throw Error('共有HDDの付託原本と一致しません。設計番号と原本の版を確認してください。');
  await verifyBaseline(profile, rows);
  const doc = await pdfLib.PDFDocument.load(bytes);
  if (doc.getPageCount()!==1) throw Error('原本のページ数を確認してください。');
  const page = doc.getPage(0);
  const {angle}=page.getRotation();
  const box=page.getCropBox();
  const width=angle%180 ? box.height : box.width, height=angle%180 ? box.width : box.height;
  if (Math.abs(width/height-1651/1166)>.003 || ![0,90,180,270].includes(angle)) throw Error('付託原本の向きが異なります。');
  const position=(px,py,shift=0)=>{
    const sx=px*width/1651+shift,sy=height-py*height/1166;
    const [x,y]=angle===90 ? [box.width-sy,sx] : angle===180 ? [box.width-sx,box.height-sy] :
      angle===270 ? [sy,box.height-sx] : [sx,sy];
    return {x:x+box.x,y:y+box.y};
  };
  const font = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
  const red = pdfLib.rgb(.76,0,.06);
  const text = (value, px, py, size=9) => {
    const label = String(value);
    page.drawText(label,{...position(px,py,-font.widthOfTextAtSize(label,size)/2),rotate:pdfLib.degrees(angle),size,color:red,font});
  };
  for (const entry of submissionEdits(design,rows,confirmed)) {
    if (entry.dates) {
      entry.dates.forEach((date,i)=>text(date,entry.x,entry.y-9+i*12,6.5));
      continue;
    }
    if (entry.old !== null && entry.old !== undefined) {
      const oldWidth = Math.min(13, 4 + String(entry.old).length * 3);
      page.drawLine({start:position(entry.x-oldWidth,entry.y),end:position(entry.x+oldWidth,entry.y),color:red,thickness:.55});
      // Changed totals use the space directly below their column. In a detail
      // row, the right corner keeps the red digits away from the old baseline.
      const x = entry.total ? entry.x : entry.x + 9;
      const y = entry.y + (entry.total ? 38 : 19);
      text(entry.value,x,y,7);
    } else {
      text(entry.value,entry.x,entry.y+4,entry.total?8:9);
    }
  }
  return doc.save();
}

let library;
function pdfLibrary() {
  return library??=new Promise((resolve,reject)=>{
    const script = document.createElement('script');
    script.src=new URL('./vendor/pdf-lib-1.17.1.min.js',import.meta.url);
    script.onload=()=>window.PDFLib ? resolve(window.PDFLib) : reject(Error('PDF作成機能を読み込めません。'));
    script.onerror=()=>{library=null; reject(Error('PDF作成機能を読み込めません。'));};
    document.head.append(script);
  });
}

const el = (tag, text) => {const node=document.createElement(tag);if(text)node.textContent=text;return node;};
function download(bytes, name) {
  const href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const link=el('a');link.href=href;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}
export function attachSubmissionButton(container, design, loadRows) {
  if (!profiles[design]) return;
  const button=el('button','提出用付託PDFを作成');
  button.type='button';button.className='button';button.dataset.futakuSubmission='true';container.append(button);
  button.addEventListener('click',async ()=>{
    if (button.disabled) return;
    button.disabled=true;
    const dialog=el('dialog'), title=el('h2','提出用付託 B'+design), status=el('p','保存済み台帳を照合中です。');
    dialog.setAttribute('aria-label',title.textContent);
    status.setAttribute('role','status');
    const form=el('form'), close=el('button','閉じる');
    close.type='button';close.onclick=()=>dialog.close();
    dialog.append(title,status,form,close);document.body.append(dialog);dialog.showModal();
    dialog.addEventListener('close',()=>{dialog.remove();button.disabled=false;},{once:true});
    try {
      const rows=await loadRows();
      await verifyBaseline(validateRows(design,rows),rows);
      status.textContent='共有HDDから元の B'+design+'.pdf を選んでください。保存台帳との差分を赤字で入れます。';
      const input=el('input');
      input.type='file';input.accept='application/pdf,.pdf';input.required=true;input.setAttribute('aria-label','共有HDDの付託原本PDF');
      form.append(input);
      const inputs=[];
      for (const row of rows) {
        const group=el('fieldset'), legend=el('legend',row.number+'・台帳版 '+row.revision);
        group.append(legend,el('p','枝切り写真 '+row.photos+'枚・離隔 '+row.clearance+'m'));
        const corrections = profiles[design].rows.find(position=>position.number===row.number).sourceCorrections;
        if (corrections) {
          group.append(el('p',Object.entries(corrections).map(([code, {printed, confirmed}])=>
            '原票の訂正 '+quantityLabel(code)+' '+printed+' → '+confirmed+quantityUnit(code)).join('、')));
        }
        const changes=codes.filter(code=>row.initial[code]!==row.final[code]);
        if (changes.length) group.append(el('p',changes.map(code=>quantityLabel(code)+' '+row.initial[code]+' → '+row.final[code]+quantityUnit(code)).join('、')));
        const fields={};
        for (const [key,label,value] of [['workDates','伐採日（月/日、複数は空白区切り）',dateLabel(row.day)],
          ['transport','運搬（回）',''],['guard','ガードマン（人日）',''],['photos','枝切り写真（枚）',row.photos],
          ['TK','竹（提出用・本）',row.final.TK]]) {
          const field=el('input');field.type=key==='workDates'?'text':'number';field.value=value;
          if (field.type==='number') {field.min=0;field.step=1;}
          field.required = key==='workDates' || key==='photos' || key==='TK';
          const wrapper=el('label',label+' ');wrapper.append(field);group.append(wrapper,el('br'));fields[key]=field;
        }
        inputs.push({row,fields});form.append(group);
      }
      const submit=el('button','PDFをダウンロード');submit.type='submit';form.append(submit);
      form.onsubmit=async event=>{
        event.preventDefault();submit.disabled=true;
        try {
          const rowsNow=await loadRows();
          if (JSON.stringify(rows)!==JSON.stringify(rowsNow)) throw Error('台帳が更新されました。画面を開き直して再確認してください。');
          const confirmed=Object.fromEntries(inputs.map(({row,fields})=>[row.number,{
            workDates:fields.workDates.value.trim().split(/\s+/),
            ...(fields.transport.value!==''?{transport:Number(fields.transport.value)}:{}),
            ...(fields.guard.value!==''?{guard:Number(fields.guard.value)}:{}),
            photos:Number(fields.photos.value),quantities:{TK:Number(fields.TK.value)}
          }]));
          const bytes=await buildSubmissionPdf(await pdfLibrary(),await input.files[0].arrayBuffer(),design,rows,confirmed);
          download(bytes,'B'+design+'_施工後提出用.pdf');status.textContent='提出用PDFを作成しました。';
        } catch(error) {status.textContent=error.message;}
        finally {submit.disabled=false;}
      };
    } catch(error) {status.textContent=error.message;}
  });
}
export async function archivedSubmissionRows(design, cases, fetcher=fetch) {
  const selected=cases.filter(item=>item.design_key===design&&item.completion_status==='completed');
  const dates=[...new Set(selected.map(item=>item.date))];
  if (!dates.every(day=>dayPattern.test(day))) throw Error('アーカイブの作業日を確認してください。');
  const groups = await Promise.all(dates.map(async day=>{
    const response=await fetcher('https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/photo-ledger-v2?date='+day,{cache:'no-store'});
    if (!response.ok) throw Error('保存台帳を取得できません。');
    const {items}=await response.json();
    if (!Array.isArray(items)) throw Error('保存台帳の応答を確認してください。');
    return selected.filter(item=>item.date===day).map(item=>{
      const matching=items.filter(row=>row.case_id===row.document?.id &&
        caseNumber(row.document?.case?.management_no)===item.management_no &&
        Number(row.document?.case?.episode_no)===Number(item.episode) &&
        row.revision===Number(item.revision) && row.document?.case?.work_date===day);
      if (matching.length!==1) throw Error(item.management_no+' のアーカイブと同じ保存版の台帳を取得できません。');
      return savedSubmissionRow(matching[0].document,matching[0].revision);
    });
  }));
  return groups.flat();
}

export async function completeDailySubmissionRows(design, current, fetcher=fetch) {
  const profile = profiles[design];
  if (!profile || current.length===profile.rows.length) return current;
  const missing = new Set(profile.rows.map(position=>position.number));
  for (const row of current) missing.delete(row.number);
  const response = await fetcher(new URL('../archive/archive-v2-r1/catalog.json',import.meta.url),{cache:'no-store'});
  if (!response.ok) throw Error('別日に施工した径間の完了アーカイブを取得できません。');
  const {cases} = await response.json();
  const remaining = await archivedSubmissionRows(design,cases.filter(item=>missing.has(item.management_no)),fetcher);
  return [...current,...remaining];
}
