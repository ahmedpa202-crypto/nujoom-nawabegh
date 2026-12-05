/* محرك الصوت — عيّنات مسجّلة (Kenney, CC0) تُشغَّل عبر Web Audio مع ناقل صدى ومكبس */
(function(){
if(window.NWA)return;
const BASE=(document.currentScript&&document.currentScript.src||"").replace(/[^/]*$/,"")+"sfx/";
const FILES=["click","hover","tick","open","pluck","drop","flip","swish","chime","chime2","chime3","chime4","err","thud","bong","ding","ring","low","coins","shuffle","dice","hit","hit2","build","up","down","pizup","trill","wah","two","lick"];
const st=n=>Math.pow(2,n/12),PENTA=[0,2,4,7,9];
let on=true;try{const v=localStorage.getItem("nw_global_snd");if(v!=null)on=JSON.parse(v)}catch(e){}
let vol=.8;try{const v=localStorage.getItem("nw_global_vol");if(v!=null)vol=Math.max(0,Math.min(1,+v))}catch(e){}
let AC,master,wet,raw={},buf={},last={};

function ctx(){
  if(AC)return AC;
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.18;
  master=AC.createGain();master.gain.value=.9*vol;master.connect(comp).connect(AC.destination);
  /* صدى قاعة قصير مولَّد */
  const len=AC.sampleRate*1.7|0,ir=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const n=(Math.random()*2-1)*Math.pow(1-i/len,2.6);lp+=(n-lp)*.35;d[i]=lp}}
  const conv=AC.createConvolver();conv.buffer=ir;wet=AC.createGain();wet.gain.value=.9;wet.connect(conv).connect(master);
  for(const k in raw)decode(k);
  return AC}
function decode(k){if(!AC||buf[k]||!raw[k])return;const a=raw[k];raw[k]=null;
  try{const p=AC.decodeAudioData(a,b=>{buf[k]=b},()=>{});if(p&&p.catch)p.catch(()=>{})}catch(e){}}
FILES.forEach(k=>{try{fetch(BASE+k+".mp3").then(r=>r.ok?r.arrayBuffer():null).then(a=>{if(a){raw[k]=a;decode(k)}}).catch(()=>{})}catch(e){}});
function unlock(){const c=ctx();if(c&&c.state==="suspended")c.resume().catch(()=>{});return c}
["pointerdown","keydown","touchstart"].forEach(ev=>addEventListener(ev,unlock,{capture:true,passive:true}));
try{ctx()}catch(e){}

/* o:{t تأخير, r سرعة/طبقة, g مستوى, rev نسبة الصدى, v تنويع عشوائي} */
function one(k,o={}){if(!on)return;const c=unlock();if(!c||!buf[k])return;
  const s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+(o.t||0);
  s.buffer=buf[k];s.playbackRate.value=(o.r||1)*(o.v?1+(Math.random()*2-1)*o.v:1);g.gain.value=o.g==null?1:o.g;
  s.connect(g);g.connect(master);if(o.rev){const w=c.createGain();w.gain.value=o.rev;g.connect(w);w.connect(wet)}
  s.start(t)}
function cue(name,list,gap=45){return()=>{const n=performance.now();if(n-(last[name]||0)<gap)return;last[name]=n;list.forEach(x=>one(x[0],x[1]))}}

