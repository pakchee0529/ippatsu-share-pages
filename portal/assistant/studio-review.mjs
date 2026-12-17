// Repair candidates only. Neither retry nor switch a live page automatically.
export async function reviewWork({reply,prior,fresh,verify,preserve,repair,current=()=>true}){
  const original=reply.steps||[];
  let photo=reply.draft?.photo||prior?.photo;
  const brief=reply.brief,kind=reply.kind;
  const live=()=>{if(!current())throw Error('作業を切り替えたため、検査を止めました。');};
  for(let n=0;n<=2;n++){
    live();
    if(!reply.draft?.html)throw Error('修正案を取得できませんでした。元の作業を残しています。');
    const {html,generatedArt}=reply.draft;
    photo=reply.draft.photo||photo;
    const checks=reply.steps?.length?reply.steps:original;
    let error=await verify(html,checks,fresh,photo,generatedArt);
    live();
    const changed=original.length&&JSON.stringify(checks)!==JSON.stringify(original);
    if(!error&&changed)error=await verify(html,original,false,photo,generatedArt);
    live();
    if(!error){
      let next=await preserve(prior?.html,html,checks,undefined,photo,generatedArt);
      live();
      if(changed)next=await preserve(next,next,original,()=>false,photo,generatedArt);
      live();
      return {...reply,kind,brief,steps:checks,draft:{...reply.draft,html:next}};
    }
    if(n===2)throw Error('修正後も検査に通りませんでした。元の作業を残しています。'+error);
    reply=await repair(reply.draft,original.length?original:checks,String(error).slice(0,380),brief,n+1);
  }
}
