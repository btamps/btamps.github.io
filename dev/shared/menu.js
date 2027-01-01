/* Builds the full-page menu. Load right after the #menuBtn button, which must sit inside .nav.
   data-home on the button: path to the homepage ("" on the homepage itself). data-current: the key of the current link. */
(function(){
const btn=document.getElementById('menuBtn'),nav=btn.closest('.nav'),root=document.documentElement,home=btn.dataset.home||'';
const LINKS=[['work','Work',home+'#work'],['about','About','https://billytamplin.com/#about'],['resume','Resume','https://billytamplin.com/resume/'],['tools','Tools','https://billytamplin.com/tools/'],['contact','Contact',home+'#contact']];
const menu=document.createElement('div');menu.className='menu';menu.id='menu';
menu.innerHTML=`<div class="menu-in"><div class="menu-l"><div class="plate-s"><span>Brand Designer &amp; Illustrator</span></div><p>Bringing brand stories to light</p></div>
<svg class="seam" aria-hidden="true"><line class="g" x1="5" x2="5" y1="0" y2="100%"/><line class="s" x1="6" x2="6" y1="3" y2="100%"/><line class="t" x1="5" x2="5" y1="2" y2="100%"/></svg>
<ul>${LINKS.map(([k,t,h])=>`<li><a href="${h}" data-sec="${k}"${btn.dataset.current===k?' aria-current="true"':''}><span class="key" aria-hidden="true"><span>${t[0]}</span></span>${t}</a></li>`).join('')}</ul></div>`;
btn.after(menu);
addEventListener('load',()=>menu.classList.add('ready'));   // the leather waits until the page itself has loaded
let raf=0,x=0,y=0;
const light=()=>{raf=0;menu.style.setProperty('--mx',x+'px');menu.style.setProperty('--my',y+'px');menu.style.setProperty('--gl',(.15+.7*x/innerWidth).toFixed(3))};
const set=o=>{
  if(o===nav.classList.contains('open'))return;
  if(o){const r=btn.getBoundingClientRect();x=r.right-22;y=r.top+r.height/2;menu.style.setProperty('--ox',x+'px');menu.style.setProperty('--oy',y+'px');light();menu.classList.add('ready');menu.scrollTop=0}
  nav.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);btn.setAttribute('aria-label',o?'Close menu':'Menu');
  // hiding the scrollbar would shift the page sideways, so hold its width; the leather itself covers the full window
  const sb=o?innerWidth-root.clientWidth:0;document.body.style.paddingRight=sb?sb+'px':'';
  if(getComputedStyle(nav).position==='fixed')nav.style.borderRight=sb?sb+'px solid transparent':'';
  root.style.overflow=o?'hidden':'';
};
btn.addEventListener('click',e=>{if(e.detail)btn.blur();set(!nav.classList.contains('open'))});
nav.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!nav.classList.contains('open'))return;x=e.clientX;y=e.clientY;if(!raf)raf=requestAnimationFrame(light)},{passive:true});
addEventListener('keydown',e=>{
  if(!nav.classList.contains('open'))return;
  if(e.key==='Escape'){set(false);btn.focus();return}
  if(e.key!=='Tab')return;   // keep Tab inside the bar and the menu while it covers the page
  const f=[...nav.querySelectorAll('a,button')].filter(el=>el.offsetWidth&&getComputedStyle(el).visibility!=='hidden'),a=f[0],z=f[f.length-1];
  if(!nav.contains(document.activeElement)){e.preventDefault();a.focus()}
  else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}
  else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
});
addEventListener('pageshow',e=>{if(e.persisted)set(false)});
})();
