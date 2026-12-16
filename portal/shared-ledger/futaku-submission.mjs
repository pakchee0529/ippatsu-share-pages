import {documentDesignNumber} from './design-number.mjs?v=20261216-photo-basis-r1';
import {projectUI} from './native-adapter.mjs?v=20261216-photo-basis-r1';
import {quantityTotal} from './quantity-format.mjs?v=20261216-photo-basis-r1';
import {quantityLabel,quantityUnit} from './quantity-kinds.mjs?v=20261216-photo-basis-r1';
import {sectionActive} from './special-summary.mjs?v=20261216-photo-basis-r1';

const codes = [...['E','N'].flatMap(k => [10,20,30,40,50,60].map(n => k+n)), 'TK','TR','SB'];
const columns = [...codes,'transport','guard','photos'];
const axis = [348,393,438,483,528,573,618,663,708,753,798,843,888,933,978,1113,1158,1204];
// Layouts with verified, ascending management-number order. Only the
// page fingerprint, layout geometry and a digest of the full basis are shipped.
const checkedLayouts = {
  '6406': {"sha":"a63d45b7673e5b6d9c896e0cd668ba1601f48a7c8115545d977e72e0d15be82e","dx":-1,"slope":-0.0015,"total":1083,"first":442,"n":7,"proof":"a72bd2bd5fe4d9e846325a5f04beafcc188181cbb37cf4ca1726154b36abeef8"},
  '6407': {"sha":"ff3489cd7ef504b3be3d0aea60f31da647cbbbbd1a43c55cb94e9cf31c3cf94a","dx":0,"slope":-0.0046,"total":1081.5,"first":439,"n":4,"proof":"48cfd9cf225c0fcafb3c36b12090e68f4ccd4e8eddd4fb25fcc2f3448c1d94d8"},
  '6408': {"sha":"444cd4e95b1400af57515b606fcbe6293ce814ff0b460277e89a7b04914b421a","dx":4,"slope":-0.0026,"total":1085,"first":442,"n":5,"proof":"ce0fdfb69251333f53a1274287f0c307b4bceab3137932e0ac30ffd218cc9872"},
  '6409': {"sha":"715bd7166d6dbb98dbfd5aff1e7543ce23752edf8f7b2c135746c3980dd65418","dx":5,"slope":-0.0033,"total":1086,"first":443,"n":3,"proof":"6ad58afcc5690f8fa76266e17e311a5418913091af12023cf4f2e0d36625c725"},
  '6410': {"sha":"9f655bbe49691e72a317f4844f41313ee491f73839ad715edbc43cb3b5b4eb61","dx":3,"slope":-0.005,"total":1082,"first":440,"n":1,"proof":"567cd7f5c040153e25d90bb1a41d1b1992cc708f93b982b57f81d0660ac10da7"},
};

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
  if (!(checkedLayouts[design] && clearance===null) && (typeof clearance!=='number'||!Number.isFinite(clearance)||clearance<0)) throw Error('保存台帳の離隔を確認してください。');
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
    initial,final,photos:photosForBranch,clearance,
    ...(checkedLayouts[design]?{span:String(document.case.span_label??'')}:{}),
  };
}

