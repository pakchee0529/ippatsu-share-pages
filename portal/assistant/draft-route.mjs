import {addition,pairedRows} from '../sandbox/child-add.mjs?v=management-pair1';
import {requestedWaiting} from './survey-waiting.mjs';

// Keep the dedicated list importer for actual survey data. A previous list must
// never force unrelated requests, files or advice through the OCR endpoint.
export function draftRoute(text,wasSurvey,hasDocument,hasFile){
  const separate=/別(?:件|のページ|の道具|のツール|のもの|で新しく)|新規(?:で|に|ページ)|次は.{0,30}(?:作|つく)|新しく.{0,30}(?:作|つく)/u.test(text);
  const specific=/現調|現場調査|径間(?:名|リスト)|冠称|管理番号/.test(text);
  const create=/(?:作って|作りたい|作成|作る|つくって|つくりたい|ほしい|欲しい|お願い|考えて)/.test(text);
  const edit=/(?:この|その|今の|ここの|前の|直前の|同じ|もとに|元に|修正|変更|直して|追加|入れて|大きく|小さく|見やすく)/.test(text);
  const start=!!(separate||wasSurvey&&create&&!edit&&!specific);
  if(!wasSurvey||start&&!specific)return {survey:false,separate:start};
  const pairs=!hasFile&&addition(text,true);
  if(pairs?.pairs||pairs?.incompletePairs)return {survey:true,separate:start,...pairs};
  const waiting=!hasFile&&(pairs?.waiting||requestedWaiting(text));
  if(hasDocument&&!start&&!hasFile&&!specific&&!pairs?.identifiers&&!pairs?.managementNumbers&&
     (!waiting||!/(?:現調待ち|追加)/.test(text)))return {survey:false,separate:false};
  return {survey:true,separate:start};
}
export function pairDraft(pairs,found){
  const result=pairedRows(pairs,found);
  return {...result,names:result.rows.map(r=>r.name),numbers:result.rows.map(r=>({name:r.name,text:r.management_no}))};
}
