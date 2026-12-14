import {packCheckpoint,unpackCheckpoint} from './checkpoint.mjs';

// A single storage write swaps the active work and parked conversations. Large
// attachments stay deduplicated. Read the earlier single-checkpoint format too.
export function readDesk(raw){
  const saved=unpackCheckpoint(raw);
  if(saved?.format===2)return saved;
  return {format:2,active:saved||null,shelf:[]};
}

export function writeDesk(store,key,active,shelf){
  if(!active&&!shelf.length){store.removeItem(key);return;}
  store.setItem(key,packCheckpoint({format:2,active,shelf}));
}

export function switchWork(active,shelf,selected){
  if(active?.pendingPublication)throw Error('先に掲載結果を確認してください。');
  if(selected&&!shelf.includes(selected))throw Error('もう一度、作業一覧を開いてください。');
  const rest=shelf.filter(item=>item!==selected);
  if(active)rest.unshift(active);
  return {active:selected||null,shelf:rest};
}

export function workName(item){
  return item.draft?.title||item.job?.text||item.history?.find(turn=>turn.role==='user')?.text||'作成中';
}

export function filterByName(items,query){
  const normal=s=>String(s).normalize('NFKC').replace(/\s+/gu,'').toLowerCase();
  return items.filter(item=>normal(item.definition?.title||workName(item)).includes(normal(query)));
}

export function editorTarget(listed,full){
  if(!listed?.id||listed.id!==full?.id||!Number.isSafeInteger(full.revision)||
     full.revision!==listed.revision||!full.definition?.title||!full.definition?.html){
    throw Error('ページが更新されています。一覧から最新の内容を選び直してください。');
  }
  return {id:full.id,revision:full.revision,title:full.definition.title};
}

export function disambiguate(items,item){
  const same=items.filter(i=>(i.definition?.title||workName(i))===(item.definition?.title||workName(item)));
  if(same.length<2)return '';
  if(!item.id)return ' · 下書き'+(same.indexOf(item)+1);
  return ' · '+item.id.slice(0,8);
}

export function publishReview(draft,target){
  if(!draft?.title||!draft.html)throw Error('先に下書きを作ってください。');
  if(target&&(!target.id||!Number.isSafeInteger(target.revision)))throw Error('作業一覧から対象を選び直してください。');
  return {
    title:draft.title,
    detail:(target?'掲載中の「'+(target.title||draft.title)+'」（第'+target.revision+'版 · '+target.id.slice(0,8)+'）を更新します。':'砂場に新しいページを掲載します。')+
      '共有ポータルを開ける人が見られます。'+(draft.photo?'添付写真も表示されます。':''),
    label:target?'更新する':'掲載する'
  };
}
