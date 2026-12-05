/* أدوات مشتركة لألعاب نوابغ المستقبل */
(function(){
const BASE=document.currentScript.src.replace(/brand\.js.*$/,"");
const $=s=>document.querySelector(s);
const NW=window.NW={
  BASE,
  COLORS:["#ef4444","#3b82f6","#facc15","#a855f7","#22c55e","#ec4899"],
  NAMES:["فريق النجوم","فريق الصقور","فريق المبدعين","فريق الأبطال","فريق الرواد","فريق العباقرة"],
  sound:true,
  store:{
    get(k,d=null){try{const v=localStorage.getItem("nw_"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
    set(k,v){try{localStorage.setItem("nw_"+k,JSON.stringify(v))}catch(e){}},
    del(k){try{localStorage.removeItem("nw_"+k)}catch(e){}}
  },
  shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},
  esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
};
NW.sound=NW.store.get("sound",true);

/* الشريط العلوي والتذييل */
NW.header=function(title,home=true){
  const bar=document.createElement("header");bar.className="nwbar";
  bar.innerHTML=`<div class="wrap">
    <a class="lg" href="${home?BASE+"../index.html":"#"}" aria-label="الرئيسية"><img src="${BASE}nawabegh.png" alt="نوابغ المستقبل"></a>
    <h1>${title}</h1>
    <div class="acts">
      <button class="ghost" id="nwSnd" title="الصوت">${NW.sound?"🔊":"🔇"}</button>
      <button class="ghost" id="nwFull" title="ملء الشاشة">⛶</button>
      ${home?`<a href="${BASE}../index.html"><button class="ghost">الألعاب</button></a>`:""}
    </div></div>`;
  document.body.prepend(bar);
  $("#nwSnd").onclick=e=>{NW.sound=!NW.sound;NW.store.set("sound",NW.sound);e.currentTarget.textContent=NW.sound?"🔊":"🔇"};
  $("#nwFull").onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}};
  const f=document.createElement("div");f.className="nwfoot";f.innerHTML=`<img src="${BASE}rasikh.png" alt="شركة راسخ">`;document.body.append(f);
  const t=document.createElement("div");t.className="nwtoast";t.id="nwToast";document.body.append(t);
  const c=document.createElement("canvas");c.id="nwconf";document.body.append(c);
  const m=document.createElement("div");m.className="nwmodal";m.id="nwWin";
  m.innerHTML=`<div class="glass"><div class="trophy">🏆</div><h2 id="nwWinT" style="font-size:38px;margin:8px 0"></h2><div class="rank" id="nwRank"></div><div class="row" style="justify-content:center"><button id="nwAgain">العب مرة ثانية</button><button class="ghost" id="nwClose">إغلاق</button></div></div>`;
  document.body.append(m);
  $("#nwClose").onclick=()=>m.classList.remove("on");
};

/* الأصوات */
let AC;
function tone(f,d=.12,type="sine",v=.14,delay=0){if(!NW.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
NW.sfx={
  click:()=>tone(660,.06,"triangle",.1),
  ok:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.18,"triangle",.14,i*.07)),
  no:()=>{tone(220,.22,"sawtooth",.08);tone(160,.3,"sawtooth",.08,.14)},
  tick:()=>tone(1200,.04,"square",.04),
  pop:(i=0)=>tone(480+i*80,.1,"triangle",.12,i*.05),
  whoosh:()=>{for(let i=0;i<8;i++)tone(300+i*60,.05,"sine",.05,i*.02)},
  goal:()=>[392,523,659,784,1046,1318].forEach((f,i)=>tone(f,.25,"square",.08,i*.08)),
  win:()=>[523,659,784,659,784,1046].forEach((f,i)=>tone(f,.3,"triangle",.14,i*.13)),
  alarm:()=>{for(let i=0;i<6;i++)tone(i%2?880:660,.15,"square",.08,i*.17)}
};

NW.toast=function(t,ms=2000){const e=$("#nwToast");if(!e)return;e.textContent=t;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("on"),ms)};

NW.confetti=function(cols=[]){const c=$("#nwconf");if(!c)return;const x=c.getContext("2d");c.width=innerWidth;c.height=innerHeight;
  cols=[...cols,"#ef6c4d","#1f9a8a","#b99a5b","#fff"];
  const P=[...Array(200)].map(()=>({x:Math.random()*c.width,y:-20-Math.random()*c.height*.8,w:6+Math.random()*7,h:8+Math.random()*9,vy:2.5+Math.random()*4,vx:-1+Math.random()*2,r:Math.random()*6,vr:-.2+Math.random()*.4,c:cols[Math.random()*cols.length|0]}));
  let f=0;(function d(){x.clearRect(0,0,c.width,c.height);for(const p of P){p.y+=p.vy;p.x+=p.vx+Math.sin((f+p.r*30)/20)*.6;p.r+=p.vr;
    x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()}
    if(++f<300)requestAnimationFrame(d);else x.clearRect(0,0,c.width,c.height)})()};

/* شاشة الفوز: list = [{name,color,s}] */
NW.win=function(list,onAgain,title){
  const o=[...list].sort((a,b)=>b.s-a.s),mx=o[0]?o[0].s:0,w=o.filter(t=>t.s===mx);
  $("#nwWinT").innerHTML=title||(w.length>1?"تعادل!":"🎉 "+NW.esc(w[0].name));
  $("#nwRank").innerHTML=o.map((t,i)=>`<div><span>${["🥇","🥈","🥉"][i]||"•"}</span><span class="dot" style="background:${t.color};width:20px;height:20px"></span>${NW.esc(t.name)}<b>${t.s}</b></div>`).join("");
  $("#nwAgain").onclick=()=>{$("#nwWin").classList.remove("on");onAgain&&onAgain()};
  $("#nwWin").classList.add("on");NW.sfx.win();NW.confetti(w.map(t=>t.color));
};

/* محرّر الفرق */
NW.teamEditor=function(el,{min=2,max=6,def=2,key="teams"}={}){
  const saved=NW.store.get(key,null);let n=saved?saved.length:def,names=saved?saved.map(t=>t.name):NW.NAMES.slice();
  function draw(){
    const vals=[...el.querySelectorAll("input")].map(i=>i.value);vals.forEach((v,i)=>names[i]=v);
    let h=`<div class="lbl">عدد الفرق</div><div class="seg">`;
    for(let i=min;i<=max;i++)h+=`<button data-n="${i}" class="${i===n?"sel":""}">${i}</button>`;
    h+=`</div><div class="lbl">أسماء الفرق</div>`;
    for(let i=0;i<n;i++)h+=`<div class="trow"><span class="dot" style="background:${NW.COLORS[i]}"></span><input value="${NW.esc(names[i]||NW.NAMES[i])}"></div>`;
    el.innerHTML=h;el.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{NW.sfx.click();n=+b.dataset.n;draw()});
  }
  draw();
  return{get(){const t=[...el.querySelectorAll("input")].map((i,k)=>({name:i.value.trim()||NW.NAMES[k],color:NW.COLORS[k]}));NW.store.set(key,t.map(x=>({name:x.name})));return t}};
};

/* مجموعة أزرار اختيار */
NW.seg=function(el,opts,val,fmt,cb){el.classList.add("seg");el.innerHTML="";let cur=val;
  opts.forEach(v=>{const b=document.createElement("button");b.textContent=fmt?fmt(v):v;if(v===cur)b.classList.add("sel");
    b.onclick=()=>{cur=v;NW.sfx.click();[...el.children].forEach(x=>x.classList.remove("sel"));b.classList.add("sel");cb&&cb(v)};el.append(b)});
  return{get:()=>cur}};

NW.show=function(id){document.querySelectorAll("[data-screen]").forEach(s=>s.style.display=s.id===id?"":"none");window.scrollTo(0,0)};
})();
