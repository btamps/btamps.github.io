/* DEMO STORAGE: stands in for claude.ai's db + assets so the tool runs on a static site.
   Sites and clips live in localStorage, uploaded images in IndexedDB, both in this browser only.
   Same API shape the tool already uses: collection().doc().set/update/delete, onSnapshot, assets.upload/delete. */
const DKEY='swipe-demo-v1',blobUrls=new Map();
let mem=null;const subs={sites:[],clips:[]};
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const persist=()=>{try{localStorage.setItem(DKEY,JSON.stringify(mem))}catch(e){}};
const snap=n=>({docs:Object.entries(mem[n]).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}});
const emit=n=>setTimeout(()=>subs[n].forEach(cb=>cb(snap(n))),0);
const demoDb={collection:n=>({
  doc:(id=rid())=>({id,
    set:async v=>{mem[n][id]=JSON.parse(JSON.stringify(v));persist();emit(n)},
    update:async v=>{if(!mem[n][id])throw new Error('Not found');Object.assign(mem[n][id],JSON.parse(JSON.stringify(v)));persist();emit(n)},
    delete:async()=>{delete mem[n][id];persist();emit(n)}}),
  onSnapshot:cb=>{subs[n].push(cb);emit(n)}})};
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('swipe-demo',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(mode,fn)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('blobs',mode);const out=fn(t.objectStore('blobs'));t.oncomplete=()=>res(out&&out.result);t.onerror=()=>rej(t.error)})};
const demoAssets={
  upload:async blob=>{const id=rid();try{await tx('readwrite',s=>s.put(blob,id))}catch(e){}blobUrls.set(id,URL.createObjectURL(blob));return{id}},
  delete:async id=>{try{await tx('readwrite',s=>s.delete(id))}catch(e){}const u=blobUrls.get(id);if(u)URL.revokeObjectURL(u);blobUrls.delete(id)}};
async function loadBlobs(){try{const d=await idb();await new Promise(res=>{const t=d.transaction('blobs','readonly'),s=t.objectStore('blobs');const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return res();blobUrls.set(String(c.key),URL.createObjectURL(c.value));c.continue()};r.onerror=()=>res()})}catch(e){}}
async function resetDemo(){try{localStorage.removeItem(DKEY)}catch(e){}try{await tx('readwrite',s=>s.clear())}catch(e){}
  blobUrls.forEach(u=>URL.revokeObjectURL(u));blobUrls.clear();mem=seed();persist();closeDetail();closeEditor();emit('sites');emit('clips');toast('Demo reset to the sample saves','',null,2500)}

