import {requestedWaiting} from '../assistant/survey-waiting.mjs';
import {imageInput} from './image-input.mjs?v=bounded1';

export const spanIdentity=name=>name.normalize('NFKC').replace(/[〜～]/g,'~').replace(/\s/g,'').toUpperCase();
const spanPart='[\\p{L}\\dー・]+';
const span=String.raw`${spanPart}\s*[~〜]\s*${spanPart}?`;
const nameLabel=String.raw`(?:(?:径間名|径間)\s*(?:は|:)?\s*)?`;
const numberLabel=String.raw`(?:管理番号\s*(?:は|:)?\s*)?`;
const join=String.raw`(?:\s*[、,:/・と]\s*|\s+)`;
const nameFirst=new RegExp(String.raw`^${nameLabel}(${span})(?:${join}|(?=管理番号|\())\s*(\()?\s*${numberLabel}(\d{8})\s*(\))?$`,'u');
const numberFirst=new RegExp(String.raw`^${numberLabel}(\d{8})(?:${join}|(?=径間))${nameLabel}(${span})$`,'u');

function namedNumber(line){
  const after=line.match(nameFirst);
  const before=line.match(numberFirst);
  const pair=after && Boolean(after[2])===Boolean(after[4])?[after[1],after[3]]:
    before?[before[2],before[1]]:null;
  if(pair&&pair[0].length<=100)return {name:pair[0].replace(/\s*[~〜]\s*/u,'～'),number:pair[1]};
}

export function pairedRows(pairs,found){
  if(found?.source!=='db-management-number' || !Array.isArray(found.rows) || !Array.isArray(found.held)){
    throw Error('管理番号を照合できませんでした。');
  }
  const rows=[],held=[],duplicates=[],seen=new Set();
  const namesByNumber=new Map();
  for(const {name,number} of pairs){
    if(!namesByNumber.has(number))namesByNumber.set(number,new Set());
    namesByNumber.get(number).add(spanIdentity(name));
  }
  for(const {name,number} of pairs){
    const matches=found.rows.filter(row=>row.management_no===number);
    const issue=found.held.find(row=>row.number===number);
    const matched=matches.length===1 && spanIdentity(matches[0].name)===spanIdentity(name);
    const absent=!matches.length && issue?.message==='DBにこの管理番号の案件がありません。';
    if(namesByNumber.get(number).size>1 || !matched&&!absent){
      const message=namesByNumber.get(number).size>1?'同じ管理番号に異なる径間名が入力されています。':
        matches.length===1?'DBの径間名は「'+matches[0].name+'」です。':issue?.message||'管理番号を照合できませんでした。';
      held.push({name,number,message});continue;
    }
    if(seen.has(number)){duplicates.push({name,number});continue;}
    seen.add(number);
    rows.push(matched?matches[0]:{name,management_no:number,review:'入力された管理番号です（DB未照合）。'});
  }
  return {...found,rows,held,duplicates};
}

export function addition(text,awaiting){
  const input=text.normalize('NFKC').trim().replace(/[。.!！?？]+$/u,'').trim();
  const request=/(?:を\s*)?(?:追加(?:\s*(?:して(?:ください|ほしい|くれる|くれますか|もらえる|もらえますか)?|したい|お願い(?:します)?|する|で))?|入れて(?:ください|ほしい|くれる|もらえる)?)(?:よね|よ|ね|な|や)?$/u;
  const explicit=request.test(input);
  const query=input.replace(request,'').trim();
  const pairs=query.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
    .map(line=>namedNumber(line.replace(request,'').trim()));
  if(pairs.some(Boolean))return pairs.every(Boolean)?{pairs}:{incompletePairs:true};
  if(query.split(/\r?\n/).some(line=>/[~〜]/u.test(line)&&/(?<!\d)\d{8}(?!\d)/u.test(line))){
    return {incompletePairs:true};
  }
  const crown=query.match(/^(.+?)の(?:現調|現場調査)待ち(?:の(?:案件|現場|径間))?(?:を?(?:全部|全件))?$/u);
  const waiting=crown?requestedWaiting(crown[1]):requestedWaiting(query);
  if(waiting&&(awaiting||explicit||crown||waiting.scope==='all'))return {waiting};
  const parts=query.replace(/^管理番号[：:\s]*/u,'').split(/[、,\s]+/u).filter(Boolean);
  if(parts.length&&parts.every(n=>/^\d{8}$/.test(n)))return {managementNumbers:parts};
  const identifiers=query.replace(/^(?:径間|追加)[:：]\s*/u,'').split(/[、,\s]+/u).filter(Boolean);
  if(identifiers.length&&identifiers.every(s=>/^\d{8}$/.test(s)||/^[\p{L}\dー・]+[~〜][\p{L}\dー・]+$/u.test(s))){
    return {identifiers:identifiers.map(s=>s.replace(/[~〜]/g,'～'))};
  }
}
export async function surveyFile(file){
  if(file.type.startsWith('image/'))return {image:await imageInput(file)};
  if(!/\.pdf$/i.test(file.name)||file.size>700000)throw Error('写真か700KB以下のPDFを選んでください。');
  if((await file.slice(0,5).text())!=='%PDF-')throw Error('PDFを読み取れません。');
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('ファイルを開けません。'));reader.readAsDataURL(file);});
  return {pdf:'data:application/pdf;base64,'+data.split(',')[1]};
}
