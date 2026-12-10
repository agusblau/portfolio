/* Elementos de UI que caen con física (Matter.js) y se pueden arrastrar */
(function(){
  const box=document.getElementById("drop"); if(!box) return;
  const items=[...box.querySelectorAll(".ui")];
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const M=window.Matter;

  // Respaldo sin física: se acomodan en una grilla suelta
  function staticLayout(){
    const W=box.clientWidth, H=box.clientHeight; let x=24,y=H-24,row=0;
    items.forEach(el=>{ const w=el.offsetWidth,h=el.offsetHeight; if(x+w>W-24){x=24;y-=row+12;row=0;}
      el.style.transform=`translate(${x}px,${y-h}px) rotate(${(Math.random()-.5)*10}deg)`; x+=w+12; row=Math.max(row,h); });
    box.classList.add("ready");
  }
  if(!M||reduce){ new IntersectionObserver((e,o)=>{ if(e[0].isIntersecting){ staticLayout(); o.disconnect(); } }).observe(box); return; }

  const {Engine,Bodies,Composite,Body,Mouse,MouseConstraint,Events}=M;
  let engine,bodies=[],walls=[],running=false,mc;

  function build(){
    engine=Engine.create(); engine.gravity.y=1.1;
    const W=box.clientWidth, H=box.clientHeight, t=200;
    walls=[Bodies.rectangle(W/2,H+t/2,W*3,t,{isStatic:true}),Bodies.rectangle(-t/2,H/2,t,H*4,{isStatic:true}),
           Bodies.rectangle(W+t/2,H/2,t,H*4,{isStatic:true})];
    Composite.add(engine.world,walls);
    bodies=items.map((el,i)=>{
      const w=el.offsetWidth,h=el.offsetHeight, round=getComputedStyle(el).borderRadius;
      const r=Math.min(parseFloat(round)||0,Math.min(w,h)/2-1);
      const x=Math.max(w/2+10,Math.min(W-w/2-10,(W*.12)+Math.random()*W*.76));
      const y=-h-(i*90)-Math.random()*120;
      const b=Bodies.rectangle(x,y,w,h,{chamfer:{radius:r},restitution:.35,friction:.4,frictionAir:.012,density:.0016});
      Body.setAngle(b,(Math.random()-.5)*.9); b.el=el; b.w=w; b.h=h; return b;
    });
    Composite.add(engine.world,bodies);
    const mouse=Mouse.create(box);
    // dejar que la rueda haga scroll de la página
    mouse.element.removeEventListener("mousewheel",mouse.mousewheel);
    mouse.element.removeEventListener("DOMMouseScroll",mouse.mousewheel);
    mouse.element.removeEventListener("wheel",mouse.mousewheel);
    mc=MouseConstraint.create(engine,{mouse,constraint:{stiffness:.2,render:{visible:false}}});
    Composite.add(engine.world,mc);
    box.classList.add("ready");
  }
  let last=0;
  function loop(t){
    if(!running) return;
    const dt=Math.min(32,t-(last||t)); last=t;
    Engine.update(engine,dt||16);
    bodies.forEach(b=>{ b.el.style.transform=`translate(${b.position.x-b.w/2}px,${b.position.y-b.h/2}px) rotate(${b.angle}rad)`; });
    requestAnimationFrame(loop);
  }
  function start(){ if(!engine) build(); if(!running){ running=true; last=0; requestAnimationFrame(loop); } }
  function stop(){ running=false; }
  new IntersectionObserver(e=>{ e[0].isIntersecting?start():stop(); },{threshold:.25}).observe(box);

  function reset(){
    const W=box.clientWidth;
    bodies.forEach((b,i)=>{ Body.setPosition(b,{x:Math.max(b.w/2+10,Math.min(W-b.w/2-10,W*.12+Math.random()*W*.76)),y:-b.h-i*80});
      Body.setVelocity(b,{x:0,y:0}); Body.setAngularVelocity(b,0); Body.setAngle(b,(Math.random()-.5)*.9); });
  }
  box.querySelector(".drop-reset")?.addEventListener("click",e=>{ e.stopPropagation(); reset(); });
  let rt; addEventListener("resize",()=>{ clearTimeout(rt); rt=setTimeout(()=>{ if(!engine) return;
    Composite.clear(engine.world,false); Engine.clear(engine); engine=null; if(running){ running=false; start(); } },300); });

  // en celular: el arrastre no bloquea el scroll vertical salvo sobre un elemento
  box.addEventListener("touchstart",e=>{ if(e.target.closest(".ui")) box.style.touchAction="none"; },{passive:true});
  box.addEventListener("touchend",()=>{ box.style.touchAction=""; },{passive:true});
})();
