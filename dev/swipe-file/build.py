# Builds the website demo (tools/swipe-file/index.html) from the claude.ai copy (claude-artifact.html).
# Run from the repo root:  python3 dev/swipe-file/build.py
import re, sys, os
D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(D))
src = open(os.path.join(D, 'claude-artifact.html')).read()
demo = open(os.path.join(D, 'demo.js')).read()
out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'tools', 'swipe-file', 'index.html')

css = src[src.index('<style>') + 7:src.index('</style>')]
markup = src[src.index('<header class="top">'):src.index('<script>')]
script = src[src.index('<script>') + 8:src.rindex('</script>')]

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, (a[:80], c)
    return s.replace(a, b)

# ---------- CSS: scope to .ss so the site shell keeps its own styles ----------
i = css.index('/* ==== TOOLS.CSS START'); j = css.index('/* ==== TOOLS.CSS END ==== */') + len('/* ==== TOOLS.CSS END ==== */')
css = css[:i] + '/* Shared tool tokens and controls: ../tools.css */' + css[j:]  # the site links the shared file
css = rep(css, ':root{color-scheme:light dark}\n', '')
css = rep(css, ':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}\n', '')
css = rep(css, ':root[data-mode=light]{color-scheme:light}:root[data-mode=dark]{color-scheme:dark}\n', '')
css = rep(css, '*{box-sizing:border-box;min-width:0}', '.ss,.ss *{box-sizing:border-box;min-width:0}')
css = rep(css, 'html,body{margin:0;height:100%}\n', '')
css = rep(css, 'body{background:var(--bg);color:var(--ink);font:15px/1.5 var(--t-font);overflow-x:clip;-webkit-font-smoothing:antialiased}',
          '.ss{background:var(--bg);color:var(--ink);font-size:15px;line-height:1.5}')
css = rep(css, ':focus-visible{outline:2px solid var(--acc)', '.ss :focus-visible{outline:2px solid var(--acc)')
css = rep(css, 'min-height:calc(100% - 64px)}', 'min-height:min(880px,calc(100vh - 64px))}')
css = rep(css, '\nmain{padding:20px 24px 56px}', '\n.ss main{padding:20px 24px 56px}')
css = rep(css, 'main{padding:16px 16px 56px}', '.ss main{padding:16px 16px 56px}')
css = rep(css, '@media(prefers-reduced-motion:reduce){*{transition:none!important}}', '@media(prefers-reduced-motion:reduce){.ss *{transition:none!important}}')
# names that clash with css/site.css get an sf- prefix
CL = ['card', 'grid', 'logo', 'nav', 'stage', 'toast']
css = re.sub(r'\.(' + '|'.join(CL) + r')(?![\w-])', r'.sf-\1', css)

# ---------- markup + script: same renames ----------
def cls_attr(m):
    toks = m.group(1).split(' ')
    return 'class="' + ' '.join('sf-' + t if t in CL else t for t in toks) + '"'
markup = re.sub(r'class="([^"]*)"', cls_attr, markup)
script = re.sub(r'class="([^"]*)"', cls_attr, script)
markup = rep(markup, 'id="toast"', 'id="sf-toast"')
script = rep(script, "$('#toast')", "$('#sf-toast')", 3)
script = rep(script, 'id="stage"', 'id="sf-stage"')
script = rep(script, "$('#stage')", "$('#sf-stage')", 3)
script = rep(script, "'#dBox .nav'", "'#dBox .sf-nav'")

# ---------- markup: demo copy, no theme switch (the site nav has one) ----------
markup, n = re.subn(r'\s*<div class="theme" role="group".*?</button></div>', '', markup, flags=re.S)
assert n == 1
markup = rep(markup, '<br>Or skip this: the Swipe File extension clips straight from any page.', '<br>In the full version, a browser extension clips sections straight from any page.')
markup = rep(markup, '<p class="note" id="msg">Loading your saves…</p>', '<p class="note" id="msg">Loading the demo…</p>')

# ---------- script: demo storage instead of claude.ai ----------
script = rep(script, "return '/_blob/'+c.asset;", "return blobUrls.get(c.asset)||'';")
script = rep(script, "const href=u=>typeof u==='string'&&/^https?:\\/\\//i.test(u)?u.replace(/^http:/i,'https:'):'';",
             "const href=u=>typeof u==='string'&&/^https?:\\/\\//i.test(u)&&!/\\.example$/.test(host(u))?u.replace(/^http:/i,'https:'):'';")
script = rep(script, "Install the Swipe File extension, drag a box around a section and it lands here.", "In the full version, a browser extension lets you drag a box around any section and it lands here.")
script = rep(script, """$('#msg').innerHTML=ss.some(s=>s.sample)?'These are sample saves to show how it works.<button class="tc-btn tc-btn--sm" data-act="clearSamples">Clear samples</button>':'';""",
             """$('#msg').innerHTML='Demo with sample saves from fictional brands. Anything you add stays in this browser.<button class="tc-btn tc-btn--sm" data-act="resetDemo">Reset demo</button>';""")
