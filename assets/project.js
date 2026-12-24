try{ sessionStorage.setItem("ab_seen","1"); }catch(_){}
/* =========================================================
   Funciones compartidas de las páginas de proyecto
   Cada página define window.PAGE = { T:{es:{...},en:{...}} }
   ========================================================= */
(function(){
const COMMON={
  es:{all_work:"Todos los proyectos", f_client:"Cliente", f_role:"Mi rol", f_year:"Año", f_type:"Tipo", f_tools:"Herramientas", f_team:"Equipo", f_deliv:"Entregables",
      behance:"Ver el proyecto completo en Behance", next:"Siguiente proyecto", rights:"© 2026 Agustina Blau",
      cur_view:"Ver", cur_drag:"Arrastrá", cur_copy:"Copiar", copied:"¡Copiado!", raw:"Original", edited:"Editada", before:"Antes", after:"Después"},
  en:{all_work:"All projects", f_client:"Client", f_role:"My role", f_year:"Year", f_type:"Type", f_tools:"Tools", f_team:"Team", f_deliv:"Deliverables",
      behance:"See the full project on Behance", next:"Next project", rights:"© 2026 Agustina Blau",
      cur_view:"View", cur_drag:"Drag", cur_copy:"Copy", copied:"Copied!", raw:"Original", edited:"Edited", before:"Before", after:"After"}
};
const P=window.PAGE||{T:{es:{},en:{}}};
const T={es:Object.assign({},COMMON.es,P.T.es), en:Object.assign({},COMMON.en,P.T.en)};
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGsap=typeof gsap!=="undefined";
const store={get(k){try{return localStorage.getItem(k)}catch(_){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(_){}}};
let lang=store.get("lang")||((navigator.language||"es").toLowerCase().startsWith("es")?"es":"en");
const tr=k=>T[lang][k];
window.tr=tr;

/* ---------- idioma ---------- */
/* sin palabras viudas: une las dos últimas palabras de cada bloque de texto */
function noWidows(root){
  (root||document).querySelectorAll("p,h1,h2,h3,h4,li,figcaption,blockquote,dd,.lead,.big").forEach(el=>{
    if(el.closest(".nav,.secnav,.intro,.marquee,button") || el.matches(".hero h1")) return;
    const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), nodes=[]; let n; while(n=walk.nextNode()) nodes.push(n);
    let full=""; const map=[]; nodes.forEach((nd,i)=>{ for(let k=0;k<nd.nodeValue.length;k++) map.push([i,k]); full+=nd.nodeValue; });
    const end=full.replace(/\s+$/,"").length; if(!end) return;
    const words=full.slice(0,end).trim().split(/\s+/); if(words.length<3 || words[words.length-1].length>14) return;
    let j=end-1; while(j>=0 && !/\s/.test(full[j])) j--; if(j<0 || full[j]==="\u00a0") return;
    let s=j; while(s>0 && /\s/.test(full[s-1])) s--;
    for(let k=j;k>=s;k--){ const [ni,off]=map[k], nd=nodes[ni], v=nd.nodeValue; nd.nodeValue=v.slice(0,off)+(k===s?"\u00a0":"")+v.slice(off+1); }
  });
}
function applyLang(){
  document.documentElement.lang=lang;
  $$("[data-i18n]").forEach(el=>{const v=T[lang][el.dataset.i18n]; if(v!=null) el.innerHTML=v;});
  $$("[data-i18n-alt]").forEach(el=>{const v=T[lang][el.dataset.i18nAlt]; if(v!=null) el.alt=v;});
  $$(".lang button").forEach(b=>b.classList.toggle("on",b.dataset.lang===lang));
  P.onLang&&P.onLang(lang);
  noWidows();
}
function setLang(l){
  if(l===lang) return; lang=l; store.set("lang",l);
  if(reduce){applyLang();return;}
  document.body.classList.add("swap");
  setTimeout(()=>{applyLang(); requestAnimationFrame(()=>document.body.classList.remove("swap"));},250);
}
$$(".lang button").forEach(b=>b.addEventListener("click",()=>setLang(b.dataset.lang)));

/* ---------- fundido blanco entre páginas ---------- */
const fade=$(".fade");
requestAnimationFrame(()=>requestAnimationFrame(()=>fade&&fade.classList.add("out")));
document.addEventListener("click",e=>{
  const a=e.target.closest("a[href]"); if(!a||a.target==="_blank") return;
  const href=a.getAttribute("href");
  if(!/\.html(#.*)?$/.test(href)) return;
  e.preventDefault();
  if(!fade||reduce){ location.href=href; return; }
  fade.classList.remove("out"); setTimeout(()=>location.href=href,650);
});
addEventListener("pageshow",e=>{ if(e.persisted&&fade) fade.classList.add("out"); });

/* ---------- scroll suave ---------- */
let lenis=null;
if(typeof Lenis!=="undefined"&&!reduce) lenis=new Lenis({lerp:.09});
window.lenis=lenis;

/* ---------- cursor ---------- */
const cur=$(".cursor"), curTxt=cur&&$("span",cur), m={x:-100,y:-100}, c={x:-100,y:-100};
addEventListener("pointermove",e=>{m.x=e.clientX;m.y=e.clientY;});
document.addEventListener("pointerover",e=>{
  if(!cur) return;
  const t=e.target.closest("[data-cursor]");
  if(t){curTxt.textContent=tr("cur_"+t.dataset.cursor)||"";cur.classList.add("big");}
  else if(e.target.closest(".cmp,.strip")){curTxt.textContent=tr("cur_drag");cur.classList.add("big");}
  else cur.classList.remove("big");
});

/* ---------- aparición ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}}),{threshold:.1,rootMargin:"0px 0px -6% 0px"});
$$(".rv").forEach(el=>io.observe(el));

/* ---------- galerías deslizables ---------- */
$$(".strip").forEach(s=>{
  let down=false,sx=0,sl=0;
  s.addEventListener("pointerdown",e=>{ if(e.pointerType!=="mouse")return; down=true;sx=e.clientX;sl=s.scrollLeft;s.classList.add("drag");s.setPointerCapture(e.pointerId);});
  s.addEventListener("pointermove",e=>{ if(down) s.scrollLeft=sl-(e.clientX-sx); });
  const up=()=>{ if(!down)return; down=false; s.classList.remove("drag"); };
  s.addEventListener("pointerup",up); s.addEventListener("pointercancel",up);
});
$$("[data-strip]").forEach(nav=>{
  const s=document.getElementById(nav.dataset.strip);
  $$("button",nav).forEach(b=>b.addEventListener("click",()=>{
    const f=s.querySelector("figure"); const w=f?f.getBoundingClientRect().width+14:400;
    s.scrollBy({left:w*+b.dataset.dir,behavior:"smooth"});
  }));
});

/* ---------- comparadores ---------- */
$$(".cmp").forEach(el=>{
  let p=50, drag=false, side=null;
  const tl=$(".tag.l",el), trg=$(".tag.r",el);
  const tags=()=>{ if(!tl||!trg) return; const s=side||(p>=55?"l":p<=45?"r":null); tl.style.opacity=s==="r"?0:1; trg.style.opacity=s==="l"?0:1; };
  const set=v=>{p=clamp(v,0,100); el.style.setProperty("--p",p+"%"); tags();};
  const from=e=>{const r=el.getBoundingClientRect(); set((e.clientX-r.left)/r.width*100);};
  el.addEventListener("pointerdown",e=>{drag=true;el.setPointerCapture(e.pointerId);from(e);});
  el.addEventListener("pointermove",e=>{ if(drag){from(e);return;} const r=el.getBoundingClientRect(); side=((e.clientX-r.left)/r.width*100<p)?"l":"r"; tags(); });
  el.addEventListener("pointerup",()=>drag=false); el.addEventListener("pointercancel",()=>drag=false);
  el.addEventListener("pointerleave",()=>{side=null;tags();});
  el.tabIndex=0; el.setAttribute("role","slider");
  el.addEventListener("keydown",e=>{ if(e.key==="ArrowLeft"){set(p-5);e.preventDefault();} if(e.key==="ArrowRight"){set(p+5);e.preventDefault();} });
  set(50);
});

/* ---------- pestañas ---------- */
$$(".tabs").forEach(t=>{
  $$(".tabs-nav button",t).forEach(b=>b.addEventListener("click",()=>{
    $$(".tabs-nav button",t).forEach(x=>x.classList.toggle("on",x===b));
    $$(".tab",t).forEach(x=>x.classList.toggle("on",x.dataset.tab===b.dataset.tab));
    $$(".tab.on .rv",t).forEach(x=>x.classList.add("in"));
  }));
});

/* ---------- paleta: copiar color ---------- */
$$("[data-hex]").forEach(b=>b.addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(b.dataset.hex);}catch(_){}
  b.classList.add("copied"); setTimeout(()=>b.classList.remove("copied"),1400);
}));

/* ---------- contadores ---------- */
const cio=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; cio.unobserve(e.target);
  const el=e.target, to=+el.dataset.to;
  if(!hasGsap||reduce){ el.textContent=to; return; }
  const o={v:0}; gsap.to(o,{v:to,duration:1.6,ease:"power3.out",onUpdate:()=>el.textContent=Math.round(o.v)});
}),{threshold:.6});
$$(".count").forEach(el=>cio.observe(el));

