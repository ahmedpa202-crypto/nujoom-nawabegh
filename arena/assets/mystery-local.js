/* لغز نوابغ — وضع تجريبي بدون خادم.
   ينفّذ نفس دوال الخادم (mys_*) داخل المتصفح، بنفس المنطق المختبر.
   تنبيه: الحل هنا ليس محمياً فعلياً — للتجربة فقط. الوضع المعتمد هو Supabase. */
(function(){
const D=window.MYS_DATA,M=window.MYSTERY;if(!D||!M)return;
const K="nw_mys_local_v1";
/* ترميز يدعم العربية (btoa وحده لا يقبلها) */
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))),dec=s=>JSON.parse(decodeURIComponent(escape(atob(s))));
const load=()=>{try{const v=localStorage.getItem(K);return v?dec(v):{}}catch(e){return{}}};
const save=s=>{try{localStorage.setItem(K,enc(s))}catch(e){}};
const rnd=n=>Math.random()*n|0,err=m=>{throw new Error(m)};
const tables={mys_cases:D.cases.map(c=>({active:true,...c})),mys_suspects:D.suspects.map(s=>({active:true,...s})),
  mys_facilities:D.facilities.map((f,i)=>({active:true,sort:i,...f})),mys_hideouts:D.hideouts.map(h=>({active:true,...h})),
  mys_values:D.values.map(v=>({active:true,...v})),mys_case_suspects:D.cases.flatMap(c=>D.suspects.map(s=>({case_id:c.id,suspect_id:s.id})))};
const round=(id,key,anyStatus)=>{const s=load(),r=s[id];if(!r||r.key!==key||(!anyStatus&&r.status!=="active"))err("جولة غير صالحة أو منتهية");return[s,r]};
const pub=c=>({kind:c.kind,text:c.text});
const F={
 mys_start_round({p_case,p_teams}){if(!Array.isArray(p_teams)||p_teams.length<2||p_teams.length>6)err("عدد الفرق من 2 إلى 6");
   const c=tables.mys_cases.find(x=>x.id===p_case)||err("القضية غير موجودة"),S=D.suspects,H=D.hideouts,fac=tables.mys_facilities;
   const cul=S[rnd(S.length)].id,hid=c.uses_hideout?H[rnd(H.length)].id:null;
   const g=M.generate(S,H,cul,hid,{count:Math.min(D.settings.clues_count,fac.length)});if(!g.ok)err(g.error);
   const id="r"+Date.now().toString(36)+rnd(1e6),key=Math.random().toString(36).slice(2);
   const s=load();Object.keys(s).forEach(k=>{if(s[k].status!=="active")delete s[k]});
   s[id]={key,status:"active",case:p_case,cul,hid,started:Date.now(),
     teams:p_teams.map((n,i)=>({i,name:String(n).slice(0,30)||"فريق "+(i+1),points:0,clues:0,attempts:0,solved:false,out:false})),
     clues:fac.slice(0,g.clues.length).map((f,i)=>({facility:f.id,clue:g.clues[i],unlocked:false,by:null}))};save(s);
   return{round_id:id,host_key:key,clues_total:g.clues.length,uses_hideout:hid!=null,attempts:D.settings.accuse_attempts,minutes:D.settings.round_minutes}},
 mys_get_challenge({p_round,p_key,p_facility,p_exclude}){round(p_round,p_key);
   let pool=D.challenges.filter(c=>c.facility_id===p_facility&&c.active&&!(p_exclude||[]).includes(c.id));
   if(!pool.length)pool=D.challenges.filter(c=>c.facility_id===p_facility&&c.active);if(!pool.length)err("لا توجد تحديات لهذا المرفق");
   const c=pool[rnd(pool.length)];return{id:c.id,kind:c.kind,question:c.question,options:c.options,difficulty:c.difficulty}},
 mys_answer({p_round,p_key,p_facility,p_challenge,p_answer,p_team}){const[s,r]=round(p_round,p_key);
   const c=D.challenges.find(x=>x.id===p_challenge&&x.facility_id===p_facility)||err("تحدٍّ غير صالح");
   const ok=JSON.stringify(c.answer)===JSON.stringify(p_answer);let got=null;
   if(ok){const cl=r.clues.find(x=>x.facility===p_facility);
     if(cl&&!cl.unlocked){cl.unlocked=true;cl.by=p_team;const t=r.teams[p_team];t.points+=D.settings.points_challenge;t.clues++;got=pub(cl.clue)}
     else if(cl)got={already:true,text:cl.clue.text}}
   save(s);return{correct:ok,answer:c.answer,explanation:c.explanation,clue:got}},
 /* وضع حكاية الفصل: المعلم يحكم على سؤاله، ويكشف الدليل للفريق (أو بلا نقاط عند null) */
 mys_unlock({p_round,p_key,p_facility,p_team}){const[s,r]=round(p_round,p_key);const cl=r.clues.find(x=>x.facility===p_facility)||err("لا يوجد دليل في هذا المرفق");
   if(!cl.unlocked){cl.unlocked=true;cl.by=p_team==null?-1:p_team;if(p_team!=null&&r.teams[p_team]){r.teams[p_team].points+=D.settings.points_challenge;r.teams[p_team].clues++}save(s)}
   return{text:cl.clue.text}},
 mys_state({p_round,p_key}){const[,r]=round(p_round,p_key,true);
   return{teams:r.teams.map(t=>({i:t.i,name:t.name,points:t.points,clues:t.clues,attempts:t.attempts,out:t.out})),
     clues:r.clues.map(c=>({facility:c.facility,unlocked:c.unlocked,by:c.by,text:c.unlocked?c.clue.text:null}))}},
 mys_accuse({p_round,p_key,p_team,p_suspect,p_hideout}){const[s,r]=round(p_round,p_key),t=r.teams[p_team];
   if(t.out)err("هذا الفريق استنفد محاولاته");const okS=p_suspect===r.cul,okH=r.hid==null||p_hideout===r.hid,win=okS&&okH;
   t.attempts++;t.solved=win;if(okS)t.points+=D.settings.points_accuse;if(win&&r.hid!=null)t.points+=D.settings.points_hideout;
   if(!win&&t.attempts>=D.settings.accuse_attempts)t.out=true;
   const finished=win||r.teams.every(x=>x.out||x.solved);if(finished)r.status="done";save(s);
   return{suspect_ok:okS,hideout_ok:okH,win,finished,truth:finished?{culprit:r.cul,hideout:r.hid}:null}},
 mys_finish({p_round,p_key}){const s=load(),r=s[p_round];if(!r||r.key!==p_key)err("جولة غير صالحة");r.status="done";save(s);return{culprit:r.cul,hideout:r.hid}}
};
window.MYS_LOCAL={local:true,
  from(t){return{select:async()=>({data:tables[t]?JSON.parse(JSON.stringify(tables[t])):[],error:null})}},
  async rpc(fn,args){try{if(!F[fn])throw new Error("دالة غير معروفة");return{data:F[fn](args||{}),error:null}}catch(e){return{data:null,error:{message:e.message}}}}};
})();
