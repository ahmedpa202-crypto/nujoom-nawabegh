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