/* ---------- videos: se reproducen al verse ---------- */
const vio=new IntersectionObserver(es=>es.forEach(e=>{ const v=e.target; if(e.isIntersecting){ const pr=v.play(); pr&&pr.catch(()=>{}); } else v.pause(); }),{threshold:.25});
$$("video[data-auto]").forEach(v=>{ v.muted=true; v.playsInline=true; vio.observe(v); });


/* ---------- menú de secciones (páginas largas) ----------
   Cada sección con data-nav="clave" (clave de traducción) suma un botón. */
const navSecs=$$("[data-nav]");
let secnav=null, navLinks=[];
if(navSecs.length>=3){
  secnav=document.createElement("nav"); secnav.className="secnav"; secnav.setAttribute("aria-label","Secciones");
  secnav.innerHTML=navSecs.map((el,i)=>`<a href="#" data-i="${i}"><span>${String(i+1).padStart(2,"0")}</span><b data-i18n="${el.dataset.nav}"></b></a>`).join("")+'<i class="secnav-prog"></i>';
  document.body.appendChild(secnav);
  navLinks=$$("a",secnav);
  navLinks.forEach(a=>a.addEventListener("click",e=>{ e.preventDefault(); const el=navSecs[+a.dataset.i];
    if(lenis) lenis.scrollTo(el,{offset:-70,duration:1.4}); else el.scrollIntoView({behavior:"smooth"}); }));
}
function navTick(){
  if(!secnav) return;
  const h=innerHeight, first=navSecs[0].getBoundingClientRect(), endEl=$(".next")||$("main"), end=endEl.getBoundingClientRect();
  secnav.classList.toggle("show", first.top<h*.55 && end.top>h*.75);
  let cur=0; navSecs.forEach((el,i)=>{ if(el.getBoundingClientRect().top<h*.45) cur=i; });
  navLinks.forEach((a,i)=>a.classList.toggle("on",i===cur));
  const top=first.top+scrollY, bot=end.top+scrollY-h;
  $(".secnav-prog",secnav).style.width=(clamp((scrollY-top+h*.55)/(bot-top+h*.55),0,1)*100)+"%";
}