i, j = script.index('async function clearSamples()'), script.index('/* Site clip order')
script = script[:i] + script[j:]  # drops clearSamples and the claude.ai colour re-check
i, j = script.index('/* Color mode switch'), script.index("document.addEventListener('click'")
script = script[:i] + script[j:]  # drops the in-tool theme switch and the extension bridge
script = rep(script, "  if(d.mode){setMode(d.mode)}\n  else if('board' in d)", "  if('board' in d)")
script = rep(script, "else if(d.act==='clearSamples')clearSamples();", "else if(d.act==='resetDemo')resetDemo();")
i = script.index('(async()=>{const c=window.claude;')
j = script.index('})();', i) + 5
init = """(async()=>{
  try{mem=JSON.parse(localStorage.getItem(DKEY)||'null')}catch(e){}
  if(!mem||!mem.sites||!mem.clips){mem=seed();persist()}
  await loadBlobs();db=demoDb;assets=demoAssets;
  const ready={s:false,c:false};const done=()=>{if(!loaded&&ready.s&&ready.c){loaded=true;render()}};
  db.collection('sites').onSnapshot(s=>{sites=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]));ready.s=true;render();if(cur&&!$('#detail').contains(document.activeElement))openClip(cur,{scroll:false});done()});
  db.collection('clips').onSnapshot(s=>{clips=new Map(s.docs.map(d=>[d.id,{...d.data(),id:d.id}]));ready.c=true;render();done()});
})();"""
script = script[:i] + demo + '\n' + init + script[j:]
for bad in ['window.claude', '/_blob/', 'reanalyze', 'clearSamples', 'swipe-file:', 'setMode', "'#toast'", "'#stage'"]:
    assert bad not in script, bad

SHELL_CSS = """
/* SHELL: site nav, footer and theme toggle (css/site.css) wrap the tool. The tool's own styles are the
   same as the claude.ai version, scoped to .ss; its light/dark tokens follow the site theme. */
.tool-top .rule a{text-decoration:none}.tool-top .rule a:hover{color:var(--ink)}
.tool-intro{padding-top:clamp(20px,2.5vw,32px);padding-bottom:clamp(24px,3vw,36px)}
.tool-intro h1{margin:0 0 12px;font:800 clamp(40px,5.4vw,72px)/.95 var(--display);letter-spacing:-.04em}
.tool-intro h1 em{font-style:normal;color:var(--accent)}
.tool-intro p{margin:0;max-width:62ch;color:var(--muted)}
.tool-frame{padding-bottom:clamp(64px,8vw,120px)}
.tool-frame .ss{border:1px solid var(--line);border-radius:16px;overflow:clip}
"""

page = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Swipe File | Billy Tamplin, Brand & Marketing Designer</title>
<meta name="description" content="Swipe File: a library for the parts of websites worth learning from. Try the demo with sample saves. Designed and built by Billy Tamplin.">
<link rel="canonical" href="https://billytamplin.com/tools/swipe-file/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Billy Tamplin">
<meta property="og:title" content="Swipe File | Billy Tamplin, Brand & Marketing Designer">
<meta property="og:description" content="A library for the parts of websites worth learning from. Try the demo with sample saves.">
<meta property="og:url" content="https://billytamplin.com/tools/swipe-file/">
<meta property="og:image" content="https://billytamplin.com/images/swipe-file.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../assets/favicon.svg?v=2" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Mono&family=Figtree:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<script>
  /* Set theme before paint: saved choice, else OS preference */
  (function(){var t;try{t=localStorage.getItem('bt-theme')}catch(e){}
  if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  document.documentElement.dataset.theme=t;})();
</script>
<link rel="stylesheet" href="../../css/site.css?v=20261130c">
<link rel="stylesheet" href="../tools.css?v=2">
<style>
/* Tool styles below come from the Swipe File on claude.ai (it pastes in tools.css; this page links it). Keep the two in step. */
""" + css + """</style>
</head>
<body>

<nav class="nav" aria-label="Main">
  <a class="logo" href="../../" aria-label="Billy Tamplin, home">Billy Tamplin<i></i></a>
  <div class="nav-right">
    <div class="links" id="links">
      <a href="../../#work">Work</a>
      <a href="../" aria-current="page">Tools</a>
      <a href="../../#about">About</a>
      <a href="../../resume/">Resume</a>
      <a href="../../contact/">Contact</a>
      <button class="iconbtn" id="theme" type="button" aria-label="Toggle dark mode"><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
    </div>
    <button class="iconbtn menu-btn" id="menu" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="links">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h16M4 16h16"/></svg>
    </button>
  </div>
</nav>

<div class="wrap tool-top"><div class="rule"><a class="label" href="../">← All tools</a><span class="label">Tool · Demo</span></div></div>

<header class="wrap tool-intro">
  <h1>Swipe File<em>.</em></h1>
  <p>A library for the parts of websites worth learning from. Save a site, clip its sections, note what makes each one good, then find it again by board, section, colour or tag. This demo runs on sample saves from fictional brands; anything you add stays in your browser.</p>
</header>

<div class="tool-full"><div class="ss">
""" + markup.rstrip() + """
</div></div>

<footer class="wrap">
  <div class="rule">
    <span class="label">© 2026 Billy Tamplin</span>
    <span class="label"><a href="../../#work">Work</a> · <a href="../">Tools</a> · <a href="../../#about">About</a> · <a href="../../resume/">Résumé</a> · <a href="../../contact/">Contact</a> · <a href="https://www.linkedin.com/in/btamps" target="_blank" rel="noopener">LinkedIn</a></span>
  </div>
</footer>

<script>""" + script + """</script>
<script src="../../js/site.js?v=20261130a"></script>
</body>
</html>
"""
open(out_path, 'w').write(page)
print('ok', len(page))
