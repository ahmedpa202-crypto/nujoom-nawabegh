/* دوري الفصل — يسجّل نتائج المباريات على هذا الجهاز ويحسب النقاط والمراتب */
(function(){
if(window.SEASON)return;
const KEY="nw_season_v1";
const TIERS=[[0,"ناشئ"],[6,"مجتهد"],[15,"متميّز"],[30,"نابغة"]];
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.teams&&v.log)return v}catch(e){}return{teams:{},log:[]}};
const write=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}};
const tier=p=>{let i=0;TIERS.forEach((t,k)=>{if(p>=t[0])i=k});const nx=TIERS[i+1];
  return{i,name:TIERS[i][1],next:nx?nx[1]:null,need:nx?nx[0]-p:0,pct:nx?Math.round((p-TIERS[i][0])/(nx[0]-TIERS[i][0])*100):100}};
window.SEASON={TIERS,tier,read,
  /* winners: أسماء الفائزين (أكثر من واحد = تعادل)، all: كل الفرق المشاركة إن عُرفت */
  add(game,title,winners,all){
    winners=(winners||[]).map(s=>String(s).trim()).filter(Boolean);if(!winners.length)return null;
    const v=read(),draw=winners.length>1,out=[];
    [...new Set([...(all||[]).map(s=>String(s).trim()).filter(Boolean),...winners])].forEach(n=>{
      const t=v.teams[n]=v.teams[n]||{p:0,w:0,pts:0},won=winners.includes(n),before=tier(t.pts).i,gain=won?(draw?1:3):0;
      t.p++;if(won&&!draw)t.w++;t.pts+=gain;if(won)out.push({name:n,gain,pts:t.pts,tier:tier(t.pts),up:tier(t.pts).i>before})});
    v.log.unshift({g:game,t:title,w:winners,d:Date.now()});v.log=v.log.slice(0,30);write(v);return out},
  table(){const v=read();return Object.entries(v.teams).map(([name,t])=>({name,...t,tier:tier(t.pts)})).sort((a,b)=>b.pts-a.pts||b.w-a.w||a.p-b.p)},
  log(){return read().log},
  reset(){try{localStorage.removeItem(KEY)}catch(e){}}};
})();
