# Pastes the current tools/tools.css into the claude.ai copy (claude-artifact.html),
# between the TOOLS.CSS START and END markers.
# Run from the repo root:  python3 dev/swipe-file/sync_tools_css.py
import os, re
D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(D))
css = open(os.path.join(ROOT, 'tools', 'tools.css')).read().strip()
p = os.path.join(D, 'claude-artifact.html')
s = open(p).read()
start = '/* ==== TOOLS.CSS START: copy of billytamplin.com tools/tools.css. Keep in step with the site. ==== */\n'
end = '\n/* ==== TOOLS.CSS END ==== */'
i = s.index(start) + len(start); j = s.index(end)
if s[i:j] == css:
    print('Already in step: nothing to change.')
else:
    open(p, 'w').write(s[:i] + css + s[j:])
    print('Updated claude-artifact.html with the current tools.css.')
