const dateText=value=>value.slice(5,10).replace("-","/");
const timestamp=ms=>new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(ms);
const money=n=>"$"+n.toFixed(2);
export function creditText(value,now=Date.now()){
  const unavailable={label:"API 未集計",detail:"利用額を確認できません。再確認するか、OpenAIの付与明細をご覧ください。"};
  if(!value?.available||!Number.isFinite(value.checked)||value.checked>now+60000||
     !Number.isFinite(value.used)||!Number.isFinite(value.budget)||value.budget<=0||
     !(Date.parse(value.next)>now)||!(Date.parse(value.start)<=now))return unavailable;
  const cap=value.budget,g=value.grant;
  const verified=g?.budget===cap&&g.start===value.start&&g.next===value.next&&Number.isFinite(g.asOf)&&
    g.asOf>=Date.parse(value.start)&&g.asOf<=now+60000&&Number.isFinite(g.remaining)&&g.remaining>=0&&g.remaining<=cap;
  const costs=Math.max(0,value.used);
  const preferGrant=verified&&(costs<cap-g.remaining||value.checked<=g.asOf);
  const used=preferGrant?cap-g.remaining:costs;
  const percent=Math.max(0,Math.min(100,100*used/cap));
  const rate=percent>0&&percent<0.1?"0.1%未満":percent<100?Math.min(99.9,Math.round((percent+1e-8)*10)/10)+"%":"100%";
  const stale=value.stale||now-value.checked>600000;
  const at=timestamp(preferGrant?g.asOf:value.checked);
  const label=(preferGrant?"API ":stale?"前回 ":"API ")+rate+" 使用";
  const total=(preferGrant?"確認時の残り ":"残り目安 ")+money(Math.max(0,cap-used));
  const detail=(preferGrant?"OpenAI付与明細  ":"組織の費用から推定  ")+at+" 時点\n"+
    money(used)+" 使用 ／ "+money(cap)+(preferGrant?"":"　"+total)+"\n"+
    dateText(value.start)+"〜"+dateText(value.next)+"（UTC） 組織全体\n"+
    (preferGrant?"費用APIは "+money(costs)+"（"+timestamp(value.checked)+"）。付与明細の確認値を表示しています。現在の残高は明細で確認できます。":
      "費用の反映には遅れがあります。実際の付与残高とは異なる場合があります。")+
    (stale?" 費用は前回の取得値です。":"");
  return {label,total,percent,detail,asOf:preferGrant?"明細 "+at:""};
}