/* ---------- volver arriba ---------- */
const toTop=document.createElement("button"); toTop.className="totop"; toTop.setAttribute("aria-label","Volver arriba"); toTop.title="Volver arriba";
toTop.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
document.body.appendChild(toTop);
toTop.addEventListener("click",()=>{ if(typeof lenis!=="undefined"&&lenis) lenis.scrollTo(0,{duration:1.4}); else scrollTo({top:0,behavior:"smooth"}); });
addEventListener("scroll",()=>toTop.classList.toggle("show",scrollY>innerHeight*.9),{passive:true});

/* ---------- bucle ---------- */
const scrollers=$$(".scroller-wrap");
const par=$$("[data-par]");
function tick(t){
  lenis&&lenis.raf(t);
  if(cur){ c.x=lerp(c.x,m.x,.22); c.y=lerp(c.y,m.y,.22); cur.style.transform=`translate3d(${c.x}px,${c.y}px,0)`; }
  scrollers.forEach(w=>{
    const r=w.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) return;
    const p=clamp(-r.top/(w.offsetHeight-innerHeight),0,1);
    const view=$(".scroller-view",w), img=$("img",view);
    const max=Math.max(0,img.getBoundingClientRect().height-view.getBoundingClientRect().height);
    img.style.transform=`translate3d(0,${-p*max}px,0)`;
  });
  par.forEach(el=>{ const r=el.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) return;
    const p=clamp((innerHeight-r.top)/(innerHeight+r.height),0,1)-.5; el.style.transform=`translate3d(0,${p*+el.dataset.par}px,0)`; });
  navTick();
  P.tick&&P.tick(t);
  requestAnimationFrame(tick);
}

