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
P.quiz=()=>wrap(`<rect x="40" y="14" width="120" height="44" rx="12" fill="#fff"/><path d="M92 26a9 9 0 1 1 12 8c-3 1-4 3-4 6" stroke="${B}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="100" cy="50" r="3.500" fill="${B}"/>
  <rect x="26" y="70" width="70" height="24" rx="8" fill="${A}"/><rect x="104" y="70" width="70" height="24" rx="8" fill="none" stroke="${C}" stroke-width="3"/><rect x="26" y="102" width="70" height="24" rx="8" fill="none" stroke="${C}" stroke-width="3"/><rect x="104" y="102" width="70" height="24" rx="8" fill="none" stroke="${C}" stroke-width="3"/>`);
P.lamps=()=>wrap(`<circle cx="100" cy="58" r="34" fill="${A}"/><rect x="86" y="88" width="28" height="22" rx="5" fill="${B}"/><path d="M90 116h20" stroke="${B}" stroke-width="6" stroke-linecap="round"/><path d="M100 10v-4M52 30l-6-5M148 30l6-5M40 62h-8M160 62h8" stroke="${C}" stroke-width="6" stroke-linecap="round"/><path d="M90 66l10-14 10 14" fill="none" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>`);
P.hima=()=>wrap(`<path d="M100 14l12 25 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4z" fill="${A}"/><rect x="36" y="104" width="128" height="16" rx="8" fill="${C}"/><rect x="36" y="104" width="84" height="16" rx="8" fill="${B}"/>`);
P.none=()=>wrap(`<circle cx="100" cy="70" r="30" fill="${A}"/>`);
window.PICTO=k=>(P[k]||P.none)();
/* ألوان الملصقات لكل لعبة: [خلفية, أ, ب, ج] */
window.PICTO_COL={quiz:["#123f3a","#ef6c4d","#0f3b38","#ffffff70"],hex:["#0f3b38","#ef6c4d","#35c2ae","#ffffff55"],mystery:["#2a2350","#f2b84b","#ef6c4d","#ffffff66"],taraabee:["#ef6c4d","#0f3b38","#ffe3a3","#0f3b3855"],
  football:["#1f8a5b","#ffffff","#f2b84b","#ffffff80"],race:["#1c4fa3","#f2b84b","#ef6c4d","#ffffff66"],xo:["#f2b84b","#0f3b38","#d94e2e","#0f3b3840"],memory:["#1f9a8a","#ef6c4d","#0f3b38","#ffffff80"],
  picture:["#b8456b","#f2b84b","#1f9a8a","#3d1526"],cups:["#0f3b38","#f2b84b","#ef6c4d","#ffffff55"],cipher:["#3a3f8f","#f2b84b","#35c2ae","#ffffff70"],wheel:["#d94e2e","#0f3b38","#f2b84b","#ffe9c7"],
  timer:["#12303f","#35c2ae","#ef6c4d","#ffffff30"],lamps:["#151a25","#ffd24a","#f4f0e4","#ff6b4a"],hima:["#fde7d8","#f3c94a","#1c9c8e","#0f3b3833"],draw:["#e9e4d6","#ef6c4d","#1f9a8a","#0f3b3855"]};
window.PICTO_VARS=k=>{const c=window.PICTO_COL[k]||["#0f3b38","#ef6c4d","#35c2ae","#ffffff55"],h=c[0],l=(parseInt(h.slice(1,3),16)*299+parseInt(h.slice(3,5),16)*587+parseInt(h.slice(5,7),16)*114)/1000;
  return`--pbg:${c[0]};--pa:${c[1]};--pb:${c[2]};--pc:${c[3]};--ptx:${l>150?"#0f3b38":"#fff"}`};
/* أيقونات الواجهة */
window.NWI={
 trophy:'<svg viewBox="0 0 120 120"><path d="M34 16h52v30a26 26 0 0 1-52 0z" fill="var(--tr,#f2b84b)"/><path d="M34 24H16v8a20 20 0 0 0 20 20M86 24h18v8a20 20 0 0 1-20 20" fill="none" stroke="var(--tr,#f2b84b)" stroke-width="8"/><rect x="54" y="68" width="12" height="18" fill="var(--tr,#f2b84b)"/><rect x="36" y="86" width="48" height="14" rx="4" fill="var(--tr,#f2b84b)"/><path d="M60 28l5 10 11 1.500-8 7.500 2 11-10-5.500-10 5.500 2-11-8-7.500 11-1.500z" fill="#fff8"/></svg>',
 star:'<svg viewBox="0 0 120 120"><path d="M60 10l15 31 34 5-25 24 6 34-30-16-30 16 6-34L11 46l34-5z" fill="var(--tr,#f2b84b)"/></svg>',
 phone:'<svg viewBox="0 0 120 120"><rect x="36" y="12" width="48" height="96" rx="10" fill="none" stroke="currentColor" stroke-width="8"/><path d="M52 92h16" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M96 40a30 30 0 0 1 0 40M24 40a30 30 0 0 0 0 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>'};
})();