export function validateRows(design, rows) {
  const layout=checkedLayouts[design];
  if (layout) {
    if (rows.length!==layout.n || rows.some(r=>r.design!==design || !/^\d{8}$/.test(r.number)) ||
        new Set(rows.map(r=>r.number)).size!==layout.n) {
      throw Error('B'+design+' の全'+layout.n+'径間の保存台帳がそろってから作成してください。');
    }
    const ordered=[...rows].sort((a,b)=>Number(a.number)-Number(b.number));
    return {...layout,rows:ordered.map((row,i)=>({
      number:row.number,y:layout.first+i*50,
      // Only these checked originals have a printed count equal to this sum.
      photo:codes.slice(0,6).reduce((total,k)=>total+row.initial[k],0)
    }))};
  }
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
    const unmeasured=profile.proof && clearance===null && extra.blankConfirmed===true;
    if (!unmeasured && (typeof clearance!=='number'||!Number.isFinite(clearance)||clearance<0||clearance>99.9)) throw Error('離隔を確認してください。');
    for (const [i,field] of columns.entries()) {
      const value = values[field];
      if (value===undefined) continue;
      if (!count(value)) throw Error('提出用数量・写真枚数は0以上の整数にしてください。');
      totals[field] = (totals[field]??0)+value;
      originalTotals[field] = (originalTotals[field]??0)+(before[field]??0);
      if (value!==before[field]) edits.push({x:axis[i]+profile.dx,y:position.y,value,old:before[field]||null});
    }
    edits.push({x:302+profile.dx,y:position.y,dates});
    if (!unmeasured) edits.push({x:1572,y:position.y,value:clearance.toFixed(1)});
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
  if (profile.proof) {
    const basis=profile.rows.map(position=>{
      const row=rows.find(r=>r.number===position.number);
      if (!codes.every(code=>count(row.initial[code]) && count(row.final[code]))) throw Error('台帳の数量を確認してください。');
      return [row.number,...codes.map(c=>row.initial[c])].join(',');
    }).join('|');
    if (await originalHash(new TextEncoder().encode(basis))!==profile.proof) {
      throw Error('管理番号または元数量が照合済みの原票と異なります。');
    }
    return;
  }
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
  for (const edit of submissionEdits(design,rows,confirmed)) {
    const entry={...edit};
    if (profile.slope) {
      entry.y+=(entry.x-400)*profile.slope;
      if (entry.total) entry.x-=2;
    }
    if (entry.dates) {
      entry.dates.forEach((date,i)=>text(date,entry.x,entry.y-9+i*12,6.5));
      continue;
    }
    if (entry.old !== null && entry.old !== undefined) {
      const oldWidth = Math.min(13, 4 + String(entry.old).length * 3);
      page.drawLine({start:position(entry.x-oldWidth,entry.y),end:position(entry.x+oldWidth,entry.y),color:red,thickness:.55});
      // Changed totals use the space directly below their column. In a detail
      // row, the right corner keeps the red digits away from the old baseline.
      const x = entry.total ? entry.x : entry.x + (profile.slope && String(entry.value).length>=3 ? 4 : 9);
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
function desktopOrder(container,design) {
  const node=document.querySelector('#shared-ledger-config');
  if(!node || !/^[0-9]{4}$/.test(design))return;
  let day;
  try{day=JSON.parse(node.textContent).date;}catch{return;}
  if(!/^[0-9]{6}$/.test(day))return;
  const button=el('button','PCで最新の付託を開く');
  button.type='button';button.className='button';
  button.title='設定済みのPCで B'+design+' の受付原票を開きます';
  const message=el('span');
  message.setAttribute('role','status');
  button.onclick=()=>{
    const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
    const data=JSON.stringify({type:'open-received/v1',design,day,id});
    const a=el('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.download='B'+design+'_付託確認_'+day+'_'+id+'.json';
    document.body.append(a);
    try{
      a.click();
      message.textContent='設定済みPCの「ダウンロード」に保存すると、いっぱつ写真で開きます。';
    }finally{a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);}
  };
  container.append(button,message);
  return button;
}
export function attachSubmissionButton(container, design, loadRows) {
  const desktop=desktopOrder(container,design);
  if (checkedLayouts[design]) return mountCheckedSheet(container,design,loadRows);
  if (!profiles[design]) return desktop;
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
  const layout=checkedLayouts[design];
  if (layout ? current.length>=layout.n : (!profile || current.length===profile.rows.length)) return current;
  const missing = new Set(profile?.rows.map(position=>position.number)??[]);
  for (const row of current) missing.delete(row.number);
  const response = await fetcher(new URL('../archive/archive-v2-r1/catalog.json',import.meta.url),{cache:'no-store'});
  if (!response.ok) throw Error('別日に施工した径間の完了アーカイブを取得できません。');
  const {cases} = await response.json();
  const remaining = await archivedSubmissionRows(design,cases.filter(item=>layout ? !current.some(row=>row.number===item.management_no) : missing.has(item.management_no)),fetcher);
  return [...current,...remaining];
}

// The reference sheet contains only fields checked against the saved ledger.
// All drawing happens on this device. No uploaded file or generated PDF is sent.
async function referenceSheet(design, rows, values) {
  const layout=validateRows(design,rows);
  await verifyBaseline(layout,rows);
  submissionEdits(design,rows,values);
  const canvas=document.createElement('canvas');
  canvas.width=3368;
  canvas.height=2380;
  const g=canvas.getContext('2d');
  if(!g) throw Error('印刷用の画面を作成できません。');
  g.scale(2,2);
  const ink='#162535',red='#bf1322',soft='#516579',teal='#14645e';
  function fill(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function line(x,y,x2,y2,color='#83929c',width=1) {
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
  }
  function text(label,x,y,size=19,color=ink,bold=false,alignment='center',width=1640) {
    g.fillStyle=color;g.font=(bold?'bold ':'')+size+'px "Yu Gothic UI", Meiryo, sans-serif';
    g.textAlign=alignment;g.textBaseline='middle';g.fillText(String(label),x,y,width);
  }
  fill(0,0,1684,1190,'white');
  text('付託　施工後の変更確認',54,79,35,ink,true,'left');
  text('B'+design,1628,79,36,ink,true,'right');
  text('台帳から再現した確認用　／　原票ではありません',55,132,21,teal,true,'left');
  text('黒字は付託の元数量　　赤字は変更後の数量・記入値',1628,132,20,soft,false,'right');
  const widths=[225,98,...codes.map(()=>55),83,91,84,78];
  const start=54, xs=[start];
  for(const w of widths) xs.push(xs.at(-1)+w);
  const last=xs.at(-1),top=179,body=299,h=86;
  const bottom=body+(rows.length+1)*h;
  fill(start,top,last-start,body-top,'#edf3f4');
  fill(start,bottom-h,last-start,h,'#edf3f4');
  const center=i=>(xs[i]+xs[i+1])/2;
  for(let i=0;i<xs.length;i++){
    const thick=[0,2,8,14,17,21].includes(i);
    line(xs[i],thick||i<=2||i>=14?top:top+46,xs[i],bottom,thick?soft:'#90a2ac',thick?1.6:1);
  }
  for(const y of [top,body,bottom-h,bottom]) line(start,y,last,y,soft,1.7);
  for(let i=1;i<rows.length;i++)line(start,body+i*h,last,body+i*h);
  line(xs[2],top+46,xs[14],top+46);
  text('枝切（本）',(xs[2]+xs[8])/2,top+23,20,ink,true);
  text('根切（本）',(xs[8]+xs[14])/2,top+23,20,ink,true);
  ['10未満','10–20','20–30','30–40','40–50','50以上'].forEach((v,i)=>{
    for(const j of [2+i,8+i]){text(v,center(j),top+73,16,ink,true,'center',50);text('cm',center(j),top+96,15,soft);}
  });
  for(const [i,label,unit] of [[0,'管理番号','径間名'],[1,'伐採日','月/日'],[14,'竹','本'],[15,'つる','箇所'],
    [16,'柴','㎡'],[17,'運搬','回'],[18,'ガードマン','人日'],[19,'枝切写真','枚'],[20,'離隔','m']]){
    text(label,center(i),top+45,18,ink,true,'center',widths[i]-6);
    text(unit,center(i),top+77,17,soft);
  }
  const before={},after={},seen=new Set();
  const cell=(col,mid,old,value)=>{
    if(value===undefined)return;
    const x=center(col);
    if(value===old){if(old)text(old,x,mid,23,ink,true,'center',48);return;}
    if(old){
      text(old,x,mid-17,20,ink,false,'center',46);
      const length=Math.min(22,5+String(old).length*6);
      line(x-length,mid-17,x+length,mid-17,red,2);
    }
    text(value,x,mid+(old?16:0),24,red,true,'center',widths[col]-7);
  };
  layout.rows.forEach((p,i)=>{
    const row=rows.find(r=>r.number===p.number),v=values[p.number];
    const old={...row.initial,photos:p.photo};
    const actual={...row.final,...v.quantities,transport:v.transport,guard:v.guard,photos:v.photos};
    const y=body+h*(i+.5);
    text(row.number,center(0),y-14,21,ink,true);
    text(row.span||'—',center(0),y+15,18,soft,false,'center',211);
    v.workDates.forEach((label,k)=>text(label,center(1),y+22*(k-(v.workDates.length-1)/2),19,red,true));
    columns.forEach((key,j)=>{
      if(actual[key]===undefined)return;
      seen.add(key);
      before[key]=(before[key]??0)+(old[key]??0);
      after[key]=(after[key]??0)+actual[key];
      cell(j+2,y,old[key],actual[key]);
    });
    const clearance=v.clearance??row.clearance;
    if(clearance!==null)text(clearance.toFixed(1),center(20),y,21,red,true);
  });
  text('合計',center(0),bottom-h/2,23,ink,true);
  columns.forEach((key,i)=>{if(seen.has(key))cell(i+2,bottom-h/2,['transport','guard'].includes(key)?undefined:before[key],after[key]);});
  text('原票の注記・実費・交渉欄などは再現対象外です。提出時は原票に重ねたPDFで確認してください。',54,bottom+49,19,soft,false,'left');
  text('運搬・ガードマンは入力済みの値のみ合計しています。空欄は未記入です。',54,bottom+84,18,soft,false,'left');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','B'+design+' 付託の変更確認（画面専用）');
  return canvas;
}

async function guardValues(design,rows) {
  const result={};
  await Promise.all([...new Set(rows.map(r=>r.day))].map(async day=>{
    const response=await fetch('https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/photo-ledger-v2?guard_day='+day,{cache:'no-store'});
    if(!response.ok)throw Error('ガードマン実績を確認できません。通信を確認して開き直してください。');
    const g=await response.json();
    if(g.workDay!==day || !Object.hasOwn(g,'personDays'))throw Error('ガードマンの施工日を確認してください。');
    if(g.personDays===null || g.design!==design)return;
    if(!count(g.personDays) || !rows.some(r=>r.day===day&&r.number===g.managementNo))
      throw Error('ガードマンの割当先を確認してください。');
    result[g.managementNo]=g.personDays;
  }));
  return result;
}

function mountCheckedSheet(container,design,loadRows) {
  const open=el('button','付託を確認・印刷　B'+design);
  open.type='button';open.className='button';open.dataset.futakuSubmission='true';container.append(open);
  open.onclick=async()=>{
    if(open.disabled)return;
    open.disabled=true;
    const d=el('dialog'),title=el('h2','提出用付託　B'+design),message=el('p','原票の元数量と保存台帳を照合中です。');
    const close=el('button','閉じる'),form=el('form'),preview=el('section');
    let href;
    d.setAttribute('aria-label',title.textContent);
    message.setAttribute('role','status');
    close.type='button';close.onclick=()=>d.close();
    d.className='orderProof';
    const style=el('style',[
      'dialog.orderProof{width:min(1020px,96vw);max-width:96vw;max-height:94vh;overflow:auto;padding:18px;border:1px solid #9daeb7;border-radius:14px;background:white;color:#182b3a;text-align:left;box-sizing:border-box}',
      '.orderProof::backdrop{background:#0b253773}.orderProof h2{font-size:21px;margin:4px 0 14px}',
      '.orderProof .bar{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.orderProof .bar :first-child{margin-right:auto}',
      '.orderProof label{display:flex;flex-direction:column;gap:3px;font-size:14px;color:#334b58;max-width:100%}',
      '.orderProof input{min-width:0;max-width:100%;box-sizing:border-box;padding:7px 6px;border:1px solid #92a7b0;border-radius:5px;font:inherit;background:white;color:#102c3a}',
      '.orderProof fieldset{margin:13px 0;padding:12px;min-width:0;background:#f6f9fa;border:1px solid #cfdee2;border-radius:10px}',
      '.orderProof legend{font-weight:700;font-size:16px;color:#165e58}.orderProof p{line-height:1.5;margin:7px 0 12px;font-size:15px;white-space:normal}',
      '.orderProof .values{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(122px,100%),1fr));gap:8px}',
      '.orderProof .values input{width:100%}.orderProof [type=checkbox]{width:20px;height:20px}',
      '.orderProof .foot{position:sticky;bottom:0;background:white;padding:12px 0;border-top:1px solid #cbd8df}',
      '.orderProof button,.orderProof a{display:inline-block;font:inherit;font-size:15px;cursor:pointer;border:1px solid #b1c2c8;color:#164758;background:white;border-radius:8px;padding:10px 14px;text-decoration:none}',
      '.orderProof .primary{background:#006c60;border-color:#006c60;color:white;font-weight:700}.orderProof iframe{width:100%;height:60vh;margin-top:12px;border:1px solid #cbd8df}',
      '.orderProof [hidden]{display:none!important}.orderProof .sheet{overflow:auto;margin-top:10px;border:1px solid #ccd7dc}',
      '.orderProof canvas{display:block;width:100%;min-width:940px;height:auto}',
      '@media print{dialog.orderProof .sheet,dialog.orderProof canvas,dialog.orderProof form,dialog.orderProof .bar{display:none!important}}'
    ].join('\n'));
    const head=el('div');head.className='bar';head.append(title,close);
    d.append(style,head,message,form,preview);document.body.append(d);
    preview.hidden=true;
    d.onclose=()=>{if(href)URL.revokeObjectURL(href);d.remove();open.disabled=false;};
    d.showModal();
    try{
      const rows=await loadRows(),layout=validateRows(design,rows);
      await verifyBaseline(layout,rows);
      const guards=await guardValues(design,rows);
      if(!d.open)return;
      const instructions='変更内容は画面で確認できます。印刷には元の B'+design+'.pdf を使います。ここでの入力は台帳を変更しません。';
      message.textContent=instructions;
      const fields=new Map();
      for(const pos of layout.rows){
        const row=rows.find(r=>r.number===pos.number);
        const group=el('fieldset'),box=el('div'),f={};box.className='values';
        fields.set(row.number,f);
        group.append(el('legend',row.number+'　'+row.span));
        const edits=codes.filter(k=>row.initial[k]!==row.final[k]).map(k=>quantityLabel(k)+' '+row.initial[k]+' → '+row.final[k]+quantityUnit(k));
        if(row.photos!==pos.photo)edits.push('枝切写真 '+pos.photo+' → '+row.photos+'枚');
        group.append(el('p',edits.join('　／　')||'台帳の施工数量・写真枚数は元のままです。'),box);
        for(const [key,label,value] of [['dates','伐採日（月/日）',dateLabel(row.day)],['transport','運搬（回）',''],
          ['guard','ガードマン（人日）',guards[row.number]??''],['photos','枝切写真（枚）',row.photos],
          ['TK','竹（本）',row.final.TK],['clearance','離隔（m）',row.clearance??'']]){
          const input=el('input'),wrapper=el('label',label);
          if(key==='guard'){
            input.value=value;
            input.readOnly=true;
            f.guard=input;
            if(value!==''){wrapper.append(input);box.append(wrapper);}
            continue;
          }
          input.type=key==='dates'?'text':'number';input.value=value;
          if(input.type==='number'){input.min='0';input.step=key==='clearance'?'0.1':'1';}
          if(key==='clearance')input.max='99.9';
          input.required=!['guard','transport'].includes(key);
          f[key]=input;wrapper.append(input);box.append(wrapper);
        }
        if(row.clearance===null){
          const blank=el('input'),wrapper=el('label','未測定・空欄');
          blank.type='checkbox';
          blank.onchange=()=>{f.clearance.required=!blank.checked;if(blank.checked)f.clearance.value='';};
          f.clearance.oninput=()=>{blank.checked=false;f.clearance.required=true;};
          wrapper.append(blank);box.append(wrapper);f.blank=blank;
        }
        form.append(group);
      }
      const file=el('input'),proof=el('button','台帳から再現して確認'),foot=el('div');
      const overlay=el('button','原票を選んで印刷へ');
      file.type='file';file.hidden=true;file.accept='.pdf,application/pdf';
      file.setAttribute('aria-label','B'+design+' の原票PDF');
      d.append(file);
      proof.type=overlay.type='submit';overlay.className='primary';foot.className='bar foot';
      foot.append(el('span','原票　B'+design+'.pdf'),proof,overlay);
      form.append(foot);
      let paper;
      const printWithOriginal=()=>{
        if(!paper){file.value='';file.click();return;}
        render(true);
      };
      file.onchange=()=>{
        if(!file.files.length || !d.open || form.inert)return;
        paper=file.files[0];
        render(true);
      };
      form.onsubmit=e=>{
        e.preventDefault();
        if(e.submitter===overlay)printWithOriginal();
        else render(false);
      };
      async function render(original){
        if(!d.open || form.inert)return;
        try{
          form.inert=preview.inert=true;
          message.textContent='最新の保存内容を確認しています。';
          const confirmed={};
          for(const [number,f] of fields){
            const dates=f.dates.value.trim().split(/\s+/);
            const ref=rows.find(row=>row.number===number);
            if(new Set(dates).size!==dates.length || dates.some(day=>{
              const [m,n]=day.split('/').map(Number);
              const year=2000+Number(ref.day.slice(0,2))-(m>Number(ref.day.slice(2,4))?1:0);
              return n>new Date(Date.UTC(year,m,0)).getUTCDate();
            }))throw Error(number+' の伐採日を確認してください。');
            confirmed[number]={workDates:dates,photos:Number(f.photos.value),quantities:{TK:Number(f.TK.value)},
              clearance:f.clearance.value===''?null:Number(f.clearance.value),blankConfirmed:f.blank?.checked===true,
              ...(f.transport.value===''?{}:{transport:Number(f.transport.value)}),
              ...(f.guard.value===''?{}:{guard:Number(f.guard.value)})};
          }
          const [latest,now]=await Promise.all([loadRows(),guardValues(design,rows)]);
          if(JSON.stringify(rows)!==JSON.stringify(latest)||rows.some(r=>guards[r.number]!==now[r.number]))
            throw Error('台帳またはガードマン実績が変わりました。開き直して確認してください。');
          if(!d.open)return;
          const back=el('button','修正に戻る'),bar=el('div');
          back.type='button';bar.className='bar';bar.append(back);
          back.onclick=()=>{
            preview.replaceChildren();
            if(href){URL.revokeObjectURL(href);href=null;}
            form.hidden=false;preview.hidden=true;message.textContent=instructions;d.scrollTop=0;
          };
          if(original){
            // No PDF, link or printer action exists until the original passes both checks.
            const bytes=await buildSubmissionPdf(await pdfLibrary(),await paper.arrayBuffer(),design,rows,confirmed);
            if(!d.open)return;
            href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
            const print=el('a','印刷用PDFを開く'),save=el('a','PDFを保存'),frame=el('iframe');
            const snapshot=href;
            const official=officialButton(design,bytes,snapshot,async()=>{
              const [fresh,actual]=await Promise.all([loadRows(),guardValues(design,rows)]);
              if(JSON.stringify(rows)!==JSON.stringify(fresh)||rows.some(r=>guards[r.number]!==actual[r.number]))
                throw Error('台帳またはガードマン実績が変わりました。開き直して確認してください。');
            },()=>d.open&&href===snapshot,message);
            print.target='_blank';print.rel='noopener';
            print.href=save.href=frame.src=href;
            save.download='B'+design+'_施工後提出用.pdf';
            frame.title=save.download;
            bar.append(save,print,official);preview.replaceChildren(bar,frame);
            overlay.textContent='原票で印刷へ';
            message.textContent='元の B'+design+'.pdf に赤字を反映しました。「印刷して正本保存」は設定済みのPC専用です。印刷受付後に共有HDDの付託を上書きします。';
          }else{
            const sheet=el('div'),next=el('button',paper?'原票で印刷へ':'原票を選んで印刷へ');
            next.type='button';next.className='primary';next.onclick=printWithOriginal;
            sheet.className='sheet';
            sheet.append(await referenceSheet(design,rows,confirmed));
            if(!d.open)return;
            bar.append(next);preview.replaceChildren(bar,sheet);
            message.textContent='画面確認専用です。印刷には元の B'+design+'.pdf を使い、原票の注記や実費欄を残します。';
          }
          form.hidden=true;preview.hidden=false;d.scrollTop=0;
        } catch(error){
          if(original){
            paper=null;file.value='';
            overlay.textContent='原票を選んで印刷へ';
            const next=preview.querySelector('button.primary');
            if(next)next.textContent=overlay.textContent;
          }
          message.textContent=error.message;d.scrollTop=0;
        } finally{form.inert=preview.inert=false;}
      }
    }catch(error){message.textContent=error.message;}
  };
  return open;
}

function officialButton(design,bytes,current,validate,isCurrent,status) {
  const button=document.createElement('button');
  button.type='button';
  button.className='primary';
  button.textContent='印刷して正本保存';
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;
    try{
      status.textContent='台帳と印刷内容を再確認しています。';
      await validate();
      const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
      const digest=hex(await crypto.subtle.digest('SHA-256',bytes));
      if(!isCurrent() || !button.isConnected)return;
      const a=document.createElement('a');
      a.href=current;
      a.download='B'+design+'_正本印刷_'+digest+'_'+hex(crypto.getRandomValues(new Uint8Array(8)))+'.pdf';
      document.body.append(a);
      try{a.click();}finally{a.remove();}
      status.textContent='設定済みのPCの「ダウンロード」に保存し、別画面でプリンターを選んでください。印刷受付後に正本を上書きします。画面が出ない場合は「付託の正本保存状況」から選べます。';
    }catch(e){if(isCurrent())status.textContent=e.message;}
    finally{button.disabled=false;}
  };
  return button;
}