applyLang();
requestAnimationFrame(tick);
if(hasGsap&&!reduce){
  gsap.timeline({delay:.15})
    .from(".hero h1 .ln span",{yPercent:110,duration:1.2,ease:"expo.out"})
    .fromTo(".crumb, .hero .cat, .hero .sub, .meta > div",{y:24,autoAlpha:0},{y:0,autoAlpha:1,duration:1,stagger:.06,ease:"expo.out",clearProps:"all"},"-=1")
    .fromTo(".hero-media",{clipPath:"inset(14% 5% 0% 5% round 22px)",opacity:0},{clipPath:"inset(0% 0% 0% 0% round 22px)",opacity:1,duration:1.4,ease:"expo.out"},"-=.9");
}
})();

/* ---------- web real embebida (con respaldo si el entorno bloquea iframes) ---------- */
(function(){
  const lives=[...document.querySelectorAll(".live[data-src]")]; if(!lives.length) return;
  const probe=(url)=>new Promise(res=>{ const t=setTimeout(()=>res(false),3500);
    fetch(url,{mode:"no-cors",cache:"no-store"}).then(()=>{clearTimeout(t);res(true);}).catch(()=>{clearTimeout(t);res(false);}); });
  function fit(el){ const f=el.querySelector("iframe"); if(!f) return; const W=+el.dataset.w||1440;
    const s=el.clientWidth/W; f.style.width=W+"px"; f.style.height=(el.clientHeight/s)+"px"; f.style.transform=`scale(${s})`; }
  probe(lives[0].dataset.src.split("#")[0]).then(ok=>{
    lives.forEach(el=>{
      if(ok){
        const f=document.createElement("iframe"); f.src=el.dataset.src; f.loading="lazy"; f.title=el.dataset.title||"";
        f.setAttribute("allow","autoplay"); el.appendChild(f); el.classList.add("is-live"); fit(el);
      }else{
        el.classList.add("is-fallback");
        if(el.dataset.scroll){ const d=document.createElement("div"); d.className="live-scroll";
          d.innerHTML=`<img src="${el.dataset.fallback}" alt="">`; el.appendChild(d);
          // scroll interno; al llegar al borde, la rueda vuelve a mover la página
          d.addEventListener("wheel",e=>{ const max=d.scrollHeight-d.clientHeight, dy=e.deltaY;
            if((dy>0&&d.scrollTop<max-1)||(dy<0&&d.scrollTop>0)){ d.scrollTop=Math.max(0,Math.min(max,d.scrollTop+dy)); e.preventDefault(); e.stopPropagation(); }
          },{passive:false}); }
        else el.insertAdjacentHTML("beforeend",`<img class="live-img" src="${el.dataset.fallback}" alt="">`);
      }
    });
  });
  addEventListener("resize",()=>lives.forEach(fit));
})();
