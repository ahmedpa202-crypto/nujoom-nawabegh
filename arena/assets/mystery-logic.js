/* لغز نوابغ — منطق الأدلة: توليد مجموعات أدلة لها حل واحد فقط، والتحقق منها.
   يُستخدم في لوحة الإدارة (توليد السيناريوهات ومعاينتها) وفي الاختبارات الآلية.
   لا يُستخدم في واجهة اللعب: الحل السري يبقى في الخادم. */
(function(root){
const HAT={shemagh:"شماغاً أحمر",ghutra:"غترة بيضاء",none:"ثوباً فقط دون غترة"};
const GRADE={upper:"الصفوف العليا",lower:"الصفوف الأولية"};

/* كل العبارات الصادقة عن مشتبه به. كل عبارة لها اختبار يطبَّق على أي مشتبه */
function suspectFacts(s){
  const F=[];
  F.push({kind:"suspect",attr:"hat",op:"eq",val:s.hat,text:`المتسبب كان يرتدي ${HAT[s.hat]}`});
  Object.keys(HAT).filter(h=>h!==s.hat).forEach(h=>F.push({kind:"suspect",attr:"hat",op:"ne",val:h,
    text:h==="none"?"المتسبب كان يغطي رأسه":`المتسبب لم يكن يرتدي ${HAT[h]}`}));
  F.push({kind:"suspect",attr:"glasses",op:"eq",val:!!s.glasses,text:s.glasses?"المتسبب يرتدي نظارة":"المتسبب لا يرتدي نظارة"});
  F.push({kind:"suspect",attr:"beard",op:"eq",val:!!s.beard,text:s.beard?"المتسبب له لحية خفيفة":"المتسبب ليس له لحية"});
  F.push({kind:"suspect",attr:"grade",op:"eq",val:s.grade,text:`المتسبب من ${GRADE[s.grade]}`});
  return F}
function hideoutFacts(h,all){
  const F=[];
  (h.traits||[]).forEach(t=>F.push({kind:"hideout",trait:t,op:"has",text:`المخبأ ${t}`}));
  /* نفي صفات أماكن أخرى ليست في المخبأ */
  const others=new Set();all.forEach(o=>(o.traits||[]).forEach(t=>{if(!(h.traits||[]).includes(t))others.add(t)}));
  others.forEach(t=>F.push({kind:"hideout",trait:t,op:"not",text:`المخبأ ليس ${t}`}));
  return F}
const fitS=(s,c)=>c.op==="eq"?((c.attr==="glasses"||c.attr==="beard")?!!s[c.attr]===c.val:s[c.attr]===c.val):s[c.attr]!==c.val;
const fitH=(h,c)=>c.op==="has"?(h.traits||[]).includes(c.trait):!(h.traits||[]).includes(c.trait);

/* يرجع المشتبهين والأماكن المتوافقة مع الأدلة */
function solve(suspects,hideouts,clues){
  const sc=clues.filter(c=>c.kind==="suspect"),hc=clues.filter(c=>c.kind==="hideout");
  return{suspects:suspects.filter(s=>sc.every(c=>fitS(s,c))).map(s=>s.id),hideouts:hideouts.filter(h=>hc.every(c=>fitH(h,c))).map(h=>h.id)}}

function combos(arr,k){const out=[];(function r(i,p){if(p.length===k){out.push(p.slice());return}for(let j=i;j<arr.length;j++){p.push(arr[j]);r(j+1,p);p.pop()}})(0,[]);return out}

/* أصغر مجموعة أدلة تكشف المتسبب وحده، والمخبأ وحده إن استُخدم */
function generate(suspects,hideouts,culpritId,hideoutId,opts={}){
  const s=suspects.find(x=>x.id===culpritId);if(!s)return{ok:false,error:"المشتبه غير موجود"};
  const sF=suspectFacts(s);let sSets=[];
  for(let k=1;k<=Math.min(4,sF.length)&&!sSets.length;k++)sSets=combos(sF,k).filter(c=>{const r=solve(suspects,[],c).suspects;return r.length===1&&r[0]===culpritId});
  if(!sSets.length)return{ok:false,error:"لا توجد أدلة تميّز هذا المشتبه عن غيره — صفاته مطابقة لمشتبه آخر"};
  let hSet=[];
  if(hideoutId!=null){const h=hideouts.find(x=>x.id===hideoutId);if(!h)return{ok:false,error:"المخبأ غير موجود"};
    const hF=hideoutFacts(h,hideouts);let hs=[];
    for(let k=1;k<=Math.min(4,hF.length)&&!hs.length;k++)hs=combos(hF,k).filter(c=>{const r=solve([],hideouts,c).hideouts;return r.length===1&&r[0]===hideoutId});
    if(!hs.length)return{ok:false,error:"لا توجد أدلة تميّز هذا المخبأ — صفاته مطابقة لمكان آخر"};
    hSet=hs[(opts.rand||Math.random)()*hs.length|0]}
  /* نختار مجموعة عشوائية، ثم نضيف أدلة إضافية صادقة حتى العدد المطلوب */
  const R=opts.rand||Math.random,pick=sSets[R()*sSets.length|0];
  let clues=[...pick,...hSet];const want=opts.count||clues.length;
  const extra=sF.filter(f=>!clues.includes(f));while(clues.length<want&&extra.length)clues.push(extra.splice(R()*extra.length|0,1)[0]);
  for(let i=clues.length-1;i>0;i--){const j=R()*(i+1)|0;[clues[i],clues[j]]=[clues[j],clues[i]]}
  const v=validate(suspects,hideouts,clues,culpritId,hideoutId);
  return v.ok?{ok:true,clues:clues.map(c=>({kind:c.kind,attr:c.attr,op:c.op,val:c.val,trait:c.trait,text:c.text}))}:v}

/* التحقق: كل دليل صادق، والحل وحيد */
function validate(suspects,hideouts,clues,culpritId,hideoutId){
  const s=suspects.find(x=>x.id===culpritId);
  for(const c of clues){if(c.kind==="suspect"&&!fitS(s,c))return{ok:false,error:"دليل يناقض الحقيقة: "+c.text};
    if(c.kind==="hideout"){const h=hideouts.find(x=>x.id===hideoutId);if(!h||!fitH(h,c))return{ok:false,error:"دليل يناقض الحقيقة: "+c.text}}}
  const r=solve(suspects,hideouts,clues);
  if(r.suspects.length!==1)return{ok:false,error:r.suspects.length?"أكثر من مشتبه يطابق الأدلة":"لا يوجد مشتبه يطابق الأدلة"};
  if(hideoutId!=null&&r.hideouts.length!==1)return{ok:false,error:"المخبأ غير محدد بدليل واحد"};
  return{ok:true}}

/* مشتبهون متطابقون في الصفات = قضية مستحيلة */
function duplicates(suspects){const seen={},d=[];suspects.forEach(s=>{const k=[s.hat,!!s.glasses,!!s.beard,s.grade].join("|");if(seen[k])d.push([seen[k],s.name]);else seen[k]=s.name});return d}

const API={HAT,GRADE,suspectFacts,hideoutFacts,solve,generate,validate,duplicates};
if(typeof module!=="undefined"&&module.exports)module.exports=API;else root.MYSTERY=API;
})(typeof self!=="undefined"?self:this);
