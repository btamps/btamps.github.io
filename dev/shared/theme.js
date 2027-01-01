/* Load in <head> without defer, so the saved mode is set before the page is drawn. */
(function(){
const KEY='bt-project-theme',root=document.documentElement;
const paint=t=>{if(t==='light')root.dataset.theme='light';else delete root.dataset.theme};
let saved;try{saved=localStorage.getItem(KEY)}catch(e){}
paint(saved);
addEventListener('DOMContentLoaded',()=>{
  const b=document.getElementById('theme');if(!b)return;
  const sync=()=>b.setAttribute('aria-checked',String(root.dataset.theme!=='light'));sync();
  b.addEventListener('click',e=>{
    if(e.detail)b.blur();   // a mouse click leaves no focus ring behind
    const t=root.dataset.theme==='light'?'dark':'light',go=()=>{paint(t);sync()};
    try{localStorage.setItem(KEY,t)}catch(e){}
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return go();
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,d=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    document.startViewTransition(go).ready.then(()=>root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${d}px at ${x}px ${y}px)`]},{duration:520,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
  });
  addEventListener('storage',e=>{if(e.key===KEY){paint(e.newValue);sync()}});
});
})();