/* SAMPLE SAVES: fictional brands, drawn as simple page mock-ups so no real site is published. */
function seed(){
  const B={
    kitebase:{n:'Kitebase',bg:'#ffffff',ink:'#11131a',acc:'#2f4bff',acc2:'#ff6b4a',surf:'#eef0f5',mut:'#9aa0b2',h:['Ship docs your','team will read']},
    halcyon:{n:'Halcyon',bg:'#0f1b2d',ink:'#f2f5f9',acc:'#5ee3b0',acc2:'#7aa7ff',surf:'#1a2a44',mut:'#5d7090',h:['Banking that','balances itself']},
    fernly:{n:'Fernly',bg:'#f5f1e8',ink:'#1f2a1f',acc:'#2f7d4f',acc2:'#e8b04a',surf:'#e7e0cf',mut:'#a9ad9c',h:['Plants, delivered','and kept alive']},
    orbit:{n:'Orbit Notes',bg:'#faf8ff',ink:'#1b1530',acc:'#7c4dff',acc2:'#ff7ab6',surf:'#ece6ff',mut:'#b3abcf',h:['Every thought,','in its orbit']},
    tidepool:{n:'Tidepool',bg:'#071a1c',ink:'#e8fbfa',acc:'#2ee6d6',acc2:'#ffd166',surf:'#0f2f33',mut:'#3f6b6e',h:['See the whole','tide at once']},
    marlow:{n:'Marlow Studio',bg:'#fbfaf7',ink:'#151514',acc:'#e4572e',acc2:'#3b5bdb',surf:'#eeebe4',mut:'#c3beb4',h:['Identities with','a point of view']}};
  const lumv=h=>{const n=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return(n[0]*299+n[1]*587+n[2]*114)/1000};
  const on=c=>lumv(c)>150?'#0a0a0a':'#ffffff';
  const F='font-family="Inter,system-ui,-apple-system,sans-serif"';
  const R=(x,y,w,h,f,r=0,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${o<1?` opacity="${o}"`:''}/>`;
  const T=(x,y,s,w,f,t,a='start',ls=0)=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" fill="${f}" text-anchor="${a}" letter-spacing="${ls}" ${F}>${t}</text>`;
  const lines=(x,y,ws,f,g=22,h=10)=>ws.map((w,i)=>R(x,y+i*g,w,h,f,5)).join('');
  const logo=(b,x,y)=>R(x,y,28,28,b.acc,7)+R(x+10,y+10,18,18,b.acc2,5)+T(x+40,y+21,20,800,b.ink,b.n,'start',-.4);
  const btn=(x,y,w,label,fill,ink,h=52)=>R(x,y,w,h,fill,h/2)+T(x+w/2,y+h/2+6,17,700,ink,label,'middle');
  const K={
    Navigation:[1440,96,b=>logo(b,64,34)+['Product','Pricing','Docs','Company'].map((l,i)=>T(560+i*120,55,16,600,b.ink,l)).join('')+btn(1226,24,150,'Get started',b.acc,on(b.acc),48)],
    Hero:[1440,780,b=>R(64,96,150,36,b.surf,18)+R(78,110,8,8,b.acc,4)+T(96,120,15,700,b.ink,'New in 2026')+T(64,250,88,800,b.ink,b.h[0],'start',-3)+T(64,346,88,800,b.ink,b.h[1],'start',-3)+lines(64,400,[520,470,300],b.mut,26,12)+btn(64,500,190,'Start free',b.acc,on(b.acc),56)+`<rect x="270.5" y="500.5" width="169" height="55" rx="28" fill="none" stroke="${b.mut}"/>`+T(355,534,17,700,b.ink,'See a demo','middle')
      +R(760,90,616,600,b.surf,28)+R(800,130,536,44,b.bg,12)+R(816,146,120,12,b.mut,6)+[0,1,2,3,4,5].map(i=>R(820+i*84,560-[150,220,180,290,240,330][i],56,[150,220,180,290,240,330][i],i===5?b.acc2:b.acc,10)).join('')+R(800,590,536,60,b.bg,12)+R(816,614,200,12,b.mut,6)],
    Cards:[1440,660,b=>T(720,130,52,800,b.ink,'Everything in one place','middle',-1.5)+lines(470,160,[500],b.mut,0,12)+[0,1,2].map(i=>R(64+i*444,240,424,360,b.surf,24)+R(100+i*444,276,64,64,i===1?b.acc2:b.acc,16)+T(100+i*444,400,26,700,b.ink,['Plan','Track','Share'][i])+lines(100+i*444,430,[330,290,240],b.mut,26,12)).join('')],
    Pricing:[1440,760,b=>T(720,120,52,800,b.ink,'Simple pricing','middle',-1.5)+lines(560,150,[320],b.mut,0,12)+[0,1,2].map(i=>{const hi=i===1,f=hi?b.acc:b.surf,ink=hi?on(b.acc):b.ink;return R(124+i*408,220,376,480,f,24)+T(160+i*408,280,20,700,ink,['Starter','Team','Business'][i])+T(160+i*408,360,64,800,ink,['$0','$12','$29'][i],'start',-2)+lines(160+i*408,400,[260,220,240,200],hi?on(b.acc):b.mut,30,10)+btn(160+i*408,600,304,hi?'Start trial':'Choose',hi?on(b.acc):b.bg,hi?b.acc:b.ink,56)}).join('')],
    Footer:[1440,380,b=>{const bg=lumv(b.bg)>150?b.ink:b.surf,fg=lumv(b.bg)>150?b.bg:b.ink;return R(0,0,1440,380,bg)+logo({...b,ink:fg},64,64)+[0,1,2,3].map(i=>T(620+i*190,82,15,700,fg,['Product','Company','Resources','Legal'][i])+lines(620+i*190,104,[110,90,120,80],b.mut,30,10)).join('')+T(64,340,15,500,b.mut,'© 2026 '+b.n)+R(64,290,1312,1,b.mut,0,.5)}],
    Typography:[1440,620,b=>T(64,470,360,800,b.ink,'Aa','start',-14)+R(640,90,1,440,b.mut)+T(700,150,60,800,b.ink,'Display 60','start',-2)+T(700,240,36,700,b.ink,'Heading 36 / bold')+T(700,310,22,500,b.ink,'Body 22 for long reads')+T(700,370,15,700,b.acc,'LABEL · 15 · TRACKED','start',2)+lines(700,420,[560,520,380],b.mut,26,12)],
    Color:[1440,480,b=>[b.bg,b.ink,b.acc,b.acc2,b.surf].map((c,i)=>R(64+i*266,80,246,250,c,24)+`<rect x="${64.5+i*266}" y="80.5" width="245" height="249" rx="24" fill="none" stroke="${b.mut}" stroke-opacity=".5"/>`+T(84+i*266,380,18,700,b.ink,['Paper','Ink','Primary','Accent','Surface'][i])+T(84+i*266,410,15,500,b.mut,c.toUpperCase())).join('')],
    Forms:[1440,700,b=>R(470,70,500,560,b.surf,28)+logo(b,520,120)+T(520,230,40,800,b.ink,'Sign in','start',-1)+T(520,290,15,700,b.ink,'Email')+R(520,302,400,52,b.bg,14)+R(540,322,180,12,b.mut,6)+T(520,390,15,700,b.ink,'Password')+R(520,402,400,52,b.bg,14)+R(540,422,120,12,b.mut,6)+btn(520,490,400,'Continue',b.acc,on(b.acc),56)+T(720,590,15,600,b.acc,'Forgot your password?','middle')]};
  const svg=(kind,b)=>{const[w,h,draw]=K[kind];return{w,h,svg:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${R(0,0,w,h,b.bg)}${draw(b)}</svg>`),palette:[b.bg,b.ink,b.acc,b.acc2,b.surf]}};
  const S=[
    ['kitebase','kitebase.example','SaaS',['docs','product'],'Calm product marketing that lets the screenshot do the talking.',[['Navigation','One CTA, everything else is quiet.'],['Hero','Headline on two lines, proof (the chart) right beside it.'],['Pricing','Middle plan filled in the brand colour, not just a badge.'],['Footer','Dark footer flips the logo instead of making a second one.']]],
    ['halcyon','halcyon.example','Fintech',['fintech','dark mode'],'Dark mode that still feels trustworthy for money.',[['Hero','Mint accent on navy reads as calm, not crypto.'],['Cards','Three cards, one accent swap on the middle icon.'],['Forms','Sign-in card centred on the page, nothing else to look at.']]],
    ['fernly','fernly.example','Ecommerce',['ecommerce','warm'],'Warm, crafted ecommerce without stock-photo clichés.',[['Hero','Cream paper background makes the green feel earned.'],['Cards','Generous card padding, icon tiles not illustrations.'],['Color','Five colours, all named for what they do.']]],
    ['orbit','orbit.example','SaaS',['productivity'],'A note-taking app with a confident type system.',[['Typography','One family, four steps, tracked uppercase labels.'],['Pricing','Pink accent only on the Business button.']]],
    ['tidepool','tidepool.example','Data',['dark mode','data'],'Analytics landing page that leads with the product.',[['Navigation','Teal CTA is the only bright thing in the bar.'],['Hero','Bar chart doubles as the hero illustration.']]],
    ['marlow','marlow.example','Portfolio refs',['portfolio'],'Studio site with a strong editorial voice.',[['Typography','Huge specimen on the left, the scale on the right.'],['Color','Off-white paper and one hot orange.'],['Footer','Footer columns stay short, the wordmark does the work.']]]];
  const m={sites:{},clips:{}};let t=Date.now()-1000*60*60*24*40;
  S.forEach(([k,host,board,tags,notes,cl],i)=>{const b=B[k],sid='s-'+k;t+=1000*60*60*24*5;
    m.sites[sid]={url:'https://'+host+'/',title:b.n,board,tags,notes,created:t,sample:true};
    cl.forEach(([kind,note],j)=>{const g=svg(kind,b);m.clips['c-'+k+'-'+j]={site:sid,kind,note,svg:g.svg,w:g.w,h:g.h,palette:g.palette,pv:2,created:t+j*60000}})});
  return m}