const triad=(t,g,rev,up=0)=>[["hit",{t,g,rev,r:st(up)}],["hit",{t,g:g*.8,r:st(up+4)}],["hit",{t,g:g*.8,r:st(up+7)}]];
const sfx={
  click:cue("click",[["click",{v:.04}]]),
  hover:cue("hover",[["hover",{v:.05}]]),
  tick:cue("tick",[["tick",{v:.02}]],20),
  open:cue("open",[["open",{rev:.15}]]),
  whoosh:cue("whoosh",[["swish",{v:.06}]]),
  flip:cue("flip",[["flip",{v:.08}]]),
  deal:cue("deal",[["shuffle",{g:.8}]]),
  dice:cue("dice",[["dice"]]),
  ok:cue("ok",[["up",{rev:.25}],["chime",{t:.3,g:.7,rev:.3}]]),
  no:cue("no",[["err"],["two",{t:.04,g:.6,r:st(-5),rev:.1}]]),
  claim:cue("claim",[["pizup",{rev:.2}],["chime2",{t:.26,g:.8,rev:.3}]]),
  boom:cue("boom",[["hit",{r:.8,rev:.35}],["thud",{g:.9}],["bong"]]),
  bell:cue("bell",[["ding",{rev:.4}],["ring",{t:.12,g:.6,rev:.4}]]),
  buzz:cue("buzz",[["hit2",{rev:.2}],["low",{g:.8}]]),
  join:cue("join",[["chime3",{rev:.15}]]),
  riser:cue("riser",[["build",{rev:.35}]]),
  alarm:cue("alarm",[["trill",{rev:.15}],["bong"],["bong",{t:.45}],["bong",{t:.9}]]),
  lose:cue("lose",[["wah",{rev:.2}]]),
  pick:cue("pick",[...triad(0,.8,.4),["chime2",{t:.05,rev:.3}],["coins",{t:.1,g:.5}]]),
  goal:cue("goal",[["build",{rev:.3}],["lick",{t:.78,rev:.3}],["coins",{t:.9,g:.6}],...triad(1.5,.8,.5)]),
  fanfare:cue("fanfare",[["up",{rev:.2}],["up",{t:.46,r:st(7),rev:.2}],...triad(.8,.9,.4),...triad(1.04,.6,.2),...triad(1.16,.6,.2),...triad(1.46,1,.6),
    ["hit",{t:1.46,g:.7,r:st(12)}],["chime",{t:1.5,g:.8,rev:.4}],["coins",{t:1.6,g:.5}],["lick",{t:2.0,g:.6,rev:.4}]],400),
  pop:k=>{k=Math.max(0,Math.min(14,(k|0)));one("pluck",{r:st(PENTA[k%5]+12*(k/5|0)-5),rev:.12})},
  drop:k=>{k=Math.max(0,Math.min(24,(k|0)));one("drop",{r:1+k*.025,g:.7})}
};
sfx.win=sfx.fanfare;
/* أي اسم غير معرّف لا يُسقط اللعبة */
const safe=new Proxy(sfx,{get:(t,k)=>t[k]||(()=>{})});

