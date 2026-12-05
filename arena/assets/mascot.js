/* «نبيه» — شخصية نوابغ المستقبل */
(function(){
const css=`.nb{display:block;overflow:visible}
.nb .bd{transform-origin:50% 90%;animation:nbB 2.6s ease-in-out infinite}
@keyframes nbB{50%{transform:translateY(-6px) scaleY(1.02)}}
.nb .lid{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);animation:nbBl 4.2s infinite}
@keyframes nbBl{0%,92%,100%{transform:scaleY(0)}95%{transform:scaleY(1)}}
.nb .pu{transition:transform .4s}
.nb .wl,.nb .wr{transform-box:fill-box}
.nb .wl{transform-origin:100% 20%}.nb .wr{transform-origin:0 20%}
.nb.cheer .wl{animation:nbWl .35s ease-in-out 6 alternate}.nb.cheer .wr{animation:nbWr .35s ease-in-out 6 alternate}
.nb.cheer .bd{animation:nbJ .5s ease-out 3}
@keyframes nbWl{to{transform:rotate(38deg)}}@keyframes nbWr{to{transform:rotate(-38deg)}}
@keyframes nbJ{40%{transform:translateY(-30px)}}
.nb.sad .bd{animation:nbS 1.2s ease-in-out 2}
@keyframes nbS{30%,70%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
.nb .tas{transform-box:fill-box;transform-origin:50% 0;animation:nbT 2.6s ease-in-out infinite}
@keyframes nbT{50%{transform:rotate(14deg)}}
.nb-wrap{position:relative;display:inline-block}
.nb-say{position:absolute;bottom:92%;white-space:nowrap;padding:14px 26px;border-radius:26px;background:#fff;color:#0a3632;font-weight:900;box-shadow:0 12px 30px #0003;
  opacity:0;transform:translateY(16px) scale(.8);transition:.4s cubic-bezier(.3,1.6,.5,1);pointer-events:none}
.nb-say::after{content:"";position:absolute;bottom:-12px;inset-inline-start:40px;border:14px solid transparent;border-top-color:#fff;border-bottom:0}
.nb-say.on{opacity:1;transform:none}`;
const st=document.createElement("style");st.textContent=css;document.head.append(st);
let n=0;
window.MASCOT=function(){const k="nb"+(n++);return`<svg class="nb" viewBox="0 0 200 230">
<defs><radialGradient id="${k}b" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5fe3cf"/><stop offset=".6" stop-color="#22c3ad"/><stop offset="1" stop-color="#0f7a6c"/></radialGradient>
<radialGradient id="${k}y" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ffe2c4"/></radialGradient>
<linearGradient id="${k}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5c55"/><stop offset="1" stop-color="#0a3632"/></linearGradient></defs>
<ellipse cx="100" cy="222" rx="58" ry="8" fill="#0003"/>
<g class="bd">
 <path class="wl" d="M40 120 Q8 140 22 186 Q44 176 54 150Z" fill="#0f7a6c"/>
 <path class="wr" d="M160 120 Q192 140 178 186 Q156 176 146 150Z" fill="#0f7a6c"/>
 <path d="M100 52 C150 52 168 92 166 140 C164 192 136 214 100 214 C64 214 36 192 34 140 C32 92 50 52 100 52Z" fill="url(#${k}b)"/>
 <path d="M52 66 L44 36 L74 58Z M148 66 L156 36 L126 58Z" fill="#0f7a6c"/>
 <ellipse cx="100" cy="160" rx="42" ry="46" fill="url(#${k}y)"/>
 <path d="M80 150 q6 6 12 0 M108 150 q6 6 12 0 M86 170 q6 6 12 0 M102 170 q6 6 12 0" stroke="#f0bf94" stroke-width="3" fill="none" stroke-linecap="round"/>
 <circle cx="72" cy="104" r="28" fill="#fff"/><circle cx="128" cy="104" r="28" fill="#fff"/>
 <g class="pu"><circle cx="76" cy="106" r="15" fill="#13262a"/><circle cx="124" cy="106" r="15" fill="#13262a"/><circle cx="81" cy="100" r="5" fill="#fff"/><circle cx="129" cy="100" r="5" fill="#fff"/></g>
 <rect class="lid" x="44" y="76" width="56" height="56" rx="28" fill="#22c3ad"/><rect class="lid" x="100" y="76" width="56" height="56" rx="28" fill="#22c3ad"/>
 <path d="M90 124 L100 142 L110 124Z" fill="#ff7a59"/>
 <ellipse cx="54" cy="132" rx="9" ry="5" fill="#ff7a59" opacity=".45"/><ellipse cx="146" cy="132" rx="9" ry="5" fill="#ff7a59" opacity=".45"/>
 <path d="M70 206 l-6 14 M78 208 l0 14 M122 208 l0 14 M130 206 l6 14" stroke="#ff7a59" stroke-width="6" stroke-linecap="round"/>
 <path d="M48 46 L100 26 L152 46 L100 66Z" fill="url(#${k}c)"/><path d="M70 54 L70 70 Q100 82 130 70 L130 54 L100 66Z" fill="#0a3632"/>
 <g class="tas"><path d="M100 46 L150 50 L150 74" stroke="#e8c27a" stroke-width="4" fill="none"/><circle cx="150" cy="78" r="7" fill="#e8c27a"/></g>
</g></svg>`};
/* el: عنصر يحتوي الشخصية */
window.mascotSay=function(el,txt,ms=2600){const s=el.querySelector(".nb-say");if(!s)return;s.textContent=txt;s.classList.add("on");clearTimeout(s._t);s._t=setTimeout(()=>s.classList.remove("on"),ms)};
window.mascotMood=function(el,m){const s=el.querySelector(".nb");if(!s)return;s.classList.remove("cheer","sad");void s.getBBox();if(m)s.classList.add(m);clearTimeout(s._m);s._m=setTimeout(()=>s.classList.remove(m),3200)};
})();
