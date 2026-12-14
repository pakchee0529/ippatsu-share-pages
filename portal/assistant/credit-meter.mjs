const dateText=value=>value.slice(5,10).replace("-","/");
export function creditText(value,now=Date.now()){
  const unavailable={label:"API 未集計",detail:"利用額を取得できません。時間をおいて開き直してください。"};
  if(!value?.available||!Number.isFinite(value.checked)||value.checked>now+60000||
    !Number.isFinite(value.used)||!Number.isFinite(value.budget)||value.budget<=0||
    !(Date.parse(value.next)>now)||!(Date.parse(value.start)<=now))return unavailable;
  const used=Math.max(0,value.used), cap=value.budget;
  const percent=100*used/cap;
  const rate=percent>0&&percent<0.1?"0.1%未満":percent<100?Math.min(99.9,Math.round(percent*10)/10)+"%":"100%";
  const at=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(value.checked);
  const stale=value.stale||now-value.checked>600000;
  return {label:(stale?"前回 ":"API ")+rate+" 使用",
    detail:"組織全体の推定使用額 $"+used.toFixed(2)+" ／ 基準 $"+cap+"。残り約 $"+Math.max(0,cap-used).toFixed(2)+
      "。集計期間 "+dateText(value.start)+"〜"+dateText(value.next)+"（UTC、毎月13日切替）。"+at+" 集計。"+
      (stale?"更新できなかったため前回値です。":"")+"付与額の変更や集計の遅れで実残高と異なる場合があります。"};
}