window.NWA={sfx:safe,unlock,one,get on(){return on},set on(v){on=!!v;try{localStorage.setItem("nw_global_snd",JSON.stringify(on))}catch(e){}},
  /* مستوى الصوت 0..1 — يُحفظ على الجهاز */
  get vol(){return vol},set vol(v){vol=Math.max(0,Math.min(1,+v||0));if(master)master.gain.value=.9*vol;try{localStorage.setItem("nw_global_vol",vol)}catch(e){}},
  /* قائمة للتجربة في «غرفة الصوت» */
  LIST:[["riser","بداية اللعبة"],["click","نقرة"],["open","فتح سؤال"],["bell","الجرس مفتوح"],["buzz","ضغطة الجرس"],["ok","إجابة صحيحة"],["no","إجابة خاطئة"],["claim","الاستحواذ على خلية"],
    ["boom","ارتطام"],["flip","قلب بطاقة"],["whoosh","انتقال"],["tick","دقّة المؤقت"],["alarm","انتهى الوقت"],["goal","هدف"],["pick","إعلان الاختيار"],["fanfare","الفوز"],["lose","خسارة"]]};
})();
/* رموز الألعاب — رسوم هندسية مسطّحة تُلوَّن بالمتغيرات --pa / --pb / --pc */
(function(){
const A="var(--pa)",B="var(--pb)",C="var(--pc)";
const hx=(x,y,r,f,ex="")=>`<polygon points="${[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i+Math.PI/6;return(x+r*Math.cos(a)).toFixed(1)+","+(y+r*Math.sin(a)).toFixed(1)}).join(" ")}" fill="${f}" ${ex}/>`;
const wrap=s=>`<svg class="pic" viewBox="0 0 200 140" aria-hidden="true">${s}</svg>`;
const P={};
P.hex=()=>{const r=17,dx=30,dy=26,pat=["cabcc","aacb","cabbc","caab"];let s="";
  pat.forEach((row,j)=>[...row].forEach((ch,i)=>{const x=40+i*dx+(j%2?dx/2:0),y=31+j*dy;s+=hx(x,y,r-1.5,ch==="a"?A:ch==="b"?B:"none",ch==="c"?`stroke="${C}" stroke-width="3"`:"")}));return wrap(s)};
P.mystery=()=>wrap(`<circle cx="88" cy="62" r="36" fill="none" stroke="${A}" stroke-width="10"/><path d="M115 89 146 120" stroke="${A}" stroke-width="14" stroke-linecap="round"/>
  <circle cx="88" cy="54" r="10" fill="${B}"/><path d="M82 60h12l5 22H77z" fill="${B}"/><circle cx="160" cy="34" r="5" fill="${C}"/><circle cx="174" cy="52" r="5" fill="${C}"/><circle cx="34" cy="104" r="5" fill="${C}"/><circle cx="22" cy="84" r="5" fill="${C}"/>`);
P.taraabee=()=>{const pat=["acbbc","aabcc","caabb","ccabc"];let s="";pat.forEach((row,j)=>[...row].forEach((ch,i)=>{s+=`<rect x="${32+i*28}" y="${16+j*28}" width="24" height="24" rx="5" fill="${ch==="a"?A:ch==="b"?B:"none"}" ${ch==="c"?`stroke="${C}" stroke-width="3"`:""}/>`}));return wrap(s)};
P.football=()=>wrap(`<rect x="22" y="20" width="156" height="100" rx="8" fill="none" stroke="${C}" stroke-width="4"/><path d="M100 20v100M22 48h22v44H22M178 48h-22v44h22" fill="none" stroke="${C}" stroke-width="4"/>
  <circle cx="100" cy="70" r="20" fill="none" stroke="${C}" stroke-width="4"/><circle cx="132" cy="58" r="11" fill="${A}"/><path d="M60 96 118 64" stroke="${B}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>`);
P.race=()=>{let s="";for(let j=0;j<4;j++)for(let i=0;i<2;i++)if((i+j)%2)s+=`<rect x="${24+i*11}" y="${26+j*22}" width="11" height="22" fill="${C}"/>`;
  s+=`<rect x="24" y="26" width="22" height="88" fill="none" stroke="${C}" stroke-width="3"/><path d="M52 55h130M52 85h130" stroke="${C}" stroke-width="3" stroke-dasharray="10 10"/>`;
  [[70,31,A],[112,61,B],[92,91,"#fff"]].forEach(([x,y,f])=>s+=`<rect x="${x}" y="${y}" width="44" height="18" rx="9" fill="${f}"/><rect x="${x+8}" y="${y+4}" width="12" height="10" rx="3" fill="#0003"/>`);return wrap(s)};
P.xo=()=>wrap(`<path d="M100 18v104M30 70h140" stroke="${C}" stroke-width="4" stroke-linecap="round"/><path d="M44 28 78 58M78 28 44 58" stroke="${A}" stroke-width="11" stroke-linecap="round"/>
  <circle cx="140" cy="43" r="17" fill="none" stroke="${B}" stroke-width="10"/><circle cx="61" cy="98" r="17" fill="none" stroke="${B}" stroke-width="10"/><path d="M123 82 157 112M157 82 123 112" stroke="${A}" stroke-width="11" stroke-linecap="round"/>`);
P.memory=()=>{let s="";[[26,0],[64,1],[102,0],[140,1]].forEach(([x,up],i)=>{const y=i%2?30:22;s+=up?`<rect x="${x}" y="${y}" width="34" height="48" rx="7" fill="#fff"/><circle cx="${x+17}" cy="${y+24}" r="9" fill="${A}"/>`
    :`<rect x="${x}" y="${y}" width="34" height="48" rx="7" fill="${B}"/><rect x="${x+11}" y="${y+18}" width="12" height="12" rx="2" transform="rotate(45 ${x+17} ${y+24})" fill="#fff5"/>`});
  [[45,0],[83,0],[121,1]].forEach(([x,up])=>s+=up?`<rect x="${x}" y="82" width="34" height="48" rx="7" fill="#fff"/><path d="M${x+17} 96l10 18h-20z" fill="${B}"/>`:`<rect x="${x}" y="82" width="34" height="48" rx="7" fill="none" stroke="${C}" stroke-width="3"/>`);return wrap(s)};
P.picture=()=>{let s=`<rect x="30" y="18" width="140" height="104" rx="8" fill="#fff"/><circle cx="132" cy="48" r="14" fill="${A}"/><path d="M30 122 76 70l30 30 20-18 44 40z" fill="${B}"/>`;
  [[0,0],[1,0],[0,1],[2,1],[3,1],[1,2],[2,2],[3,2]].forEach(([i,j])=>s+=`<rect x="${31+i*35}" y="${19+j*34.5}" width="33" height="32.5" rx="4" fill="${C}"/>`);return wrap(s)};
P.cups=()=>wrap(`<path d="M24 112 34 62h32l10 50z" fill="${A}"/><path d="M124 112l10-50h32l10 50z" fill="${A}"/><path d="M74 78l10-50h32l10 50z" fill="${A}"/><circle cx="100" cy="103" r="11" fill="${B}"/><path d="M20 118h160" stroke="${C}" stroke-width="4" stroke-linecap="round"/>`);
P.cipher=()=>wrap(`<circle cx="52" cy="46" r="17" fill="${A}"/><path d="M100 28l19 34H81z" fill="${B}"/><rect x="132" y="30" width="32" height="32" rx="6" fill="${A}"/>
  <path d="M52 72v14M100 72v14M148 72v14" stroke="${C}" stroke-width="4" stroke-linecap="round"/>${[36,84,132].map(x=>`<rect x="${x}" y="92" width="32" height="30" rx="6" fill="none" stroke="${C}" stroke-width="3.5"/>`).join("")}<path d="M44 112h16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
P.wheel=()=>{let s="";const cs=[A,B,C,A,B,C];for(let i=0;i<6;i++){const a0=i*Math.PI/3,a1=a0+Math.PI/3,r=50,cx=100,cy=76;
    s+=`<path d="M${cx} ${cy}L${(cx+r*Math.cos(a0)).toFixed(1)} ${(cy+r*Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(cx+r*Math.cos(a1)).toFixed(1)} ${(cy+r*Math.sin(a1)).toFixed(1)}Z" fill="${cs[i]}"/>`}
  return wrap(s+`<circle cx="100" cy="76" r="10" fill="#fff"/><path d="M88 12h24l-12 22z" fill="#fff"/>`)};
P.timer=()=>wrap(`<circle cx="100" cy="78" r="44" fill="none" stroke="${C}" stroke-width="10"/><circle cx="100" cy="78" r="44" fill="none" stroke="${A}" stroke-width="10" stroke-linecap="round" stroke-dasharray="190 277" transform="rotate(-90 100 78)"/>
  <rect x="90" y="14" width="20" height="12" rx="4" fill="${B}"/><path d="M100 78V52" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="78" r="6" fill="#fff"/>`);
P.draw=()=>{let s=`<path d="M100 20v100" stroke="${C}" stroke-width="3" stroke-dasharray="6 8"/>`;
  [[44,40,A],[70,64,A],[38,84,A],[66,106,A],[134,36,B],[160,62,B],[130,84,B],[158,108,B]].forEach(([x,y,f])=>s+=`<circle cx="${x}" cy="${y}" r="12" fill="${f}"/>`);return wrap(s)};
P.none=()=>wrap(`<circle cx="100" cy="70" r="30" fill="${A}"/>`);
window.PICTO=k=>(P[k]||P.none)();
/* ألوان الملصقات لكل لعبة: [خلفية, أ, ب, ج] */
window.PICTO_COL={hex:["#0f3b38","#ef6c4d","#35c2ae","#ffffff55"],mystery:["#2a2350","#f2b84b","#ef6c4d","#ffffff66"],taraabee:["#ef6c4d","#0f3b38","#ffe3a3","#0f3b3855"],
  football:["#1f8a5b","#ffffff","#f2b84b","#ffffff80"],race:["#1c4fa3","#f2b84b","#ef6c4d","#ffffff66"],xo:["#f2b84b","#0f3b38","#d94e2e","#0f3b3840"],memory:["#1f9a8a","#ef6c4d","#0f3b38","#ffffff80"],
  picture:["#b8456b","#f2b84b","#1f9a8a","#3d1526"],cups:["#0f3b38","#f2b84b","#ef6c4d","#ffffff55"],cipher:["#3a3f8f","#f2b84b","#35c2ae","#ffffff70"],wheel:["#d94e2e","#0f3b38","#f2b84b","#ffe9c7"],
  timer:["#12303f","#35c2ae","#ef6c4d","#ffffff30"],draw:["#e9e4d6","#ef6c4d","#1f9a8a","#0f3b3855"]};
window.PICTO_VARS=k=>{const c=window.PICTO_COL[k]||["#0f3b38","#ef6c4d","#35c2ae","#ffffff55"],h=c[0],l=(parseInt(h.slice(1,3),16)*299+parseInt(h.slice(3,5),16)*587+parseInt(h.slice(5,7),16)*114)/1000;
  return`--pbg:${c[0]};--pa:${c[1]};--pb:${c[2]};--pc:${c[3]};--ptx:${l>150?"#0f3b38":"#fff"}`};
/* أيقونات الواجهة */
window.NWI={
 trophy:'<svg viewBox="0 0 120 120"><path d="M34 16h52v30a26 26 0 0 1-52 0z" fill="var(--tr,#f2b84b)"/><path d="M34 24H16v8a20 20 0 0 0 20 20M86 24h18v8a20 20 0 0 1-20 20" fill="none" stroke="var(--tr,#f2b84b)" stroke-width="8"/><rect x="54" y="68" width="12" height="18" fill="var(--tr,#f2b84b)"/><rect x="36" y="86" width="48" height="14" rx="4" fill="var(--tr,#f2b84b)"/><path d="M60 28l5 10 11 1.500-8 7.500 2 11-10-5.500-10 5.500 2-11-8-7.500 11-1.500z" fill="#fff8"/></svg>',
 star:'<svg viewBox="0 0 120 120"><path d="M60 10l15 31 34 5-25 24 6 34-30-16-30 16 6-34L11 46l34-5z" fill="var(--tr,#f2b84b)"/></svg>',
 phone:'<svg viewBox="0 0 120 120"><rect x="36" y="12" width="48" height="96" rx="10" fill="none" stroke="currentColor" stroke-width="8"/><path d="M52 92h16" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M96 40a30 30 0 0 1 0 40M24 40a30 30 0 0 0 0 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>'};
})();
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
/* إطار البث المشترك لألعاب نوابغ المستقبل */
(function(){
const BASE=document.currentScript.src.replace(/stage\.js.*$/,"");
const $=id=>document.getElementById(id);
const ST=window.ST={BASE,$};
ST.TC=[{c:"#ff7a59",d:"#d9472a",l:"#ffab92"},{c:"#22c3ad",d:"#0f7a6c",l:"#6ff0dc"},{c:"#f2b84b",d:"#b07a16",l:"#ffe09a"},
       {c:"#9b7bff",d:"#5b3fd0",l:"#c9b8ff"},{c:"#4aa8ff",d:"#1f63c8",l:"#a6d4ff"},{c:"#ff6fae",d:"#c7357a",l:"#ffb3d4"}];
ST.TN=["الفرسان","الأبطال","الفريق الذهبي","الفريق البنفسجي","الفريق الأزرق","الفريق الوردي"];
ST.esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
ST.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
ST.wait=ms=>new Promise(r=>setTimeout(r,ms));
ST.store=p=>({get(k,d){try{const v=localStorage.getItem("nw_"+p+"_"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem("nw_"+p+"_"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("nw_"+p+"_"+k)}catch(e){}}});
const G=ST.store("global");
ST.hex=(t,w=62)=>`<svg class="hx" viewBox="0 0 120 138" style="width:${w}px;height:${w*1.15}px"><defs><linearGradient id="th${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ST.TC[t].l}"/><stop offset="1" stop-color="${ST.TC[t].d}"/></linearGradient></defs><polygon points="60,4 116,36 116,102 60,134 4,102 4,36" fill="url(#th${t})" stroke="#fff" stroke-width="6"/></svg>`;
ST.I={
 set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.8 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.8H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.8-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.8H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 redo:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
 skip:'<path d="m5 4 10 8-10 8V4zM19 5v14"/>',
 flag:'<path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5"/>',
 shuf:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 play:'<path d="m6 4 14 8-14 8z"/>',pause:'<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
 snd:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
 mute:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6M17 9l6 6"/>',
 full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
 home:'<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>'};
ST.svg=k=>`<svg viewBox="0 0 24 24">${ST.I[k]}</svg>`;

/* ===== البناء ===== */
ST.init=function(o){
  document.title=o.title+" | نوابغ المستقبل";ST.title=o.title;ST.game=(location.pathname.split("/").pop()||"").replace(".html","");
  const gname=(location.pathname.split("/").pop()||"").replace(".html","");
  document.body.insertAdjacentHTML("afterbegin",`<div id="vp"><div id="stage" style="--studio:url(${BASE}art/studio.jpg);--art:url(${BASE}art/${gname}.jpg)">
   <div class="st-bg"></div><div class="st-rays"></div><div class="st-grid"></div><div class="st-floor"></div>
   
   <div class="st-top"><div class="st-brand"><div class="st-plate"><img src="${BASE}nawabegh.png" alt="نوابغ المستقبل"></div>
     <div class="st-ttl">${o.title}<small>الألعاب التنافسية والثقافية</small></div></div><div id="topR"></div></div>
   <div id="arena"></div>
   <canvas class="st-fx" id="st-fx" width="1920" height="1080" style="z-index:25"></canvas>
   <div class="st-dock" id="dock"></div>
   <div class="st-ov st-win" id="st-win"><div class="box"><div class="st-ban" id="st-ban"></div><div class="crown" id="st-crown"></div>
     <div class="wl" id="st-wl"></div><div class="wn" id="st-wn"></div><div class="ws" id="st-ws"></div><div class="lg" id="st-lg"></div><div class="rank" id="st-rank"></div><div class="acts" id="st-wacts"></div></div></div>
   <div class="st-ov" id="st-dlg"><div class="box dlg" id="st-dlgb"></div></div>
   <div class="st-toast" id="st-toast"></div><div class="st-vign"></div>
   <div id="st-intro" style="${PICTO_VARS(gname)}"><div class="in-art">${PICTO(gname)}</div><div class="w"><div class="in-logo"><img src="${BASE}nawabegh.png" alt="نوابغ المستقبل"></div>
     <div class="in-sub">الألعاب التنافسية والثقافية</div><div class="in-title"><span>${o.title}</span></div>
     ${o.desc?`<div class="in-desc">${o.desc}</div>`:""}<button class="in-go" id="st-go">ابدأ اللعب</button></div></div>
  </div></div><div id="st-rot"><div><b>${NWI.phone}</b>للحصول على أفضل تجربة، دوّر الجوال بالعرض<br><button id="st-rotx">متابعة كذا</button></div></div>`);
  const stage=$("stage");
  const fit=()=>{const s=Math.min(innerWidth/1920,innerHeight/1080);ST.scale=s;stage.style.transform=`translate(-50%,-50%) scale(${s})`;
    $("st-rot").style.display=(innerHeight>innerWidth*1.1&&!ST._rok)?"grid":"none"};
  addEventListener("resize",fit);fit();$("st-rotx").onclick=()=>{ST._rok=1;fit()};
  ST.dock(o.dock||[]);
  $("st-go").onclick=()=>{ST.ac();ST.sfx.riser();$("st-intro").classList.add("off");setTimeout(()=>o.onStart&&o.onStart(),450)};
  if(o.skipIntro)$("st-intro").classList.add("off");
  return stage};
ST.dock=function(items){const d=$("dock");d.innerHTML="";
  [...items,{id:"dSnd",icon:ST.snd&&NWA.vol>0?"snd":"mute",fn:()=>{
    /* إعدادات الصوت: تشغيل/إيقاف + المستوى (بدون مكتبة أصوات داخل اللعبة) */
    ST.dialog(`<h2>إعدادات الصوت</h2><p style="font-size:24px;opacity:.8;margin-bottom:20px">مؤثرات قصيرة فقط — بدون موسيقى</p>
    <label style="display:flex;gap:14px;align-items:center;font-size:28px;font-weight:800"><input type="checkbox" id="vOn" ${NWA.on?"checked":""} style="width:34px;height:34px;accent-color:#f2b84b"> تشغيل المؤثرات</label>
    <div style="display:flex;gap:16px;align-items:center;font-size:34px;margin-top:24px">🔈<input type="range" id="vVol" min="0" max="1" step="0.05" value="${NWA.vol}" style="flex:1;accent-color:#f2b84b">🔊</div>
    <div class="acts"><button class="bt gold" id="vOk">تم</button></div>`,b=>{const upd=()=>{NWA.on=b.querySelector("#vOn").checked;NWA.vol=b.querySelector("#vVol").value;ST.snd=NWA.on;$("dSnd").innerHTML=ST.svg(NWA.on&&NWA.vol>0?"snd":"mute")};
      b.querySelector("#vOn").onchange=upd;b.querySelector("#vVol").oninput=upd;b.querySelector("#vVol").onchange=()=>ST.sfx.click();b.querySelector("#vOk").onclick=ST.close})}},
   {icon:"full",fn:()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}}},
   {icon:"home",label:"الألعاب",fn:()=>location.href=BASE+"../index.html"}].forEach(it=>{
    const b=document.createElement("button");if(it.id)b.id=it.id;{const AL={snd:"الصوت",mute:"الصوت",full:"ملء الشاشة",home:"الألعاب"},t=it.tip||it.label||AL[it.icon];if(t&&!it.label){b.setAttribute("aria-label",t);b.title=t}}b.innerHTML=ST.svg(it.icon)+(it.label?`<span>${it.label}</span>`:"");b.onclick=()=>{ST.sfx.click();it.fn()};d.append(b)})};
/* حركة دخول لا تعطّل الحركات اللاحقة */
document.addEventListener("animationend",e=>{if(e.animationName==="st-in"&&e.target.style&&e.target.style.animation)e.target.style.animation=""},true);
ST.local=e=>{const r=$("stage").getBoundingClientRect();return[(e.clientX-r.left)/ST.scale,(e.clientY-r.top)/ST.scale]};
ST.center=el=>{const r=el.getBoundingClientRect(),s=$("stage").getBoundingClientRect();return[(r.left+r.width/2-s.left)/ST.scale,(r.top+r.height/2-s.top)/ST.scale]};

/* ===== الصوت ===== */
ST.snd=NWA.on;ST.ac=NWA.unlock;ST.sfx=NWA.sfx;

/* ===== المؤثرات ===== */
let parts=[],fxOn=false;
ST.burst=(x,y,col,n=60,sp=12)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=2+Math.random()*sp;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-3,life:1,d:.012+Math.random()*.02,r:3+Math.random()*6,c:col,g:.18})}run()};
ST.ring=(x,y,col)=>{parts.push({ring:1,x,y,r:20,life:1,c:col});run()};
ST.confetti=cols=>{cols=[...(cols||[]),"#ef6c4d","#35c2ae","#f2b84b","#fff"];for(let i=0;i<260;i++)parts.push({x:Math.random()*1920,y:-40-Math.random()*900,vx:-1.5+Math.random()*3,vy:3+Math.random()*5,life:1,d:.0025,
  w:10+Math.random()*12,h:14+Math.random()*14,rot:Math.random()*6,vr:-.15+Math.random()*.3,c:cols[Math.random()*cols.length|0],conf:1});run()};
ST.firework=(x,y,col)=>{for(let i=0;i<90;i++){const a=i/90*Math.PI*2,s=6+Math.random()*4;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,d:.014,r:3.5,c:col,g:.08})}run()};
ST.celebrate=col=>{ST.confetti([col,col]);[0,1,2,3].forEach(k=>setTimeout(()=>ST.firework(300+Math.random()*1320,180+Math.random()*350,[col,"#e8c27a","#fff"][k%3]),k*450))};
function run(){if(fxOn)return;fxOn=true;const fx=$("st-fx").getContext("2d");(function f(){fx.clearRect(0,0,1920,1080);fx.globalCompositeOperation="lighter";
  parts=parts.filter(p=>p.life>0);
  for(const p of parts){
    if(p.ring){p.r+=16;p.life-=.035;fx.strokeStyle=p.c;fx.globalAlpha=Math.max(0,p.life);fx.lineWidth=10*p.life;fx.beginPath();fx.arc(p.x,p.y,p.r,0,7);fx.stroke();continue}
    if(p.conf){fx.globalCompositeOperation="source-over";p.x+=p.vx+Math.sin(p.y/60);p.y+=p.vy;p.rot+=p.vr;if(p.y>1120)p.life=0;fx.globalAlpha=1;
      fx.save();fx.translate(p.x,p.y);fx.rotate(p.rot);fx.fillStyle=p.c;fx.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.rot*2)));fx.restore();fx.globalCompositeOperation="lighter";continue}
    p.vy+=p.g;p.vx*=.98;p.vy*=.98;p.x+=p.vx;p.y+=p.vy;p.life-=p.d;fx.globalAlpha=Math.max(0,p.life);
    const g=fx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*2.5);g.addColorStop(0,"#fff");g.addColorStop(.3,p.c);g.addColorStop(1,"rgba(0,0,0,0)");
    fx.fillStyle=g;fx.beginPath();fx.arc(p.x,p.y,p.r*2.5,0,7);fx.fill()}
  fx.globalAlpha=1;if(parts.length)requestAnimationFrame(f);else{fx.clearRect(0,0,1920,1080);fxOn=false}})()}

ST.toast=t=>{const e=$("st-toast");e.textContent=t;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("on"),2300)};

/* ===== الفوز =====
 o:{label,name,color,sub,rank:[{name,color,s}],actions:[{label,cls,fn}],crown} */
const noEmo=t=>String(t||"").replace(/[\p{Extended_Pictographic}️‍]/gu,"").trim();
ST.win=o=>{const col=o.color||"#f2b84b",label=noEmo(o.label||"الفائز"),pick=!o.rank&&o.crown&&o.crown!=="🏆";
  {const h=col.replace("#",""),l=h.length>=6?(parseInt(h.slice(0,2),16)*299+parseInt(h.slice(2,4),16)*587+parseInt(h.slice(4,6),16)*114)/1000:0;const n=$("st-wn");n.style.background=col;n.style.color=l>150?"#2b1d00":"#fff";n.style.boxShadow="0 14px 0 #00000055"}
  $("st-crown").innerHTML=pick?NWI.star:NWI.trophy;$("st-wl").textContent=label;$("st-wn").textContent=o.name||"";$("st-ws").textContent=noEmo(o.sub);
  $("st-rank").innerHTML=(o.rank||[]).map((r,i)=>`<div><i>${i+1}</i><span style="width:22px;height:22px;border-radius:7px;background:${r.color}"></span>${ST.esc(r.name)}<b>${r.s}</b></div>`).join("");
  /* دوري الفصل */
  let lg="";try{let w=null,all=null;
    if(o.rank&&o.rank.length>1){const mx=o.rank[0].s;w=o.rank.filter(r=>r.s===mx).map(r=>r.name);all=o.rank.map(r=>r.name)}
    else if(!pick&&o.name&&/بطل|الفائز|المحققون/.test(label))w=[o.name];
    const res=w&&SEASON.add(ST.game,ST.title,w,all);
    if(res&&res.length)lg=res.map(r=>`<span><b>+${r.gain}</b> ${r.gain>2?"نقاط":"نقطة"} في دوري الفصل${res.length>1?" · "+ST.esc(r.name):""}${r.up?` · ترقية إلى مرتبة «${r.tier.name}»`:` · المرتبة: ${r.tier.name}`}</span>`).join("")}catch(e){}
  $("st-lg").innerHTML=lg;
  const a=$("st-wacts");a.innerHTML="";(o.actions||[{label:"إغلاق",cls:"gold"}]).forEach(x=>{const b=document.createElement("button");b.className="bt "+(x.cls||"gold");b.textContent=x.label;b.onclick=()=>{$("st-win").classList.remove("on");x.fn&&x.fn()};a.append(b)});
  $("st-win").classList.add("on");if(pick){ST.sfx.pick();ST.confetti([col,col])}else{ST.sfx.fanfare();ST.celebrate(col)}};
ST.rankWin=(teams,scores,again,extra)=>{const r=teams.map((t,i)=>({name:t.name,color:ST.TC[i].c,s:scores[i]})).sort((a,b)=>b.s-a.s);
  const tie=r.length>1&&r[0].s===r[1].s;ST.win({label:tie?"تعادل في الصدارة":"بطل المسابقة",name:tie?"تعادل!":r[0].name,color:tie?"#e8c27a":r[0].color,rank:r,
    actions:[{label:"مسابقة جديدة",cls:"gold",fn:again},{label:"إغلاق",cls:"glass"}],...(extra||{})})};

/* ===== نافذة الإعدادات ===== */
ST.dialog=(html,onOpen)=>{$("st-dlgb").innerHTML=html;$("st-dlg").classList.add("on");onOpen&&onOpen($("st-dlgb"))};
ST.close=()=>$("st-dlg").classList.remove("on");
ST.opt=(el,vals,cur,fmt,cb)=>{el=typeof el==="string"?$(el):el;el.classList.add("opt");el.innerHTML="";let v0=cur;
  vals.forEach(v=>{const b=document.createElement("button");b.textContent=fmt?fmt(v):v;if(v===cur)b.classList.add("on");
    b.onclick=()=>{v0=v;[...el.children].forEach(x=>x.classList.remove("on"));b.classList.add("on");ST.sfx.click();cb&&cb(v)};el.append(b)});return()=>v0};
/* محرر فرق داخل نافذة: يرجع دالة تقرأ الأسماء */
ST.teamsEditor=(el,{min=2,max=6,names=[]})=>{el=typeof el==="string"?$(el):el;let n=Math.min(max,Math.max(min,names.length||Math.max(min,2)));const keep=names.slice();
  const draw=()=>{const cur=[...el.querySelectorAll("input")].map(i=>i.value);cur.forEach((v,i)=>keep[i]=v);
    el.innerHTML=(min!==max?`<div class="lb">عدد الفرق</div><div id="tn" style="margin-bottom:18px"></div>`:"")+
      [...Array(n)].map((_,i)=>`<div class="trow"><span class="sw">${ST.hex(i,46)}</span><input maxlength="22" value="${ST.esc(keep[i]||ST.TN[i])}"></div>`).join("");
    if(min!==max)ST.opt(el.querySelector("#tn"),[...Array(max-min+1)].map((_,k)=>k+min),n,v=>v+" فرق",v=>{n=v;draw()})};
  draw();return()=>[...el.querySelectorAll("input")].map((i,k)=>({name:i.value.trim()||ST.TN[k]}))};
})();
